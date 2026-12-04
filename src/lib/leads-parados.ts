import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const DIAS_PARADO_PADRAO = 7;

/** Linhas por página: o `max_rows` do PostgREST é 1000. */
const PAGINA = 1000;

type NegocioParado = {
  id: string;
  numero: number;
  titulo: string;
  etapa_desde: string;
  responsavel_id: string | null;
  contatos: unknown;
};

export type LeadParado = {
  id: string;
  numero: number;
  titulo: string;
  contatoNome: string;
  responsavelId: string | null;
  ultimaAtividadeEm: string;
};

/**
 * Negócios abertos sem atividade recente: nem mudaram de etapa nem ganharam uma nota
 * nova nos últimos `diasLimite` dias. "Atividade" é o mais recente entre `etapa_desde`
 * (já mantido por gatilho) e a nota mais nova do negócio. Lança erro se uma consulta falhar: devolver lista vazia
 * esconderia o problema (o Forecast passaria a incluir negócios parados sem avisar).
 */
export async function carregarLeadsParados(
  supabase: SupabaseClient<Database>,
  empresaId: string,
  opcoes: { responsavelId?: string; diasLimite?: number } = {},
): Promise<LeadParado[]> {
  const diasLimite = opcoes.diasLimite ?? DIAS_PARADO_PADRAO;
  const limite = new Date(Date.now() - diasLimite * 86_400_000);

  // A última atividade é a mais recente entre `etapa_desde` e a última nota, então nunca é anterior a `etapa_desde`:
  // quem mudou de etapa depois do limite não pode estar parado, e a consulta já o deixa de fora.
  // O PostgREST devolve no máximo 1000 linhas por resposta (`max_rows`, também em produção): lê em páginas com ordem fixa.
  const negocios: NegocioParado[] = [];
  for (let de = 0; ; de += PAGINA) {
    let consulta = supabase
      .from("negocios")
      .select("id, numero, titulo, etapa_desde, responsavel_id, contatos(nome)")
      .eq("empresa_id", empresaId)
      .eq("status", "aberto")
      .is("arquivado_em", null)
      .lt("etapa_desde", limite.toISOString());
    if (opcoes.responsavelId) consulta = consulta.eq("responsavel_id", opcoes.responsavelId);
    const { data, error } = await consulta.order("etapa_desde").order("id").range(de, de + PAGINA - 1);
    if (error) throw new Error(`Não foi possível carregar os negócios para os leads parados: ${error.message}`);
    negocios.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGINA) break;
  }
  if (!negocios.length) return [];

  // Em lotes: a lista de ids vai na URL da consulta e estoura com muitos negócios. Cada lote lê todas as páginas de
  // notas (um negócio com muitas notas passa de 1000 linhas); sem isso uma nota recente poderia ficar de fora.
  const ultimaNotaPorNegocio = new Map<string, string>();
  const ids = negocios.map((n) => n.id);
  for (let i = 0; i < ids.length; i += 200) {
    const lote = ids.slice(i, i + 200);
    for (let de = 0; ; de += PAGINA) {
      const { data: notas, error } = await supabase
        .from("notas")
        .select("negocio_id, created_at")
        .in("negocio_id", lote)
        .order("created_at", { ascending: false })
        .order("id")
        .range(de, de + PAGINA - 1);
      // Sem as notas não dá para saber a última atividade: cair em `etapa_desde` marcaria como parado quem não está.
      // O erro sobe para quem chama decidir (as telas mostram a lista vazia; o Forecast falha).
      if (error) throw new Error(`Não foi possível carregar as notas para os leads parados: ${error.message}`);
      for (const n of notas ?? []) {
        if (!ultimaNotaPorNegocio.has(n.negocio_id)) ultimaNotaPorNegocio.set(n.negocio_id, n.created_at);
      }
      if ((notas?.length ?? 0) < PAGINA) break;
    }
  }

  return negocios
    .map((n) => {
      const contato = n.contatos as unknown as { nome: string } | null;
      const ultimaNota = ultimaNotaPorNegocio.get(n.id);
      const ultimaAtividadeEm = ultimaNota && new Date(ultimaNota) > new Date(n.etapa_desde) ? ultimaNota : n.etapa_desde;
      return {
        id: n.id,
        numero: n.numero,
        titulo: n.titulo,
        contatoNome: contato?.nome ?? "(sem nome)",
        responsavelId: n.responsavel_id,
        ultimaAtividadeEm,
      };
    })
    .filter((n) => new Date(n.ultimaAtividadeEm) < limite)
    .sort((a, b) => new Date(a.ultimaAtividadeEm).getTime() - new Date(b.ultimaAtividadeEm).getTime());
}
