import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Etapa } from "@/lib/crm";
import {
  CICLO_PADRAO_DIAS,
  dataDeFechamento,
  fimDoMes,
  inicioDoMes,
  mesesDoForecast,
  montarForecast,
  type MetaReceita,
  type NegocioForecastEntrada,
} from "@/lib/forecast";
import { hojeEmSaoPaulo } from "@/lib/formatacao";
import { carregarLeadsParados } from "@/lib/leads-parados";
import type { Database } from "@/lib/supabase/database.types";
import { carregarTemperaturas } from "@/lib/temperatura";

/** Linhas por página do PostgREST (`max_rows`). */
const PAGINA_NEGOCIOS = 1000;

/**
 * Dados do Forecast: negócios abertos que a pessoa enxerga (RLS: vendedor e SDR os próprios, gestor a equipe, admin
 * todos), com a chance da etapa, a temperatura e se está parado; e as metas de receita que cobrem os três meses.
 * `responsavelId` restringe à carteira de uma pessoa ("Minha carteira"). Sem data prevista, a data é estimada pelo
 * primeiro envio da proposta e o ciclo da empresa (`ciclo_proposta_ganho_dias`).
 */
export async function carregarForecast(
  supabase: SupabaseClient<Database>,
  opcoes: { empresaId: string; hoje: string; etapas: Etapa[]; diasParado: number; responsavelId?: string },
) {
  const { empresaId, hoje, etapas, diasParado, responsavelId } = opcoes;
  const meses = mesesDoForecast(hoje);
  const fimDoPeriodo = fimDoMes(meses[2]);

  // Uma consulta nova a cada página: o construtor do Supabase não deve ser reaproveitado com outra faixa.
  const consultaNegocios = () => {
    let c = supabase
      .from("negocios")
      .select("id, numero, titulo, valor, fechamento_previsto, fechamento_previsto_em, etapa_id, responsavel_id, contatos(nome)")
      .eq("empresa_id", empresaId)
      .eq("status", "aberto")
      .is("arquivado_em", null);
    if (responsavelId) c = c.eq("responsavel_id", responsavelId);
    return c;
  };
  // O PostgREST devolve no máximo 1000 linhas por resposta (`max_rows`, também em produção): lê em páginas, com ordem
  // fixa, até vir uma página incompleta. Empresa pequena: uma consulta só, o mesmo resultado de antes.
  const lerPagina = (de: number) =>
    consultaNegocios()
      .order("id")
      .range(de, de + PAGINA_NEGOCIOS - 1);
  const lerNegocios = async () => {
    const linhas: NonNullable<Awaited<ReturnType<typeof lerPagina>>["data"]> = [];
    for (let de = 0; ; de += PAGINA_NEGOCIOS) {
      const { data, error } = await lerPagina(de);
      if (error) throw error;
      linhas.push(...(data ?? []));
      if ((data?.length ?? 0) < PAGINA_NEGOCIOS) return linhas;
    }
  };

  let consultaMetas = supabase
    .from("metas")
    .select("membro_id, valor_alvo, periodo_inicio, periodo_fim")
    .eq("empresa_id", empresaId)
    .eq("metrica", "receita")
    .eq("ativa", true)
    .lte("periodo_inicio", fimDoPeriodo)
    .gte("periodo_fim", inicioDoMes(hoje));
  if (responsavelId) consultaMetas = consultaMetas.eq("membro_id", responsavelId);

  const [negocios, { data: metas, error: erroMetas }, parados, { data: ciclo, error: erroCiclo }] = await Promise.all([
    lerNegocios(),
    consultaMetas,
    // Sem capturar o erro de propósito: se a lista de parados falhar, o Forecast falha em vez de incluir parados sem avisar.
    carregarLeadsParados(supabase, empresaId, { responsavelId, diasLimite: diasParado }),
    supabase.rpc("ciclo_proposta_ganho_dias", { p_empresa_id: empresaId }),
  ]);
  if (erroMetas) throw erroMetas;
  if (erroCiclo) throw erroCiclo;
  const previsoes = await carregarPrevisoesFechamento(
    supabase,
    empresaId,
    (negocios ?? []).map((n) => ({ id: n.id, dataInformada: informadaDe(n) })),
    ciclo ?? CICLO_PADRAO_DIAS,
  );

  const temperaturas = await carregarTemperaturas(supabase, (negocios ?? []).map((n) => n.id));
  const idsParados = new Set(parados.map((p) => p.id));
  const etapaPorId = new Map(etapas.map((e) => [e.id, e]));

  const entrada: NegocioForecastEntrada[] = (negocios ?? []).map((n) => {
    const etapa = etapaPorId.get(n.etapa_id);
    const temperatura = temperaturas.get(n.id);
    const previsao = previsoes.get(n.id) ?? { data: null, estimada: false };
    return {
      id: n.id,
      numero: n.numero,
      titulo: n.titulo,
      contatoNome: (n.contatos as unknown as { nome: string } | null)?.nome ?? n.titulo,
      etapaNome: etapa?.nome ?? "—",
      chanceBase: etapa?.chanceFechamento ?? null,
      temperatura: temperatura?.temperatura ?? null,
      risco: temperatura?.temperatura === "frio" ? temperatura.porque : null,
      valor: n.valor,
      fechamentoPrevisto: previsao.data,
      previstoNoDia: n.fechamento_previsto_em != null || previsao.estimada,
      dataEstimada: previsao.estimada,
      parado: idsParados.has(n.id),
      responsavelId: n.responsavel_id,
    };
  });

  const metasReceita: MetaReceita[] = (metas ?? []).map((m) => ({
    membroId: m.membro_id,
    valorAlvo: Number(m.valor_alvo),
    periodoInicio: m.periodo_inicio,
    periodoFim: m.periodo_fim,
  }));

  return montarForecast(entrada, metasReceita, hoje);
}

