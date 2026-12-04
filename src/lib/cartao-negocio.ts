import { chanceAjustada } from "@/lib/forecast";
import type { Temperatura } from "@/lib/temperatura";

/** O que a linha de próximo passo precisa do cartão. */
type DadosProximoPasso = { tarefaTitulo: string | null; tarefaVenceEm: string | null; diasSemAtividade: number | null };

const FUSO = "America/Sao_Paulo";
const DIA_MS = 86_400_000;

/** Dia civil em São Paulo ("2026-12-04"), para comparar datas sem depender da hora. */
function diaEmSaoPaulo(t: number | Date) {
  return new Date(t).toLocaleDateString("en-CA", { timeZone: FUSO });
}

function diasEntre(de: string, ate: string) {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / DIA_MS);
}

/** "10h" na hora cheia, "10h30" nas demais (horário de Brasília). */
function horaCurta(iso: string) {
  const partes = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: FUSO })
    .formatToParts(new Date(iso));
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "00";
  const hora = String(Number(valor("hour")));
  const minuto = valor("minute");
  return minuto === "00" ? `${hora}h` : `${hora}h${minuto}`;
}

/** "hoje", "amanhã", "ontem", o dia da semana nos próximos 6 dias ("sex") ou "12/10". */
function diaRelativo(iso: string, agora: Date) {
  const dia = diaEmSaoPaulo(new Date(iso));
  const diferenca = diasEntre(diaEmSaoPaulo(agora), dia);
  if (diferenca === 0) return "hoje";
  if (diferenca === 1) return "amanhã";
  if (diferenca === -1) return "ontem";
  if (diferenca > 1 && diferenca < 7) {
    return new Date(iso).toLocaleDateString("pt-BR", { weekday: "short", timeZone: FUSO }).replace(".", "");
  }
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: FUSO });
}

/**
 * Linha de baixo do cartão: a próxima tarefa ("Ligar amanhã, 10h") ou, sem tarefa e com o negócio parado, o aviso
 * "Sem atividade há 9 dias · sem próximo passo". Sem tarefa e não parado, nada.
 */
export function linhaProximoPasso(
  card: DadosProximoPasso,
  agora: Date,
): { tipo: "tarefa"; texto: string } | { tipo: "parado"; texto: string } | null {
  if (card.tarefaVenceEm) {
    const prazo = `${diaRelativo(card.tarefaVenceEm, agora)}, ${horaCurta(card.tarefaVenceEm)}`;
    return { tipo: "tarefa", texto: card.tarefaTitulo ? `${card.tarefaTitulo} ${prazo}` : prazo };
  }
  if (card.diasSemAtividade != null) {
    const dias = card.diasSemAtividade === 1 ? "1 dia" : `${card.diasSemAtividade} dias`;
    return { tipo: "parado", texto: `Sem atividade há ${dias} · sem próximo passo` };
  }
  return null;
}

/**
 * "70% · previsto 20/12", "60% · previsto 10/01 (estimada)", só um dos dois, ou `null` sem nenhum. O ano aparece quando
 * não é o atual ("previsto 10/01/2027"). Data anterior a hoje não afirma o futuro: "previsto 10/10 (vencida)", o mesmo
 * termo do Forecast ("com a data prevista vencida"); a data estimada vencida fica "(estimada, vencida)".
 */
export function textoChancePrevisto(
  chance: number | null,
  previsto: { data: string; estimada: boolean } | null,
  agora: Date = new Date(),
) {
  const partes: string[] = [];
  if (chance != null) partes.push(`${chance}%`);
  if (previsto) {
    const [ano, mes, dia] = previsto.data.split("-");
    const hoje = diaEmSaoPaulo(agora);
    const data = ano === hoje.slice(0, 4) ? `${dia}/${mes}` : `${dia}/${mes}/${ano}`;
    const marcas = [...(previsto.estimada ? ["estimada"] : []), ...(previsto.data < hoje ? ["vencida"] : [])];
    partes.push(`previsto ${data}${marcas.length > 0 ? ` (${marcas.join(", ")})` : ""}`);
  }
  return partes.length > 0 ? partes.join(" · ") : null;
}

/**
 * Chance, data prevista e dias sem atividade do cartão. A chance é a da etapa ajustada pela temperatura (a conta do
 * Forecast), só para negócio aberto (`aberto`); etapa sem chance, ou negócio ganho, perdido ou arquivado, fica sem
 * número. Negócio fora do mapa de previsões fica sem data, e fora do mapa de
 * última atividade (só os parados entram) fica sem dias.
 */
export function dadosDoCartao(
  id: string,
  entrada: {
    aberto: boolean;
    chanceBase: number | null;
    temperatura: Temperatura | null;
    previsoes: Map<string, { data: string; estimada: boolean }>;
    ultimaAtividade: Map<string, string>;
    agora: number;
  },
): { chance: number | null; previsto: { data: string; estimada: boolean } | null; diasSemAtividade: number | null } {
  const atividadeEm = entrada.ultimaAtividade.get(id);
  return {
    chance: !entrada.aberto || entrada.chanceBase == null ? null : chanceAjustada(entrada.chanceBase, entrada.temperatura),
    previsto: entrada.previsoes.get(id) ?? null,
    diasSemAtividade: atividadeEm
      ? Math.max(1, Math.floor((entrada.agora - new Date(atividadeEm).getTime()) / DIA_MS))
      : null,
  };
}
