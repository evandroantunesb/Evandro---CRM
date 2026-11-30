import { expect, test } from "@playwright/test";
import { clienteDe, entrarComo, fichaNaAba, lerBase, preencherCondicoes } from "./ajuda";
import type { BaseFicticia } from "./base-ficticia";

/**
 * Tipo de sistema (prévia aprovada pelo Evandro em 30/11/2026): escolha no kit (on-grid, híbrido, off-grid, BESS),
 * lembrete da bateria, o tipo na proposta e, no off-grid, a proposta sem economia. Interface real + Supabase LOCAL
 * descartável, base fictícia.
 */

let base: BaseFicticia;
test.beforeAll(() => {
  base = lerBase();
});

const AMANHA = () => new Date(Date.now() + 24 * 3600 * 1000).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

async function negocioComKit(nome: string) {
  const v = base.usuarios.vendedor;
  const c = await clienteDe(v, base.senha);
  const { data: funil } = await c.from("funis").select("id").eq("empresa_id", base.empresaA).single();
  const { data: etapa } = await c.from("etapas").select("id").eq("funil_id", funil!.id).order("ordem").limit(1).single();
  const { data: contato, error: e1 } = await c
    .from("contatos")
    .insert({ empresa_id: base.empresaA, nome, telefone: "(45) 90000-0044", cidade: "Cascavel", uf: "PR" })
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
      consumo_medio_kwh: 450,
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

test.describe("tipo de sistema", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("híbrido no kit: lembrete da bateria, salvar grava o tipo e a proposta diz \"Sistema híbrido\"", async ({ page, browser }) => {
    const n = await negocioComKit("Cliente híbrido (fictício)");
    await entrarComo(page, base.usuarios.vendedor, base.senha);
    await page.goto(fichaNaAba(n.id, "Conta e sistema"));

    const tipos = page.getByRole("radiogroup", { name: "Tipo de sistema" });
    await expect(tipos.getByRole("radio", { name: "On-grid (string)" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("lembrete-bateria")).toHaveCount(0);
    await tipos.getByRole("radio", { name: "Híbrido" }).click();
    await expect(page.getByTestId("tipo-sistema")).toContainText("A bateria não muda a economia estimada");
    await expect(page.getByTestId("lembrete-bateria")).toBeVisible();
    await page.getByRole("button", { name: /^Salvar kit/ }).click();
    await expect.poll(async () => (await n.cliente.from("negocios").select("tipo_sistema").eq("id", n.id).single()).data!.tipo_sistema).toBe("hibrido");

    await page.goto(fichaNaAba(n.id, "Proposta e contrato"));
    await page.getByLabel("Válida até").fill(AMANHA());
    await preencherCondicoes(page, "Valores de teste");
    await page.getByRole("button", { name: /^Emitir/ }).click();
    await expect(page.getByText("Proposta v1 emitida.")).toBeVisible();
    const { data } = await n.cliente.from("propostas_emissoes").select("token, dados").eq("negocio_id", n.id).single();
    expect(data!.dados).toMatchObject({ esquema: 11, sistema: { tipo: "hibrido" } });
    const anonimo = await browser.newContext();
    const pagina = await anonimo.newPage();
    await pagina.goto(`/proposta/${data!.token}`);
    await expect(pagina.getByTestId("tipo-sistema-proposta")).toContainText("Sistema híbrido");
    await expect(pagina.getByText(/A bateria não muda a economia estimada/)).toBeVisible();
    await anonimo.close();
  });

  test("off-grid: a tela de emissão avisa que a economia fica fora, e a proposta sai sem economia", async ({ page }) => {
    const n = await negocioComKit("Cliente off-grid (fictício)");
    const { error } = await n.cliente.from("negocios").update({ tipo_sistema: "offgrid" }).eq("id", n.id);
    if (error) throw error;
    await entrarComo(page, base.usuarios.vendedor, base.senha);
    await page.goto(fichaNaAba(n.id, "Proposta e contrato"));
    await expect(page.getByText(/sistema é off-grid/)).toBeVisible();
    await page.getByLabel("Válida até").fill(AMANHA());
    await preencherCondicoes(page, "Valores de teste");
    await page.getByRole("button", { name: /^Emitir/ }).click();
    await expect(page.getByText("Proposta v1 emitida.")).toBeVisible();
    const { data } = await n.cliente.from("propostas_emissoes").select("dados").eq("negocio_id", n.id).single();
    expect(data!.dados).toMatchObject({ esquema: 11, sistema: { tipo: "offgrid" }, economia: null });
  });
});
