"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Mensagem } from "@/components/ui";
import { criarNota } from "@/lib/acoes/notas";
import type { ResultadoAcao } from "@/lib/tipos";

/**
 * Nova nota do negócio, sem botão (Evandro, 17/12/2026: evitar cliques e não perder nota): salva sozinha ao sair do
 * campo e, se a janela ou a tela fecharem com o texto ainda no campo, salva ao fechar. Campo vazio não salva nada.
 * Usada na ficha do negócio e na janela Tarefa.
 */
export function NovaNota({ negocioId }: { negocioId: string }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState<ResultadoAcao>(null);
  const [salvando, iniciar] = useTransition();
  // O que ainda não foi enviado, para salvar ao desmontar (fechar a janela com Esc não tira o foco do campo antes).
  const pendente = useRef("");
  useEffect(() => {
    pendente.current = texto;
  }, [texto]);

  const enviar = (valor: string) => {
    const dados = new FormData();
    dados.set("negocioId", negocioId);
    dados.set("texto", valor);
    return criarNota(null, dados);
  };

  const salvar = () => {
    const valor = texto.trim();
    if (!valor || salvando) return;
    pendente.current = "";
    iniciar(async () => {
      const r = await enviar(valor);
      setResultado(r);
      if (r?.ok) {
        setTexto("");
        router.refresh();
      } else {
        pendente.current = valor;
      }
    });
  };

  useEffect(
    () => () => {
      const valor = pendente.current.trim();
      if (valor) void enviar(valor);
    },
    // Só ao desmontar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <div className="mb-3 flex flex-col gap-1.5">
      <textarea
        aria-label="Nova nota"
        rows={2}
        value={texto}
        maxLength={5000}
        readOnly={salvando}
        onChange={(e) => {
          setTexto(e.target.value);
          if (resultado) setResultado(null);
        }}
        onBlur={salvar}
        placeholder="Escreva uma nota: o que o cliente disse, próximos passos... Salva sozinha ao sair do campo."
        className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
      />
      <p aria-live="polite" className="min-h-4 text-xs text-texto-2">
        {salvando ? "Salvando…" : resultado?.ok ? "Nota salva." : null}
      </p>
      {resultado && !resultado.ok && <Mensagem resultado={resultado} />}
    </div>
  );
}
