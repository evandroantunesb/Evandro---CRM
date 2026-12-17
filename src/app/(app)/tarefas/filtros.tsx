"use client";

import { ChevronDown, Eye } from "lucide-react";
import { useRouter } from "next/navigation";
import { CLASSE_VIDRO_CABECALHO } from "@/components/cabecalho-pagina";
import { CLASSE_ITEM_MENU, MenuSuspenso, RotuloMenuSuspenso } from "@/components/menu-suspenso";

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
    // Desmarcar as duas não faz sentido: volta para as duas, o padrão.
    const nova: SituacaoVista = a && !c ? "abertas" : c && !a ? "concluidas" : "todas";
    ir({ ver: nova === "todas" ? null : nova });
  };

  return (
    <>
      {/* Menu numa camada por cima de tudo: dentro da faixa, que corta o que passa da borda, ele ficava escondido.
          Abre a partir da esquerda do botão: no celular o botão fica à esquerda e o menu sairia da tela. */}
      <MenuSuspenso
        alinhamento="esquerda"
        trigger={({ aberto, alternar }) => (
          <button type="button" aria-expanded={aberto} aria-haspopup="menu" onClick={alternar} className={CLASSE_VIDRO_CABECALHO}>
            <Eye size={16} aria-hidden />
            Exibir
            <ChevronDown size={16} aria-hidden className="text-offwhite/80" />
          </button>
        )}
      >
        <RotuloMenuSuspenso>Situação</RotuloMenuSuspenso>
        <label className={`${CLASSE_ITEM_MENU} cursor-pointer gap-2.5`}>
          <input type="checkbox" checked={abertas} onChange={(e) => escolher(e.target.checked, concluidas)} className="h-4 w-4 accent-carvao" />
          Abertas
        </label>
        <label className={`${CLASSE_ITEM_MENU} cursor-pointer gap-2.5`}>
          <input type="checkbox" checked={concluidas} onChange={(e) => escolher(abertas, e.target.checked)} className="h-4 w-4 accent-carvao" />
          Concluídas
        </label>
      </MenuSuspenso>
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
