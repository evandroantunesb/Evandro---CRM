/**
 * Prazo original da tarefa (15/12/2026, 20270105100000_tarefas_prazo_original.sql): `no_prazo` do `task.completed` e
 * `atrasada` da atividade comparam a conclusão com o prazo com que a tarefa nasceu, não com o prazo depois de
 * reagendada. A coluna só é escrita pelo gatilho.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { criarUsuario, servico, sufixo, type Usuario } from "./ajuda";

let vendedor: Usuario;
let empresa: string;
let membroId: string;
let negocioId: string;

const ONTEM = new Date(Date.now() - 86_400_000).toISOString();
const AMANHA = new Date(Date.now() + 86_400_000).toISOString();
const SEMANA_QUE_VEM = new Date(Date.now() + 7 * 86_400_000).toISOString();

beforeAll(async () => {
  vendedor = await criarUsuario("tpo-vendedor");
  const { data: emp } = await servico.from("empresas").insert({ nome: `Prazo original ${sufixo}` }).select("id").single();
  empresa = emp!.id;
  const { data: vinculo } = await servico
    .from("empresa_membros")
    .insert({ empresa_id: empresa, user_id: vendedor.id, papel: "vendedor" })
    .select("id")
    .single();
  membroId = vinculo!.id;
  const { data: f } = await servico.from("funis").select("id").eq("empresa_id", empresa).single();
  const { data: et } = await servico.from("etapas").select("id").eq("funil_id", f!.id).order("ordem").limit(1).single();
  const { data: c } = await servico.from("contatos").insert({ empresa_id: empresa, nome: `Cliente ${sufixo}` }).select("id").single();
  const { data: neg, error } = await servico
    .from("negocios")
    .insert({ empresa_id: empresa, titulo: "Negócio", contato_id: c!.id, funil_id: f!.id, etapa_id: et!.id, responsavel_id: membroId })
    .select("id")
    .single();
  if (error) throw error;
  negocioId = neg!.id;
});

async function criar(venceEm: string, extra: { vence_em_original?: string } = {}) {
  const { data, error } = await vendedor.cliente
    .from("tarefas")
    .insert({
      empresa_id: empresa,
      negocio_id: negocioId,
      titulo: `Tarefa ${Math.random()}`,
      tipo: "email",
      vence_em: venceEm,
      responsavel_id: membroId,
      ...extra,
    })
    .select("id, vence_em, vence_em_original")
    .single();
  if (error) throw error;
  return data!;
}

const mesmoInstante = (a: string, b: string) => new Date(a).getTime() === new Date(b).getTime();

async function concluir(id: string) {
  const { error } = await vendedor.cliente.from("tarefas").update({ concluida_em: new Date().toISOString() }).eq("id", id);
  expect(error).toBeNull();
  const { data: ev } = await servico.from("eventos").select("payload").eq("entidade_id", id).eq("tipo", "task.completed").single();
  const { data: at } = await servico
    .from("atividades")
    .select("dados")
    .eq("negocio_id", negocioId)
    .eq("tipo", "tarefa_concluida")
    .filter("dados->>tarefa_id", "eq", id)
    .single();
  return { noPrazo: (ev!.payload as { no_prazo: boolean }).no_prazo, atrasada: (at!.dados as { atrasada: boolean }).atrasada };
}

describe("prazo original", () => {
  it("nasce igual ao prazo; valor mandado no cadastro é ignorado", async () => {
    const t = await criar(AMANHA, { vence_em_original: SEMANA_QUE_VEM });
    expect(mesmoInstante(t.vence_em_original, AMANHA)).toBe(true);
  });

  it("reagendar não muda o original, e ninguém o altera direto (nem o serviço)", async () => {
    const t = await criar(AMANHA);
    await vendedor.cliente.from("tarefas").update({ vence_em: SEMANA_QUE_VEM }).eq("id", t.id);
    await vendedor.cliente.from("tarefas").update({ vence_em_original: SEMANA_QUE_VEM }).eq("id", t.id);
    await servico.from("tarefas").update({ vence_em_original: SEMANA_QUE_VEM }).eq("id", t.id);
    const { data } = await servico.from("tarefas").select("vence_em, vence_em_original").eq("id", t.id).single();
    expect(mesmoInstante(data!.vence_em, SEMANA_QUE_VEM)).toBe(true);
    expect(mesmoInstante(data!.vence_em_original, AMANHA)).toBe(true);
  });

  it("atrasada reagendada para frente e concluída não conta como no prazo", async () => {
    const t = await criar(ONTEM);
    await vendedor.cliente.from("tarefas").update({ vence_em: SEMANA_QUE_VEM }).eq("id", t.id);
    expect(await concluir(t.id)).toEqual({ noPrazo: false, atrasada: true });
  });

  it("concluída antes do prazo original continua no prazo, mesmo reagendada para antes", async () => {
    const t = await criar(SEMANA_QUE_VEM);
    await vendedor.cliente.from("tarefas").update({ vence_em: AMANHA }).eq("id", t.id);
    expect(await concluir(t.id)).toEqual({ noPrazo: true, atrasada: false });
  });
});
