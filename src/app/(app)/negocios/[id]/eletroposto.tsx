"use client";

import { useActionState, useState } from "react";
import { OpcoesEletroposto } from "@/components/opcoes-eletroposto";
import { Botao, GrupoOpcoes, Mensagem } from "@/components/ui";
import { salvarEletroposto } from "@/lib/acoes/eletroposto";
import { rotuloOpcao, type OpcaoEletroposto } from "@/lib/eletroposto";
import { formatarDataHora } from "@/lib/formatacao";

type SimNao = "sim" | "nao";
const OPCOES_SIM_NAO = [
  { valor: "sim", rotulo: "Sim" },
  { valor: "nao", rotulo: "Não" },
] as const;
const simNao = (v: boolean | null): SimNao | null => (v == null ? null : v ? "sim" : "nao");

/**
 * Aba Eletroposto da ficha: link da proposta (copiar, WhatsApp, abrir) e o que alimenta a proposta — as potências,
 * cada uma com o preço à vista (alternativas, nunca somadas) — e o que só o vendedor vê (local próprio e usina FV).
 * O SDR (`escolheModelos` falso) vê e edita só local próprio e usina FV, enquanto não há proposta.
 */
export function EletropostoNegocio({
  negocioId,
  siteUrl,
  telefoneCliente,
  podeEditar,
  escolheModelos,
  registro,
}: {
  negocioId: string;
  siteUrl: string;
  telefoneCliente: string | null;
  podeEditar: boolean;
  escolheModelos: boolean;
  /**
   * Nulo quando a criação não gravou o registro (ou, para o SDR, quando a proposta já foi gerada e a RLS o
   * esconde). Com `opcoes` vazio, o SDR cadastrou o lead e a proposta ainda não existe.
   */
  registro: {
    token: string;
    opcoes: OpcaoEletroposto[];
    localProprio: boolean;
    usinaFv: boolean;
    emitidaEm: string;
  } | null;
}) {
  const [resultado, acao, salvando] = useActionState(salvarEletroposto, null);
  const [localProprio, setLocalProprio] = useState<SimNao | null>(simNao(registro?.localProprio ?? null));
  const [usinaFv, setUsinaFv] = useState<SimNao | null>(simNao(registro?.usinaFv ?? null));
  const [copiado, setCopiado] = useState(false);

  const link = registro?.opcoes.length ? `${siteUrl}/proposta/eletroposto/${registro.token}` : null;
  const telefone = telefoneCliente?.replace(/\D/g, "") ?? "";
  const destino = telefone.length >= 10 ? (telefone.startsWith("55") ? telefone : `55${telefone}`) : "";
  const linkWhatsapp = link ? `https://wa.me/${destino}?text=${encodeURIComponent(`Segue a proposta do eletroposto: ${link}`)}` : null;

  return (
    <div className="flex flex-col gap-6">
      {registro && link ? (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-texto-2">Link da proposta</span>
          <div className="flex flex-wrap gap-2">
            <input
              readOnly
              value={link}
              aria-label="Link da proposta"
              onFocus={(e) => e.currentTarget.select()}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-linha bg-superficie-2 px-3 py-2 text-sm text-texto-2 outline-none md:min-h-10"
            />
            <Botao
              type="button"
              variante="secundario"
              onClick={() => {
                navigator.clipboard.writeText(link);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 2000);
              }}
            >
              {copiado ? "Copiado!" : "Copiar"}
            </Botao>
            <a
              href={linkWhatsapp!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 md:min-h-9"
            >
              Enviar no WhatsApp
            </a>
            <a
              href={`/proposta/eletroposto/${registro.token}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-linha bg-superficie px-4 py-2 text-sm font-medium text-texto transition-colors hover:border-dourado md:min-h-9"
            >
              Abrir proposta
            </a>
          </div>
          <p className="text-xs text-texto-2">
            Proposta de {formatarDataHora(registro.emitidaEm)} · válida por 7 dias. Na proposta, o cliente imprime ou salva em PDF.
          </p>
        </div>
      ) : escolheModelos ? (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          As potências do eletroposto ainda não foram salvas. Informe abaixo e salve para gerar a proposta.
        </p>
      ) : (
        <p className="rounded-md bg-superficie-2 px-3 py-2 text-sm text-texto-2">
          Potências, preços e proposta ficam com o vendedor. Aqui você registra o que ele precisa saber do cliente.
        </p>
      )}

      {podeEditar ? (
        <form action={acao} className="flex flex-col gap-5">
          <input type="hidden" name="negocioId" value={negocioId} />
          {escolheModelos && (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-texto-2">Carregadores na proposta</span>
              <OpcoesEletroposto
                inicial={(registro?.opcoes ?? []).map((o) => ({ potencia: String(o.potenciaKw), preco: o.preco.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) }))}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-texto-2">Tem local próprio para a instalação?</span>
              <GrupoOpcoes rotulo="Tem local próprio para a instalação?" opcoes={OPCOES_SIM_NAO} valor={localProprio} aoEscolher={setLocalProprio} name="local_proprio" />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-texto-2">Tem usina fotovoltaica para fornecer a energia?</span>
              <GrupoOpcoes rotulo="Tem usina fotovoltaica para fornecer a energia?" opcoes={OPCOES_SIM_NAO} valor={usinaFv} aoEscolher={setUsinaFv} name="usina_fv" />
            </div>
          </div>
          {escolheModelos && (
            <p className="text-xs text-texto-2">Mudar potências ou preços atualiza a proposta no mesmo link, com nova data.</p>
          )}
          <Mensagem resultado={resultado} />
          <Botao type="submit" disabled={salvando || !localProprio || !usinaFv} className="self-start">
            {salvando ? "Salvando..." : "Salvar"}
          </Botao>
        </form>
      ) : (
        registro && (
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            {registro.opcoes.length > 0 && (
              <div>
                <dt className="text-texto-2">Carregadores</dt>
                <dd>{registro.opcoes.map(rotuloOpcao).join(" · ")}</dd>
              </div>
            )}
            <div>
              <dt className="text-texto-2">Local próprio</dt>
              <dd>{registro.localProprio ? "Sim" : "Não"}</dd>
            </div>
            <div>
              <dt className="text-texto-2">Usina FV</dt>
              <dd>{registro.usinaFv ? "Sim" : "Não"}</dd>
            </div>
          </dl>
        )
      )}
    </div>
  );
}
