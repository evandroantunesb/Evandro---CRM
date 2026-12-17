"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { COR_TIPO_TAREFA, ICONE_TIPO_TAREFA } from "@/components/tipo-tarefa";
import { DIAS_SEMANA_CURTOS, dataPorExtenso, type IntervaloCalendario, type VisaoCalendario } from "@/lib/calendario-tarefas";
import { ROTULO_TIPO_TAREFA, type TipoTarefa } from "@/lib/tipos";
import { ListaAgenda } from "./agenda";

export type TarefaCalendario = {
  id: string;
  titulo: string;
  tipo: TipoTarefa;
  /** Dia e hora de início em Brasília ("2026-12-16", "14:30") e hora do fim pela duração. */
  dia: string;
  hora: string;
  horaFim: string;
  concluida: boolean;
  atrasada: boolean;
  cliente: string | null;
  responsavel: string | null;
};

const ROTULO_VISAO: Record<VisaoCalendario, string> = { mes: "Mês", semana: "Semana", agenda: "Agenda" };
/** Tarefas que cabem num dia do Mês antes do "+N mais". */
const MAX_NO_DIA = 3;

/**
 * Escala de texto do calendário (pedido do Evandro, 15/12/2026): nada abaixo de 12 px. 13 px nas tarefas e nos números
 * dos dias, 12 px só nos cabeçalhos em caixa-alta dos dias da semana, 14 px na Agenda, 18 px no título do período.
 * Ícones: 14 px dentro das tarefas, 16 px nos botões.
 */
