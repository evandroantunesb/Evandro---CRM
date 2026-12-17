"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prazoParaIso } from "@/lib/crm";
import { mensagemErro } from "@/lib/erros";
import { apagarEvento, atualizarEvento, criarEvento, obterAccessToken, refreshTokenDoMembro } from "@/lib/google-agenda";
import { exigirPapel } from "@/lib/sessao";
import { ATRIBUIR_TAREFA_A_OUTROS, TAREFAS, pode } from "@/lib/permissoes";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";
import { DURACOES_TAREFA, RESULTADOS_TAREFA, TIPOS_TAREFA, type ResultadoAcao } from "@/lib/tipos";

type ClienteServidor = Awaited<ReturnType<typeof criarClienteServidor>>;
type Evento = { titulo: string; descricao: string | null; vence_em: string; duracao_min: number };

/** Evento da Agenda: o prazo da tarefa é o início e a duração dá o fim. */
function horarioEvento(t: Evento) {
  const inicio = new Date(t.vence_em);
  const fim = new Date(inicio.getTime() + t.duracao_min * 60 * 1000);
  return { titulo: t.titulo, descricao: t.descricao ?? undefined, inicioIso: inicio.toISOString(), fimIso: fim.toISOString() };
}

async function tokenDaAgenda(responsavelId: string | null) {
  if (!responsavelId) return null;
  const refreshToken = await refreshTokenDoMembro(criarClienteAdmin(), responsavelId);
  return refreshToken ? obterAccessToken(refreshToken) : null;
}

/** Cria o evento na Agenda do responsável, se ele tiver a conta conectada. Nunca falha a criação da tarefa. */
async function sincronizarCriacao(supabase: ClienteServidor, tarefaId: string, responsavelId: string | null, tarefa: Evento) {
  try {
    const accessToken = await tokenDaAgenda(responsavelId);
    if (!accessToken) return;
    const eventoId = await criarEvento(accessToken, horarioEvento(tarefa));
    if (eventoId) await supabase.from("tarefas").update({ google_evento_id: eventoId }).eq("id", tarefaId);
  } catch {
    // Falha na integração nunca deve impedir a criação da tarefa.
  }
}

/** Apaga o evento correspondente na Agenda do responsável, se houver. Best-effort. */
async function sincronizarExclusao(responsavelId: string | null, eventoId: string | null) {
  if (!eventoId) return;
  try {
    const accessToken = await tokenDaAgenda(responsavelId);
    if (accessToken) await apagarEvento(accessToken, eventoId);
  } catch {
    // Best-effort.
  }
}

/** Leva a edição para a Agenda: mesmo responsável atualiza o evento; outro responsável tira de uma agenda e põe na outra. */
async function sincronizarEdicao(
  supabase: ClienteServidor,
  tarefaId: string,
  antes: { responsavel_id: string | null; google_evento_id: string | null },
  depois: Evento & { responsavel_id: string | null },
) {
  try {
    if (antes.responsavel_id !== depois.responsavel_id) {
      await sincronizarExclusao(antes.responsavel_id, antes.google_evento_id);
      if (antes.google_evento_id) await supabase.from("tarefas").update({ google_evento_id: null }).eq("id", tarefaId);
      await sincronizarCriacao(supabase, tarefaId, depois.responsavel_id, depois);
      return;
    }
    if (!antes.google_evento_id) return;
    const accessToken = await tokenDaAgenda(depois.responsavel_id);
    if (accessToken) await atualizarEvento(accessToken, antes.google_evento_id, horarioEvento(depois));
  } catch {
    // Best-effort.
  }
}

const uuidOpcional = z
  .string()
  .optional()
  .transform((v) => v || null)
  .pipe(z.string().uuid().nullable());

const campoTitulo = z.string().trim().min(2, "Descreva a tarefa").max(200, "Título muito longo");
const campoDescricao = z
  .string()
  .trim()
  .max(2000, "Descrição muito longa (máximo 2.000 caracteres)")
  .transform((v) => v || null);
