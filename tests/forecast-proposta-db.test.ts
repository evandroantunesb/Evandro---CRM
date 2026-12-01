/**
 * Forecast sem data inventada (20270101100000_forecast_proposta_etapa_ciclo.sql), com Supabase local e RLS real:
 * emitir a proposta leva o negócio aberto à etapa de proposta (sem voltar, sem pular e sem travar a emissão quando a
 * etapa pede um campo que falta), e `ciclo_proposta_ganho_dias` dá a mediana do envio ao ganho só para a empresa de
 * quem pergunta, a partir de 5 negócios ganhos.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { criarUsuario, servico, sufixo, type Usuario } from "./ajuda";

const HASH = "a".repeat(64);
const BUCKET = "propostas-emitidas";
const VALIDADE = "2099-12-31";

type Empresa = { id: string; funil: string; etapas: Record<string, string>; vendedor: string };

let vendedor: Usuario;
let outro: Usuario;
let a: Empresa;
let b: Empresa;

async function criarEmpresa(nome: string, u: Usuario): Promise<Empresa> {
  const { data: emp, error } = await servico.from("empresas").insert({ nome: `${nome} ${sufixo}` }).select("id").single();
  if (error) throw error;
  const { data: m, error: erroMembro } = await servico
    .from("empresa_membros")
    .insert({ empresa_id: emp!.id, user_id: u.id, papel: "vendedor", perfil_gamificacao: "closer" })
    .select("id")
    .single();
  if (erroMembro) throw erroMembro;
  const { data: f } = await servico.from("funis").select("id").eq("empresa_id", emp!.id).single();
  const { data: et } = await servico.from("etapas").select("id, nome").eq("funil_id", f!.id);
  return { id: emp!.id, funil: f!.id, etapas: Object.fromEntries(et!.map((e) => [e.nome, e.id])), vendedor: m!.id };
}

async function negocio(e: Empresa, etapa: string) {
  const { data: c } = await servico.from("contatos").insert({ empresa_id: e.id, nome: `Cliente ${etapa}` }).select("id").single();
  const { data: n, error } = await servico
    .from("negocios")
    .insert({ empresa_id: e.id, titulo: `Negócio ${etapa}`, contato_id: c!.id, funil_id: e.funil, etapa_id: e.etapas[etapa]!, responsavel_id: e.vendedor, valor: 30000 })
    .select("id")
    .single();
  if (error) throw error;
  return n!.id;
}

/** Emite a proposta como o app: o PDF no bucket e a linha inserida pelo vendedor (RLS). */
async function emitir(e: Empresa, negocioId: string) {
  const { data: ultima } = await servico.from("propostas_emissoes").select("versao").eq("negocio_id", negocioId).order("versao", { ascending: false }).limit(1);
  const versao = (ultima?.[0]?.versao ?? 0) + 1;
  const id = crypto.randomUUID();
  const emitidaEm = new Date().toISOString();
  const caminho = `${e.id}/${negocioId}/${id}.pdf`;
  const { error: erroPdf } = await servico.storage.from(BUCKET).upload(caminho, new Uint8Array(10), { contentType: "application/pdf", upsert: true });
  if (erroPdf) throw erroPdf;
  return vendedor.cliente.from("propostas_emissoes").insert({
    id,
    empresa_id: e.id,
    negocio_id: negocioId,
    versao,
    dados: { esquema: 2, emissao: { versao, emitidaEm }, comercial: { validadeAte: VALIDADE } },
    dados_sha256: HASH,
    validade_ate: VALIDADE,
    pdf_caminho: caminho,
    pdf_sha256: HASH,
    pdf_bytes: 10,
    renderizador: "simples-v2",
    emitida_em: emitidaEm,
    emitida_por: e.vendedor,
  } as never);
}

const etapaDe = async (negocioId: string) => (await servico.from("negocios").select("etapa_id").eq("id", negocioId).single()).data!.etapa_id;

beforeAll(async () => {
  [vendedor, outro] = await Promise.all(["fc-vend", "fc-outro"].map(criarUsuario));
  a = await criarEmpresa("Forecast A", vendedor);
  b = await criarEmpresa("Forecast B", outro);
});

