import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";
import { FORMAS_PAGAMENTO_QUALIF, ROTULO_CURTO_PRAZO_INSTALACAO } from "@/lib/tipos";

/** Temperatura calculada pelo banco (`temperatura_negocios`) a partir das regras da empresa. */
export type Temperatura = "quente" | "morno" | "frio";

/** Sinais do cardápio de regras (mesma lista do banco). O gestor não cria sinal novo, só configura estes. */
export const SINAIS_TEMPERATURA = [
  "contrato_gerado",
  "etapa",
  "etapa_negociacao",
  "proposta_emitida",
  "prazo_instalacao",
  "decisor",
  "orcamento_outra_empresa",
  "busca_financiamento",
  "somente_pesquisando",
  "sem_atividade",
  "tarefa_atrasada",
] as const;
export type SinalTemperatura = (typeof SINAIS_TEMPERATURA)[number];

/** Sinais com parâmetro "dias". */
export const SINAIS_COM_DIAS: readonly SinalTemperatura[] = ["proposta_emitida", "sem_atividade", "tarefa_atrasada"];

/** Texto simples de cada sinal, sem número: base de `rotuloRegra` e da tela de configuração. */
export const ROTULO_SINAL_TEMPERATURA: Record<SinalTemperatura, string> = {
  contrato_gerado: "Contrato gerado",
  etapa: "Está na etapa",
  etapa_negociacao: "Etapa de negociação",
  proposta_emitida: "Proposta emitida recentemente",
  prazo_instalacao: "Quer instalar logo",
  decisor: "É o decisor",
  orcamento_outra_empresa: "Tem orçamento de outra empresa",
  busca_financiamento: "Vai financiar",
  somente_pesquisando: "Só pesquisando",
  sem_atividade: "Sem atividade",
  tarefa_atrasada: "Tarefa atrasada",
};

export const ROTULO_TEMPERATURA: Record<Temperatura, string> = { quente: "Quente", morno: "Morno", frio: "Frio" };

export type TemperaturaNegocio = { temperatura: Temperatura; porque: string };

function plural(dias: number) {
  return dias === 1 ? "1 dia" : `${dias} dias`;
}

/** Texto do "porquê" mostrado no card: o nome da regra que decidiu, com os dias quando houver. */
export function textoPorque(sinal: string | null, dias: number | null): string {
  if (!sinal) return "Sem sinais ainda";
  if (sinal === "sem_atividade" && dias != null) return `Sem atividade há ${plural(dias)}`;
  if (sinal === "tarefa_atrasada" && dias != null) return `Tarefa atrasada há ${plural(dias)}`;
  if (sinal === "proposta_emitida" && dias != null) return dias === 0 ? "Proposta emitida hoje" : `Proposta emitida há ${plural(dias)}`;
  return ROTULO_SINAL_TEMPERATURA[sinal as SinalTemperatura] ?? "Regra da empresa";
}

/** Temperatura dos negócios abertos informados (os demais ficam fora do mapa). */
export async function carregarTemperaturas(
  supabase: SupabaseClient<Database>,
  negocioIds: string[],
): Promise<Map<string, TemperaturaNegocio>> {
  const mapa = new Map<string, TemperaturaNegocio>();
  if (!negocioIds.length) return mapa;
  // Sem temperatura (falha na consulta) o card só não mostra o selo: não derruba a tela.
  const { data } = await supabase.rpc("temperatura_negocios", { p_negocio_ids: negocioIds });
  for (const linha of data ?? []) {
    mapa.set(linha.negocio_id, {
      temperatura: linha.temperatura as Temperatura,
      porque: textoPorque(linha.sinal, linha.dias),
    });
  }
  return mapa;
}

