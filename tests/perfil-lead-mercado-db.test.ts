/**
 * Perfil do lead em 4 perguntas (20270102100000_perfil_lead_mercado.sql): forma de pagamento no negócio, gatilhos de
 * pontos do SDR (conta recebida e negócio qualificado) pelos campos novos e avaliação de cada regra de temperatura por
 * negócio. Decisão de 04/12/2026: os gatilhos valem só daqui para frente; nenhum evento antigo é refeito. Os eventos
 * nunca são inseridos à mão: nascem dos gatilhos, pelas ações reais do vendedor.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Json, TablesUpdate } from "@/lib/supabase/database.types";
import { criarUsuario, servico, sufixo, type Usuario } from "./ajuda";

let admin: Usuario;
let vendedor: Usuario;
let estranho: Usuario;
// Empresa dos gatilhos e da forma de pagamento.
let empresa: string;
let funil: string;
let etapas: string[];
let contatoComTelefone: string;
let contatoSemTelefone: string;
let membroVendedor: string;
// Empresa das regras de temperatura (a ordem e a lista de regras são mexidas nos testes).
let empresaRegras: string;
let funilRegras: string;
let etapasRegras: string[];
let contatoRegras: string;
let membroVendedorRegras: string;

async function criarEmpresa(nome: string, papelAdmin: boolean) {
  const { data: emp, error } = await servico.from("empresas").insert({ nome: `${nome} ${sufixo}` }).select("id").single();
  if (error) throw error;
  const id = emp!.id as string;
  if (papelAdmin) await servico.from("empresa_membros").insert({ empresa_id: id, user_id: admin.id, papel: "admin" });
  const { data: mv } = await servico.from("empresa_membros").insert({ empresa_id: id, user_id: vendedor.id, papel: "vendedor" }).select("id").single();
  const { data: f } = await servico.from("funis").select("id").eq("empresa_id", id).single();
  const { data: e } = await servico.from("etapas").select("id").eq("funil_id", f!.id).order("ordem");
  return { id, membroVendedor: mv!.id as string, funil: f!.id as string, etapas: e!.map((x) => x.id) };
}

beforeAll(async () => {
  [admin, vendedor, estranho] = await Promise.all([
    criarUsuario("perfil-admin"),
    criarUsuario("perfil-vendedor"),
    criarUsuario("perfil-estranho"),
  ]);
  const a = await criarEmpresa("Perfil gatilhos", false);
  empresa = a.id;
  membroVendedor = a.membroVendedor;
  funil = a.funil;
  etapas = a.etapas;
  const r = await criarEmpresa("Perfil regras", true);
  empresaRegras = r.id;
  membroVendedorRegras = r.membroVendedor;
  funilRegras = r.funil;
  etapasRegras = r.etapas;

  const { data: outra } = await servico.from("empresas").insert({ nome: `Perfil outra ${sufixo}` }).select("id").single();
  await servico.from("empresa_membros").insert({ empresa_id: outra!.id, user_id: estranho.id, papel: "admin" });

  const { data: c1 } = await servico.from("contatos").insert({ empresa_id: empresa, nome: "Com telefone", telefone: "41999990000" }).select("id").single();
  contatoComTelefone = c1!.id;
  const { data: c2 } = await servico.from("contatos").insert({ empresa_id: empresa, nome: "Sem telefone" }).select("id").single();
  contatoSemTelefone = c2!.id;
  const { data: c3 } = await servico.from("contatos").insert({ empresa_id: empresaRegras, nome: "Regras", telefone: "41999991111" }).select("id").single();
  contatoRegras = c3!.id;
});

async function novoNegocio(extra: Record<string, unknown> = {}, contato = contatoComTelefone) {
  const { data, error } = await servico
    .from("negocios")
    .insert({ empresa_id: empresa, titulo: `Perfil ${Math.random()}`, contato_id: contato, funil_id: funil, etapa_id: etapas[0], responsavel_id: membroVendedor, ...extra })
    .select("id")
    .single();
  if (error) throw error;
  return data!.id as string;
}

async function novoNegocioRegras(extra: Record<string, unknown> = {}) {
  const { data, error } = await servico
    .from("negocios")
    .insert({ empresa_id: empresaRegras, titulo: `Regras ${Math.random()}`, contato_id: contatoRegras, funil_id: funilRegras, etapa_id: etapasRegras[0], responsavel_id: membroVendedorRegras, ...extra })
    .select("id")
    .single();
  if (error) throw error;
  return data!.id as string;
}

async function atualizar(negocio: string, campos: TablesUpdate<"negocios">) {
  const { error } = await vendedor.cliente.from("negocios").update(campos).eq("id", negocio);
  if (error) throw error;
}

async function eventos(negocio: string, tipo: string) {
  const { data, error } = await servico.from("eventos").select("id").eq("entidade_id", negocio).eq("tipo", tipo);
  if (error) throw error;
  return data!.length;
}

async function atoresDosEventos(negocio: string, tipo: string) {
  const { data, error } = await servico.from("eventos").select("ator_id").eq("entidade_id", negocio).eq("tipo", tipo);
  if (error) throw error;
  return data!.map((e) => e.ator_id);
}

async function anexar(negocio: string, categoria: string) {
  const { error } = await vendedor.cliente.from("anexos").insert({
    empresa_id: empresa,
    negocio_id: negocio,
    categoria,
    caminho: `${empresa}/${negocio}/${crypto.randomUUID()}-${categoria}.pdf`,
    nome: `${categoria}.pdf`,
    tamanho: 10,
    tipo_mime: "application/pdf",
  });
  if (error) throw error;
}

describe("deal.qualified: telefone + prazo + decisor", () => {
  it("gera uma vez com telefone + prazo + decisor, mesmo trocando o prazo depois", async () => {
    const n = await novoNegocio();
    await atualizar(n, { qualif_prazo_instalacao: "ate_30_dias" });
    expect(await eventos(n, "deal.qualified")).toBe(0);
    await atualizar(n, { qualif_e_decisor: true });
    expect(await eventos(n, "deal.qualified")).toBe(1);
    await atualizar(n, { qualif_prazo_instalacao: "imediatamente" });
    expect(await eventos(n, "deal.qualified")).toBe(1);
  });

  it("decisor 'não' também conta como respondido", async () => {
    const n = await novoNegocio();
    await atualizar(n, { qualif_prazo_instalacao: "3_6_meses", qualif_e_decisor: false });
    expect(await eventos(n, "deal.qualified")).toBe(1);
  });

  it("não gera sem telefone", async () => {
    const n = await novoNegocio({}, contatoSemTelefone);
    await atualizar(n, { qualif_prazo_instalacao: "ate_30_dias", qualif_e_decisor: true });
    expect(await eventos(n, "deal.qualified")).toBe(0);
  });

  it("não gera só com prazo", async () => {
    const n = await novoNegocio();
    await atualizar(n, { qualif_prazo_instalacao: "ate_30_dias" });
    expect(await eventos(n, "deal.qualified")).toBe(0);
  });

  it("não gera só com decisor", async () => {
    const n = await novoNegocio();
    await atualizar(n, { qualif_e_decisor: true });
    expect(await eventos(n, "deal.qualified")).toBe(0);
  });

  it("objetivo não conta mais", async () => {
    const n = await novoNegocio();
    await atualizar(n, { qualif_objetivo: "reduzir conta de luz", qualif_e_decisor: true });
    expect(await eventos(n, "deal.qualified")).toBe(0);
  });
});

describe("deal.energy_bill_received: valor da conta ou fatura anexada", () => {
  it("gera pelo valor (de nulo para 480) e não repete ao mudar o valor", async () => {
    const n = await novoNegocio();
    await atualizar(n, { valor_conta_energia: 480 });
    expect(await atoresDosEventos(n, "deal.energy_bill_received")).toEqual([vendedor.id]);
    await atualizar(n, { valor_conta_energia: 500 });
    expect(await eventos(n, "deal.energy_bill_received")).toBe(1);
  });

  it("gera ao criar o negócio já com o valor, pelo usuário logado (como a tela faz)", async () => {
    const { data, error } = await vendedor.cliente
      .from("negocios")
      .insert({ empresa_id: empresa, titulo: `Perfil tela ${Math.random()}`, contato_id: contatoComTelefone, funil_id: funil, etapa_id: etapas[0], responsavel_id: membroVendedor, valor_conta_energia: 300 })
      .select("id")
      .single();
    expect(error).toBeNull();
    expect(await atoresDosEventos(data!.id, "deal.energy_bill_received")).toEqual([vendedor.id]);
  });

  it("criação sem usuário (captura) não gera evento; a fatura anexada depois pelo vendedor gera, com ele como ator", async () => {
    const n = await novoNegocio({ valor_conta_energia: 300 });
    expect(await eventos(n, "deal.energy_bill_received")).toBe(0);
    await servico.from("negocios").update({ valor_conta_energia: 350 }).eq("id", n);
    expect(await eventos(n, "deal.energy_bill_received")).toBe(0);
    await anexar(n, "fatura_gerador");
    expect(await atoresDosEventos(n, "deal.energy_bill_received")).toEqual([vendedor.id]);
  });

  it("anexo da fatura sem usuário (service role) não gera evento", async () => {
    const n = await novoNegocio();
    const { error } = await servico.from("anexos").insert({
      empresa_id: empresa,
      negocio_id: n,
      categoria: "fatura_gerador",
      caminho: `${empresa}/${n}/${crypto.randomUUID()}-fatura.pdf`,
      nome: "fatura.pdf",
      tamanho: 10,
      tipo_mime: "application/pdf",
    });
    expect(error).toBeNull();
    expect(await eventos(n, "deal.energy_bill_received")).toBe(0);
  });

  it("gera pela fatura anexada; segunda fatura e valor depois não repetem", async () => {
    const n = await novoNegocio();
    await anexar(n, "fatura_gerador");
    expect(await atoresDosEventos(n, "deal.energy_bill_received")).toEqual([vendedor.id]);
    await anexar(n, "fatura_gerador");
    expect(await eventos(n, "deal.energy_bill_received")).toBe(1);
    await atualizar(n, { valor_conta_energia: 420 });
    expect(await eventos(n, "deal.energy_bill_received")).toBe(1);
  });

  it("outro tipo de anexo não conta", async () => {
    const n = await novoNegocio();
    await anexar(n, "cnh");
    await anexar(n, "geral");
    expect(await eventos(n, "deal.energy_bill_received")).toBe(0);
  });

  it("'possui conta de energia' não gera mais", async () => {
    const n = await novoNegocio();
    await atualizar(n, { qualif_possui_conta_energia: true });
    expect(await eventos(n, "deal.energy_bill_received")).toBe(0);
  });
});

describe("forma de pagamento", () => {
  it("aceita os 4 valores e recusa outro", async () => {
    const n = await novoNegocio();
    for (const v of ["a_vista", "financiamento", "cartao", "nao_sabe"]) {
      const { error } = await servico.from("negocios").update({ qualif_forma_pagamento: v }).eq("id", n);
      expect(error, v).toBeNull();
    }
    const { error } = await servico.from("negocios").update({ qualif_forma_pagamento: "boleto" }).eq("id", n);
    expect(error).not.toBeNull();
  });

  it("salvar prazo mantém tipo de cliente e distribuidora", async () => {
    const n = await novoNegocio({ qualif_tipo_cliente: "comercial", qualif_distribuidora: "Copel" });
    // Como a ação salvarRespostaPerfil: só a coluna da resposta, com o cliente do vendedor.
    await atualizar(n, { qualif_prazo_instalacao: "1_3_meses" });
    const { data } = await servico.from("negocios").select("qualif_prazo_instalacao, qualif_tipo_cliente, qualif_distribuidora").eq("id", n).single();
    expect(data).toEqual({ qualif_prazo_instalacao: "1_3_meses", qualif_tipo_cliente: "comercial", qualif_distribuidora: "Copel" });
  });

  it("usuário de outra empresa não altera (0 linhas afetadas)", async () => {
    const n = await novoNegocio({ qualif_forma_pagamento: "a_vista" });
    const { data, error } = await estranho.cliente.from("negocios").update({ qualif_forma_pagamento: "cartao" }).eq("id", n).select("id");
    expect(error).toBeNull();
    expect(data).toEqual([]);
    const { data: depois } = await servico.from("negocios").select("qualif_forma_pagamento").eq("id", n).single();
    expect(depois!.qualif_forma_pagamento).toBe("a_vista");
  });
});

async function regrasDaEmpresa() {
  const { data } = await admin.cliente.from("regras_temperatura").select("id, sinal, ativa, temperatura, parametros, ordem").eq("empresa_id", empresaRegras).order("ordem");
  return data!;
}

async function salvarRegras(mudancas: Record<string, Partial<{ ativa: boolean; temperatura: string; parametros: Json }>>, primeiro?: string) {
  const atuais = await regrasDaEmpresa();
  const ordenadas = primeiro ? [...atuais].sort((a, b) => Number(b.sinal === primeiro) - Number(a.sinal === primeiro)) : atuais;
  const lista = ordenadas.map((r) => ({ id: r.id, ativa: r.ativa, temperatura: r.temperatura, parametros: r.parametros, ...mudancas[r.sinal] }));
  const { error } = await admin.cliente.rpc("salvar_regras_temperatura", { p_empresa_id: empresaRegras, p_regras: lista as Json });
  if (error) throw error;
}

async function temperatura(usuario: Usuario, negocio: string) {
  const { data, error } = await usuario.cliente.rpc("temperatura_negocios", { p_negocio_ids: [negocio] });
  if (error) throw error;
  return data?.[0] ?? null;
}

async function regrasPorNegocio(usuario: Usuario, negocio: string) {
  const { data, error } = await usuario.cliente.rpc("regras_temperatura_negocios", { p_negocio_ids: [negocio] });
  if (error) throw error;
  return data!;
}

describe("regras_temperatura_negocios", () => {
  it("devolve uma linha por regra ligada, com atendida coerente e dias de sem_atividade mesmo sem atender", async () => {
    const n = await novoNegocioRegras({ qualif_prazo_instalacao: "ate_30_dias", qualif_e_decisor: true });
    const ligadas = (await regrasDaEmpresa()).filter((r) => r.ativa);
    const linhas = await regrasPorNegocio(vendedor, n);
    expect(linhas).toHaveLength(ligadas.length);
    expect(linhas.map((l) => l.sinal).sort()).toEqual(ligadas.map((r) => r.sinal).sort());
    expect(linhas.every((l) => l.negocio_id === n)).toBe(true);

    const porSinal = Object.fromEntries(linhas.map((l) => [l.sinal, l]));
    expect(porSinal.prazo_instalacao.atendida).toBe(true);
    expect(porSinal.contrato_gerado.atendida).toBe(false);
    expect(porSinal.somente_pesquisando.atendida).toBe(false);
    expect(porSinal.sem_atividade.atendida).toBe(false);
    expect(porSinal.sem_atividade.dias).toBe(0);
    expect(porSinal.sem_atividade.parametros).toEqual({ dias: 7 });
    expect(porSinal.prazo_instalacao.ordem).toBeGreaterThan(porSinal.contrato_gerado.ordem);
  });

  it("sem_atividade atendida quando o negócio está parado e o prazo curto sem decisor não atende", async () => {
    const n = await novoNegocioRegras({ qualif_prazo_instalacao: "imediatamente", qualif_e_decisor: false });
    await servico.from("negocios").update({ etapa_desde: new Date(Date.now() - 10 * 86_400_000).toISOString() }).eq("id", n);
    const porSinal = Object.fromEntries((await regrasPorNegocio(vendedor, n)).map((l) => [l.sinal, l]));
    expect(porSinal.sem_atividade).toMatchObject({ atendida: true, dias: 10 });
    expect(porSinal.prazo_instalacao.atendida).toBe(false);
  });

  it("regra desligada não aparece", async () => {
    const n = await novoNegocioRegras();
    const linhas = await regrasPorNegocio(vendedor, n);
    expect(linhas.map((l) => l.sinal)).not.toContain("busca_financiamento");
    expect(linhas.map((l) => l.sinal)).not.toContain("decisor");
  });

  it("usuário de outra empresa recebe 0 linhas", async () => {
    const n = await novoNegocioRegras();
    expect(await regrasPorNegocio(estranho, n)).toEqual([]);
  });

  it("negócio arquivado ou fechado não retorna linhas", async () => {
    const arquivado = await novoNegocioRegras();
    const { error } = await admin.cliente.rpc("arquivar_negocio", { p_negocio_id: arquivado, p_motivo: "Teste do perfil do lead" });
    expect(error).toBeNull();
    expect(await regrasPorNegocio(admin, arquivado)).toEqual([]);

    const perdido = await novoNegocioRegras();
    const { data: motivo } = await servico.from("motivos_perda").select("id").eq("empresa_id", empresaRegras).limit(1).single();
    const { error: erroPerda } = await servico.from("negocios").update({ status: "perdido", motivo_perda_id: motivo!.id }).eq("id", perdido);
    expect(erroPerda).toBeNull();
    expect(await regrasPorNegocio(admin, perdido)).toEqual([]);
  });
});

describe("regra 'vai financiar' pela forma de pagamento", () => {
  it("quente só com forma = financiamento; 'a_vista' e a pergunta antiga sozinha ficam mornos", async () => {
    await salvarRegras({ busca_financiamento: { ativa: true, temperatura: "quente" } }, "busca_financiamento");
    const n = await novoNegocioRegras({ qualif_forma_pagamento: "financiamento" });
    expect(await temperatura(vendedor, n)).toMatchObject({ temperatura: "quente", sinal: "busca_financiamento" });

    await servico.from("negocios").update({ qualif_forma_pagamento: "a_vista" }).eq("id", n);
    expect(await temperatura(vendedor, n)).toMatchObject({ temperatura: "morno", sinal: null });

    const antiga = await novoNegocioRegras({ qualif_busca_financiamento: true });
    expect(await temperatura(vendedor, antiga)).toMatchObject({ temperatura: "morno", sinal: null });

    const linhas = await regrasPorNegocio(vendedor, n);
    expect(linhas.find((l) => l.sinal === "busca_financiamento")).toMatchObject({ atendida: false, ordem: 1 });
  });
});
