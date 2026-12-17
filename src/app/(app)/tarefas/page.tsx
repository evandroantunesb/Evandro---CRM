import { AlertTriangle, CalendarClock, CheckCircle2, Clock3, type LucideIcon } from "lucide-react";
import { CabecalhoPagina, CLASSE_ACAO_CABECALHO } from "@/components/cabecalho-pagina";
import { NovaTarefa } from "@/components/nova-tarefa";
import {
  VISOES_CALENDARIO,
  dataValida,
  diaEmSaoPaulo,
  horaEmSaoPaulo,
  horaMais,
  intervaloDaVisao,
  limitesIso,
  somarDias,
  type VisaoCalendario,
} from "@/lib/calendario-tarefas";
import { carregarConfiguracao, fimDaSemana, formatarMoeda, inicioDoDia } from "@/lib/crm";
import { formatarDataHora, hojeEmSaoPaulo } from "@/lib/formatacao";
import { chanceAjustada } from "@/lib/forecast";
import { descreverAtividade } from "@/lib/linha-do-tempo";
import { exigirPapel } from "@/lib/sessao";
import { ATRIBUIR_TAREFA_A_OUTROS, RESPONSAVEL_COMERCIAL, TAREFAS, VER_TAREFAS_DE_OUTROS, pode } from "@/lib/permissoes";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ROTULO_TEMPERATURA, carregarTemperaturas } from "@/lib/temperatura";
import type { ResultadoTarefa, TipoTarefa } from "@/lib/tipos";
import { Calendario, type TarefaCalendario } from "./calendario";
import { FiltrosTarefas, type SituacaoVista } from "./filtros";
import { JanelaTarefa, type DetalheTarefa } from "./janela-tarefa";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tela Tarefas em calendário (15/12/2026): Mês, Semana e Agenda, filtro Exibir, janela Nova tarefa e janela Tarefa. */
export default async function Tarefas({ searchParams }: PageProps<"/tarefas">) {
  const { atual } = await exigirPapel(...TAREFAS);
  const filtros = await searchParams;
  const texto = (k: string) => (typeof filtros[k] === "string" ? (filtros[k] as string) : undefined);

  const podeVerOutros = pode(atual.papel, VER_TAREFAS_DE_OUTROS);
  // Padrão: as minhas. Admin e gestor podem ver de outro usuário ou de todos que enxergam ("").
  const responsavel = podeVerOutros ? (texto("responsavel") ?? atual.membroId) : atual.membroId;
  const visaoNaUrl = VISOES_CALENDARIO.includes(texto("visao") as VisaoCalendario);
  const visao: VisaoCalendario = visaoNaUrl ? (texto("visao") as VisaoCalendario) : "mes";
  const ver = texto("ver");
  // Padrão: abertas e concluídas (17/12/2026). A concluída fica no dia, riscada, e abre para ver ou ajustar.
  const situacao: SituacaoVista = ver === "concluidas" || ver === "abertas" ? ver : "todas";
  const hoje = hojeEmSaoPaulo();
  const dataUrl = texto("data");
  const ref = dataValida(dataUrl) ? dataUrl : hoje;
  const intervalo = intervaloDaVisao(visao, ref);
  const { desde, ate } = limitesIso(intervalo);
  const tarefaAberta = texto("tarefa");

  // Filtros que a navegação do calendário mantém (a visão e a data o próprio calendário põe).
  const parametros: Record<string, string> = {};
  if (podeVerOutros && texto("responsavel") !== undefined) parametros.responsavel = responsavel;
  if (situacao !== "todas") parametros.ver = situacao;
  const parametrosDaTela = { ...parametros, ...(visaoNaUrl ? { visao } : {}), data: ref };

  const config = await carregarConfiguracao(atual.empresaId);
  const supabase = await criarClienteServidor();
  const agora = new Date().getTime();
  const agoraIso = new Date(agora).toISOString();
  const amanhaIso = new Date(`${somarDias(hoje, 1)}T00:00:00-03:00`).toISOString();
  const inicioSemana = new Date(inicioDoDia(fimDaSemana() - 6 * 86_400_000)).toISOString();
  const campos = "id, titulo, tipo, vence_em, duracao_min, concluida_em, responsavel_id, negocios(id, numero, contatos(nome))";

  const listar = () => {
    const q = supabase.from("tarefas").select(campos).eq("empresa_id", atual.empresaId);
    return responsavel ? q.eq("responsavel_id", responsavel) : q;
  };
  const contar = () => {
    const q = supabase.from("tarefas").select("id", { count: "exact", head: true }).eq("empresa_id", atual.empresaId);
    return responsavel ? q.eq("responsavel_id", responsavel) : q;
  };

  let tarefasQ = listar().gte("vence_em", desde).lt("vence_em", ate).order("vence_em").limit(1000);
  if (situacao === "abertas") tarefasQ = tarefasQ.is("concluida_em", null);
  if (situacao === "concluidas") tarefasQ = tarefasQ.not("concluida_em", "is", null);
  // Agenda que começa hoje: as abertas de antes ficam num grupo "Atrasadas" no topo.
  const comAtrasadas = visao === "agenda" && intervalo.inicio === hoje && situacao !== "concluidas";

  const [tarefas, atrasadasAntes, kHoje, kAtrasadas, kProximas, kConcluidas, negociosAbertos] = await Promise.all([
    tarefasQ,
    comAtrasadas ? listar().is("concluida_em", null).lt("vence_em", desde).order("vence_em").limit(100) : null,
    contar().is("concluida_em", null).gte("vence_em", agoraIso).lt("vence_em", amanhaIso),
    contar().is("concluida_em", null).lt("vence_em", agoraIso),
    contar().is("concluida_em", null).gte("vence_em", amanhaIso),
    contar().not("concluida_em", "is", null).gte("concluida_em", inicioSemana),
    supabase
      .from("negocios")
      .select("id, numero, contatos(nome)")
      .eq("empresa_id", atual.empresaId)
      .eq("status", "aberto")
      .is("arquivado_em", null)
      .order("updated_at", { ascending: false })
      .limit(300),
  ]);

  const nomeMembro = new Map(config.membros.map((m) => [m.id, m.nome]));
  type Linha = NonNullable<typeof tarefas.data>[number];
  const paraCalendario = (t: Linha): TarefaCalendario => {
    const negocio = t.negocios as unknown as { numero: number; contatos: { nome: string } } | null;
    const hora = horaEmSaoPaulo(t.vence_em);
    const concluida = t.concluida_em != null;
    return {
      id: t.id,
      titulo: t.titulo,
      tipo: t.tipo as TipoTarefa,
      dia: diaEmSaoPaulo(t.vence_em),
      hora,
      horaFim: horaMais(hora, t.duracao_min),
      concluida,
      atrasada: !concluida && new Date(t.vence_em).getTime() < agora,
      cliente: negocio ? `${negocio.contatos.nome} #${negocio.numero}` : null,
      // O nome só ajuda quando a lista mistura pessoas.
      responsavel: responsavel === atual.membroId || !t.responsavel_id ? null : (nomeMembro.get(t.responsavel_id) ?? null),
    };
  };

  const responsaveis = pode(atual.papel, ATRIBUIR_TAREFA_A_OUTROS)
    ? config.membros.filter((m) => m.ativo && pode(m.papel, RESPONSAVEL_COMERCIAL))
    : [];
  const pessoas = podeVerOutros
    ? [
        { id: atual.membroId, nome: "Minhas tarefas" },
        { id: "", nome: "Todos que eu acompanho" },
        ...responsaveis.filter((m) => m.id !== atual.membroId),
      ]
    : [];
  const negocios = (negociosAbertos.data ?? []).map((n) => ({
    id: n.id,
    nome: `${(n.contatos as unknown as { nome: string }).nome} #${n.numero}`,
  }));

  async function carregarDetalhe(id: string): Promise<DetalheTarefa | null> {
    const { data: t } = await supabase
      .from("tarefas")
      .select("id, titulo, descricao, tipo, vence_em, duracao_min, concluida_em, resultado, responsavel_id, criado_por, negocio_id")
      .eq("id", id)
      .maybeSingle();
    if (!t) return null;
    const base: DetalheTarefa = {
      id: t.id,
      titulo: t.titulo,
      descricao: t.descricao,
      tipo: t.tipo as TipoTarefa,
      dia: diaEmSaoPaulo(t.vence_em),
      hora: horaEmSaoPaulo(t.vence_em),
      duracaoMin: t.duracao_min,
      concluida: t.concluida_em != null,
      resultado: (t.resultado as ResultadoTarefa | null) ?? null,
      responsavelId: t.responsavel_id,
      responsavelNome: t.responsavel_id ? (nomeMembro.get(t.responsavel_id) ?? null) : null,
      podeApagar: atual.papel === "admin" || t.criado_por === atual.membroId,
      negocio: null,
    };
    if (!t.negocio_id) return base;

    const [{ data: n }, { data: notas }, { data: atividades }, temperaturas] = await Promise.all([
      supabase
        .from("negocios")
        .select("id, numero, valor, etapa_id, consumo_medio_kwh, contatos(nome, telefone, cidade, uf)")
        .eq("id", t.negocio_id)
        .maybeSingle(),
      supabase
        .from("notas")
        .select("id, texto, autor_id, created_at")
        .eq("negocio_id", t.negocio_id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("atividades")
        .select("id, tipo, dados, created_at")
        .eq("negocio_id", t.negocio_id)
        .order("created_at", { ascending: false })
        .limit(30),
      carregarTemperaturas(supabase, [t.negocio_id]),
    ]);
    if (!n) return base;
    const contato = n.contatos as unknown as { nome: string; telefone: string | null; cidade: string | null; uf: string | null };
    const etapa = config.etapas.find((e) => e.id === n.etapa_id);
    const temperatura = temperaturas.get(n.id)?.temperatura ?? null;
    const mapa = <T extends { id: string; nome: string }>(xs: T[]) => new Map(xs.map((x) => [x.id, x.nome]));
    const [etapas, origens, motivos] = [mapa(config.etapas), mapa(config.origens), mapa(config.motivos)];
    const nomes = {
      etapa: (i: string) => etapas.get(i) ?? "etapa removida",
      origem: (i: string) => origens.get(i) ?? "origem removida",
      membro: (i: string) => nomeMembro.get(i) ?? "usuário removido",
      motivo: (i: string) => motivos.get(i) ?? "motivo removido",
    };
    return {
      ...base,
      negocio: {
        id: n.id,
        numero: n.numero,
        cliente: contato.nome,
        telefone: contato.telefone,
        cidade: [contato.cidade, contato.uf].filter(Boolean).join("/") || null,
        etapa: etapa?.nome ?? "etapa removida",
        valor: n.valor != null ? formatarMoeda(n.valor) : null,
        temperatura: temperatura
          ? `${ROTULO_TEMPERATURA[temperatura]}${etapa?.chanceFechamento != null ? ` · ${chanceAjustada(etapa.chanceFechamento, temperatura)}%` : ""}`
          : null,
        consumo: n.consumo_medio_kwh != null ? `${Number(n.consumo_medio_kwh).toLocaleString("pt-BR")} kWh/mês` : null,
        notas: (notas ?? []).map((x) => ({
          id: x.id,
          texto: x.texto,
          autor: x.autor_id ? nomes.membro(x.autor_id) : "usuário removido",
          quando: formatarDataHora(x.created_at),
        })),
        historico: (atividades ?? []).map((a) => ({
          id: a.id,
          texto: descreverAtividade(a.tipo, a.dados, nomes),
          quando: formatarDataHora(a.created_at),
        })),
      },
    };
  }

  const detalhe = tarefaAberta && UUID.test(tarefaAberta) ? await carregarDetalhe(tarefaAberta) : null;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <CabecalhoPagina
        sobretitulo="Agenda"
        titulo="Tarefas"
        descricao="Acompanhe suas atividades do dia e próximos compromissos."
        acoes={
          <>
            <FiltrosTarefas parametros={parametrosDaTela} situacao={situacao} pessoas={pessoas} responsavel={responsavel} />
            <NovaTarefa negocios={negocios} responsaveis={responsaveis} responsavelPadrao={atual.membroId} classeBotao={CLASSE_ACAO_CABECALHO} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTarefa Icone={CalendarClock} tom="ambar" valor={kHoje.count ?? 0} legenda="Hoje" />
        <KpiTarefa Icone={AlertTriangle} tom="vermelho" valor={kAtrasadas.count ?? 0} legenda="Atrasadas" />
        <KpiTarefa Icone={Clock3} tom="neutro" valor={kProximas.count ?? 0} legenda="Próximas" />
        <KpiTarefa Icone={CheckCircle2} tom="verde" valor={kConcluidas.count ?? 0} legenda="Concluídas na semana" />
      </div>

      <Calendario
        visao={visao}
        visaoNaUrl={visaoNaUrl}
        intervalo={intervalo}
        hoje={hoje}
        tarefas={(tarefas.data ?? []).map(paraCalendario)}
        atrasadasAntes={(atrasadasAntes?.data ?? []).map(paraCalendario)}
        parametros={parametros}
      />

      {detalhe && (
        <JanelaTarefa
          key={detalhe.id}
          tarefa={detalhe}
          hoje={hoje}
          responsaveis={responsaveis}
          hrefFechar={`/tarefas?${new URLSearchParams(parametrosDaTela).toString()}`}
        />
      )}
    </div>
  );
}

const TOM_KPI = {
  neutro: "bg-zinc-100 text-zinc-600",
  vermelho: "bg-red-50 text-red-700",
  ambar: "bg-amber-50 text-amber-700",
  verde: "bg-green-50 text-green-700",
};

/** Card de indicador da tela de Tarefas: mesmo formato visual dos KPIs da Início, com cor por situação. */
function KpiTarefa({ Icone, tom, valor, legenda }: { Icone: LucideIcon; tom: keyof typeof TOM_KPI; valor: number; legenda: string }) {
  return (
    <div className="flex min-h-[112px] flex-col gap-2 painel p-4">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${TOM_KPI[tom]}`}>
        <Icone size={17} />
      </span>
      <div>
        <p className="text-xs font-medium text-zinc-500">{legenda}</p>
        <p className="text-2xl font-semibold text-zinc-900 [font-variant-numeric:tabular-nums]">{valor}</p>
      </div>
      <p className="text-xs text-zinc-500">{valor === 1 ? "tarefa" : "tarefas"}</p>
    </div>
  );
}
