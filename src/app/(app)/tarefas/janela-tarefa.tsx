"use client";

import { CalendarDays, MessageCircle, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Janela } from "@/components/janela";
import { CLASSE_ROTULO_TAREFA, LIMITE_TITULO_TAREFA } from "@/components/nova-tarefa";
import { EscolhaTipoTarefa } from "@/components/tipo-tarefa";
import { CLASSE_ENTRADA, Mensagem } from "@/components/ui";
import { editarTarefa, type EdicaoTarefa } from "@/lib/acoes/tarefas";
import { dataPorExtenso, horaMais, somarDias } from "@/lib/calendario-tarefas";
import { DURACOES_TAREFA, ROTULO_DURACAO_TAREFA, type ResultadoAcao, type ResultadoTarefa, type TipoTarefa } from "@/lib/tipos";
import { PainelNegocio, RodapeTarefa } from "./painel-tarefa";

export type DetalheTarefa = {
  id: string;
  titulo: string;
  descricao: string | null;
  tipo: TipoTarefa;
  dia: string;
  hora: string;
  duracaoMin: number;
  concluida: boolean;
  resultado: ResultadoTarefa | null;
  responsavelId: string | null;
  responsavelNome: string | null;
  podeApagar: boolean;
  negocio: {
    id: string;
    numero: number;
    cliente: string;
    telefone: string | null;
    cidade: string | null;
    etapa: string;
    valor: string | null;
    temperatura: string | null;
    consumo: string | null;
    notas: { id: string; texto: string; autor: string; quando: string }[];
    historico: { id: number; texto: string; quando: string }[];
  } | null;
};

/**
 * Janela Tarefa, aberta pelo calendário (`?tarefa=<id>`). Cada campo salva sozinho ao sair dele ou ao escolher; os
 * botões de reagendar mudam só a data e mantêm o horário. Concluída ainda deixa ajustar título, descrição e notas
 * (17/12/2026); tipo, data e responsável pedem "Reabrir". Concluir fecha a janela.
 * Notas vão para o negócio (contam como atividade), não ficam presas à tarefa.
 */
