"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import type { ResultadoAcao } from "@/lib/tipos";

/** O formulário como texto, sem arquivos (um arquivo escolhido salva pelo `onChange` do próprio campo). */
const serializar = (f: HTMLFormElement) => JSON.stringify([...new FormData(f).entries()].filter(([, v]) => typeof v === "string"));

const campoDe = (alvo: EventTarget) =>
  alvo instanceof HTMLInputElement || alvo instanceof HTMLSelectElement || alvo instanceof HTMLTextAreaElement ? alvo : null;

/**
 * Formulário que salva sozinho (pedido do Evandro de 01/12/2026: "onde tem preenchimento, não precisa ter botão de
 * salvar"). Texto salva ao sair do campo; lista, caixa de marcar e opção salvam ao mudar. Só envia quando algo mudou
 * desde o último envio; se o servidor recusar, o próximo campo tenta de novo. Ligue `ref`, `onBlur` e `onChange` no
 * `<form>` e mostre `<SituacaoSalvamento>` no lugar do botão.
 */
export function useSalvarAoSair(salvar: (dados: FormData, campo: string) => Promise<ResultadoAcao>) {
  const form = useRef<HTMLFormElement>(null);
  const enviado = useRef<string | null>(null);
  const [campo, setCampo] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoAcao>(null);

  // Ponto de partida: o formulário como veio do banco.
  useEffect(() => {
    if (form.current && enviado.current == null) enviado.current = serializar(form.current);
  }, []);

  /** Salva já, se algo mudou (também para quem preenche campos por código, como o CEP). */
  async function salvarAgora(nome: string, forcar = false) {
    const f = form.current;
    if (!f) return;
    const atual = serializar(f);
    if (!forcar && atual === enviado.current) return;
    enviado.current = atual;
    setCampo(nome);
    setSalvando(true);
    try {
      const r = await salvar(new FormData(f), nome);
      if (r && !r.ok) enviado.current = null;
      setResultado(r);
    } catch {
      enviado.current = null;
      setResultado({ ok: false, mensagem: "Não foi possível salvar. Confira a conexão; o próximo campo tenta de novo." });
    } finally {
      setSalvando(false);
    }
  }

  const props = {
    ref: form,
    onSubmit: (e: FormEvent<HTMLFormElement>) => e.preventDefault(),
    onBlur: (e: FocusEvent<HTMLFormElement>) => {
      const c = campoDe(e.target);
      if (c?.name && c.type !== "file" && !(c instanceof HTMLSelectElement) && c.type !== "checkbox" && c.type !== "radio") void salvarAgora(c.name);
    },
    onChange: (e: ChangeEvent<HTMLFormElement>) => {
      const c = campoDe(e.target);
      if (c?.name && (c instanceof HTMLSelectElement || c.type === "checkbox" || c.type === "radio")) void salvarAgora(c.name);
      // Arquivo escolhido: salva já, mesmo sem outra mudança (o arquivo não entra na comparação).
      else if (c instanceof HTMLInputElement && c.type === "file" && c.files?.length) void salvarAgora(c.name, true);
    },
  };

  return { props, salvarAgora, salvando, resultado, campo };
}

/** No lugar do botão "Salvar": diz que o formulário salva sozinho e mostra o último salvamento ou o erro. */
export function SituacaoSalvamento({ salvando, resultado }: { salvando: boolean; resultado: ResultadoAcao }) {
  return (
    <p aria-live="polite" className={`text-xs md:col-span-2 ${resultado && !resultado.ok && !salvando ? "text-erro" : "text-texto-2"}`}>
      {salvando
        ? "Salvando..."
        : resultado && !resultado.ok
          ? resultado.mensagem
          : resultado?.ok
            ? "Salvo. As mudanças salvam sozinhas."
            : "As mudanças salvam sozinhas."}
    </p>
  );
}
