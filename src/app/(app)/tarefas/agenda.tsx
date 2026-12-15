import Link from "next/link";
import { ICONE_TIPO_TAREFA, corDoTipo } from "@/components/tipo-tarefa";
import { DIAS_SEMANA_CURTOS, type IntervaloCalendario } from "@/lib/calendario-tarefas";
import { ROTULO_TIPO_TAREFA } from "@/lib/tipos";
import type { TarefaCalendario } from "./calendario";

/** Visão Agenda: lista por dia (padrão no celular), com as atrasadas de antes num grupo no topo. Texto em 14 e 13 px. */
export function ListaAgenda({
  intervalo,
  hoje,
  porDia,
  atrasadasAntes,
  linkTarefa,
}: {
  intervalo: IntervaloCalendario;
  hoje: string;
  porDia: Map<string, TarefaCalendario[]>;
  atrasadasAntes: TarefaCalendario[];
  linkTarefa: (id: string) => string;
}) {
  const grupos: { chave: string; titulo: string; destaque: boolean; tarefas: TarefaCalendario[]; comDia?: boolean }[] = [];
  if (atrasadasAntes.length) grupos.push({ chave: "atrasadas", titulo: "Atrasadas", destaque: true, tarefas: atrasadasAntes, comDia: true });
  for (const dia of intervalo.dias) {
    const ts = porDia.get(dia);
    if (!ts?.length) continue;
    const [, m, d] = dia.split("-");
    const semana = DIAS_SEMANA_CURTOS[new Date(`${dia}T12:00:00Z`).getUTCDay()];
    grupos.push({ chave: dia, titulo: `${dia === hoje ? "Hoje, " : ""}${semana} ${d}/${m}`, destaque: dia === hoje, tarefas: ts });
  }
  if (!grupos.length) return <p className="px-5 py-10 text-center text-sm text-texto-2">Nenhuma tarefa neste período.</p>;
  return (
    <div className="px-4 pb-4 md:px-5">
      {grupos.map((g) => (
        <section key={g.chave}>
          <h3 className={`mt-4 mb-1 font-titulo text-sm font-semibold ${g.chave === "atrasadas" ? "text-erro" : g.destaque ? "text-texto" : "text-texto-2"}`}>
            {g.titulo}
          </h3>
          <ul>
            {g.tarefas.map((t) => {
              const Icone = ICONE_TIPO_TAREFA[t.tipo];
              return (
                <li key={t.id} className="border-t border-[#efece5]">
                  <Link
                    href={linkTarefa(t.id)}
                    scroll={false}
                    className="flex min-h-14 items-center gap-3 py-2.5 text-sm transition-colors hover:bg-superficie-2/60 focus-visible:ring-2 focus-visible:ring-dourado/60 focus-visible:outline-none"
                  >
                    <span className="w-12 shrink-0 font-semibold tabular-nums">{g.comDia ? `${t.dia.slice(8)}/${t.dia.slice(5, 7)}` : t.hora}</span>
                    <span
                      aria-hidden
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] ${t.tipo === "whatsapp" ? "bg-[#e8f4ee]" : "bg-amber-50"}`}
                    >
                      <Icone size={16} className={corDoTipo(t.tipo)} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`line-clamp-2 break-words ${t.concluida ? "text-zinc-400 line-through" : t.atrasada ? "text-erro" : "text-texto"}`}>
                        {t.titulo}
                      </span>
                      <span className="block truncate text-[13px] text-texto-2">
                        {[ROTULO_TIPO_TAREFA[t.tipo], `${t.hora} às ${t.horaFim}`, t.cliente, t.responsavel, t.atrasada ? "atrasada" : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
