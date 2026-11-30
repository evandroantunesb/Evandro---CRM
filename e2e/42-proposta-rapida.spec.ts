import { expect, test } from "@playwright/test";
import { abrirCartao, clienteDe, entrarComo, fichaNaAba, lerBase, preencherCondicoes } from "./ajuda";
import type { BaseFicticia } from "./base-ficticia";

/**
 * Proposta rápida (testes do Evandro de 30/11/2026): a proposta sai só com o valor da conta (consumo estimado) ou sem
 * consumo nenhum; a tabela mês a mês preenche o consumo médio; "Gerar proposta" passa por Conta e sistema antes do
 * pagamento. Interface real + Supabase LOCAL descartável, base fictícia.
 */

let base: BaseFicticia;
test.beforeAll(() => {
  base = lerBase();
});

type Consumo = { consumo_medio_kwh?: number | null; consumo_estimado_kwh?: number | null; valor_conta_energia?: number | null; tarifa_efetiva_kwh?: number | null };

async function negocioComKit(nome: string, consumo: Consumo) {
  const v = base.usuarios.vendedor;
  const c = await clienteDe(v, base.senha);
  const { data: funil } = await c.from("funis").select("id").eq("empresa_id", base.empresaA).single();
  const { data: etapa } = await c.from("etapas").select("id").eq("funil_id", funil!.id).order("ordem").limit(1).single();
  const { data: contato, error: e1 } = await c
    .from("contatos")
    .insert({ empresa_id: base.empresaA, nome, telefone: "(45) 90000-0042", cidade: "Cascavel", uf: "PR" })
    .select("id")
    .single();
  if (e1) throw e1;
  const { data: negocio, error: e2 } = await c
    .from("negocios")
    .insert({
      empresa_id: base.empresaA,
      titulo: `Sistema solar — ${nome}`,
      contato_id: contato!.id,
      funil_id: funil!.id,
      etapa_id: etapa!.id,
      responsavel_id: v.membroId,
      valor: 24900,
      ...consumo,
    })
    .select("id")
    .single();
  if (e2) throw e2;
  const { error: e3 } = await c.from("kit_componentes").insert([
    { empresa_id: base.empresaA, negocio_id: negocio!.id, tipo: "modulo", descricao: "Módulo fictício 550 W", potencia_w: 550, quantidade: 10, ordem: 0 },
    { empresa_id: base.empresaA, negocio_id: negocio!.id, tipo: "inversor", descricao: "Inversor fictício 5 kW", potencia_w: null, quantidade: 1, ordem: 1 },
  ]);
  if (e3) throw e3;
  return { id: negocio!.id, cliente: c };
}

const AMANHA = () => new Date(Date.now() + 24 * 3600 * 1000).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

async function emitirETokens(page: import("@playwright/test").Page, n: { id: string; cliente: Awaited<ReturnType<typeof clienteDe>> }) {
  await entrarComo(page, base.usuarios.vendedor, base.senha);
  await page.goto(fichaNaAba(n.id, "Proposta e contrato"));
  await page.getByLabel("Válida até").fill(AMANHA());
  await preencherCondicoes(page, "À vista por Pix ou transferência");
  await page.getByRole("button", { name: /^Emitir/ }).click();
  await expect(page.getByText("Proposta v1 emitida.")).toBeVisible();
  const { data } = await n.cliente.from("propostas_emissoes").select("token, dados").eq("negocio_id", n.id).single();
  return data!;
}

test.describe("proposta rápida", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("sem consumo nenhum (só o valor da conta, sem tarifa): emite sem consumo nem cobertura", async ({ page }) => {
    const n = await negocioComKit("Cliente rápida sem consumo (fictício)", { valor_conta_energia: 600 });
    const v1 = await emitirETokens(page, n);
    expect(v1.dados).toMatchObject({ esquema: 10, sistema: { consumoMedioKwh: null, consumoOrigem: null } });
    await page.goto(`/proposta/${v1.token}`);
    await expect(page.getByRole("heading", { name: "Cliente rápida sem consumo (fictício)" })).toBeVisible();
    await expect(page.getByText(/Consumo (informado|estimado)/)).toHaveCount(0);
    await expect(page.getByText("Cobertura do consumo")).toHaveCount(0);
  });

  test("com o consumo estimado pela conta: a proposta diz que é estimado", async ({ page }) => {
    const n = await negocioComKit("Cliente rápida estimada (fictício)", { consumo_estimado_kwh: 520, valor_conta_energia: 598, tarifa_efetiva_kwh: 1.15 });
    const v1 = await emitirETokens(page, n);
    expect(v1.dados).toMatchObject({ esquema: 10, sistema: { consumoMedioKwh: 520, consumoOrigem: "estimado" } });
    await page.goto(`/proposta/${v1.token}`);
    await expect(page.getByText("Consumo estimado pela conta")).toBeVisible();
    await expect(page.getByText("520 kWh/mês", { exact: true })).toBeVisible();
    await expect(page.getByText("Consumo informado")).toHaveCount(0);
  });

  test("os 12 meses preenchem o consumo médio, e salvar grava a média", async ({ page }) => {
    const n = await negocioComKit("Cliente rápida mês a mês (fictício)", { valor_conta_energia: 600 });
    await entrarComo(page, base.usuarios.vendedor, base.senha);
    await page.goto(fichaNaAba(n.id, "Conta e sistema"));
    await abrirCartao(page, "Conta de luz e local");
    const meses = page.getByTestId("consumo-mes-a-mes").getByRole("textbox");
    const valores = ["400", "410", "420", "430", "440", "450", "460", "470", "480", "490", "500", "510"];
    for (const [i, v] of valores.entries()) await meses.nth(i).fill(v);
    await expect(page.getByLabel("Consumo médio (12 meses, kWh)")).toHaveValue("455");
    await page.getByRole("button", { name: "Salvar" }).first().click();
    await expect(page.getByText("Salvo.")).toBeVisible();
    const { data } = await n.cliente.from("negocios").select("consumo_medio_kwh").eq("id", n.id).single();
    expect(Number(data!.consumo_medio_kwh)).toBe(455);
  });

  test("Gerar proposta passa por Conta e sistema, e de lá segue para a proposta", async ({ page }) => {
    const n = await negocioComKit("Cliente rápida fluxo (fictício)", { valor_conta_energia: 600 });
    await entrarComo(page, base.usuarios.vendedor, base.senha);
    await page.goto(`/negocios/${n.id}`);
    await page.getByRole("link", { name: "Gerar proposta" }).click();
    await expect(page).toHaveURL(new RegExp(`/negocios/${n.id}\\?aba=sistema`));
    await page.getByRole("link", { name: "Continuar para a proposta" }).click();
    await expect(page).toHaveURL(new RegExp(`/negocios/${n.id}\\?aba=proposta`));
    await expect(page.getByLabel("Válida até")).toBeVisible();
  });
});
