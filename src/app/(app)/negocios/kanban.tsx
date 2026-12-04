"use client";

import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CalendarDays, Clock, MessageCircle, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { ModalComentarioEtapa, type RespostasEtapa } from "@/components/comentario-etapa";
import { MoverEtapa } from "@/components/mover-etapa";
import { NovoNegocio } from "@/components/novo-negocio";
import { SeloTemperatura } from "@/components/selo-temperatura";
import { linhaProximoPasso, textoChancePrevisto } from "@/lib/cartao-negocio";
import { chanceAjustada } from "@/lib/forecast";
import { perguntasAoAvancar, type PerguntaEtapa } from "@/lib/qualificacao";
import { formatarMoeda } from "@/lib/formatacao";
import type { TemperaturaNegocio } from "@/lib/temperatura";

export type Card = {
  id: string;
  numero: number;
  titulo: string;
  contato: string;
  responsavel: string;
  origem: string | null;
  valor: string;
  valorNumerico: number | null;
  etapaId: string;
  desde: string;
  atualizadoEm: string;
  /** Próxima tarefa em aberto do negócio. */
  tarefa: "atrasada" | "hoje" | "futura" | "nenhuma" | "desconhecida";
  tarefaTitulo: string | null;
  tarefaVenceEm: string | null;
  etiquetas: { id: string; nome: string; cor: string | null }[];
  /** Quantidade de notas/comentários do negócio. */
  comentarios: number;
  /** Só em negócio aberto; nulo quando não calculada. */
  temperatura: TemperaturaNegocio | null;
  /** Chance da etapa ajustada pela temperatura; nula quando a etapa não tem chance. Só em negócio aberto. */
  chance: number | null;
  /** Data prevista de fechamento (a informada ou a estimada pelo Forecast); nula sem data. */
  previsto: { data: string; estimada: boolean } | null;
  /** Dias sem atividade, só quando o negócio está na lista de parados da empresa. */
  diasSemAtividade: number | null;
  /** Respostas da qualificação, para a pergunta ao mover de etapa. */
  prazoInstalacao: string | null;
  eDecisor: boolean | null;
};

/** `ordem` e `chanceFechamento` (chance base da etapa) decidem se o avanço pergunta prazo e decisor. */
type Coluna = {
  id: string;
  nome: string;
  cor: string | null;
  inicial: boolean;
  ordem: number;
  chanceFechamento: number | null;
  fechaComo?: "ganho" | "perdido" | null;
};
export type EtiquetaDisponivel = { id: string; nome: string; cor: string | null };
type MotivoDisponivel = { id: string; nome: string };

export function Kanban({
  colunas,
  cards: iniciais,
  funilId,
  eletroposto = false,
  etiquetas,
  motivos = [],
}: {
  colunas: Coluna[];
  cards: Card[];
  funilId: string;
  /** "Adicionar negócio" pede a escolha entre solar e eletroposto. */
  eletroposto?: boolean;
  etiquetas: EtiquetaDisponivel[];
  motivos?: MotivoDisponivel[];
}) {
  const [cards, setCards] = useState(iniciais);
  const [movimentoPendente, setMovimentoPendente] = useState<
    { cardId: string; cliente: string; etapaId: string; etapaNome: string; fechaComo?: "ganho" | "perdido" | null; perguntas: PerguntaEtapa[] } | null
  >(null);
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  function aoSoltar(evento: DragEndEvent) {
    const cardId = String(evento.active.id);
    const destino = evento.over ? String(evento.over.id) : null;
    const card = cards.find((c) => c.id === cardId);
    const coluna = colunas.find((c) => c.id === destino);
    if (!card || !destino || !coluna || card.etapaId === destino) return;
    const origem = colunas.find((c) => c.id === card.etapaId);
    const perguntas = origem
      ? perguntasAoAvancar(
          origem,
          { ordem: coluna.ordem, chance: coluna.chanceFechamento, fechaComo: coluna.fechaComo },
          { prazo: card.prazoInstalacao, eDecisor: card.eDecisor },
        )
      : [];
    setMovimentoPendente({ cardId, cliente: card.contato, etapaId: destino, etapaNome: coluna.nome, fechaComo: coluna.fechaComo, perguntas });
  }

  /** Guarda no cartão o que foi respondido junto com a mudança, para a próxima mudança não perguntar de novo. */
  function aoGravarRespostas(cardId: string, respostas: RespostasEtapa) {
    setCards((cs) =>
      cs.map((c) =>
        c.id === cardId
          ? {
              ...c,
              prazoInstalacao: respostas.prazo ?? c.prazoInstalacao,
              eDecisor: respostas.decisor ?? c.eDecisor,
            }
          : c,
      ),
    );
  }

  function aoConcluirMovimento(respostas?: RespostasEtapa) {
    if (!movimentoPendente) return;
    const { cardId, etapaId } = movimentoPendente;
    const chanceBase = colunas.find((c) => c.id === etapaId)?.chanceFechamento ?? null;
    if (respostas) aoGravarRespostas(cardId, respostas);
    // Chance da etapa nova ajustada pela temperatura (a conta do servidor), em vez da da etapa de origem até revalidar;
    // mudar de etapa é atividade: o aviso de parado some.
    const chance = (c: Card) => (chanceBase == null ? null : chanceAjustada(chanceBase, c.temperatura?.temperatura ?? null));
    setCards((cs) =>
      cs.map((c) =>
        c.id === cardId ? { ...c, etapaId, desde: "agora", comentarios: c.comentarios + 1, diasSemAtividade: null, chance: chance(c) } : c,
      ),
    );
    setMovimentoPendente(null);
  }

  return (
    // `id` fixo: os ids de acessibilidade do dnd-kit (aria-describedby) saem iguais no servidor e no navegador.
    <DndContext id="kanban-negocios" sensors={sensores} onDragEnd={aoSoltar}>
      {/* Celular: uma coluna por vez, encaixando ao deslizar; no computador, rolagem livre. */}
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:snap-none md:px-0">
        {colunas.map((col) => (
          <ColunaKanban
            key={col.id}
            coluna={col}
            colunas={colunas}
            funilId={funilId}
            eletroposto={eletroposto}
            cards={cards.filter((c) => c.etapaId === col.id)}
            etiquetas={etiquetas}
            motivos={motivos}
            aoGravarRespostas={aoGravarRespostas}
          />
        ))}
      </div>
      {movimentoPendente && (
        <ModalComentarioEtapa
          negocioId={movimentoPendente.cardId}
          clienteNome={movimentoPendente.cliente}
          etapaId={movimentoPendente.etapaId}
          etapaNome={movimentoPendente.etapaNome}
          precisaMotivoPerda={movimentoPendente.fechaComo === "perdido"}
          motivos={motivos}
          perguntas={movimentoPendente.perguntas}
          aoConcluir={aoConcluirMovimento}
          aoCancelar={() => setMovimentoPendente(null)}
        />
      )}
    </DndContext>
  );
}