const campoData = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data");
const campoHorario = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe o horário");
const campoDuracao = z.coerce
  .number()
  .refine((v): v is (typeof DURACOES_TAREFA)[number] => (DURACOES_TAREFA as readonly number[]).includes(v), "Duração inválida");

const esquemaTarefa = z.object({
  negocioId: uuidOpcional,
  titulo: campoTitulo,
  descricao: z
    .string()
    .optional()
    .transform((v) => v ?? "")
    .pipe(campoDescricao),
  tipo: z.enum(TIPOS_TAREFA),
  data: campoData,
  horario: campoHorario,
  duracao_min: campoDuracao,
  responsavel_id: uuidOpcional,
});

function atualizarTelas(negocioId: string | null) {
  revalidatePath("/tarefas");
  revalidatePath("/inicio");
  revalidatePath("/negocios");
  if (negocioId) revalidatePath(`/negocios/${negocioId}`);
}

async function avisarResponsavel(empresaId: string, responsavelId: string, titulo: string) {
  await criarClienteAdmin().from("notificacoes").insert({
    empresa_id: empresaId,
    membro_id: responsavelId,
    tipo: "tarefa_atribuida",
    mensagem: `Nova tarefa atribuída: "${titulo}"`,
    link: "/tarefas",
  });
}

export async function criarTarefa(_: ResultadoAcao, formData: FormData): Promise<ResultadoAcao> {
  const { atual } = await exigirPapel(...TAREFAS);
  const dados = esquemaTarefa.safeParse(Object.fromEntries(formData));
  if (!dados.success) return { ok: false, mensagem: dados.error.issues[0].message };
  const d = dados.data;

  const supabase = await criarClienteServidor();
  const venceEmIso = prazoParaIso(`${d.data}T${d.horario}`);
  // Só admin e gestor atribuem tarefa a outra pessoa; os demais criam para si. O banco também confere.
  const responsavelId = pode(atual.papel, ATRIBUIR_TAREFA_A_OUTROS) ? (d.responsavel_id ?? atual.membroId) : atual.membroId;
  const { data: tarefa, error } = await supabase
    .from("tarefas")
    .insert({
      empresa_id: atual.empresaId,
      negocio_id: d.negocioId,
      titulo: d.titulo,
      descricao: d.descricao,
      tipo: d.tipo,
      vence_em: venceEmIso,
      duracao_min: d.duracao_min,
      responsavel_id: responsavelId,
    })
    .select("id")
    .single();
  if (error) return { ok: false, mensagem: mensagemErro(error, "Não foi possível criar a tarefa.") };

  await sincronizarCriacao(supabase, tarefa.id, responsavelId, {
    titulo: d.titulo,
    descricao: d.descricao,
    vence_em: venceEmIso,
    duracao_min: d.duracao_min,
  });
  if (responsavelId !== atual.membroId) await avisarResponsavel(atual.empresaId, responsavelId, d.titulo);

  atualizarTelas(d.negocioId);
  return { ok: true, mensagem: "Tarefa criada." };
}

const esquemaEdicao = z
  .object({
    titulo: campoTitulo,
    descricao: campoDescricao,
    tipo: z.enum(TIPOS_TAREFA),
    data: campoData,
    horario: campoHorario,
    duracao_min: campoDuracao,
    responsavel_id: z.string().uuid(),
  })
  .partial()
  .refine((d) => (d.data === undefined) === (d.horario === undefined), "Informe data e horário juntos");

export type EdicaoTarefa = z.input<typeof esquemaEdicao>;

/**
 * Edita uma tarefa pela janela Tarefa. Cada campo salva sozinho ao sair dele, então chega só o que mudou.
 * Concluída aceita só título e descrição (Evandro, 17/12/2026); tipo, data, duração e responsável pedem reabrir, para o
 * resultado continuar valendo para o tipo e o histórico não mudar de dia. Quem pode editar é o RLS; passar a tarefa para outra pessoa, o banco só
 * aceita de admin e gestor.
 */