/** Data informada do negócio: o dia, ou, no legado (de antes da data com dia), o último dia do mês previsto. */
export function informadaDe(n: { fechamento_previsto_em: string | null; fechamento_previsto: string | null }) {
  return n.fechamento_previsto_em ?? (n.fechamento_previsto ? fimDoMes(n.fechamento_previsto) : null);
}

/**
 * Data prevista de fechamento dos negócios, a mesma regra do Forecast: a informada (`dataInformada`, já com o mês
 * legado resolvido); sem ela, a estimada pelo primeiro envio da proposta somado ao ciclo da empresa. Negócio sem data
 * informada e sem proposta enviada não entra no resultado. Usa o cliente de quem chama (RLS). `cicloDias` é opcional:
 * quem já leu `ciclo_proposta_ganho_dias` o repassa e evita a segunda consulta.
 */
export async function carregarPrevisoesFechamento(
  supabase: SupabaseClient<Database>,
  empresaId: string,
  negocios: { id: string; dataInformada: string | null }[],
  cicloDias?: number,
): Promise<Map<string, { data: string; estimada: boolean }>> {
  const semData = negocios.filter((n) => !n.dataInformada).map((n) => n.id);
  let ciclo = cicloDias;
  if (ciclo === undefined && semData.length > 0) {
    const { data, error } = await supabase.rpc("ciclo_proposta_ganho_dias", { p_empresa_id: empresaId });
    if (error) throw error;
    ciclo = data ?? CICLO_PADRAO_DIAS;
  }
  const envios = await primeirosEnvios(supabase, semData);
  const previsoes = new Map<string, { data: string; estimada: boolean }>();
  for (const n of negocios) {
    const previsao = dataDeFechamento(n.dataInformada, envios.get(n.id) ?? null, ciclo ?? CICLO_PADRAO_DIAS);
    if (previsao.data) previsoes.set(n.id, { data: previsao.data, estimada: previsao.estimada });
  }
  return previsoes;
}

/** Dia (em São Paulo) do primeiro envio de proposta de cada negócio, para os que não têm data prevista. */
async function primeirosEnvios(supabase: SupabaseClient<Database>, negocioIds: string[]) {
  const envios = new Map<string, string>();
  // Em lotes: a lista de ids vai na URL da consulta. Cada lote é paginado (o PostgREST corta em 1000 linhas e um lote
  // de 200 negócios pode ter mais emissões que isso).
  for (let i = 0; i < negocioIds.length; i += 200) {
    const lote = negocioIds.slice(i, i + 200);
    for (let de = 0; ; de += PAGINA_NEGOCIOS) {
      const { data, error } = await supabase
        .from("propostas_emissoes")
        .select("negocio_id, emitida_em")
        .in("negocio_id", lote)
        .order("emitida_em")
        .order("id")
        .range(de, de + PAGINA_NEGOCIOS - 1);
      if (error) throw error;
      for (const e of data ?? []) if (!envios.has(e.negocio_id)) envios.set(e.negocio_id, hojeEmSaoPaulo(Date.parse(e.emitida_em)));
      if ((data?.length ?? 0) < PAGINA_NEGOCIOS) break;
    }
  }
  return envios;
}
