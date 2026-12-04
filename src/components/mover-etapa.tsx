"use client";

import { ArrowRight, Check, ChevronDown, MoreVertical } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { alternarEtiqueta } from "@/lib/acoes/negocios";
import { Janela } from "@/components/janela";
import { CLASSE_ITEM_MENU, ItemMenuSuspenso, MenuSuspenso, RotuloMenuSuspenso, SeparadorMenuSuspenso } from "@/components/menu-suspenso";
import { ModalComentarioEtapa, type RespostasEtapa } from "@/components/comentario-etapa";
import { CLASSE_VIDRO_CABECALHO } from "@/components/cabecalho-pagina";
import { perguntasAoAvancar, type PerguntaEtapa } from "@/lib/qualificacao";

type EtiquetaDisponivel = { id: string; nome: string; cor: string | null };
type MotivoDisponivel = { id: string; nome: string };
/** Etapa do funil como o seletor precisa: `ordem` e `chanceFechamento` decidem se o avanço pergunta o perfil. */
type EtapaDoFunil = { id: string; nome: string; ordem: number; chanceFechamento: number | null; fechaComo?: "ganho" | "perdido" | null };
/** Respostas do perfil que a pergunta ao avançar confere (o que já foi respondido não é perguntado de novo). */
type NegocioPerfil = { prazoInstalacao: string | null; eDecisor: boolean | null };

/** Perguntas que faltam ao ir da etapa atual para `destino`; vazio sem a etapa atual na lista. */
function perguntasDoMovimento(etapas: EtapaDoFunil[], etapaAtualId: string, destino: EtapaDoFunil, negocio: NegocioPerfil): PerguntaEtapa[] {
  const origem = etapas.find((e) => e.id === etapaAtualId);
  if (!origem) return [];
  return perguntasAoAvancar(
    origem,
    { ordem: destino.ordem, chance: destino.chanceFechamento, fechaComo: destino.fechaComo },
    { prazo: negocio.prazoInstalacao, eDecisor: negocio.eDecisor },
  );
}

/**
 * Menu "Mover para": alternativa ao arrastar no Kanban, essencial no celular
 * (onde arrastar cards é difícil) e útil na página do negócio pra trocar de etapa sem editar o card inteiro.
 * No card do Kanban (compacto) também abre o negócio e, se houver etiquetas cadastradas, edita as etiquetas do negócio.
 * `naFaixa`: na faixa escura da ficha, vira o botão de vidro "Opções do negócio" (desenho aprovado).
 */
export function MoverEtapa({
  negocioId,
  etapaAtualId,
  etapas,
  compacto = false,
  etiquetas = [],
  etiquetasMarcadas = [],
  motivos = [],
  naFaixa = false,
  negocio,
  clienteNome,
  aoGravarRespostas,
}: {
  negocioId: string;
  etapaAtualId: string;
  etapas: EtapaDoFunil[];
  compacto?: boolean;
  etiquetas?: EtiquetaDisponivel[];
  etiquetasMarcadas?: string[];
  motivos?: MotivoDisponivel[];
  naFaixa?: boolean;
  /** Prazo e decisor já respondidos; sem isso a mudança de etapa não pergunta o perfil. */
  negocio?: NegocioPerfil;
  /** Nome do cliente, para a linha "Cliente → Etapa" do popup com perguntas. */
  clienteNome?: string;
  /** Chamado com as respostas do perfil gravadas junto com a mudança, para quem guarda cópia do negócio. */
  aoGravarRespostas?: (respostas: RespostasEtapa) => void;
}) {
  const [editandoEtiquetas, setEditandoEtiquetas] = useState(false);
  const [destinoPendente, setDestinoPendente] = useState<{
    id: string;
    nome: string;
    fechaComo?: "ganho" | "perdido" | null;
    perguntas: PerguntaEtapa[];
  } | null>(null);
  const destinos = etapas.filter((e) => e.id !== etapaAtualId);

  if (!destinos.length && !compacto) return null;

  return (
    <div className="inline-flex flex-col">
      <MenuSuspenso
        trigger={({ alternar }) =>
          compacto ? (
            <button
              type="button"
              aria-label="Opções do negócio"
              aria-haspopup="menu"
              onClick={alternar}
              className="grid h-9 w-9 place-items-center rounded-full text-texto-2 transition-colors hover:bg-superficie-2 hover:text-texto disabled:opacity-50 md:h-7 md:w-7"
            >
              <MoreVertical size={16} />
            </button>
          ) : naFaixa ? (
            <button type="button" aria-haspopup="menu" onClick={alternar} className={CLASSE_VIDRO_CABECALHO}>
              Opções do negócio
              <ChevronDown size={16} aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              aria-haspopup="menu"
              onClick={alternar}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-linha bg-superficie px-3 text-sm font-medium text-texto transition-colors hover:border-dourado disabled:opacity-50 md:min-h-9"
            >
              Mover para
              <ChevronDown size={14} />
            </button>
          )
        }
      >
        {compacto && (
          <>
            <Link href={`/negocios/${negocioId}`} role="menuitem" className={`${CLASSE_ITEM_MENU} font-medium`}>
              Abrir negócio
            </Link>
            {etiquetas.length > 0 && (
              <ItemMenuSuspenso onClick={() => setEditandoEtiquetas(true)}>Editar etiquetas</ItemMenuSuspenso>
            )}
            {destinos.length > 0 && <SeparadorMenuSuspenso />}
          </>
        )}
        {destinos.length > 0 && (
          <>
            {(compacto || naFaixa) && <RotuloMenuSuspenso>Mover para</RotuloMenuSuspenso>}
            {destinos.map((e) => (
              <ItemMenuSuspenso
                key={e.id}
                onClick={() =>
                  setDestinoPendente({
                    id: e.id,
                    nome: e.nome,
                    fechaComo: e.fechaComo,
                    perguntas: negocio ? perguntasDoMovimento(etapas, etapaAtualId, e, negocio) : [],
                  })
                }
              >
                {e.nome}
              </ItemMenuSuspenso>
            ))}
          </>
        )}
      </MenuSuspenso>
      {editandoEtiquetas && (
        <ModalEtiquetas
          negocioId={negocioId}
          etiquetas={etiquetas}
          marcadas={etiquetasMarcadas}
          aoFechar={() => setEditandoEtiquetas(false)}
        />
      )}
      {destinoPendente && (
        <ModalComentarioEtapa
          negocioId={negocioId}
          clienteNome={clienteNome}
          etapaId={destinoPendente.id}
          etapaNome={destinoPendente.nome}
          precisaMotivoPerda={destinoPendente.fechaComo === "perdido"}
          motivos={motivos}
          perguntas={destinoPendente.perguntas}
          aoConcluir={(respostas) => {
            if (respostas && Object.keys(respostas).length) aoGravarRespostas?.(respostas);
            setDestinoPendente(null);
          }}
          aoCancelar={() => setDestinoPendente(null)}
        />
      )}
    </div>
  );
}