function ColunaKanban({
  coluna,
  colunas,
  cards,
  funilId,
  eletroposto,
  etiquetas,
  motivos,
  aoGravarRespostas,
}: {
  coluna: Coluna;
  colunas: Coluna[];
  cards: Card[];
  funilId: string;
  eletroposto: boolean;
  etiquetas: EtiquetaDisponivel[];
  motivos: MotivoDisponivel[];
  aoGravarRespostas: (cardId: string, respostas: RespostasEtapa) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id });
  const soma = cards.reduce((total, c) => total + (c.valorNumerico ?? 0), 0);
  return (
    <section
      ref={setNodeRef}
      aria-label={coluna.nome}
      className={`flex w-[85vw] max-w-80 shrink-0 snap-start flex-col gap-3 rounded-2xl p-2 transition-[background-color,box-shadow] duration-200 ease-raion md:w-72 ${
        // Faixa um pouco mais funda que o fundo nos dois temas: o cartão (superfície) fica sempre acima dela.
        isOver ? "bg-dourado/10 ring-2 ring-dourado/50" : "bg-[light-dark(rgb(15_15_16/0.04),rgb(0_0_0/0.35))]"
      }`}
    >
      <header className="flex flex-col gap-0.5 px-2 pt-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: coluna.cor ?? "var(--color-texto-2)" }} aria-hidden />
          <h2 className="truncate text-[15px] font-semibold tracking-tight text-texto" title={coluna.nome}>
            {coluna.nome}
          </h2>
          <span className="ml-auto shrink-0 rounded-full bg-superficie px-2 py-0.5 text-xs font-medium text-texto-2 tabular-nums">
            {cards.length}
          </span>
        </div>
        <p className="pl-4 text-xs text-texto-2 tabular-nums">{soma > 0 ? formatarMoeda(soma) : "Sem valor"}</p>
      </header>
      <div className="flex flex-col gap-2">
        {cards.map((c) => (
          <CardKanban key={c.id} card={c} colunas={colunas} etiquetas={etiquetas} motivos={motivos} aoGravarRespostas={aoGravarRespostas} />
        ))}
        {!cards.length && <p className="px-2 py-6 text-center text-xs text-texto-2">Nenhum negócio nesta etapa</p>}
        {coluna.inicial && (
          <NovoNegocio
            href={`/negocios/novo?funil=${funilId}&etapa=${coluna.id}`}
            eletroposto={eletroposto}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-medium text-texto-2 transition-colors duration-200 ease-raion hover:bg-superficie hover:text-texto md:min-h-9"
          >
            <Plus size={15} /> Adicionar negócio
          </NovoNegocio>
        )}
      </div>
    </section>
  );
}

