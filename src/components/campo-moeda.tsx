"use client";

import { useState, type ChangeEvent, type InputHTMLAttributes } from "react";
import { Campo } from "@/components/ui";
import { completarMoedaBr, digitarMoedaBr } from "@/lib/formatacao";

type PropsCampo = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type"> & {
  rotulo: string;
  erro?: string | null;
};

/** Controlado (quem chama guarda o texto) ou solto (o formulário lê pelo `name`, com `valorInicial`). */
type Props = PropsCampo & ({ valor: string; aoMudar: (texto: string) => void; valorInicial?: never } | { valorInicial?: string; valor?: never; aoMudar?: never });

/** Dígitos e vírgula antes de uma posição: o que o cursor "conta" sem os pontos de milhar. */
function significativosAte(texto: string, posicao: number) {
  return texto.slice(0, posicao).replace(/[^\d,]/g, "").length;
}

/** Posição no texto formatado depois de `n` dígitos ou vírgulas. */
function posicaoDepois(texto: string, n: number) {
  if (n <= 0) return 0;
  let vistos = 0;
  for (let i = 0; i < texto.length; i++) {
    if (/[\d,]/.test(texto[i]) && ++vistos === n) return i + 1;
  }
  return texto.length;
}

/**
 * Campo de valor em reais: 24000 vira 24.000 enquanto se digita e 24.000,00 ao sair. O texto é sempre legível por
 * `lerNumeroBr`, então quem já lê o campo assim não muda.
 */
export function CampoMoeda(props: Props) {
  const { valor, aoMudar, valorInicial, onBlur, ...resto } = props;
  const [interno, setInterno] = useState(() => (valorInicial ? completarMoedaBr(valorInicial) : ""));
  const controlado = aoMudar !== undefined;
  const atual = controlado ? (valor ?? "") : interno;
  const mudar = (texto: string) => (controlado ? aoMudar(texto) : setInterno(texto));

  function aoDigitar(e: ChangeEvent<HTMLInputElement>) {
    const campo = e.currentTarget;
    const n = significativosAte(campo.value, campo.selectionStart ?? campo.value.length);
    const formatado = digitarMoedaBr(campo.value);
    mudar(formatado);
    // O React grava o novo texto e põe o cursor no fim: devolve o cursor para depois do mesmo dígito.
    requestAnimationFrame(() => {
      if (document.activeElement !== campo) return;
      const p = posicaoDepois(formatado, n);
      campo.setSelectionRange(p, p);
    });
  }

  return (
    <Campo
      {...resto}
      inputMode="decimal"
      autoComplete="off"
      value={atual}
      onChange={aoDigitar}
      onBlur={(e) => {
        const completo = completarMoedaBr(e.currentTarget.value);
        if (completo !== e.currentTarget.value) mudar(completo);
        onBlur?.(e);
      }}
    />
  );
}
