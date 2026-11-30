import { expect, test } from "@playwright/test";
import { abrirCartao, clienteDe, entrarComo, fichaNaAba, lerBase } from "./ajuda";
import type { BaseFicticia } from "./base-ficticia";

/**
 * Item 11 dos testes do Evandro (30/11/2026): rural, comercial e industrial estimam pela tarifa da própria classe (B2,
 * B3), e o ICMS da conta pode ser informado no negócio (vazio vale o da empresa). Interface real + Supabase LOCAL
 * descartável, base fictícia.
 */

let base: BaseFicticia;
test.beforeAll(() => {
  base = lerBase();
});

async function negocioRural(nome: string) {
  const v = base.usuarios.vendedor;
  const c = await clienteDe(v, base.senha);
  const { data: funil } = await c.from("funis").select("id").eq("empresa_id", base.empresaA).single();
  const { data: etapa } = await c.from("etapas").select("id").eq("funil_id", funil!.id).order("ordem").limit(1).single();
  const { data: contato, error: e1 } = await c
    .from("contatos")
    .insert({ empresa_id: base.empresaA, nome, telefone: "(45) 90000-0043", cidade: "Cascavel", uf: "PR" })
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
      valor_conta_energia: 600,
      qualif_tipo_cliente: "rural",
      qualif_distribuidora: "COPEL-DIS",
    })
    .select("id")
    .single();
  if (e2) throw e2;
  return { id: negocio!.id, cliente: c };
}

test.describe("classes e ICMS do negócio", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("rural só com o valor da conta: estima pela B2; ICMS 0 no negócio aumenta o consumo estimado; vazio volta ao da empresa", async ({ page }) => {
    const n = await negocioRural("Cliente rural (fictício)");
    const ler = async () => (await n.cliente.from("negocios").select("consumo_estimado_kwh, icms").eq("id", n.id).single()).data!;
    const { data: p } = await n.cliente.from("parametros_calculadora").select("icms").eq("empresa_id", base.empresaA).single();
    const icmsEmpresa = `${Number(p!.icms) * 100}`.replace(".", ",");

    await entrarComo(page, base.usuarios.vendedor, base.senha);
    await page.goto(fichaNaAba(n.id, "Conta e sistema"));
    await abrirCartao(page, "Conta de luz e local");
    const icms = page.getByLabel("ICMS da conta (%)");
    await expect(icms).toHaveValue("");
    await expect(icms).toHaveAttribute("placeholder", icmsEmpresa);
    await expect(page.getByText(`Vazio vale ${icmsEmpresa}%, o ICMS da empresa.`)).toBeVisible();

    // Salvar sem mudar nada estima pela tarifa oficial B2 com o ICMS da empresa.
    await page.getByRole("button", { name: "Salvar" }).first().click();
    await expect(page.getByText("Salvo.")).toBeVisible();
    const comIcmsDaEmpresa = await ler();
    expect(comIcmsDaEmpresa.icms).toBeNull();
    expect(Number(comIcmsDaEmpresa.consumo_estimado_kwh)).toBeGreaterThan(0);

    await icms.fill("0");
    await page.getByRole("button", { name: "Salvar" }).first().click();
    await expect(page.getByText("Salvo.")).toBeVisible();
    await expect.poll(async () => Number((await ler()).icms)).toBe(0);
    await expect.poll(async () => Number((await ler()).consumo_estimado_kwh)).toBeGreaterThan(Number(comIcmsDaEmpresa.consumo_estimado_kwh));

    await page.reload();
    await abrirCartao(page, "Conta de luz e local");
    await expect(page.getByLabel("ICMS da conta (%)")).toHaveValue("0");
    await page.getByLabel("ICMS da conta (%)").fill("");
    await page.getByRole("button", { name: "Salvar" }).first().click();
    await expect(page.getByText("Salvo.")).toBeVisible();
    await expect.poll(async () => (await ler()).icms).toBeNull();
    await expect.poll(async () => Number((await ler()).consumo_estimado_kwh)).toBe(Number(comIcmsDaEmpresa.consumo_estimado_kwh));
  });
});
