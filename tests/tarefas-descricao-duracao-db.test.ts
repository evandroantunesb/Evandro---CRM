/**
 * Tarefas em calendário (15/12/2026, 20270104100000_tarefas_descricao_duracao.sql): descrição e duração da tarefa e o
 * reagendamento na linha do tempo do negócio. Só o banco: limites das colunas e o gatilho do reagendamento.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { criarUsuario, servico, sufixo, type Usuario } from "./ajuda";

let vendedor: Usuario;
let empresa: string;
let membroId: string;
let negocioId: string;

const FUTURO = new Date(Date.now() + 2 * 86_400_000).toISOString();
const MAIS_TARDE = new Date(Date.now() + 5 * 86_400_000).toISOString();

beforeAll(async () => {
  vendedor = await criarUsuario("tdd-vendedor");
  const { data: emp } = await servico.from("empresas").insert({ nome: `Tarefas descrição ${sufixo}` }).select("id").single();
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

function criar(campos: { descricao?: string | null; duracao_min?: number; negocio_id?: string | null } = {}) {
  return vendedor.cliente
    .from("tarefas")
    .insert({ empresa_id: empresa, titulo: `Tarefa ${Math.random()}`, tipo: "ligacao", vence_em: FUTURO, responsavel_id: membroId, ...campos })
    .select("id, descricao, duracao_min")
    .single();
}

describe("descrição e duração", () => {
  it("sem informar, a duração é 30 min e a descrição fica vazia", async () => {
    const { data, error } = await criar();
    expect(error).toBeNull();
    expect(data).toMatchObject({ descricao: null, duracao_min: 30 });
  });

  it("aceita descrição e as durações da lista", async () => {
    const { data, error } = await criar({ descricao: "Levar o catálogo", duracao_min: 90 });
    expect(error).toBeNull();
    expect(data).toMatchObject({ descricao: "Levar o catálogo", duracao_min: 90 });
  });

  it("recusa duração fora da lista e descrição acima de 2.000 caracteres", async () => {
    expect((await criar({ duracao_min: 20 })).error).not.toBeNull();
    expect((await criar({ duracao_min: 0 })).error).not.toBeNull();
    expect((await criar({ descricao: "x".repeat(2001) })).error).not.toBeNull();
    expect((await criar({ descricao: "x".repeat(2000) })).error).toBeNull();
  });
});

describe("reagendar", () => {
  async function atividadesDa(tarefaId: string) {
    const { data } = await servico
      .from("atividades")
      .select("tipo, dados")
      .eq("negocio_id", negocioId)
      .eq("tipo", "tarefa_reagendada")
      .filter("dados->>tarefa_id", "eq", tarefaId);
    return data ?? [];
  }

  it("mudar o prazo de tarefa aberta do negócio registra a data de antes e a nova", async () => {
    const { data: t } = await criar({ negocio_id: negocioId });
    const { error } = await vendedor.cliente.from("tarefas").update({ vence_em: MAIS_TARDE }).eq("id", t!.id);
    expect(error).toBeNull();
    const registros = await atividadesDa(t!.id);
    expect(registros).toHaveLength(1);
    const dados = registros[0].dados as { de: string; para: string };
    expect(new Date(dados.de).getTime()).toBe(new Date(FUTURO).getTime());
    expect(new Date(dados.para).getTime()).toBe(new Date(MAIS_TARDE).getTime());
  });

  it("editar outra coisa (título, descrição, duração) não registra reagendamento", async () => {
    const { data: t } = await criar({ negocio_id: negocioId });
    await vendedor.cliente.from("tarefas").update({ titulo: "Outro título", descricao: "Nova", duracao_min: 60 }).eq("id", t!.id);
    expect(await atividadesDa(t!.id)).toHaveLength(0);
  });

  it("tarefa sem negócio não gera atividade (não há linha do tempo)", async () => {
    const { data: t } = await criar();
    const { error } = await vendedor.cliente.from("tarefas").update({ vence_em: MAIS_TARDE }).eq("id", t!.id);
    expect(error).toBeNull();
    const { count } = await servico
      .from("atividades")
      .select("id", { count: "exact", head: true })
      .filter("dados->>tarefa_id", "eq", t!.id);
    expect(count).toBe(0);
  });
});
