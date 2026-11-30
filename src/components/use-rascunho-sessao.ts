"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

/**
 * `useState` que sobrevive à troca de aba: guarda o valor no `sessionStorage` da aba do navegador (some ao fechá-la).
 * O valor salvo só é lido depois de montar, para o HTML do servidor e a primeira renderização serem iguais; até lá
 * nada é gravado, para o valor inicial não apagar o rascunho.
 */
export function useRascunhoSessao<T>(chave: string, inicial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [valor, setValor] = useState<T>(inicial);
  const [lido, setLido] = useState(false);

  useEffect(() => {
    try {
      const salvo = sessionStorage.getItem(chave);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única de um armazenamento do navegador
      if (salvo != null) setValor(JSON.parse(salvo) as T);
    } catch {
      // Armazenamento indisponível ou texto inválido: segue com o valor inicial.
    }
    setLido(true);
  }, [chave]);

  useEffect(() => {
    if (!lido) return;
    try {
      sessionStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      // Cota cheia ou armazenamento bloqueado: o rascunho só não sobrevive à troca de aba.
    }
  }, [chave, valor, lido]);

  return [valor, setValor];
}
