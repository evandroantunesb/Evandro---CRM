// Funções puras de formatação (datas, moeda, prazos). Sem "server-only": usadas
// tanto em Server Components quanto em componentes de cliente (ex.: calculadora.tsx).

export function formatarMoeda(valor: number | null | undefined) {
  if (valor == null) return "";
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/**
 * Lê um número digitado no padrão brasileiro: ponto só como separador de milhar (em grupos de 3)
 * e vírgula como decimal — "1200", "1.200", "1.200,50", "1200,50", "0,95", "12.345,6".
 * Vazio vira null. Malformado ou ambíguo ("1.2", "1200.50", "1.20", "1,2,3", "R$ 10") vira NaN,
 * para a validação recusar em vez de gravar outro valor (antes, "1.200" virava 1,2).
 * Inverso exato de `formatarNumeroBr`. Fonte única para servidor e cliente.
 */
export function lerNumeroBr(texto: string | null | undefined): number | null {
  const v = (texto ?? "").trim();
  if (!v) return null;
  if (!/^-?(\d+|\d{1,3}(\.\d{3})+)(,\d+)?$/.test(v)) return Number.NaN;
  return Number(v.replace(/\./g, "").replace(",", "."));
}

/** Mensagem de validação para número fora do padrão de `lerNumeroBr`. */
export const MENSAGEM_NUMERO_BR = "Número inválido: use ponto só para milhar e vírgula para decimais (ex.: 1.234,56).";

/**
 * Número gravado → texto para um campo editável, que `lerNumeroBr` lê de volta sem mudar o valor
 * ("1.200", "1.200,5", "0,9512"). As casas cobrem as colunas do banco (até 4 decimais).
 */
export function formatarNumeroBr(valor: number) {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 6 });
}

/** Máscara de telefone brasileiro (fixo ou celular) a partir do que o usuário digita. */
export function formatarTelefoneBr(valor: string) {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Máscara de CEP ("00000-000") a partir do que o usuário digita. */
export function formatarCep(valor: string) {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  return d.length <= 5 ? d : `${d.slice(0, 5)}-${d.slice(5)}`;
}

/**
 * Valor em reais enquanto se digita: separa o milhar e aceita vírgula com até 2 casas ("24000" → "24.000",
 * "24000,5" → "24.000,5"). Ponto digitado é ignorado (o milhar é posto aqui). Sempre legível por `lerNumeroBr`.
 * Substitui a máscara que contava da direita (centavos), em que 24000 virava 240,00 (30/11/2026).
 */
export function digitarMoedaBr(texto: string) {
  const limpo = texto.replace(/[^\d,]/g, "");
  const virgula = limpo.indexOf(",");
  // Até 13 dígitos inteiros: acima disso o número perderia precisão (o banco aceita menos de 1e10).
  const inteiro = (virgula < 0 ? limpo : limpo.slice(0, virgula)).replace(/^0+(?=\d)/, "").slice(0, 13);
  if (virgula < 0) return inteiro ? Number(inteiro).toLocaleString("pt-BR") : "";
  const decimais = limpo.slice(virgula + 1).replace(/,/g, "").slice(0, 2);
  return `${inteiro ? Number(inteiro).toLocaleString("pt-BR") : "0"},${decimais}`;
}

/** Ao sair do campo: completa os centavos ("24.000" → "24.000,00", "24.000,5" → "24.000,50"). Vazio fica vazio. */
export function completarMoedaBr(texto: string) {
  const v = digitarMoedaBr(texto);
  if (!v) return "";
  const [inteiro, decimais = ""] = v.split(",");
  return `${inteiro},${decimais.padEnd(2, "0")}`;
}

export function formatarDataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

/** Saudação pela hora de Brasília: "Bom dia", "Boa tarde" ou "Boa noite". */
export function saudacao(agora = new Date()) {
  const hora = Number(agora.toLocaleString("pt-BR", { hour: "2-digit", hour12: false, timeZone: "America/Sao_Paulo" }));
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

/** Hoje no fuso de Brasília, no formato do campo de data ("2026-10-14"). */
export function hojeEmSaoPaulo(agora = Date.now()) {
  return new Date(agora).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** Data sem hora do banco ("2026-10-01") para "01/10", sem passar por fuso horário. */
export function formatarDiaMes(data: string) {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}

/** Data sem hora do banco ("2026-10-01") para "01/10/2026", sem passar por fuso horário. */
export function formatarDataIso(data: string) {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Mês do banco ("2026-11-01") para "nov/2026", sem passar por fuso horário. */
export function formatarMesAno(data: string) {
  const [ano, mes] = data.split("-");
  return `${MESES_CURTOS[Number(mes) - 1]}/${ano}`;
}

/** Data e hora curtas para prazos: "hoje 14:00", "amanhã 09:30", "12/10 16:00". */
export function formatarPrazo(iso: string, agora = Date.now()) {
  const fuso = "America/Sao_Paulo";
  const dia = (t: number | string) => new Date(t).toLocaleDateString("pt-BR", { timeZone: fuso });
  const hora = new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: fuso });
  if (dia(iso) === dia(agora)) return `hoje ${hora}`;
  if (dia(iso) === dia(agora + 86400000)) return `amanhã ${hora}`;
  if (dia(iso) === dia(agora - 86400000)) return `ontem ${hora}`;
  const curta = new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: fuso });
  return `${curta} ${hora}`;
}

