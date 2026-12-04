"use client";

import { useState, useTransition } from "react";
import { BotoesResposta } from "@/components/botoes-resposta";
import { Janela } from "@/components/janela";
import { Botao, CLASSE_ENTRADA, FOCO, Selecao } from "@/components/ui";
import { moverEtapa, salvarRespostaPerfil } from "@/lib/acoes/negocios";
import type { PerguntaEtapa } from "@/lib/qualificacao";
import { PRAZOS_INSTALACAO_QUALIF, ROTULO_CURTO_PRAZO_INSTALACAO, type PrazoInstalacaoQualif } from "@/lib/tipos";

type Motivo = { id: string; nome: string };

/** Respostas que o vendedor marcou no popup e que foram gravadas junto com a mudança de etapa. */
export type RespostasEtapa = { prazo?: PrazoInstalacaoQualif; decisor?: boolean };

const OPCOES_PRAZO = PRAZOS_INSTALACAO_QUALIF.map((p) => ({ valor: p, rotulo: ROTULO_CURTO_PRAZO_INSTALACAO[p] }));
/** Mesmas respostas do perfil do lead: "Ele mesmo" é decisor (`true`); "Com outra pessoa", `false`. */
const OPCOES_DECISOR = [
  { valor: true, rotulo: "Ele mesmo" },
  { valor: false, rotulo: "Com outra pessoa" },
];

/**
 * Popup obrigatório ao mover um negócio de etapa: pede um comentário curto sobre o que motivou
 * a mudança e salva como nota do negócio. Só fecha pelos botões (clicar fora e Esc não fecham),
 * pra não perder a mudança de etapa por engano antes do vendedor escrever algo.
 *
 * Quando a etapa de destino está configurada pra fechar o negócio como perdido (`etapas.fecha_como`),
 * o popup também exige o motivo da perda — o comentário digitado vira o detalhe da perda.
 *
 * Com `perguntas` (avanço para etapa de chance alta, ver `perguntasAoAvancar`), o popup antes pergunta o que falta do
 * perfil do lead: "Salvar e mover" grava as respostas marcadas e move; "Agora não, só mover" move sem gravar. As
 * perguntas nunca travam a mudança de etapa; só o comentário continua obrigatório. Se uma gravação falhar, não move.
 */