/** Atalho para a próxima etapa do funil (pela ordem), com o mesmo comentário obrigatório do "Mover para". */
export function AvancarEtapa({
  negocioId,
  etapaAtualId,
  etapas,
  motivos = [],
  podeFechar,
  negocio,
  clienteNome,
}: {
  negocioId: string;
  etapaAtualId: string;
  /** Etapas ativas do funil, já na ordem. */
  etapas: EtapaDoFunil[];
  motivos?: MotivoDisponivel[];
  /** Prazo e decisor já respondidos; sem isso o avanço não pergunta o perfil. */
  negocio?: NegocioPerfil;
  /** Nome do cliente, para a linha "Cliente → Etapa" do popup com perguntas. */
  clienteNome?: string;
  /** Falso para o SDR: etapa que fecha o negócio sozinha não aparece como próxima. */
  podeFechar: boolean;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const indice = etapas.findIndex((e) => e.id === etapaAtualId);
  const proxima = indice >= 0 ? etapas[indice + 1] : undefined;
  if (!proxima || (proxima.fechaComo && !podeFechar)) return null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-superficie-2 px-4 py-3">
        <p className="min-w-0 text-sm text-texto-2">
          Etapa: <span className="font-semibold text-texto">{etapas[indice].nome}</span>
        </p>
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-acao px-4 text-sm font-medium text-sobre-acao transition-colors hover:bg-acao-forte md:min-h-9"
        >
          Avançar para {proxima.nome}
          <ArrowRight size={16} aria-hidden />
        </button>
      </div>
      {confirmando && (
        <ModalComentarioEtapa
          negocioId={negocioId}
          clienteNome={clienteNome}
          etapaId={proxima.id}
          etapaNome={proxima.nome}
          precisaMotivoPerda={proxima.fechaComo === "perdido"}
          motivos={motivos}
          perguntas={negocio ? perguntasDoMovimento(etapas, etapaAtualId, proxima, negocio) : []}
          aoConcluir={() => setConfirmando(false)}
          aoCancelar={() => setConfirmando(false)}
        />
      )}
    </>
  );
}

/** Janela para marcar/desmarcar as etiquetas de um negócio direto do Kanban. */
function ModalEtiquetas({
  negocioId,
  etiquetas,
  marcadas,
  aoFechar,
}: {
  negocioId: string;
  etiquetas: EtiquetaDisponivel[];
  marcadas: string[];
  aoFechar: () => void;
}) {
  const [marcadasAtual, setMarcadasAtual] = useState(new Set(marcadas));
  const [, iniciar] = useTransition();

  function alternar(etiquetaId: string) {
    const marcar = !marcadasAtual.has(etiquetaId);
    setMarcadasAtual((s) => {
      const novo = new Set(s);
      if (marcar) novo.add(etiquetaId);
      else novo.delete(etiquetaId);
      return novo;
    });
    iniciar(async () => {
      const fd = new FormData();
      fd.set("negocioId", negocioId);
      fd.set("etiquetaId", etiquetaId);
      fd.set("marcar", String(marcar));
      await alternarEtiqueta(fd);
    });
  }

  return (
    <Janela aberta aoFechar={aoFechar} titulo="Etiquetas do negócio">
      <p className="-mt-2 text-sm text-texto-2">Toque para marcar ou desmarcar. Salva na hora.</p>
      <div className="flex flex-wrap gap-2">
        {etiquetas.map((e) => {
          const marcada = marcadasAtual.has(e.id);
          const cor = e.cor ?? "#8a8a92";
          return (
            <button
              key={e.id}
              type="button"
              onClick={() => alternar(e.id)}
              aria-pressed={marcada}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-linha px-4 text-sm text-texto transition-[background-color,border-color] duration-200 ease-raion md:min-h-9"
              style={marcada ? { borderColor: cor, background: `color-mix(in srgb, ${cor} 16%, transparent)` } : undefined}
            >
              {marcada ? <Check size={14} style={{ color: cor }} aria-hidden /> : <span className="h-2 w-2 rounded-full" style={{ background: cor }} />}
              {e.nome}
            </button>
          );
        })}
      </div>
    </Janela>
  );
}
