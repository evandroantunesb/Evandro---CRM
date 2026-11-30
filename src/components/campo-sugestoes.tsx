"use client";

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { CLASSE_ENTRADA } from "@/components/ui";

/** Minúsculas e sem acento: "Copel" e "cópel" começam igual. */
function chave(v: string) {
  return v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Campo de texto com lista de sugestões no tema do site (no lugar da `<datalist>` do navegador, que aparece clara no
 * tema escuro e mostra tudo que CONTÉM o texto). A lista só abre depois do primeiro caractere e mostra só as opções
 * que COMEÇAM com o que foi digitado. O texto livre continua valendo: quem chama decide o que fazer com ele.
 */
export function CampoSugestoes({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  placeholder,
  ajuda,
  maxLength,
}: {
  rotulo: string;
  opcoes: readonly string[];
  valor: string;
  aoMudar: (v: string) => void;
  placeholder?: string;
  ajuda?: string;
  maxLength?: number;
}) {
  const id = useId();
  const idLista = `${id}-lista`;
  const idAjuda = `${id}-ajuda`;
  const [aberta, setAberta] = useState(false);
  const [ativa, setAtiva] = useState(-1);

  const filtradas = useMemo(() => {
    const alvo = chave(valor);
    if (!alvo) return [];
    return opcoes.filter((o) => chave(o).startsWith(alvo));
  }, [opcoes, valor]);
  // Já escolhida (o texto é exatamente uma opção): nada a sugerir.
  const visiveis = filtradas.length === 1 && chave(filtradas[0]) === chave(valor) ? [] : filtradas;
  const mostrar = aberta && visiveis.length > 0;

  function escolher(o: string) {
    aoMudar(o);
    setAberta(false);
    setAtiva(-1);
  }

  function teclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && visiveis.length) {
      e.preventDefault();
      setAberta(true);
      setAtiva((a) => (a + 1) % visiveis.length);
    } else if (e.key === "ArrowUp" && visiveis.length) {
      e.preventDefault();
      setAberta(true);
      setAtiva((a) => (a <= 0 ? visiveis.length - 1 : a - 1));
    } else if (e.key === "Enter" && mostrar && ativa >= 0) {
      e.preventDefault();
      escolher(visiveis[ativa]);
    } else if (e.key === "Escape" && mostrar) {
      e.preventDefault();
      setAberta(false);
    }
  }

  return (
    <div className="relative">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-texto-2">{rotulo}</span>
        <input
          className={CLASSE_ENTRADA}
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={mostrar && ativa >= 0 ? `${idLista}-${ativa}` : undefined}
          aria-describedby={ajuda ? idAjuda : undefined}
          autoComplete="off"
          placeholder={placeholder}
          maxLength={maxLength}
          value={valor}
          onChange={(e) => {
            aoMudar(e.target.value);
            setAberta(true);
            setAtiva(-1);
          }}
          onFocus={() => setAberta(true)}
          onBlur={() => setAberta(false)}
          onKeyDown={teclar}
        />
      </label>
      <ul
        id={idLista}
        role="listbox"
        aria-label={rotulo}
        hidden={!mostrar}
        className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-auto rounded-lg border border-linha bg-superficie py-1 text-sm text-texto shadow-lg"
      >
        {visiveis.map((o, i) => (
          <li
            key={o}
            id={`${idLista}-${i}`}
            role="option"
            aria-selected={i === ativa}
            // mousedown, não click: o campo não perde o foco antes da escolha.
            onMouseDown={(e) => {
              e.preventDefault();
              escolher(o);
            }}
            className={`cursor-pointer px-3 py-2 ${i === ativa ? "bg-superficie-2" : "hover:bg-superficie-2"}`}
          >
            {o}
          </li>
        ))}
      </ul>
      {ajuda && (
        <p id={idAjuda} className="mt-1 text-xs text-texto-2">
          {ajuda}
        </p>
      )}
    </div>
  );
}
