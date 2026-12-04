"use client";

import { FOCO } from "@/components/ui";
import { alternarResposta } from "@/lib/qualificacao";

/**
 * Pergunta de um toque: botões lado a lado, o marcado anuncia `aria-pressed` e tocar nele de novo limpa a resposta
 * (`aoMudar(null)`). Alvos de 44 px. O `id` fica no `fieldset`, para o aviso da tela poder apontar para a pergunta.
 */
export function BotoesResposta<T extends string | boolean>({
  legenda,
  id,
  opcoes,
  valor,
  aoMudar,
  desabilitado = false,
}: {
  legenda: string;
  id?: string;
  opcoes: readonly { valor: T; rotulo: string }[];
  valor: T | null;
  aoMudar: (valor: T | null) => void;
  desabilitado?: boolean;
}) {
  return (
    <fieldset id={id} className="m-0 flex min-w-0 scroll-mt-24 flex-col gap-2 border-0 p-0" disabled={desabilitado}>
      <legend className="mb-2 p-0 text-[15px] font-semibold text-texto">{legenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <button
            key={String(o.valor)}
            type="button"
            aria-pressed={valor === o.valor}
            onClick={() => aoMudar(alternarResposta(valor, o.valor))}
            className={`min-h-11 rounded-full border border-linha bg-superficie px-4 text-sm font-medium text-texto transition-[background-color,border-color,transform] duration-200 ease-raion hover:border-texto-2 active:scale-[0.97] disabled:opacity-60 disabled:active:scale-100 aria-pressed:border-dourado aria-pressed:bg-acao aria-pressed:font-semibold aria-pressed:text-sobre-acao ${FOCO}`}
          >
            {o.rotulo}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