export function Calendario({
  visao,
  visaoNaUrl,
  intervalo,
  hoje,
  tarefas,
  atrasadasAntes,
  parametros,
}: {
  visao: VisaoCalendario;
  visaoNaUrl: boolean;
  intervalo: IntervaloCalendario;
  hoje: string;
  tarefas: TarefaCalendario[];
  /** Agenda que começa hoje: as abertas de dias anteriores, num grupo "Atrasadas" no topo. */
  atrasadasAntes: TarefaCalendario[];
  /** Filtros da tela (responsável, situação), mantidos ao navegar. */
  parametros: Record<string, string>;
}) {
  const router = useRouter();
  const link = (mudancas: Record<string, string | null>) => {
    const p = new URLSearchParams(parametros);
    for (const [k, v] of Object.entries({ visao, data: intervalo.inicio, ...mudancas })) {
      if (v == null) p.delete(k);
      else p.set(k, v);
    }
    return `/tarefas?${p.toString()}`;
  };
  // A visão Mês, a padrão, na data de referência: o mês do primeiro dia "de dentro" da grade.
  const ref = visao === "mes" ? intervalo.dias[7].slice(0, 7) + "-01" : intervalo.inicio;
  const linkData = (data: string, outraVisao: VisaoCalendario = visao) => link({ visao: outraVisao, data });
  const linkTarefa = (id: string) => link({ data: ref, tarefa: id });

  // No celular a tela abre na Agenda (a grade do mês não cabe); escolher outra visão fica na URL e é respeitado.
  useEffect(() => {
    if (!visaoNaUrl && window.matchMedia("(max-width: 767px)").matches) {
      router.replace(link({ visao: "agenda", data: hoje }), { scroll: false });
    }
    // Só na primeira carga.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const porDia = new Map<string, TarefaCalendario[]>();
  for (const t of tarefas) porDia.set(t.dia, [...(porDia.get(t.dia) ?? []), t]);

  return (
    <section aria-label="Calendário de tarefas" className="overflow-hidden painel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linha px-4 py-3 md:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={linkData(hoje)} scroll={false} className={CLASSE_BOTAO_BARRA}>
            Hoje
          </Link>
          <Link href={linkData(intervalo.anterior)} scroll={false} aria-label="Período anterior" className={`${CLASSE_BOTAO_BARRA} w-10 justify-center px-0`}>
            <ChevronLeft size={16} aria-hidden />
          </Link>
          <Link href={linkData(intervalo.proximo)} scroll={false} aria-label="Próximo período" className={`${CLASSE_BOTAO_BARRA} w-10 justify-center px-0`}>
            <ChevronRight size={16} aria-hidden />
          </Link>
          <h2 className="ml-1 font-titulo text-lg font-semibold whitespace-nowrap">{intervalo.titulo}</h2>
          <IrParaData valor={intervalo.inicio <= hoje && hoje <= intervalo.fim ? hoje : ref} aoEscolher={(d) => router.push(linkData(d), { scroll: false })} />
        </div>
        <nav aria-label="Visão do calendário" className="inline-flex gap-1 rounded-full bg-superficie-2 p-1">
          {(Object.keys(ROTULO_VISAO) as VisaoCalendario[]).map((v) => (
            <Link
              key={v}
              href={link({ visao: v, data: intervalo.inicio <= hoje && hoje <= intervalo.fim ? hoje : ref })}
              scroll={false}
              aria-current={v === visao ? "page" : undefined}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200 ease-raion ${
                v === visao ? "bg-carvao font-semibold text-offwhite" : "text-texto-2 hover:text-texto"
              }`}
            >
              {ROTULO_VISAO[v]}
            </Link>
          ))}
        </nav>
      </div>

      {visao === "mes" && <GradeMes intervalo={intervalo} hoje={hoje} porDia={porDia} mesRef={ref.slice(0, 7)} linkTarefa={linkTarefa} linkDia={(d) => linkData(d, "agenda")} />}
      {visao === "semana" && <GradeSemana intervalo={intervalo} hoje={hoje} porDia={porDia} linkTarefa={linkTarefa} />}
      {visao === "agenda" && <ListaAgenda intervalo={intervalo} hoje={hoje} porDia={porDia} atrasadasAntes={atrasadasAntes} linkTarefa={linkTarefa} />}

      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-linha px-4 py-3 text-[13px] text-texto-2 md:px-5">
        <span className="inline-flex items-center gap-1.5">
          <i aria-hidden className="inline-block h-2.5 w-2.5 rounded-[3px] bg-superficie-2 shadow-[inset_3px_0_0_var(--color-erro)]" />
          Atrasada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i aria-hidden className="inline-block h-2.5 w-2.5 rounded-[3px] bg-amber-50 outline outline-dourado" />
          Hoje
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="text-zinc-400 line-through">abc</span>
          Concluída
        </span>
        <span>Toque numa tarefa para ver, reagendar ou concluir.</span>
      </div>
    </section>
  );
}

/**
 * Ir direto a uma data (ano, mês e dia de uma vez): o ícone abre o seletor de data do aparelho e o calendário vai para
 * a data escolhida, na visão atual. O campo fica invisível sob o botão; onde o navegador não abre o seletor por
 * código, o foco vai para o campo e o seletor abre pelo teclado.
 */
function IrParaData({ valor, aoEscolher }: { valor: string; aoEscolher: (data: string) => void }) {
  const campo = useRef<HTMLInputElement>(null);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="Ir para uma data"
        title="Ir para uma data"
        onClick={() => {
          const c = campo.current;
          if (!c) return;
          try {
            c.showPicker();
          } catch {
            c.focus();
          }
        }}
        className={`${CLASSE_BOTAO_BARRA} w-10 justify-center px-0`}
      >
        <CalendarDays size={16} aria-hidden />
      </button>
      <input
        ref={campo}
        type="date"
        tabIndex={-1}
        aria-hidden
        key={valor}
        defaultValue={valor}
        onChange={(e) => /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) && aoEscolher(e.target.value)}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0 w-full opacity-0"
      />
    </span>
  );
}

const CLASSE_BOTAO_BARRA =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-linha bg-superficie px-3.5 text-[13px] font-medium text-texto transition-colors duration-200 ease-raion hover:bg-superficie-2 focus-visible:ring-2 focus-visible:ring-dourado/60 focus-visible:outline-none";

function rotuloTarefa(t: TarefaCalendario) {
  return [
    `${ROTULO_TIPO_TAREFA[t.tipo]}, ${t.hora} às ${t.horaFim}: ${t.titulo}`,
    t.cliente,
    t.responsavel,
    t.atrasada ? "atrasada" : null,
    t.concluida ? "concluída" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Tarefa dentro do dia (Mês e Semana): ícone do tipo, hora e título em 13 px. O título quebra linha (até `linhas`) em
 * vez de cortar logo: a coluna do dia tem ~150 px e numa linha só caberiam ~10 letras. Entre 1024 e 1279 px a coluna
 * tem ~95 px e a hora ocupa a primeira linha: o Mês ganha uma linha a mais (17/12/2026).
 */
function ChipTarefa({ t, href, linhas }: { t: TarefaCalendario; href: string; linhas: 2 | 3 }) {
  const Icone = ICONE_TIPO_TAREFA[t.tipo];
  return (
    <Link
      href={href}
      scroll={false}
      title={rotuloTarefa(t)}
      aria-label={rotuloTarefa(t)}
      className={`flex min-w-0 items-start gap-1.5 rounded-lg px-1.5 py-1 text-[13px] leading-snug transition-colors duration-200 ease-raion focus-visible:ring-2 focus-visible:ring-dourado/60 focus-visible:outline-none ${
        t.concluida ? "bg-zinc-50 text-zinc-400 line-through" : "bg-superficie-2 text-texto hover:bg-[#ebe7dc]"
      } ${t.atrasada ? "shadow-[inset_3px_0_0_var(--color-erro)]" : ""}`}
    >
      <Icone size={14} aria-hidden className={`mt-0.5 shrink-0 ${t.concluida ? "" : COR_TIPO_TAREFA}`} />
      <span className={`min-w-0 break-words ${linhas === 2 ? "line-clamp-3 xl:line-clamp-2" : "line-clamp-3"}`}>
        <b className="font-semibold tabular-nums">{t.hora}</b> {t.titulo}
      </span>
    </Link>
  );
}

function CabecalhoDias() {
  return (
    <div aria-hidden className="grid grid-cols-7 border-b border-linha">
      {DIAS_SEMANA_CURTOS.map((d) => (
        <div key={d} className="px-2 py-2 text-xs font-semibold tracking-wider text-texto-2 uppercase md:px-2.5">
          {d}
        </div>
      ))}
    </div>
  );
}

function GradeMes({
  intervalo,
  hoje,
  porDia,
  mesRef,
  linkTarefa,
  linkDia,
}: {
  intervalo: IntervaloCalendario;
  hoje: string;
  porDia: Map<string, TarefaCalendario[]>;
  mesRef: string;
  linkTarefa: (id: string) => string;
  linkDia: (dia: string) => string;
}) {
  return (
    <div>
      <CabecalhoDias />
      <div className="grid grid-cols-7">
        {intervalo.dias.map((dia, i) => {
          const ts = porDia.get(dia) ?? [];
          const fora = dia.slice(0, 7) !== mesRef;
          const ehHoje = dia === hoje;
          const resto = ts.length - MAX_NO_DIA;
          return (
            <div
              key={dia}
              className={`flex min-h-[76px] min-w-0 flex-col gap-1 border-b border-[#efece5] p-1 lg:min-h-[116px] lg:p-1.5 ${(i + 1) % 7 ? "border-r" : ""} ${ehHoje ? "bg-amber-50" : ""}`}
            >
              <Link
                href={linkDia(dia)}
                scroll={false}
                aria-label={`${dataPorExtenso(dia)}: ${ts.length === 0 ? "nenhuma tarefa" : ts.length === 1 ? "1 tarefa" : `${ts.length} tarefas`}. Abrir na Agenda.`}
                className={`grid h-7 w-7 place-items-center self-end rounded-full text-[13px] tabular-nums transition-colors hover:bg-superficie-2 ${
                  ehHoje ? "bg-dourado font-bold text-carvao hover:bg-dourado" : fora ? "font-medium text-zinc-300" : "font-medium text-texto-2"
                }`}
              >
                {Number(dia.slice(8))}
              </Link>
              {/* Abaixo de 1024 px (celular e tablet com menu) a coluna é estreita: só os ícones, e o dia todo abre na Agenda. */}
              {ts.length > 0 && (
                <Link href={linkDia(dia)} scroll={false} tabIndex={-1} aria-hidden className="flex flex-wrap items-center justify-center gap-0.5 lg:hidden">
                  {ts.slice(0, MAX_NO_DIA).map((t) => {
                    const Icone = ICONE_TIPO_TAREFA[t.tipo];
                    return (
                      <Icone
                        key={t.id}
                        size={14}
                        className={t.concluida ? "text-zinc-300" : t.atrasada ? "text-erro" : COR_TIPO_TAREFA}
                      />
                    );
                  })}
                  {resto > 0 && <span className="text-xs font-semibold text-dourado-texto">+{resto}</span>}
                </Link>
              )}
              <div className="hidden min-w-0 flex-col gap-1 lg:flex">
                {ts.slice(0, MAX_NO_DIA).map((t) => (
                  <ChipTarefa key={t.id} t={t} href={linkTarefa(t.id)} linhas={2} />
                ))}
                {resto > 0 && (
                  <Link href={linkDia(dia)} scroll={false} className="px-1.5 text-[13px] font-semibold text-dourado-texto hover:underline">
                    +{resto} {resto === 1 ? "tarefa" : "tarefas"}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GradeSemana({
  intervalo,
  hoje,
  porDia,
  linkTarefa,
}: {
  intervalo: IntervaloCalendario;
  hoje: string;
  porDia: Map<string, TarefaCalendario[]>;
  linkTarefa: (id: string) => string;
}) {
  return (
    <div className="grid lg:grid-cols-7">
      {intervalo.dias.map((dia, i) => {
        const ts = porDia.get(dia) ?? [];
        const ehHoje = dia === hoje;
        return (
          <div
            key={dia}
            className={`flex min-w-0 flex-col gap-1 border-b border-[#efece5] p-2 lg:min-h-[320px] lg:border-b-0 lg:p-1.5 ${i < 6 ? "lg:border-r" : ""} ${ehHoje ? "bg-amber-50" : ""}`}
          >
            <h3 className={`px-1 pb-1 text-xs font-semibold tracking-wider uppercase ${ehHoje ? "text-texto" : "text-texto-2"}`}>
              {DIAS_SEMANA_CURTOS[i]} {Number(dia.slice(8))}
              {ehHoje && <span className="ml-1.5 normal-case tracking-normal text-dourado-texto">hoje</span>}
            </h3>
            {ts.length ? (
              ts.map((t) => <ChipTarefa key={t.id} t={t} href={linkTarefa(t.id)} linhas={3} />)
            ) : (
              <p className="px-1 text-[13px] text-zinc-400">Livre</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