function parametroNumero(parametros: Json, chave: string): number | null {
  if (!parametros || typeof parametros !== "object" || Array.isArray(parametros)) return null;
  const v = parametros[chave];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Rótulo de uma regra já com os parâmetros dela (etapas escolhidas, número de dias, exigência de decisor). */
export function rotuloRegra(sinal: SinalTemperatura, parametros: Json, nomesEtapas: Map<string, string>): string {
  const base = ROTULO_SINAL_TEMPERATURA[sinal];
  const objeto = parametros && typeof parametros === "object" && !Array.isArray(parametros) ? parametros : {};
  const dias = parametroNumero(parametros, "dias");
  switch (sinal) {
    case "prazo_instalacao":
      return objeto.exige_decisor === true ? `${base} e é o decisor` : base;
    case "etapa": {
      const ids = Array.isArray(objeto.etapas) ? objeto.etapas : [];
      const nomes = ids.map((id) => (typeof id === "string" ? nomesEtapas.get(id) : undefined)).filter((n): n is string => !!n);
      return nomes.length ? `${base} ${nomes.join(", ")}` : base;
    }
    case "proposta_emitida":
      return dias == null ? base : `Proposta emitida há até ${plural(dias)}`;
    case "sem_atividade":
      return dias == null ? base : `${plural(dias)} ou mais sem atividade`;
    case "tarefa_atrasada":
      return dias == null ? base : `Tarefa atrasada há ${plural(dias)}`;
    default:
      return base;
  }
}

export type RegraDoNegocio = {
  regraId: string;
  sinal: SinalTemperatura;
  temperatura: "quente" | "frio";
  atendida: boolean;
  rotulo: string;
  detalhe: string | null;
};

export type DadosPerfilNegocio = {
  prazo: string | null;
  eDecisor: boolean | null;
  formaPagamento: string | null;
  orcamentoOutra: boolean | null;
};

/** Situação atual do negócio naquele sinal ("Prazo: Até 30 dias"), para o quadro da ficha. `null` quando não há o que mostrar. */
export function detalheRegra(sinal: SinalTemperatura, dias: number | null, negocio: DadosPerfilNegocio): string | null {
  switch (sinal) {
    case "prazo_instalacao":
      return negocio.prazo
        ? `Prazo: ${ROTULO_CURTO_PRAZO_INSTALACAO[negocio.prazo as keyof typeof ROTULO_CURTO_PRAZO_INSTALACAO] ?? negocio.prazo}`
        : "Prazo: não informado";
    case "decisor":
      return negocio.eDecisor == null
        ? "Quem decide: não informado"
        : `Quem decide: ${negocio.eDecisor ? "Ele mesmo" : "Com outra pessoa"}`;
    case "busca_financiamento": {
      if (!negocio.formaPagamento) return "Pagamento: não informado";
      const forma = FORMAS_PAGAMENTO_QUALIF.find((f) => f.valor === negocio.formaPagamento)?.rotulo;
      return `Pagamento: ${forma ?? negocio.formaPagamento}`;
    }
    case "orcamento_outra_empresa":
      return negocio.orcamentoOutra == null
        ? "Orçamento em outra empresa: não informado"
        : `Orçamento em outra empresa: ${negocio.orcamentoOutra ? "sim" : "não"}`;
    case "sem_atividade":
      if (dias == null || dias < 0) return null;
      return dias === 0 ? "Última atividade hoje" : `Última atividade há ${plural(dias)}`;
    case "tarefa_atrasada":
      if (dias == null || dias < 0) return "Nenhuma tarefa atrasada";
      return dias === 0 ? "Tarefa atrasada desde hoje" : `Tarefa atrasada há ${plural(dias)}`;
    case "proposta_emitida":
      if (dias == null || dias < 0) return "Nenhuma proposta emitida";
      return dias === 0 ? "Proposta emitida hoje" : `Proposta emitida há ${plural(dias)}`;
    default:
      return null;
  }
}

/**
 * Regras de temperatura ligadas à empresa, na ordem de prioridade, com o que cada uma diz sobre este negócio.
 * Falha na consulta devolve lista vazia: o quadro some, a ficha não cai.
 */
export async function carregarRegrasDoNegocio(
  supabase: SupabaseClient<Database>,
  negocioId: string,
  negocio: DadosPerfilNegocio,
  nomesEtapas: Map<string, string>,
): Promise<RegraDoNegocio[]> {
  const { data, error } = await supabase.rpc("regras_temperatura_negocios", { p_negocio_ids: [negocioId] });
  if (error || !data) return [];
  return [...data]
    .sort((a, b) => a.ordem - b.ordem)
    .map((linha) => {
      const sinal = linha.sinal as SinalTemperatura;
      return {
        regraId: linha.regra_id,
        sinal,
        temperatura: linha.temperatura as "quente" | "frio",
        atendida: linha.atendida,
        rotulo: rotuloRegra(sinal, linha.parametros, nomesEtapas),
        detalhe: detalheRegra(sinal, linha.dias ?? null, negocio),
      };
    });
}