/** Situação de um prazo em relação a hoje (fuso de Brasília). */
export function situacaoPrazo(iso: string, agora = Date.now()): "atrasada" | "hoje" | "futura" {
  if (new Date(iso).getTime() < agora) return "atrasada";
  const dia = (t: number | string) => new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return dia(iso) === dia(agora) ? "hoje" : "futura";
}

/** "2026-10-12T14:00" (campo datetime-local, horário de Brasília) para ISO. */
export function prazoParaIso(local: string) {
  return new Date(`${local}:00-03:00`).toISOString();
}

/** "há 3 dias", usado no card do Kanban. */
export function tempoDesde(iso: string, agora = Date.now()) {
  const min = Math.floor((agora - new Date(iso).getTime()) / 60000);
  if (min < 60) return `há ${Math.max(min, 1)} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return `há ${d} ${d === 1 ? "dia" : "dias"}`;
}

/** Início do dia atual (00:00, fuso de Brasília), como timestamp. */
export function inicioDoDia(agora = Date.now()) {
  const dia = new Date(agora).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  return new Date(`${dia}T00:00:00-03:00`).getTime();
}

/** Início da semana atual (segunda-feira 00:00, fuso de Brasília), como timestamp. */
export function inicioDaSemana(agora = Date.now()) {
  const [ano, mes, dia] = new Date(agora)
    .toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
    .split("-")
    .map(Number);
  const base = new Date(Date.UTC(ano, mes - 1, dia));
  base.setUTCDate(base.getUTCDate() - ((base.getUTCDay() + 6) % 7));
  const y = base.getUTCFullYear();
  const m = String(base.getUTCMonth() + 1).padStart(2, "0");
  const d = String(base.getUTCDate()).padStart(2, "0");
  return new Date(`${y}-${m}-${d}T00:00:00-03:00`).getTime();
}

/** Fim da semana atual (domingo 23:59:59, fuso de Brasília), como timestamp. */
export function fimDaSemana(agora = Date.now()) {
  const [ano, mes, dia] = new Date(agora)
    .toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
    .split("-")
    .map(Number);
  const base = new Date(Date.UTC(ano, mes - 1, dia));
  base.setUTCDate(base.getUTCDate() + ((7 - base.getUTCDay()) % 7));
  const y = base.getUTCFullYear();
  const m = String(base.getUTCMonth() + 1).padStart(2, "0");
  const d = String(base.getUTCDate()).padStart(2, "0");
  return new Date(`${y}-${m}-${d}T23:59:59-03:00`).getTime();
}
