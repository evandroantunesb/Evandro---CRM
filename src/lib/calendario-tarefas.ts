// Calendário da tela Tarefas: datas das visões Mês, Semana e Agenda. Funções puras, no fuso de Brasília
// (sem horário de verão: -03:00 fixo, como `prazoParaIso`). Datas trafegam como "AAAA-MM-DD".

export const VISOES_CALENDARIO = ["mes", "semana", "agenda"] as const;
export type VisaoCalendario = (typeof VISOES_CALENDARIO)[number];

/** Dias que a visão Agenda mostra de uma vez. */
export const DIAS_AGENDA = 14;

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
export const DIAS_SEMANA_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIAS_SEMANA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

const FUSO = "America/Sao_Paulo";

function utc(data: string) {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function texto(dt: Date) {
  return dt.toISOString().slice(0, 10);
}

export function dataValida(valor: unknown): valor is string {
  return typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor) && texto(utc(valor)) === valor;
}

export function somarDias(data: string, dias: number) {
  const dt = utc(data);
  dt.setUTCDate(dt.getUTCDate() + dias);
  return texto(dt);
}

/** 0 = domingo. */
export function diaDaSemana(data: string) {
  return utc(data).getUTCDay();
}

/** Dia ("AAAA-MM-DD") de um instante, no fuso de Brasília. */
export function diaEmSaoPaulo(iso: string | number) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: FUSO });
}

/** Hora ("14:30") de um instante, no fuso de Brasília. */
export function horaEmSaoPaulo(iso: string | number) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO });
}

/** "14:30" + 30 min = "15:00" (passa da meia-noite dando a volta). */
export function horaMais(hora: string, minutos: number) {
  const [h, m] = hora.split(":").map(Number);
  const total = (h * 60 + m + minutos) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** "Quarta-feira, 16 de dezembro de 2026". */
export function dataPorExtenso(data: string) {
  const [a, m, d] = data.split("-").map(Number);
  return `${DIAS_SEMANA[diaDaSemana(data)]}, ${d} de ${MESES[m - 1]} de ${a}`;
}

function diaMes(data: string, comMes: boolean) {
  const [, m, d] = data.split("-").map(Number);
  return comMes ? `${d} de ${MESES[m - 1]}` : String(d);
}

/** "13 a 19 de dezembro"; atravessando o mês, "29 de novembro a 5 de dezembro". */
function periodo(inicio: string, fim: string) {
  const mesmoMes = inicio.slice(0, 7) === fim.slice(0, 7);
  return `${diaMes(inicio, !mesmoMes)} a ${diaMes(fim, true)}`;
}

export type IntervaloCalendario = {
  /** Primeiro e último dia mostrados (inclusive). */
  inicio: string;
  fim: string;
  /** Dias da grade (Mês: semanas inteiras, de domingo a sábado; Semana: 7 dias; Agenda: os dias do período). */
  dias: string[];
  titulo: string;
  anterior: string;
  proximo: string;
};

/** O que cada visão mostra a partir da data de referência. */
export function intervaloDaVisao(visao: VisaoCalendario, ref: string): IntervaloCalendario {
  let inicio: string;
  let fim: string;
  let titulo: string;
  let anterior: string;
  let proximo: string;
  if (visao === "mes") {
    const primeiro = `${ref.slice(0, 7)}-01`;
    const ultimo = somarDias(texto(new Date(Date.UTC(Number(ref.slice(0, 4)), Number(ref.slice(5, 7)), 1))), -1);
    inicio = somarDias(primeiro, -diaDaSemana(primeiro));
    fim = somarDias(ultimo, 6 - diaDaSemana(ultimo));
    const mes = MESES[Number(ref.slice(5, 7)) - 1];
    titulo = `${mes[0].toUpperCase()}${mes.slice(1)} ${ref.slice(0, 4)}`;
    anterior = somarDias(primeiro, -1).slice(0, 7) + "-01";
    proximo = somarDias(ultimo, 1);
  } else if (visao === "semana") {
    inicio = somarDias(ref, -diaDaSemana(ref));
    fim = somarDias(inicio, 6);
    titulo = periodo(inicio, fim);
    anterior = somarDias(inicio, -7);
    proximo = somarDias(inicio, 7);
  } else {
    inicio = ref;
    fim = somarDias(ref, DIAS_AGENDA - 1);
    titulo = periodo(inicio, fim);
    anterior = somarDias(ref, -DIAS_AGENDA);
    proximo = somarDias(ref, DIAS_AGENDA);
  }
  const dias: string[] = [];
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) dias.push(d);
  return { inicio, fim, dias, titulo, anterior, proximo };
}

/** Limites do intervalo como instantes, para a consulta: [início do primeiro dia, início do dia seguinte ao último). */
export function limitesIso(intervalo: Pick<IntervaloCalendario, "inicio" | "fim">) {
  return {
    desde: new Date(`${intervalo.inicio}T00:00:00-03:00`).toISOString(),
    ate: new Date(`${somarDias(intervalo.fim, 1)}T00:00:00-03:00`).toISOString(),
  };
}
