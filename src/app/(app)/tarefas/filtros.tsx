"use client";

import { ChevronDown, Eye } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { CLASSE_VIDRO_CABECALHO } from "@/components/cabecalho-pagina";

export type SituacaoVista = "abertas" | "concluidas" | "todas";

/**
 * Filtros da faixa da tela Tarefas: "Exibir" (abertas e/ou concluídas) e, para admin e gestor, de quem são as tarefas.
 * Cada escolha já vale (sem botão "Ver"): vira parâmetro da URL e a página recarrega os dados.
 */
export function FiltrosTarefas({
  parametros,
  situacao,
  pessoas,
  responsavel,
}: {
  parametros: Record<string, string>;
  situacao: SituacaoVista;
  /** Vazio para quem só vê as próprias tarefas. */
  pessoas: { id: string; nome: string }[];
  responsavel: string;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const idMenu = useId();

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  const ir = (mudancas: Record<string, string | null>) => {
    const p = new URLSearchParams(parametros);
    p.delete("tarefa");
    for (const [k, v] of Object.entries(mudancas)) {
      if (v == null) p.delete(k);
      else p.set(k, v);
    }
    router.push(`/tarefas?${p.toString()}`, { scroll: false });
  };

  const abertas = situacao !== "concluidas";
  const concluidas = situacao !== "abertas";
  const escolher = (a: boolean, c: boolean) => {
    // Desmarcar as duas não faz sentido: volta para as abertas, o padrão.
    const nova: SituacaoVista = a && c ? "todas" : c ? "concluidas" : "abertas";
    ir({ ver: nova === "abertas" ? null : nova });
  };

  return (
    <>
      <div ref={caixa} className="relative">
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={idMenu}
          onClick={() => setAberto((v) => !v)}
          className={CLASSE_VIDRO_CABECALHO}
        >
          <Eye size={16} aria-hidden />
          Exibir
          <ChevronDown size={16} aria-hidden className="text-offwhite/80" />
        </button>
        {aberto && (
          <div
            id={idMenu}
            className="absolute top-full right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl bg-superficie text-texto shadow-[0_12px_32px_-8px_rgb(15_15_16/30%)]"
          >
            <p className="bg-superficie-2 px-3.5 py-2 text-xs font-semibold tracking-wider text-texto-2 uppercase">Situação</p>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-3.5 text-sm">
              <input type="checkbox" checked={abertas} onChange={(e) => escolher(e.target.checked, concluidas)} className="h-4 w-4 accent-carvao" />
              Abertas
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-3.5 text-sm">
              <input type="checkbox" checked={concluidas} onChange={(e) => escolher(abertas, e.target.checked)} className="h-4 w-4 accent-carvao" />
              Concluídas
            </label>
          </div>
        )}
      </div>
      {pessoas.length > 0 && (
        <label className="relative">
          <span className="sr-only">De quem</span>
          <select
            value={responsavel}
            onChange={(e) => ir({ responsavel: e.target.value })}
            className={`${CLASSE_VIDRO_CABECALHO} appearance-none pr-10 [&>option]:text-carvao`}
          >
            {pessoas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-offwhite/80" aria-hidden />
        </label>
      )}
    </>
  );
}
