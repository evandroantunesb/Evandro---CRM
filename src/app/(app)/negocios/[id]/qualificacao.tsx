"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { BotoesResposta } from "@/components/botoes-resposta";
import { SeloTemperatura } from "@/components/selo-temperatura";
import { Botao, CLASSE_ENTRADA, Mensagem, Selecao, Selo } from "@/components/ui";
import { enviarParaVendas, salvarRespostaPerfil } from "@/lib/acoes/negocios";
import { calcularStatusQualificacao, valorAposFalha, type CampoPerfil } from "@/lib/qualificacao";
import type { TemperaturaNegocio } from "@/lib/temperatura";
import { FORMAS_PAGAMENTO_QUALIF, PRAZOS_INSTALACAO_QUALIF, ROTULO_CURTO_PRAZO_INSTALACAO, type FormaPagamento, type PrazoInstalacaoQualif } from "@/lib/tipos";

type Bool = boolean | null;

const OPCOES_PRAZO = PRAZOS_INSTALACAO_QUALIF.map((p) => ({ valor: p, rotulo: ROTULO_CURTO_PRAZO_INSTALACAO[p] }));
/** "Ele mesmo" é decisor (`true`); "Com outra pessoa" é `false`. */
const OPCOES_DECISOR = [
  { valor: true, rotulo: "Ele mesmo" },
  { valor: false, rotulo: "Com outra pessoa" },
];
const OPCOES_ORCAMENTO = [
  { valor: true, rotulo: "Sim" },
  { valor: false, rotulo: "Não" },
];

/**
 * Leva o usuário a uma pergunta do perfil (id do `fieldset`, ex.: "pergunta-prazo"): abre o cartão recolhível
 * onde ela está, rola até ela e põe o foco na resposta marcada (ou na primeira opção). Sem a pergunta na tela, não faz nada.
 */
export function focarPergunta(id: string) {
  const pergunta = document.getElementById(id);
  if (!pergunta?.id.startsWith("pergunta-")) return;
  const cartao = pergunta.closest("details");
  if (cartao) cartao.open = true;
  pergunta.scrollIntoView({ block: "start" });
  (pergunta.querySelector<HTMLElement>("button[aria-pressed='true']:not(:disabled)") ?? pergunta.querySelector<HTMLElement>("button:not(:disabled)"))?.focus({ preventScroll: true });
}

/** "Enviar para vendas" (handoff SDR → vendedor). Só habilitado quando o negócio está qualificado. */
function EnviarParaVendas({ negocioId, habilitado, vendedores }: { negocioId: string; habilitado: boolean; vendedores: { id: string; nome: string }[] }) {
  const [resultado, acao, pendente] = useActionState(enviarParaVendas, null);
  return (
    <form action={acao} className="flex flex-col gap-2 rounded-lg border border-dourado/30 bg-dourado/5 p-3">
      <input type="hidden" name="negocioId" value={negocioId} />
      <span className="text-sm font-medium text-carvao">Enviar para vendas</span>
      {!habilitado && <span className="text-xs text-zinc-500">Qualifique o negócio (selo acima) antes de enviar.</span>}
      <div className="flex flex-wrap items-center gap-2">
        <Selecao name="paraMembroId" defaultValue="" disabled={!habilitado}>
          <option value="">Escolha o vendedor</option>
          {vendedores.map((v) => (
            <option key={v.id} value={v.id}>
              {v.nome}
            </option>
          ))}
        </Selecao>
        <Botao type="submit" variante="primario" disabled={!habilitado || pendente}>
          Enviar
        </Botao>
      </div>
      {resultado && <Mensagem resultado={resultado} />}
    </form>
  );
}


type Respostas = {
  prazo: PrazoInstalacaoQualif | null;
  decisor: Bool;
  pagamento: FormaPagamento | null;
  orcamento: Bool;
  participantes: string;
  observacoes: string;
};

/**
 * Perfil do lead em 4 perguntas de um toque (04/12/2026): prazo, decisor, forma de pagamento e orçamento de outra
 * empresa, mais observações. Cada toque salva só aquela resposta (`salvarRespostaPerfil`); a tela já mostra a
 * escolha e, se o servidor recusar, volta ao que estava salvo e diz o motivo. A temperatura vem do servidor.
 */
