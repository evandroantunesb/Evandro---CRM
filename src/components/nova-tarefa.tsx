"use client";

import { Plus } from "lucide-react";
import { useActionState, useEffect, useId, useState } from "react";
import { Janela } from "@/components/janela";
import { EscolhaTipoTarefa } from "@/components/tipo-tarefa";
import { Botao, CLASSE_ENTRADA, Mensagem } from "@/components/ui";
import { criarTarefa } from "@/lib/acoes/tarefas";
import { horaMais } from "@/lib/calendario-tarefas";
import { DURACOES_TAREFA, ROTULO_DURACAO_TAREFA, type TipoTarefa } from "@/lib/tipos";

type Opcao = { id: string; nome: string };

export const LIMITE_TITULO_TAREFA = 100;

/** Próxima hora cheia em Brasília: data ("2026-12-15") e hora ("15:00"). */
function proximaHora() {
  const local = new Date(Date.now() + 3600e3 - 3 * 3600e3).toISOString();
  return { data: local.slice(0, 10), horario: `${local.slice(11, 13)}:00` };
}

export const CLASSE_ROTULO_TAREFA = "flex flex-col gap-1.5 text-[13px] font-medium text-texto-2";

/**
 * Botão "Nova tarefa" que abre a janela de criação. Na tela Tarefas dá para ligar a um negócio (lista `negocios`);
 * na ficha do negócio ele já vem fixo (`negocioId`).
 */
export function NovaTarefa({
  negocioId,
  negocios,
  responsaveis,
  responsavelPadrao,
  classeBotao,
}: {
  negocioId?: string;
  negocios?: Opcao[];
  responsaveis: Opcao[];
  responsavelPadrao?: string | null;
  classeBotao?: string;
}) {
  const [aberta, setAberta] = useState(false);
  // Muda a cada abertura: o formulário nasce limpo, com a próxima hora cheia.
  const [abertura, setAbertura] = useState(0);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAbertura((n) => n + 1);
          setAberta(true);
        }}
        className={
          classeBotao ??
          "inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-acao px-5 text-sm font-semibold text-sobre-acao transition-colors duration-200 ease-raion hover:bg-acao-forte md:min-h-10"
        }
      >
        <Plus size={16} aria-hidden />
        Nova tarefa
      </button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo="Nova tarefa" largura="xl" fechaSoPelosBotoes>
        {aberta && (
          <FormularioTarefa
            key={abertura}
            negocioId={negocioId}
            negocios={negocios}
            responsaveis={responsaveis}
            responsavelPadrao={responsavelPadrao}
            aoTerminar={() => setAberta(false)}
          />
        )}
      </Janela>
    </>
  );
}

function FormularioTarefa({
  negocioId,
  negocios,
  responsaveis,
  responsavelPadrao,
  aoTerminar,
}: {
  negocioId?: string;
  negocios?: Opcao[];
  responsaveis: Opcao[];
  responsavelPadrao?: string | null;
  aoTerminar: () => void;
}) {
  const [resultado, acao, pendente] = useActionState(criarTarefa, null);
  const [inicial] = useState(proximaHora);
  const [tipo, setTipo] = useState<TipoTarefa>("ligacao");
  const [titulo, setTitulo] = useState("");
  const [horario, setHorario] = useState(inicial.horario);
  const [duracao, setDuracao] = useState(30);
  const [negocioTexto, setNegocioTexto] = useState("");
  const idLista = useId();
  const negocioDigitado = negocioTexto.trim();
  const negocioEscolhido = negocios?.find((n) => n.nome === negocioDigitado);
  const negocioInvalido = negocioDigitado !== "" && !negocioEscolhido;

  useEffect(() => {
    if (resultado?.ok) aoTerminar();
  }, [resultado, aoTerminar]);

  return (
    <form action={acao} className="flex flex-col gap-4">
      <EscolhaTipoTarefa valor={tipo} aoEscolher={setTipo} name="tipo" />
      <label className={CLASSE_ROTULO_TAREFA}>
        <span className="flex justify-between">
          Título
          <span className="font-normal tabular-nums">
            {titulo.length}/{LIMITE_TITULO_TAREFA}
          </span>
        </span>
        <input
          name="titulo"
          required
          minLength={2}
          maxLength={LIMITE_TITULO_TAREFA}
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Ex.: ligar para retomar a proposta"
          data-foco-inicial
          className={`${CLASSE_ENTRADA} text-sm`}
        />
      </label>
      <label className={CLASSE_ROTULO_TAREFA}>
        Descrição
        <textarea
          name="descricao"
          rows={3}
          maxLength={2000}
          placeholder="O que combinar, o que levar…"
          className={`${CLASSE_ENTRADA} resize-y text-sm`}
        />
      </label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className={`${CLASSE_ROTULO_TAREFA} col-span-2 sm:col-span-1`}>
          Data
          <input type="date" name="data" required defaultValue={inicial.data} className={`${CLASSE_ENTRADA} text-sm`} />
        </label>
        <label className={CLASSE_ROTULO_TAREFA}>
          Horário
          <input
            type="time"
            name="horario"
            required
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
            className={`${CLASSE_ENTRADA} text-sm`}
          />
        </label>
        <label className={CLASSE_ROTULO_TAREFA}>
          Duração
          <select
            name="duracao_min"
            value={duracao}
            onChange={(e) => setDuracao(Number(e.target.value))}
            className={`${CLASSE_ENTRADA} text-sm`}
          >
            {DURACOES_TAREFA.map((d) => (
              <option key={d} value={d}>
                {ROTULO_DURACAO_TAREFA[d]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {/^\d{2}:\d{2}$/.test(horario) && (
        <p className="-mt-2 text-[13px] text-texto-2">Termina às {horaMais(horario, duracao)}.</p>
      )}
      {(responsaveis.length > 0 || negocios) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {responsaveis.length > 0 && (
            <label className={CLASSE_ROTULO_TAREFA}>
              Responsável
              <select name="responsavel_id" defaultValue={responsavelPadrao ?? ""} className={`${CLASSE_ENTRADA} text-sm`}>
                {responsaveis.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          {negocios && (
            <label className={CLASSE_ROTULO_TAREFA}>
              Negócio (opcional)
              <input
                list={idLista}
                value={negocioTexto}
                onChange={(e) => setNegocioTexto(e.target.value)}
                placeholder="Digite o nome do cliente"
                aria-invalid={negocioInvalido || undefined}
                className={`${CLASSE_ENTRADA} text-sm`}
              />
              <datalist id={idLista}>
                {negocios.map((n) => (
                  <option key={n.id} value={n.nome} />
                ))}
              </datalist>
              {negocioInvalido && (
                <span className="text-xs font-normal text-erro">Escolha um negócio da lista ou deixe em branco.</span>
              )}
            </label>
          )}
        </div>
      )}
      {(negocioId || negocioEscolhido) && <input type="hidden" name="negocioId" value={negocioId ?? negocioEscolhido?.id} />}
      <p className="text-[13px] text-texto-2">Com o Google Agenda ligado, a tarefa vai para lá com o horário e a duração.</p>
      {resultado && !resultado.ok && <Mensagem resultado={resultado} />}
      <div className="flex justify-end gap-2 border-t border-linha pt-4">
        <Botao type="button" variante="secundario" onClick={aoTerminar}>
          Cancelar
        </Botao>
        <Botao type="submit" disabled={pendente || negocioInvalido}>
          {pendente ? "Agendando…" : "Agendar tarefa"}
        </Botao>
      </div>
    </form>
  );
}
