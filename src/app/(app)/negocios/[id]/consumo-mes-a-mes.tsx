"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { lerNumeroBr } from "@/lib/formatacao";
import { MESES_ABREV, mediaDosMeses } from "@/lib/geracao-mensal";

/**
 * Consumo mês a mês (proposta completa, PR 4; prévia aprovada em 25/11/2026): os 12 meses da fatura, opcionais, só para
 * o gráfico "Geração e consumo mês a mês" da proposta. Campos `consumo_mes_01`…`12`; 12 ou nenhum (o servidor confere).
 */
export function ConsumoMesAMes({ inicial, aoCompletar }: { inicial: number[] | null; aoCompletar: (media: number) => void }) {
  const [valores, setValores] = useState<string[]>(() => MESES_ABREV.map((_, i) => (inicial?.[i] != null ? String(inicial[i]).replace(".", ",") : "")));
  const numeros = valores.map((v) => lerNumeroBr(v));
  const completos = numeros.every((n) => n != null && n >= 0) ? (numeros as number[]) : null;
  return (
    // Recolhido (01/12/2026): os 12 meses são opcionais e só servem ao gráfico; fechado, os campos continuam no
    // formulário e são enviados com ele.
    <details data-testid="consumo-mes-a-mes" className="group rounded-xl border border-linha bg-superficie md:col-span-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2 text-sm text-texto [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden className="size-4 shrink-0 text-texto-2 transition-transform group-open:rotate-90" />
        <span>
          <b>Consumo mês a mês</b>{" "}
          <span className="text-texto-2">
            {completos
              ? `· 12 meses preenchidos · média ${mediaDosMeses(completos).toLocaleString("pt-BR")} kWh`
              : "(opcional) · para o gráfico da proposta"}
          </span>
        </span>
      </summary>
      <div className="flex flex-col gap-3 border-t border-linha p-4">
      <p className="text-xs leading-relaxed text-texto-2">
        Copie o histórico de 12 meses da fatura para o gráfico &quot;Geração e consumo mês a mês&quot; da proposta. Com os 12
        preenchidos, o consumo médio passa a ser a média deles. Preencha os 12 ou deixe todos vazios (mês sem consumo = 0).
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {MESES_ABREV.map((mes, i) => (
          <label key={mes} className="flex flex-col gap-1 text-xs font-semibold text-texto-2">
            {mes}
            <input
              name={`consumo_mes_${String(i + 1).padStart(2, "0")}`}
              inputMode="decimal"
              value={valores[i]}
              onChange={(ev) => {
                const novos = valores.map((x, j) => (j === i ? ev.target.value : x));
                setValores(novos);
                const n = novos.map((v) => lerNumeroBr(v));
                if (n.every((x) => x != null && x >= 0)) aoCompletar(mediaDosMeses(n as number[]));
              }}
              className="min-h-11 w-full rounded-lg border border-linha bg-superficie px-2.5 text-base tabular-nums text-texto"
            />
          </label>
        ))}
      </div>
      {completos && (
        <p data-testid="consumo-mes-a-mes-media" className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg bg-superficie px-3 py-2 text-sm text-texto-2">
          <span>
            Média dos 12 meses: <b className="tabular-nums text-texto">{mediaDosMeses(completos).toLocaleString("pt-BR")} kWh</b>{" "}
            (vai para o consumo médio)
          </span>
        </p>
      )}
      </div>
    </details>
  );
}