export function PerfilLead({
  negocio,
  telefoneContato,
  vendedores,
  temperatura,
  somenteLeitura,
  esconderEnvio,
}: {
  negocio: {
    id: string;
    qualifObjetivo: string | null;
    qualifPrazoInstalacao: string | null;
    qualifFormaPagamento: string | null;
    qualifOrcamentoOutraEmpresa: Bool;
    qualifEDecisor: Bool;
    qualifParticipantesDecisao: string | null;
    qualifObservacoes: string | null;
  };
  telefoneContato: string | null;
  vendedores: { id: string; nome: string }[];
  temperatura: TemperaturaNegocio | null;
  /** Motivo de o perfil não aceitar edição (negócio fechado ou arquivado), ou `null`. */
  somenteLeitura: string | null;
  /** O vendedor responsável não entrega o negócio a si mesmo: sem "Enviar para vendas". */
  esconderEnvio: boolean;
}) {
  const inicial: Respostas = {
    prazo: (negocio.qualifPrazoInstalacao as PrazoInstalacaoQualif | null) ?? null,
    decisor: negocio.qualifEDecisor,
    pagamento: (negocio.qualifFormaPagamento as FormaPagamento | null) ?? null,
    orcamento: negocio.qualifOrcamentoOutraEmpresa,
    participantes: negocio.qualifParticipantesDecisao ?? "",
    observacoes: negocio.qualifObservacoes ?? "",
  };
  const [respostas, setRespostas] = useState<Respostas>(inicial);
  const [aviso, setAviso] = useState<{ ok: boolean; mensagem: string } | null>(null);
  const [salvando, setSalvando] = useState(0);
  // Último valor que o servidor confirmou, por campo: é para onde os botões voltam se uma gravação falhar.
  const confirmado = useRef<Respostas>(inicial);
  // Gravação mais recente de cada campo: só ela decide o aviso e a volta ao valor confirmado.
  const ultima = useRef<Partial<Record<CampoPerfil, number>>>({});
  const contador = useRef(0);
  const fila = useRef<Partial<Record<CampoPerfil, Promise<unknown>>>>({});

  // Outra parte da ficha pode gravar respostas (ex.: "Salvar e mover" ao avançar de etapa): quando o servidor traz valores
  // novos, a tela os mostra. Fica de fora enquanto há gravação aqui em andamento e o texto que a pessoa está digitando.
  const aplicado = useRef<Respostas>(inicial);
  useEffect(() => {
    if (salvando > 0) return;
    const anterior = aplicado.current;
    aplicado.current = inicial;
    const novas: Partial<Respostas> = {};
    for (const chave of Object.keys(inicial) as (keyof Respostas)[]) {
      if (inicial[chave] === anterior[chave] || inicial[chave] === confirmado.current[chave]) continue;
      if ((chave === "participantes" || chave === "observacoes") && respostas[chave].trim() !== confirmado.current[chave].trim()) continue;
      Object.assign(novas, { [chave]: inicial[chave] });
    }
    if (!Object.keys(novas).length) return;
    confirmado.current = { ...confirmado.current, ...novas };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a tela espelha o que o servidor trouxe de outra parte da ficha
    setRespostas((r) => ({ ...r, ...novas }));
    // As chaves de `inicial` entram uma a uma: a mudança é de valor, não de identidade do objeto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salvando, inicial.prazo, inicial.decisor, inicial.pagamento, inicial.orcamento, inicial.participantes, inicial.observacoes]);

  const bloqueado = somenteLeitura != null;
  // Chegou por um link com a pergunta no endereço (ex.: "Responder" do bloco "O lead" vindo de outra aba): abre e foca.
  useEffect(() => {
    if (window.location.hash.startsWith("#pergunta-")) focarPergunta(window.location.hash.slice(1));
  }, []);
  const status = calcularStatusQualificacao(!!telefoneContato, respostas.prazo, respostas.decisor);
  const respondidas = [respostas.prazo, respostas.decisor, respostas.pagamento, respostas.orcamento].filter((r) => r != null).length;

  async function gravar<K extends keyof Respostas>(
    chave: K,
    campo: CampoPerfil,
    valor: Respostas[K],
    valorServidor: string | boolean | null,
    tipo: "botao" | "texto" = "botao",
  ) {
    setRespostas((r) => ({ ...r, [chave]: valor }));
    const numero = ++contador.current;
    ultima.current[campo] = numero;
    setSalvando((n) => n + 1);
    // Uma gravação por campo de cada vez e na ordem do toque: assim `confirmado` já reflete as anteriores quando esta responde.
    const envio = (fila.current[campo] ?? Promise.resolve()).then(async () => {
      try {
        return await salvarRespostaPerfil(negocio.id, campo, valorServidor);
      } catch {
        return { ok: false, mensagem: "Não foi possível salvar. Confira a conexão e toque de novo." };
      }
    });
    fila.current[campo] = envio;
    const r = (await envio) ?? { ok: false, mensagem: "Não foi possível salvar." };
    setSalvando((n) => n - 1);
    if (r.ok) confirmado.current = { ...confirmado.current, [chave]: valor };
    if (ultima.current[campo] !== numero) return;
    // Falha: o botão volta ao que o servidor tem agora; o texto digitado fica no campo (sem perder o que a pessoa escreveu).
    if (!r.ok) setRespostas((x) => ({ ...x, [chave]: valorAposFalha(tipo, confirmado.current[chave], x[chave]) }));
    setAviso(r);
  }

  /** Texto livre: salva ao sair do campo, só se mudou desde o último valor salvo. */
  function salvarTexto(chave: "participantes" | "observacoes", campo: CampoPerfil) {
    const texto = respostas[chave].trim();
    if (texto === confirmado.current[chave].trim()) return;
    void gravar(chave, campo, texto, texto === "" ? null : texto, "texto");
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          {temperatura && <SeloTemperatura valor={temperatura} detalhado />}
          <Selo tom={status.tom}>{status.rotulo}</Selo>
        </div>
        <p className="text-[13px] text-texto-2">{respondidas} de 4 respondidas · um toque em cada</p>
      </div>

      {bloqueado && (
        <p role="note" className="rounded-lg bg-superficie-2 px-3 py-2 text-sm text-texto-2">
          {somenteLeitura}
        </p>
      )}

      <BotoesResposta
        id="pergunta-prazo"
        legenda="Quando quer instalar?"
        opcoes={OPCOES_PRAZO}
        valor={respostas.prazo}
        aoMudar={(v) => void gravar("prazo", "qualif_prazo_instalacao", v, v)}
        desabilitado={bloqueado}
      />

      <div className="flex flex-col gap-3">
        <BotoesResposta
          id="pergunta-decisor"
          legenda="Quem decide?"
          opcoes={OPCOES_DECISOR}
          valor={respostas.decisor}
          aoMudar={(v) => void gravar("decisor", "qualif_e_decisor", v, v)}
          desabilitado={bloqueado}
        />
        {respostas.decisor === false && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-texto-2">Quem mais decide?</span>
            <input
              name="qualif_participantes_decisao"
              value={respostas.participantes}
              maxLength={200}
              readOnly={bloqueado}
              placeholder="Ex.: esposa, sócio"
              onChange={(e) => setRespostas((r) => ({ ...r, participantes: e.target.value }))}
              onBlur={() => salvarTexto("participantes", "qualif_participantes_decisao")}
              className={CLASSE_ENTRADA}
            />
          </label>
        )}
      </div>

      <BotoesResposta<FormaPagamento>
        id="pergunta-pagamento"
        legenda="Como pretende pagar?"
        opcoes={FORMAS_PAGAMENTO_QUALIF}
        valor={respostas.pagamento}
        aoMudar={(v) => void gravar("pagamento", "qualif_forma_pagamento", v, v)}
        desabilitado={bloqueado}
      />

      <BotoesResposta
        id="pergunta-orcamento"
        legenda="Tem orçamento de outra empresa?"
        opcoes={OPCOES_ORCAMENTO}
        valor={respostas.orcamento}
        aoMudar={(v) => void gravar("orcamento", "qualif_orcamento_outra_empresa", v, v)}
        desabilitado={bloqueado}
      />

      <div className="flex flex-col gap-2">
        {negocio.qualifObjetivo?.trim() && (
          <p className="text-sm text-texto-2">
            <span className="font-medium">Anotado antes:</span> {negocio.qualifObjetivo}
          </p>
        )}
        <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-texto">
          Observações
          <textarea
            name="qualif_observacoes"
            rows={3}
            value={respostas.observacoes}
            maxLength={2000}
            readOnly={bloqueado}
            placeholder="Ex.: quer reduzir a conta, esposa decide junto"
            onChange={(e) => setRespostas((r) => ({ ...r, observacoes: e.target.value }))}
            onBlur={() => salvarTexto("observacoes", "qualif_observacoes")}
            className={`${CLASSE_ENTRADA} min-h-[72px] resize-none text-sm font-normal`}
          />
        </label>
      </div>

      <div aria-live="polite" className="flex flex-col gap-1">
        {aviso && !aviso.ok ? (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {aviso.mensagem}
          </p>
        ) : (
          <p className="text-xs text-texto-2">
            {salvando > 0 ? "Salvando..." : "Salva ao tocar. As respostas mudam a temperatura na hora."}
            {aviso?.ok && salvando === 0 && <span className="sr-only"> {aviso.mensagem}</span>}
          </p>
        )}
      </div>

      {!esconderEnvio && !bloqueado && <EnviarParaVendas negocioId={negocio.id} habilitado={status.rotulo === "Qualificado"} vendedores={vendedores} />}
    </div>
  );
}