export function JanelaTarefa({
  tarefa,
  hoje,
  responsaveis,
  hrefFechar,
}: {
  tarefa: DetalheTarefa;
  hoje: string;
  /** Vazio quando quem vê não pode passar a tarefa para outra pessoa. */
  responsaveis: { id: string; nome: string }[];
  hrefFechar: string;
}) {
  const router = useRouter();
  const fechar = () => router.push(hrefFechar, { scroll: false });
  const [salvo, setSalvo] = useState<ResultadoAcao>(null);
  const [salvando, iniciar] = useTransition();
  // Título e descrição se ajustam sempre; o resto só com a tarefa aberta.
  const editavel = !tarefa.concluida;

  const salvar = (campos: EdicaoTarefa) =>
    iniciar(async () => {
      setSalvo(await editarTarefa(tarefa.id, campos));
    });

  const n = tarefa.negocio;
  return (
    <Janela aberta aoFechar={fechar} titulo="Tarefa" largura={n ? "5xl" : "xl"}>
      <div className={`-mx-5 grid border-t border-linha md:-mx-6 ${n ? "md:grid-cols-2" : ""}`}>
        <div className={`flex min-w-0 flex-col gap-4 px-5 py-4 md:px-6 ${n ? "border-b border-linha md:border-r md:border-b-0" : ""}`}>
          <EscolhaTipoTarefa valor={tarefa.tipo} aoEscolher={(tipo) => salvar({ tipo })} desabilitado={!editavel || salvando} />
          <CampoTexto
            key={`t${tarefa.titulo}`}
            rotulo="Título"
            valor={tarefa.titulo}
            editavel
            limite={LIMITE_TITULO_TAREFA}
            classe="font-titulo text-xl font-semibold tracking-tight"
            aoSalvar={(titulo) => salvar({ titulo })}
          />
          <CampoTexto
            key={`d${tarefa.descricao}`}
            rotulo="Descrição"
            valor={tarefa.descricao ?? ""}
            editavel
            multilinha
            limite={2000}
            vazio="Sem descrição."
            classe="text-sm text-zinc-700"
            aoSalvar={(descricao) => salvar({ descricao })}
          />
          {salvo && !salvo.ok && <Mensagem resultado={salvo} />}

          <Bloco icone={<CalendarDays size={16} aria-hidden />}>
            <p className="text-sm font-semibold">
              {dataPorExtenso(tarefa.dia)} · {tarefa.hora} às {horaMais(tarefa.hora, tarefa.duracaoMin)}
            </p>
            {editavel && <Reagendar tarefa={tarefa} hoje={hoje} salvando={salvando} salvar={salvar} />}
          </Bloco>

          {n && (
            <Bloco icone={<UserRound size={16} aria-hidden />}>
              <p className="text-sm font-semibold">{n.cliente}</p>
              {(n.telefone || n.cidade) && (
                <p className="text-[13px] text-texto-2">{[n.telefone, n.cidade].filter(Boolean).join(" · ")}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {linkWhatsApp(n.telefone) && (
                  <a
                    href={linkWhatsApp(n.telefone)!}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-energia px-3.5 text-[13px] font-semibold text-white hover:brightness-110"
                  >
                    <MessageCircle size={16} aria-hidden />
                    WhatsApp
                  </a>
                )}
                <Link href={`/negocios/${n.id}`} className={CLASSE_BOTAO_LEVE}>
                  Abrir negócio #{n.numero} →
                </Link>
              </div>
            </Bloco>
          )}

          <Bloco icone={<UsersRound size={16} aria-hidden />}>
            {responsaveis.length > 0 && editavel ? (
              <label className={CLASSE_ROTULO_TAREFA}>
                Responsável
                <select
                  defaultValue={tarefa.responsavelId ?? ""}
                  disabled={salvando}
                  onChange={(e) => salvar({ responsavel_id: e.target.value })}
                  className={`${CLASSE_ENTRADA} text-sm`}
                >
                  {responsaveis.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nome}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="text-sm">
                <span className="text-texto-2">Responsável: </span>
                <span className="font-medium">{tarefa.responsavelNome ?? "ninguém"}</span>
              </p>
            )}
          </Bloco>
        </div>

        {n && <PainelNegocio negocio={n} />}
      </div>

      <RodapeTarefa tarefa={tarefa} aoApagar={fechar} aoConcluir={fechar} />
    </Janela>
  );
}

const CLASSE_BOTAO_LEVE =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-linha bg-superficie px-3.5 text-[13px] font-medium text-texto transition-colors duration-200 ease-raion hover:bg-superficie-2 focus-visible:ring-2 focus-visible:ring-dourado/60 focus-visible:outline-none disabled:opacity-50";

function linkWhatsApp(telefone: string | null) {
  const digitos = (telefone ?? "").replace(/\D/g, "");
  if (digitos.length < 10) return null;
  return `https://wa.me/${digitos.length <= 11 ? `55${digitos}` : digitos}`;
}

function Bloco({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-t border-[#efece5] pt-3.5">
      <span className="mt-0.5 text-dourado-texto">{icone}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">{children}</div>
    </div>
  );
}

/** Texto que se edita no lugar: parece texto, vira campo ao tocar e salva ao sair (só se mudou). */
function CampoTexto({
  rotulo,
  valor,
  editavel,
  multilinha = false,
  limite,
  vazio,
  classe,
  aoSalvar,
}: {
  rotulo: string;
  valor: string;
  editavel: boolean;
  multilinha?: boolean;
  limite: number;
  vazio?: string;
  classe: string;
  aoSalvar: (valor: string) => void;
}) {
  const [texto, setTexto] = useState(valor);
  const sair = () => {
    if (texto.trim() !== valor.trim()) aoSalvar(texto);
  };
  if (!editavel) {
    return <p className={`${classe} whitespace-pre-wrap ${valor ? "" : "text-texto-2"}`}>{valor || vazio}</p>;
  }
  const comum = {
    "aria-label": rotulo,
    value: texto,
    maxLength: limite,
    placeholder: vazio ? `${vazio} Toque para escrever.` : undefined,
    onBlur: sair,
    className: `-mx-2 rounded-lg border border-transparent bg-transparent px-2 py-1 outline-none transition-colors duration-200 ease-raion hover:border-linha focus:border-dourado focus:bg-superficie focus:ring-2 focus:ring-dourado/20 ${classe}`,
  };
  return multilinha ? (
    <textarea {...comum} rows={Math.min(6, Math.max(2, texto.split("\n").length))} onChange={(e) => setTexto(e.target.value)} className={`${comum.className} resize-y`} />
  ) : (
    <input {...comum} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
  );
}

/** Botões de reagendar (mantêm o horário) e "Outra data…", que abre data, horário e duração. */
function Reagendar({
  tarefa,
  hoje,
  salvando,
  salvar,
}: {
  tarefa: DetalheTarefa;
  hoje: string;
  salvando: boolean;
  salvar: (campos: EdicaoTarefa) => void;
}) {
  const [outra, setOutra] = useState(false);
  const atalhos = [
    { rotulo: "Amanhã", dias: 1 },
    { rotulo: "+2 dias", dias: 2 },
    { rotulo: "Próx. semana", dias: 7 },
  ];
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {atalhos.map((a) => (
          <button
            key={a.rotulo}
            type="button"
            disabled={salvando}
            onClick={() => salvar({ data: somarDias(hoje, a.dias), horario: tarefa.hora })}
            className={CLASSE_BOTAO_LEVE}
          >
            {a.rotulo}
          </button>
        ))}
        <button type="button" aria-expanded={outra} onClick={() => setOutra((v) => !v)} className={CLASSE_BOTAO_LEVE}>
          Outra data…
        </button>
      </div>
      {outra && (
        <div key={`${tarefa.dia}${tarefa.hora}${tarefa.duracaoMin}`} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <label className={`${CLASSE_ROTULO_TAREFA} col-span-2 sm:col-span-1`}>
            Data
            <input
              type="date"
              defaultValue={tarefa.dia}
              disabled={salvando}
              onBlur={(e) => e.target.value && e.target.value !== tarefa.dia && salvar({ data: e.target.value, horario: tarefa.hora })}
              className={`${CLASSE_ENTRADA} text-sm`}
            />
          </label>
          <label className={CLASSE_ROTULO_TAREFA}>
            Horário
            <input
              type="time"
              defaultValue={tarefa.hora}
              disabled={salvando}
              onBlur={(e) => e.target.value && e.target.value !== tarefa.hora && salvar({ data: tarefa.dia, horario: e.target.value })}
              className={`${CLASSE_ENTRADA} text-sm`}
            />
          </label>
          <label className={CLASSE_ROTULO_TAREFA}>
            Duração
            <select
              defaultValue={tarefa.duracaoMin}
              disabled={salvando}
              onChange={(e) => salvar({ duracao_min: Number(e.target.value) })}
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
      )}
    </>
  );
}
