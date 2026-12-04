import { z } from "zod";
import { PRAZOS_INSTALACAO_QUALIF, VALORES_FORMA_PAGAMENTO } from "@/lib/tipos";

export type StatusQualificacao = { rotulo: string; tom: "positivo" | "neutro" | "atencao"; atendidos: number; total: number };

/**
 * Critérios fixos por enquanto (telefone válido, prazo de instalação respondido, decisor identificado).
 * O prazo substituiu o objetivo em 04/12/2026 (perfil do lead em 4 perguntas), igual ao gatilho `deal.qualified` do banco.
 * Critérios configuráveis pelo gestor (spec RAION_SDR_REGRAS_PERMISSOES §18) ficam pra fase futura.
 */
export function calcularStatusQualificacao(telefoneValido: boolean, prazo: string | null, eDecisor: boolean | null): StatusQualificacao {
  const criterios = [telefoneValido, prazo !== null, eDecisor !== null];
  const atendidos = criterios.filter(Boolean).length;
  const tom = atendidos === criterios.length ? "positivo" : atendidos === 0 ? "neutro" : "atencao";
  const rotulo = atendidos === criterios.length ? "Qualificado" : atendidos === 0 ? "Não qualificado" : "Parcialmente qualificado";
  return { rotulo, tom, atendidos, total: criterios.length };
}

/** Colunas do perfil do lead que a tela grava uma por vez (`salvarRespostaPerfil`). */
export type CampoPerfil =
  | "qualif_prazo_instalacao"
  | "qualif_e_decisor"
  | "qualif_participantes_decisao"
  | "qualif_forma_pagamento"
  | "qualif_orcamento_outra_empresa"
  | "qualif_observacoes";

/** Texto aparado; vazio vira null. Limites iguais aos do formulário antigo de qualificação. */
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => (v ? v : null));

/** Valida uma resposta do perfil: o valor aceito depende do campo (lista, sim/não ou texto: participantes até 200 e observações até 2000 caracteres). */
export const esquemaRespostaPerfil = z.discriminatedUnion("campo", [
  z.object({ campo: z.literal("qualif_prazo_instalacao"), valor: z.enum(PRAZOS_INSTALACAO_QUALIF).nullable() }),
  z.object({ campo: z.literal("qualif_forma_pagamento"), valor: z.enum(VALORES_FORMA_PAGAMENTO).nullable() }),
  z.object({ campo: z.literal("qualif_e_decisor"), valor: z.boolean().nullable() }),
  z.object({ campo: z.literal("qualif_orcamento_outra_empresa"), valor: z.boolean().nullable() }),
  z.object({ campo: z.literal("qualif_participantes_decisao"), valor: textoOpcional(200) }),
  z.object({ campo: z.literal("qualif_observacoes"), valor: textoOpcional(2000) }),
]);

/**
 * Negócio fechado (ganho ou perdido) ou arquivado: o perfil fica só para leitura. Devolve a mensagem de recusa,
 * ou `null` quando o negócio aceita edição. O arquivamento fica em `arquivado_em`, não em `status`.
 */
export function motivoPerfilSomenteLeitura(status: string, arquivadoEm: string | null): string | null {
  return status !== "aberto" || arquivadoEm ? "Negócio fechado: o perfil fica só para leitura." : null;
}

/**
 * Um toque marca a opção; tocar de novo na marcada desmarca (devolve `null`); tocar em outra troca a resposta.
 * Serve aos botões de resposta do perfil do lead (`false` é uma resposta, não ausência).
 */
export function alternarResposta<T extends string | boolean>(atual: T | null, tocado: T): T | null {
  return atual === tocado ? null : tocado;
}

/**
 * O que a tela mostra depois que uma gravação do perfil falha: o botão volta ao valor que o servidor tem agora
 * (`confirmado`, lido na hora da resposta, não no toque); o texto digitado (`mostrado`) fica no campo, com o erro à vista.
 */
export function valorAposFalha<T>(tipo: "botao" | "texto", confirmado: T, mostrado: T): T {
  return tipo === "botao" ? confirmado : mostrado;
}

/** Perguntas do perfil que o CRM faz na hora de avançar de etapa. */
export type PerguntaEtapa = "prazo" | "decisor";

/** Chance mínima (%) da etapa de destino para o CRM perguntar o que falta do perfil (decisão de 04/12/2026). */
const CHANCE_MINIMA_PERGUNTA = 40;

/**
 * Perguntas que faltam ao avançar para uma etapa: só quando o destino vem depois da origem, não fecha o negócio
 * e tem chance de 40% ou mais; devolve as ainda sem resposta (prazo, depois decisor). O "não" do decisor é resposta.
 */
export function perguntasAoAvancar(
  origem: { ordem: number },
  destino: { ordem: number; chance: number | null; fechaComo?: "ganho" | "perdido" | null },
  negocio: { prazo: string | null; eDecisor: boolean | null },
): PerguntaEtapa[] {
  if (destino.ordem <= origem.ordem || destino.fechaComo) return [];
  if (destino.chance === null || destino.chance < CHANCE_MINIMA_PERGUNTA) return [];
  const faltam: PerguntaEtapa[] = [];
  if (negocio.prazo === null) faltam.push("prazo");
  if (negocio.eDecisor === null) faltam.push("decisor");
  return faltam;
}