/** Linha de baixo do cartão: a próxima tarefa (atrasada em destaque) ou o aviso de negócio parado sem próximo passo. */
function ProximoPasso({ card }: { card: Card }) {
  const linha = linhaProximoPasso(card, new Date());
  if (!linha) return null;
  if (linha.tipo === "parado") {
    return (
      <p className="mt-2.5 flex items-center gap-2 rounded-[10px] bg-fundo px-2.5 py-2 text-[13px] font-medium text-texto">
        <Clock size={14} className="shrink-0 text-dourado-texto" aria-hidden />
        {linha.texto}
      </p>
    );
  }
  const tom = { atrasada: "font-medium text-erro", hoje: "font-medium text-dourado-texto", futura: "text-texto", nenhuma: "text-texto", desconhecida: "text-texto" }[card.tarefa];
  return (
    <p className={`mt-2.5 flex items-center gap-2 border-t border-linha pt-2.5 text-[13px] ${tom}`}>
      <CalendarDays size={14} className="shrink-0" aria-hidden />
      <span title={card.tarefaTitulo ?? undefined} className="min-w-0 truncate">{linha.texto}</span>
    </p>
  );
}

function CardKanban({
  card,
  colunas,
  etiquetas,
  motivos,
  aoGravarRespostas,
}: {
  card: Card;
  colunas: Coluna[];
  etiquetas: EtiquetaDisponivel[];
  motivos: MotivoDisponivel[];
  aoGravarRespostas: (cardId: string, respostas: RespostasEtapa) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: card.id });
  const estilo = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  // Morno não ganha selo: o cartão só mostra a temperatura quando ela muda a prioridade.
  const seloVisivel = card.temperatura != null && card.temperatura.temperatura !== "morno";
  const textoChance = textoChancePrevisto(card.chance, card.previsto);
  const linhaVisivel = card.tarefaVenceEm != null || card.diasSemAtividade != null;
  return (
    <article
      ref={setNodeRef}
      style={estilo}
      {...listeners}
      {...attributes}
      className={`painel relative touch-manipulation p-3.5 text-sm transition-[translate,rotate,opacity] duration-200 ease-raion ${
        isDragging ? "z-10 rotate-[1.5deg] cursor-grabbing opacity-90" : "cursor-grab hover:-translate-y-0.5"
      }`}
    >
      <div className="absolute top-2.5 right-2 flex items-center gap-0.5">
        <Avatar nome={card.responsavel} tamanho={22} />
        <MoverEtapa
          negocioId={card.id}
          etapaAtualId={card.etapaId}
          etapas={colunas}
          compacto
          etiquetas={etiquetas}
          etiquetasMarcadas={card.etiquetas.map((e) => e.id)}
          motivos={motivos}
          negocio={{ prazoInstalacao: card.prazoInstalacao, eDecisor: card.eDecisor }}
          clienteNome={card.contato}
          aoGravarRespostas={(respostas) => aoGravarRespostas(card.id, respostas)}
        />
      </div>
      <Link
        href={`/negocios/${card.id}`}
        className="-m-1 block rounded-lg p-1 pr-20 focus-visible:ring-2 focus-visible:ring-dourado/60 focus-visible:outline-none md:pr-16"
      >
        <p className="truncate text-[15px] font-medium text-texto">{card.contato}</p>
        <p className="truncate text-[13px] text-texto-2">
          #{card.numero} · {card.titulo}
        </p>
      </Link>
      {(seloVisivel || textoChance) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-texto-2">
          {seloVisivel && card.temperatura && <SeloTemperatura valor={card.temperatura} />}
          {textoChance && <span>{textoChance}</span>}
        </div>
      )}
      {(card.origem || card.etiquetas.length > 0) && (
        <div className="mt-2 flex flex-wrap gap-1 text-xs">
          {card.origem && <span className="rounded-full bg-superficie-2 px-2 py-0.5 text-texto-2">{card.origem}</span>}
          {card.etiquetas.map((e) => (
            <span key={e.id} className="inline-flex items-center gap-1.5 rounded-full bg-superficie-2 px-2 py-0.5 text-texto">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: e.cor ?? "#8a8a92" }} aria-hidden />
              {e.nome}
            </span>
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center gap-x-2 border-t border-linha pt-2.5 text-xs text-texto-2">
        {card.valor && <span className="text-[13px] font-semibold text-texto tabular-nums">{card.valor}</span>}
        {card.comentarios > 0 && (
          <span className="flex items-center gap-0.5" title={`${card.comentarios} comentário(s)`}>
            <MessageCircle size={12} aria-hidden />
            {card.comentarios}
          </span>
        )}
        {!linhaVisivel && <span className="ml-auto px-2">{card.desde}</span>}
      </div>
      <ProximoPasso card={card} />
    </article>
  );
}
