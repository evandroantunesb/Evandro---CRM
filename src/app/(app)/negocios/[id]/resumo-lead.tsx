"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { MouseEvent } from "react";
import { FOCO } from "@/components/ui";
import { ROTULO_CURTO_PRAZO_INSTALACAO, FORMAS_PAGAMENTO_QUALIF, type PrazoInstalacaoQualif } from "@/lib/tipos";
import { focarPergunta } from "./qualificacao";

/** Aba da ficha em que mora o perfil do lead (`?aba=`; ver `abas` em `dados-ficha.ts`). */
const ABA_PERFIL = "visao";

/** Já na aba do perfil? (`?aba=visao`; sem o parâmetro a ficha abre em outra aba.) */
export function useNaAbaDoPerfil() {
  return useSearchParams().get("aba") === ABA_PERFIL;
}

/**
 * Clique num link `?aba=visao#pergunta-…`. Já na aba do perfil só a âncora muda e o Next não dispara `hashchange`: aqui
 * o clique esquerdo simples é interceptado, a âncora vai ao endereço (link compartilhável, igual ao clique que
 * navega) e devolve `true`: quem chamou foca a pergunta com `focarPergunta`. Clique com modificador (nova aba ou
 * janela) e clique fora da aba do perfil seguem como link normal (`false`; o perfil monta e foca a pergunta do hash).
 */
export function interceptarCliquePergunta(e: MouseEvent, ancora: string, naAbaDoPerfil: boolean): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (!naAbaDoPerfil) return false;
  e.preventDefault();
  window.history.replaceState(null, "", `#${ancora}`);
  return true;
}

type Pergunta = "prazo" | "decisor" | "pagamento" | "orcamento";

const ITENS: { chave: Pergunta; rotulo: string; ancora: string }[] = [
  { chave: "prazo", rotulo: "Quer instalar", ancora: "pergunta-prazo" },
  { chave: "decisor", rotulo: "Quem decide", ancora: "pergunta-decisor" },
  { chave: "pagamento", rotulo: "Como paga", ancora: "pergunta-pagamento" },
  { chave: "orcamento", rotulo: "Outro orçamento?", ancora: "pergunta-orcamento" },
];

const CLASSE_ITEM = "flex min-h-14 flex-col justify-center gap-0.5 rounded-xl bg-fundo px-3 py-2.5";

/**
 * Bloco "O lead" no topo da ficha: as 4 respostas do perfil à vista, em qualquer aba. Pergunta sem resposta vira
 * "Responder" e leva à aba Negócio, já na pergunta; negócio não aberto fica só para leitura ("Não informado").
 */
export function ResumoLead({
  negocioId,
  prazo,
  eDecisor,
  formaPagamento,
  orcamentoOutra,
  somenteLeitura,
}: {
  negocioId: string;
  prazo: string | null;
  eDecisor: boolean | null;
  formaPagamento: string | null;
  orcamentoOutra: boolean | null;
  somenteLeitura: boolean;
}) {
  const naAbaDoPerfil = useNaAbaDoPerfil();
  const href = (ancora: string) => `/negocios/${negocioId}?aba=${ABA_PERFIL}#${ancora}`;

  function irPara(ancora: string) {
    return (e: MouseEvent) => {
      if (interceptarCliquePergunta(e, ancora, naAbaDoPerfil)) focarPergunta(ancora);
    };
  }

  const respostas: Record<Pergunta, string | null> = {
    prazo: prazo ? (ROTULO_CURTO_PRAZO_INSTALACAO[prazo as PrazoInstalacaoQualif] ?? null) : null,
    decisor: eDecisor === null ? null : eDecisor ? "Ele mesmo" : "Com outra pessoa",
    pagamento: formaPagamento ? (FORMAS_PAGAMENTO_QUALIF.find((f) => f.valor === formaPagamento)?.rotulo ?? null) : null,
    orcamento: orcamentoOutra === null ? null : orcamentoOutra ? "Sim" : "Não",
  };

  return (
    <section aria-label="Resumo do lead" className="flex flex-col gap-2.5 rounded-2xl border border-linha bg-superficie p-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-semibold tracking-[0.06em] text-texto-2 uppercase">O lead</h2>
        {!somenteLeitura && (
          <Link
            href={href(ITENS[0].ancora)}
            onClick={irPara(ITENS[0].ancora)}
            scroll={false}
            className={`-my-2 inline-flex min-h-11 items-center rounded-lg px-2 text-[13px] font-semibold text-dourado-texto ${FOCO}`}
          >
            Editar
          </Link>
        )}
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
        {ITENS.map(({ chave, rotulo, ancora }) => {
          const resposta = respostas[chave];
          if (resposta) {
            return (
              <li key={chave} className={CLASSE_ITEM}>
                <span className="text-xs text-texto-2">{rotulo}</span>
                <span className="text-sm font-semibold text-texto">{resposta}</span>
              </li>
            );
          }
          if (somenteLeitura) {
            return (
              <li key={chave} className={CLASSE_ITEM}>
                <span className="text-xs text-texto-2">{rotulo}</span>
                <span className="text-sm text-texto-2">Não informado</span>
              </li>
            );
          }
          return (
            <li key={chave} className="contents">
              <Link
                href={href(ancora)}
                onClick={irPara(ancora)}
                scroll={false}
                className={`${CLASSE_ITEM} border border-dashed border-dourado text-inherit no-underline ${FOCO}`}
              >
                <span className="text-xs text-texto-2">{rotulo}</span>
                <span className="text-sm font-semibold text-dourado-texto">Responder</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