export function ModalComentarioEtapa({
  negocioId,
  clienteNome,
  etapaId,
  etapaNome,
  precisaMotivoPerda = false,
  motivos = [],
  perguntas = [],
  aoConcluir,
  aoCancelar,
}: {
  negocioId: string;
  /** Nome do cliente, para a linha "Cliente → Etapa" que confirma quem está mudando (só com as perguntas). */
  clienteNome?: string;
  etapaId: string;
  etapaNome: string;
  precisaMotivoPerda?: boolean;
  motivos?: Motivo[];
  perguntas?: PerguntaEtapa[];
  /** `respostas`: o que foi gravado no perfil junto com a mudança (vazio quando nada foi marcado). */
  aoConcluir: (respostas?: RespostasEtapa) => void;
  aoCancelar: () => void;
}) {
  const [texto, setTexto] = useState("");
  const [motivoId, setMotivoId] = useState("");
  const [prazo, setPrazo] = useState<PrazoInstalacaoQualif | null>(null);
  const [decisor, setDecisor] = useState<boolean | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const podeConfirmar = texto.trim().length > 0 && (!precisaMotivoPerda || motivoId);
  const comPerguntas = perguntas.length > 0;

  /** `gravarRespostas`: grava antes as respostas marcadas (só das perguntas feitas); falhou, para sem mover. */
  function confirmar(gravarRespostas: boolean) {
    if (!podeConfirmar) return;
    setErro(null);
    iniciar(async () => {
      const gravadas: RespostasEtapa = {};
      if (gravarRespostas) {
        const marcadas: { campo: "qualif_prazo_instalacao" | "qualif_e_decisor"; valor: string | boolean }[] = [];
        if (perguntas.includes("prazo") && prazo !== null) marcadas.push({ campo: "qualif_prazo_instalacao", valor: prazo });
        if (perguntas.includes("decisor") && decisor !== null) marcadas.push({ campo: "qualif_e_decisor", valor: decisor });
        for (const m of marcadas) {
          let r;
          try {
            r = await salvarRespostaPerfil(negocioId, m.campo, m.valor);
          } catch {
            r = null;
          }
          if (!r?.ok) {
            setErro(r?.mensagem ?? "Não foi possível salvar a resposta. O negócio não foi movido.");
            return;
          }
          if (m.campo === "qualif_prazo_instalacao") gravadas.prazo = m.valor as PrazoInstalacaoQualif;
          else gravadas.decisor = m.valor as boolean;
        }
      }
      const r = await moverEtapa(negocioId, etapaId, texto, precisaMotivoPerda ? motivoId : undefined);
      if (!r?.ok) {
        setErro(r?.mensagem ?? "Não foi possível mover.");
        return;
      }
      aoConcluir(gravadas);
    });
  }

  const titulo = comPerguntas
    ? `${perguntas.length === 1 ? "Uma pergunta" : "Duas perguntas"} antes de ${etapaNome}`
    : `Mover para “${etapaNome}”`;

  return (
    <Janela aberta aoFechar={aoCancelar} titulo={titulo} fechaSoPelosBotoes>
      {comPerguntas && (
        <>
          {clienteNome && (
            <p className="-mt-2 text-[13px] text-texto-2" data-testid="cliente-etapa">
              {clienteNome} → {etapaNome}
            </p>
          )}
          <p className={`${clienteNome ? "" : "-mt-2 "}text-sm leading-snug text-texto-2`}>Elas ajudam a preparar a visita e a prever o fechamento.</p>
          {perguntas.includes("prazo") && (
            <BotoesResposta id="pergunta-etapa-prazo" legenda="Quando quer instalar?" opcoes={OPCOES_PRAZO} valor={prazo} aoMudar={setPrazo} desabilitado={pendente} />
          )}
          {perguntas.includes("decisor") && (
            <BotoesResposta id="pergunta-etapa-decisor" legenda="Quem decide?" opcoes={OPCOES_DECISOR} valor={decisor} aoMudar={setDecisor} desabilitado={pendente} />
          )}
        </>
      )}
      {precisaMotivoPerda && (
        <Selecao rotulo="Motivo da perda" value={motivoId} onChange={(e) => setMotivoId(e.target.value)} required>
          <option value="" disabled>
            Escolha o motivo
          </option>
          {motivos.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </Selecao>
      )}
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-texto-2">{precisaMotivoPerda ? "Detalhes da perda" : "Comentário sobre a mudança de etapa"}</span>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={3}
          data-foco-inicial={comPerguntas ? undefined : true}
          required
          className={`${CLASSE_ENTRADA} resize-none text-sm`}
        />
      </label>
      {erro && (
        <p role="alert" className="text-sm text-erro">
          {erro}
        </p>
      )}
      {comPerguntas ? (
        <div className="flex flex-col gap-2">
          <Botao type="button" onClick={() => confirmar(true)} disabled={pendente || !podeConfirmar} className="min-h-12 rounded-full font-semibold md:min-h-11">
            {pendente ? "Salvando..." : "Salvar e mover"}
          </Botao>
          <button
            type="button"
            onClick={() => confirmar(false)}
            disabled={pendente || !podeConfirmar}
            className={`min-h-11 rounded-full px-4 text-sm font-medium text-texto-2 transition-colors hover:text-texto disabled:opacity-50 ${FOCO}`}
          >
            Agora não, só mover
          </button>
          <Botao type="button" variante="secundario" onClick={aoCancelar} disabled={pendente}>
            Cancelar
          </Botao>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
          <Botao type="button" variante="secundario" onClick={aoCancelar} disabled={pendente}>
            Cancelar
          </Botao>
          <Botao type="button" onClick={() => confirmar(false)} disabled={pendente || !podeConfirmar}>
            {pendente ? "Movendo..." : "Mover"}
          </Botao>
        </div>
      )}
    </Janela>
  );
}
