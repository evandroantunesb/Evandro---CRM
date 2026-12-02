"use client";

import { Check, MoreHorizontal } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { CLASSE_ACAO_CABECALHO, CLASSE_VIDRO_CABECALHO } from "@/components/cabecalho-pagina";
import { Janela } from "@/components/janela";
import { ItemMenuSuspenso, MenuSuspenso } from "@/components/menu-suspenso";
import { Botao, Mensagem, Selecao } from "@/components/ui";
import { alterarStatus } from "@/lib/acoes/negocios";
import { avisoReabertura } from "@/lib/venda";

type Opcao = { id: string; nome: string };

/**
 * Ganho, perda e reabertura, na faixa do cabeçalho da ficha (02/12/2026, no lugar da faixa "Fechamento da venda").
 * Quem não pode fechar (SDR, negócio arquivado) não recebe o componente: a situação aparece no selo do cabeçalho.
 */
export function Fechamento({
  negocioId,
  status,
  motivos,
}: {
  negocioId: string;
  status: "aberto" | "ganho" | "perdido";
  motivos: Opcao[];
}) {
  const [resultado, acao, pendente] = useActionState(alterarStatus, null);
  const [, iniciar] = useTransition();
  const [perdendo, setPerdendo] = useState(false);
  const [reabrindo, setReabrindo] = useState(false);

  if (status !== "aberto") {
    if (reabrindo) {
      return (
        <Janela aberta aoFechar={() => setReabrindo(false)} titulo="Reabrir o negócio" fechaSoPelosBotoes>
          <form action={acao} onSubmit={() => setReabrindo(false)} className="flex flex-col gap-3">
            <input type="hidden" name="negocioId" value={negocioId} />
            <input type="hidden" name="status" value="aberto" />
            <AvisoReabertura status={status} />
            <div className="flex flex-wrap gap-2">
              <Botao type="button" variante="secundario" onClick={() => setReabrindo(false)}>
                Voltar
              </Botao>
              <Botao type="submit" disabled={pendente}>
                Confirmar reabertura
              </Botao>
            </div>
          </form>
        </Janela>
      );
    }
    return (
      <div className="flex flex-col gap-2">
        <button type="button" disabled={pendente} onClick={() => setReabrindo(true)} className={`${CLASSE_VIDRO_CABECALHO} w-fit disabled:opacity-50`}>
          Reabrir negócio
        </button>
        <Mensagem resultado={resultado} />
      </div>
    );
  }

  if (perdendo) {
    return (
      <Janela aberta aoFechar={() => setPerdendo(false)} titulo="Marcar como perdido" fechaSoPelosBotoes>
        <form action={acao} className="flex flex-col gap-3">
          <input type="hidden" name="negocioId" value={negocioId} />
          <input type="hidden" name="status" value="perdido" />
          <Selecao rotulo="Motivo da perda" name="motivo_perda_id" required defaultValue="" data-foco-inicial>
            <option value="" disabled>
              Escolha o motivo
            </option>
            {motivos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </Selecao>
          <textarea
            name="motivo_perda_detalhe"
            rows={3}
            placeholder="Detalhes (opcional). Ex.: fechou com a empresa X por R$ 2 mil a menos"
            className="rounded-md border border-linha bg-superficie px-3 py-2 text-sm text-texto"
          />
          <Mensagem resultado={resultado} />
          <div className="flex flex-wrap gap-2">
            <Botao type="button" variante="secundario" onClick={() => setPerdendo(false)}>
              Cancelar
            </Botao>
            <Botao type="submit" variante="perigo" disabled={pendente}>
              Confirmar perda
            </Botao>
          </div>
        </form>
      </Janela>
    );
  }

  function marcarGanho() {
    const dados = new FormData();
    dados.set("negocioId", negocioId);
    dados.set("status", "ganho");
    iniciar(() => acao(dados));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <button type="button" onClick={marcarGanho} disabled={pendente} className={`${CLASSE_ACAO_CABECALHO} flex-1 disabled:opacity-50 sm:flex-none`}>
          <Check size={16} strokeWidth={2.5} aria-hidden />
          {pendente ? "Salvando..." : "Marcar como ganho"}
        </button>
        <MenuSuspenso
          trigger={({ alternar }) => (
            <button
              type="button"
              aria-label="Mais ações de fechamento"
              aria-haspopup="menu"
              onClick={alternar}
              className={`${CLASSE_VIDRO_CABECALHO} size-11 px-0`}
            >
              <MoreHorizontal size={18} aria-hidden />
            </button>
          )}
        >
          <ItemMenuSuspenso onClick={() => setPerdendo(true)}>Marcar como perdido</ItemMenuSuspenso>
        </MenuSuspenso>
      </div>
      <Mensagem resultado={resultado} />
    </div>
  );
}

/** Texto da confirmação de reabertura. Reabrir não é cancelar a venda: nada é cancelado automaticamente. */
export function AvisoReabertura({ status }: { status: "ganho" | "perdido" }) {
  const aviso = avisoReabertura(status);
  return (
    <div role="alert" className="flex flex-col gap-1 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <p className="font-semibold">{aviso.titulo}</p>
      {aviso.linhas.map((linha) => (
        <p key={linha}>{linha}</p>
      ))}
    </div>
  );
}