describe("emitir a proposta avança o negócio para a etapa de proposta", () => {
  it("de uma etapa anterior, vai para \"Proposta enviada\" e registra o histórico em nome de quem emitiu", async () => {
    const id = await negocio(a, "Contato feito");
    const { error } = await emitir(a, id);
    expect(error).toBeNull();
    expect(await etapaDe(id)).toBe(a.etapas["Proposta enviada"]);
    const { data: hist } = await servico.from("historico_etapas").select("etapa_id, movido_por").eq("negocio_id", id).is("saiu_em", null).single();
    expect(hist).toEqual({ etapa_id: a.etapas["Proposta enviada"], movido_por: vendedor.id });
  });

  it("nova versão da proposta não mexe de novo na etapa", async () => {
    const id = await negocio(a, "Novo lead");
    expect((await emitir(a, id)).error).toBeNull();
    expect((await emitir(a, id)).error).toBeNull();
    expect(await etapaDe(id)).toBe(a.etapas["Proposta enviada"]);
    const { count } = await servico.from("historico_etapas").select("id", { count: "exact", head: true }).eq("negocio_id", id);
    expect(count).toBe(2);
  });

  it("negócio já depois da etapa de proposta não volta", async () => {
    const { data: depois, error } = await servico
      .from("etapas")
      .insert({ empresa_id: a.id, funil_id: a.funil, nome: `Assinatura ${sufixo}`, ordem: 50 })
      .select("id")
      .single();
    if (error) throw error;
    const { data: c } = await servico.from("contatos").insert({ empresa_id: a.id, nome: "Cliente adiantado" }).select("id").single();
    const { data: n } = await servico
      .from("negocios")
      .insert({ empresa_id: a.id, titulo: "Adiantado", contato_id: c!.id, funil_id: a.funil, etapa_id: depois!.id, responsavel_id: a.vendedor, valor: 30000 })
      .select("id")
      .single();
    expect((await emitir(a, n!.id)).error).toBeNull();
    expect(await etapaDe(n!.id)).toBe(depois!.id);
  });

  it("etapa de proposta que pede um campo que falta: a proposta sai e o negócio fica onde está", async () => {
    const { error } = await servico.from("etapas").update({ campos_obrigatorios: ["descricao"] }).eq("id", b.etapas["Proposta enviada"]!);
    if (error) throw error;
    const { data: m } = await servico.from("empresa_membros").insert({ empresa_id: b.id, user_id: vendedor.id, papel: "vendedor" }).select("id").single();
    const bComVendedor = { ...b, vendedor: m!.id };
    const id = await negocio(bComVendedor, "Visita agendada");
    expect((await emitir(bComVendedor, id)).error).toBeNull();
    expect(await etapaDe(id)).toBe(b.etapas["Visita agendada"]);
    const { count } = await servico.from("propostas_emissoes").select("id", { count: "exact", head: true }).eq("negocio_id", id);
    expect(count).toBe(1);
  });
});

describe("ciclo da proposta ao ganho", () => {
  const ciclo = (u: Usuario, empresaId: string) => u.cliente.rpc("ciclo_proposta_ganho_dias", { p_empresa_id: empresaId });

  async function ganhoComProposta() {
    const id = await negocio(a, "Novo lead");
    expect((await emitir(a, id)).error).toBeNull();
    const { error } = await servico.from("negocios").update({ status: "ganho" }).eq("id", id);
    if (error) throw error;
  }

  it("com menos de 5 negócios ganhos com proposta, nulo (o app usa 30 dias)", async () => {
    for (let i = 0; i < 4; i++) await ganhoComProposta();
    expect(await ciclo(vendedor, a.id)).toMatchObject({ data: null, error: null });
  });

  it("a partir de 5, a mediana em dias (no mínimo 1)", async () => {
    await ganhoComProposta();
    expect(await ciclo(vendedor, a.id)).toMatchObject({ data: 1, error: null });
  });

  it("quem não é da empresa recebe nulo", async () => {
    expect(await ciclo(outro, a.id)).toMatchObject({ data: null, error: null });
  });
});
