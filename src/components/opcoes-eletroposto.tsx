"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Campo } from "@/components/ui";
import { ESCOPO_ELETROPOSTO, MAX_OPCOES_ELETROPOSTO, POTENCIA_PADRAO_KW, PRECO_SUGERIDO_80KW } from "@/lib/eletroposto";
import { formatarMoeda, lerNumeroBr } from "@/lib/formatacao";

export type LinhaOpcao = { potencia: string; preco: string };

/** Primeira opção de um negócio novo: o carregador de 80 kW com o preço sugerido. */
export const OPCAO_INICIAL: LinhaOpcao = {
  potencia: String(POTENCIA_PADRAO_KW),
  preco: PRECO_SUGERIDO_80KW.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
};

/**
 * "Carregadores na proposta" (prévia aprovada pelo Evandro em 30/11/2026): de uma a três potências, cada uma com o
 * preço à vista, enviadas nos campos `potencia` e `preco` (mesma ordem). Cada potência é uma alternativa; os preços
 * não se somam. A validação final é no servidor (`opcoesDoFormulario`).
 */
export function OpcoesEletroposto({ inicial, aoMudar }: { inicial: LinhaOpcao[]; aoMudar?: (linhas: LinhaOpcao[]) => void }) {
  const [linhas, setLinhas] = useState<LinhaOpcao[]>(inicial.length ? inicial : [OPCAO_INICIAL]);

  function mudar(novas: LinhaOpcao[]) {
    setLinhas(novas);
    aoMudar?.(novas);
  }

  const resumo = linhas
    .filter((l) => l.potencia.trim())
    .map((l) => {
      const preco = lerNumeroBr(l.preco);
      return `${l.potencia.trim()} kW · ${preco && preco > 0 ? formatarMoeda(preco) : "preço a informar"}`;
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-texto-2">
        Chave na mão: {ESCOPO_ELETROPOSTO.map((t) => t.charAt(0).toLowerCase() + t.slice(1)).join("; ")}. Cada potência é uma alternativa; os preços não
        se somam.
      </p>
      {linhas.map((l, i) => (
        <div key={i} className="flex flex-wrap items-end gap-3 rounded-xl border border-linha p-3">
          <span className="font-titulo w-full text-sm font-semibold text-texto sm:w-20 sm:pb-3">Opção {i + 1}</span>
          <div className="w-full sm:w-44">
            <Campo
              rotulo="Potência (kW)"
              name="potencia"
              inputMode="numeric"
              placeholder="Ex.: 60"
              value={l.potencia}
              onChange={(e) => mudar(linhas.map((x, k) => (k === i ? { ...x, potencia: e.target.value.replace(/\D/g, "").slice(0, 3) } : x)))}
            />
          </div>
          <div className="w-full sm:w-52">
            <Campo
              rotulo="Preço à vista (R$)"
              name="preco"
              inputMode="decimal"
              placeholder="0,00"
              value={l.preco}
              onChange={(e) => mudar(linhas.map((x, k) => (k === i ? { ...x, preco: e.target.value } : x)))}
            />
          </div>
          {linhas.length > 1 && (
            <button
              type="button"
              aria-label={`Remover a opção ${i + 1}`}
              onClick={() => mudar(linhas.filter((_, k) => k !== i))}
              className="grid min-h-11 min-w-11 place-items-center rounded-lg border border-linha text-texto-2 transition-colors hover:border-texto-2 sm:ml-auto"
            >
              <Trash2 size={18} aria-hidden />
            </button>
          )}
        </div>
      ))}
      {linhas.length < MAX_OPCOES_ELETROPOSTO && (
        <button
          type="button"
          onClick={() => mudar([...linhas, { potencia: "", preco: "" }])}
          className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg border border-dashed border-dourado px-4 text-sm font-semibold text-dourado-texto transition-colors hover:bg-dourado/10"
        >
          <Plus size={16} aria-hidden /> Adicionar outra potência
        </button>
      )}
      <p className="text-sm text-texto-2" aria-live="polite">
        {resumo.length
          ? `${resumo.length} ${resumo.length > 1 ? "opções" : "opção"} na proposta: ${resumo.join(" e ")}.`
          : "Nenhuma potência informada."}
        {linhas.length >= MAX_OPCOES_ELETROPOSTO ? ` Até ${MAX_OPCOES_ELETROPOSTO} opções.` : ""}
      </p>
    </div>
  );
}