export async function editarTarefa(tarefaId: string, campos: EdicaoTarefa): Promise<ResultadoAcao> {
  const { atual } = await exigirPapel(...TAREFAS);
  const id = z.string().uuid().safeParse(tarefaId);
  if (!id.success) return { ok: false, mensagem: "Tarefa inválida." };
  const dados = esquemaEdicao.safeParse(campos);
  if (!dados.success) return { ok: false, mensagem: dados.error.issues[0].message };
  const { data, horario, ...resto } = dados.data;

  const supabase = await criarClienteServidor();
  const { data: antes } = await supabase
    .from("tarefas")
    .select("responsavel_id, google_evento_id, concluida_em")
    .eq("id", id.data)
    .maybeSingle();
  if (!antes) return { ok: false, mensagem: "Tarefa não encontrada." };
  if (antes.concluida_em && Object.keys(dados.data).some((c) => c !== "titulo" && c !== "descricao")) {
    return { ok: false, mensagem: "Reabra a tarefa para mudar tipo, data ou responsável." };
  }

  const mudancas = { ...resto, ...(data && horario ? { vence_em: prazoParaIso(`${data}T${horario}`) } : {}) };
  if (!Object.keys(mudancas).length) return { ok: true, mensagem: "Nada a salvar." };
  const { data: depois, error } = await supabase
    .from("tarefas")
    .update(mudancas)
    .eq("id", id.data)
    .select("negocio_id, titulo, descricao, vence_em, duracao_min, responsavel_id")
    .single();
  if (error) return { ok: false, mensagem: mensagemErro(error, "Não foi possível salvar a tarefa.") };

  if (["titulo", "descricao", "vence_em", "duracao_min", "responsavel_id"].some((c) => c in mudancas)) {
    await sincronizarEdicao(supabase, id.data, antes, depois);
  }
  if (depois.responsavel_id && depois.responsavel_id !== antes.responsavel_id && depois.responsavel_id !== atual.membroId) {
    await avisarResponsavel(atual.empresaId, depois.responsavel_id, depois.titulo);
  }

  atualizarTelas(depois.negocio_id);
  return { ok: true, mensagem: "Salvo." };
}

const esquemaConclusao = z.object({
  tarefaId: z.string().uuid(),
  concluir: z.enum(["true", "false"]),
  resultado: z
    .string()
    .optional()
    .transform((v) => v || undefined)
    .pipe(z.enum(RESULTADOS_TAREFA).optional()),
});

/**
 * Marca como concluída ou volta para pendente. Ligação/WhatsApp e reunião/visita exigem
 * `resultado` pra concluir — o banco valida e devolve a mensagem certa. Pode concluir antes do
 * horário previsto (17/12/2026); reabrir sempre limpa o resultado, sem precisar informar nada.
 */
export async function alternarConclusao(_: ResultadoAcao, formData: FormData): Promise<ResultadoAcao> {
  await exigirPapel(...TAREFAS);
  const d = esquemaConclusao.safeParse(Object.fromEntries(formData));
  if (!d.success) return { ok: false, mensagem: d.error.issues[0].message };

  const concluir = d.data.concluir === "true";
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("tarefas")
    .update({ concluida_em: concluir ? new Date().toISOString() : null, resultado: concluir ? (d.data.resultado ?? null) : null })
    .eq("id", d.data.tarefaId)
    .select("negocio_id");
  if (error) return { ok: false, mensagem: mensagemErro(error, "Não foi possível concluir a tarefa.") };

  atualizarTelas(data?.[0]?.negocio_id ?? null);
  return { ok: true, mensagem: concluir ? "Tarefa concluída." : "Tarefa reaberta." };
}

export async function apagarTarefa(formData: FormData) {
  await exigirPapel(...TAREFAS);
  const id = z.string().uuid().safeParse(formData.get("tarefaId"));
  if (!id.success) return;
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from("tarefas")
    .delete()
    .eq("id", id.data)
    .select("negocio_id, responsavel_id, google_evento_id");
  const tarefa = data?.[0];
  atualizarTelas(tarefa?.negocio_id ?? null);
  await sincronizarExclusao(tarefa?.responsavel_id ?? null, tarefa?.google_evento_id ?? null);
}
