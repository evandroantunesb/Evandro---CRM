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
  // Envios em andamento e o número do último: dois campos seguidos geram dois envios, e só o último diz o resultado.
  const emAndamento = useRef(0);
  const ultimo = useRef(0);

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
    const numero = ++ultimo.current;
    emAndamento.current++;
    setCampo(nome);
    setSalvando(true);
    let r: ResultadoAcao;
    try {
      r = await salvar(new FormData(f), nome);
    } catch {
      r = { ok: false, mensagem: "Não foi possível salvar. Confira a conexão; o próximo campo tenta de novo." };
    }
    if (numero === ultimo.current) {
      // Recusado: o próximo campo tenta de novo.
      if (r && !r.ok) enviado.current = null;
      setResultado(r);
    }
    if (--emAndamento.current === 0) setSalvando(false);
  }

  /**
   * Salva depois que a tela atualiza: campos controlados e campos ocultos montados a partir do estado (taxas, blocos
   * da proposta) só refletem a mudança depois da renderização. Use também em botões que mudam o formulário.
   */
  const salvarDepois = (nome: string, forcar = false) => {
    setTimeout(() => void salvarAgora(nome, forcar), 0);
  };

  const props = {
    ref: form,
    onSubmit: (e: FormEvent<HTMLFormElement>) => e.preventDefault(),
    // Texto: ao sair do campo, na hora (o que foi digitado já está na tela). Sem mudança desde o último envio, nada sai
    // (campos auxiliares sem nome não salvam à toa).
    onBlur: (e: FocusEvent<HTMLFormElement>) => {
      const c = campoDe(e.target);
      if (c && !(c instanceof HTMLSelectElement) && !["file", "checkbox", "radio"].includes(c.type)) void salvarAgora(c.name || "campo");
    },
    onChange: (e: ChangeEvent<HTMLFormElement>) => {
      const c = campoDe(e.target);
      if (c && (c instanceof HTMLSelectElement || c.type === "checkbox" || c.type === "radio")) salvarDepois(c.name || "campo");
      // Arquivo escolhido: salva já, mesmo sem outra mudança (o arquivo não entra na comparação).
      else if (c instanceof HTMLInputElement && c.type === "file" && c.files?.length) salvarDepois(c.name, true);
    },
  };

  return { props, salvarAgora, salvarDepois, salvando, resultado, campo };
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
