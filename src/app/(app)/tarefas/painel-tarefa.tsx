"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { NovaNota } from "@/app/(app)/negocios/[id]/nova-nota";
import { Botao, CLASSE_ENTRADA, Mensagem } from "@/components/ui";
import { alternarConclusao, apagarTarefa } from "@/lib/acoes/tarefas";
import { RESULTADOS_POR_TIPO_TAREFA, ROTULO_RESULTADO_TAREFA } from "@/lib/tipos";
import type { DetalheTarefa } from "./janela-tarefa";

// Partes da janela Tarefa: o painel do negócio (notas, cliente, histórico) e o rodapé (apagar, concluir, reabrir).

const ABAS = [
  { chave: "notas", rotulo: "Notas do negócio" },
  { chave: "cliente", rotulo: "Cliente" },
  { chave: "historico", rotulo: "Histórico" },
] as const;

export function PainelNegocio({ negocio }: { negocio: NonNullable<DetalheTarefa["negocio"]> }) {
  const [aba, setAba] = useState<(typeof ABAS)[number]["chave"]>("notas");
  return (
    <div className="flex min-w-0 flex-col bg-fundo">
      <div role="tablist" aria-label="Sobre o negócio" className="flex gap-1 overflow-x-auto border-b border-linha bg-superficie px-3 pt-2">
        {ABAS.map((a) => (
          <button
            key={a.chave}
            type="button"
            role="tab"
            aria-selected={aba === a.chave}
            onClick={() => setAba(a.chave)}
            className={`border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors ${
              aba === a.chave ? "border-dourado font-semibold text-texto" : "border-transparent font-medium text-texto-2 hover:text-texto"
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="flex max-h-[52vh] flex-col gap-3 overflow-y-auto px-5 py-4">
        {aba === "notas" && (
          <>
            <NovaNota negocioId={negocio.id} />
            {negocio.notas.length ? (
              negocio.notas.map((nota) => (
                <div key={nota.id} className="rounded-xl bg-superficie px-3 py-2.5 text-sm shadow-[0_0_0_1px_#efece5]">
                  <p className="text-[13px] text-texto-2">
                    <b className="font-semibold text-texto">{nota.autor}</b> · {nota.quando}
                  </p>
                  <p className="whitespace-pre-wrap">{nota.texto}</p>
                </div>
              ))
            ) : (
              <p className="text-[13px] text-texto-2">Nenhuma nota neste negócio ainda.</p>
            )}
          </>
        )}
        {aba === "cliente" && (
          <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            {(
              [
                ["Cliente", negocio.cliente],
                ["Telefone", negocio.telefone],
                ["Cidade", negocio.cidade],
                ["Negócio", `#${negocio.numero} · ${negocio.etapa}`],
                ["Valor", negocio.valor],
                ["Temperatura", negocio.temperatura],
                ["Consumo", negocio.consumo],
              ] as const
            )
              .filter(([, v]) => v)
              .map(([r, v]) => (
                <div key={r} className="contents">
                  <dt className="text-texto-2">{r}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
          </dl>
        )}
        {aba === "historico" &&
          (negocio.historico.length ? (
            <ol className="flex flex-col">
              {negocio.historico.map((h) => (
                <li key={h.id} className="flex flex-col border-l-2 border-linha py-1.5 pl-3 text-sm">
                  <span>{h.texto}</span>
                  <span className="text-[13px] text-texto-2">{h.quando}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-[13px] text-texto-2">Sem histórico.</p>
          ))}
      </div>
    </div>
  );
}

/** Rodapé: apagar à esquerda; resultado e concluir (ou reabrir) à direita. Concluir deu certo: a janela fecha. */
export function RodapeTarefa({ tarefa, aoApagar, aoConcluir }: { tarefa: DetalheTarefa; aoApagar: () => void; aoConcluir: () => void }) {
  const [resultado, acao, pendente] = useActionState(alternarConclusao, null);
  // A tela recarrega junto com a resposta (a tarefa já chega concluída): por isso guarda o que foi pedido no envio.
  const concluindo = useRef(false);
  useEffect(() => {
    if (resultado?.ok && concluindo.current) aoConcluir();
    // Só quando a conclusão chega; `aoConcluir` muda a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado]);
  const [apagando, iniciar] = useTransition();
  const opcoes = RESULTADOS_POR_TIPO_TAREFA[tarefa.tipo];
  return (
    <div className="-mx-5 -mb-5 flex flex-col gap-2 border-t border-linha bg-fundo px-5 py-3.5 md:-mx-6 md:-mb-5 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {tarefa.podeApagar ? (
          <button
            type="button"
            disabled={apagando}
            onClick={() => {
              if (!window.confirm("Apagar esta tarefa? Não dá para desfazer.")) return;
              const dados = new FormData();
              dados.set("tarefaId", tarefa.id);
              iniciar(async () => {
                await apagarTarefa(dados);
                aoApagar();
              });
            }}
            className="text-[13px] font-medium text-texto-2 underline hover:text-erro disabled:opacity-50"
          >
            Apagar tarefa
          </button>
        ) : (
          <span />
        )}
        <form action={acao} onSubmit={() => (concluindo.current = !tarefa.concluida)} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="tarefaId" value={tarefa.id} />
          <input type="hidden" name="concluir" value={tarefa.concluida ? "false" : "true"} />
          {tarefa.concluida ? (
            <>
              <span className="text-[13px] text-energia">
                Concluída{tarefa.resultado ? `: ${ROTULO_RESULTADO_TAREFA[tarefa.resultado]}` : ""}
              </span>
              <Botao type="submit" variante="secundario" disabled={pendente}>
                Reabrir
              </Botao>
            </>
          ) : (
            <>
              {opcoes && (
                <select name="resultado" required defaultValue="" aria-label="Resultado" className={`${CLASSE_ENTRADA} text-sm`}>
                  <option value="" disabled>
                    Qual foi o resultado?
                  </option>
                  {opcoes.map((r) => (
                    <option key={r} value={r}>
                      {ROTULO_RESULTADO_TAREFA[r]}
                    </option>
                  ))}
                </select>
              )}
              <Botao type="submit" disabled={pendente}>
                Concluir tarefa
              </Botao>
            </>
          )}
        </form>
      </div>
      {resultado && !resultado.ok && <Mensagem resultado={resultado} />}
    </div>
  );
}
