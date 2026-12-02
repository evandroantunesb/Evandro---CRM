import { expect, test, type Page } from "@playwright/test";
import { abrirAba, clienteServico, entrarComo, lerBase } from "./ajuda";
import type { BaseFicticia } from "./base-ficticia";

/**
 * Ficha do negócio: ganho, perda e reabertura ficam no cabeçalho (02/12/2026, sem a faixa "Fechamento da venda");
 * as abas vêm na ordem Conta e sistema, Proposta, Contrato, Negócio, Atividades, Arquivos, e a ficha abre na primeira;
 * cada aba mostra só os seus cartões; o SDR não fecha negócio e não tem a aba de proposta e contrato.
 */

let base: BaseFicticia;
test.beforeAll(() => {
  base = lerBase();
});

// Cartões que identificam cada aba (os que sempre aparecem; Etiquetas, Pagamento e afins dependem de configuração).
const CARTOES = {
  Negócio: ["Oportunidade", "Perfil do lead", "Contato"],
  "Conta e sistema": ["Conta de luz e local", "Kit personalizado"],
  Proposta: ["Proposta"],
  Contrato: ["Contrato"],
  Atividades: ["Tarefas", "Notas e linha do tempo"],
} as const;
type Aba = keyof typeof CARTOES | "Arquivos";

const cartao = (page: Page, titulo: string | RegExp) => page.getByRole("heading", { name: titulo, exact: typeof titulo === "string" });
const ARQUIVOS = /^Arquivos \(\d+\)$/;

async function negocioAberto(nome: string, responsavel: keyof BaseFicticia["usuarios"]) {
  const s = clienteServico();
  const { data: funil } = await s.from("funis").select("id").eq("empresa_id", base.empresaA).limit(1).single();
  const { data: etapa } = await s.from("etapas").select("id").eq("funil_id", funil!.id).order("ordem").limit(1).single();
  const { data: contato, error: e1 } = await s
    .from("contatos")
    .insert({ empresa_id: base.empresaA, nome, telefone: "(45) 90000-0025", cidade: "Cascavel", uf: "PR" })
    .select("id")
    .single();
  if (e1) throw e1;
  const { data: negocio, error: e2 } = await s
    .from("negocios")
    .insert({
      empresa_id: base.empresaA,
      titulo: `Sistema solar — ${nome}`,
      contato_id: contato!.id,
      funil_id: funil!.id,
      etapa_id: etapa!.id,
      responsavel_id: base.usuarios[responsavel].membroId,
      valor: 18000,
    })
    .select("id")
    .single();
  if (e2) throw e2;
  return negocio!.id;
}

/** Na aba aberta, os cartões dela aparecem e os que identificam as outras abas não. */
async function soCartoesDa(page: Page, aba: Aba) {
  for (const [outra, titulos] of Object.entries(CARTOES))
    for (const t of titulos)
      if (outra === aba) await expect(cartao(page, t).first(), `${aba}: ${t}`).toBeVisible();
      else await expect(cartao(page, t), `${aba} sem ${t}`).toHaveCount(0);
  if (aba === "Arquivos") await expect(cartao(page, ARQUIVOS)).toBeVisible();
  else await expect(cartao(page, ARQUIVOS), `${aba} sem Arquivos`).toHaveCount(0);
}

test("admin: ganho no cabeçalho, abas na ordem nova e cada aba com só os seus cartões", async ({ page }) => {
  const nome = `Ficha Abas ${Date.now()}`;
  const id = await negocioAberto(nome, "vendedor");
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${id}`);

  await expect(page.getByRole("heading", { level: 1 })).toContainText(nome);
  await expect(cartao(page, "Fechamento da venda")).toHaveCount(0);
  const ganho = page.getByRole("button", { name: "Marcar como ganho" });
  await expect(ganho).toHaveCount(1);
  const nav = page.getByRole("navigation", { name: "Seções do negócio" });
  expect((await ganho.boundingBox())!.y).toBeLessThan((await nav.boundingBox())!.y);
  await expect(nav.getByRole("link")).toHaveText([/^Conta e sistema/, /^Proposta/, /^Contrato.*não gerado/, /^Negócio/, /^Atividades/, /^Arquivos/]);

  // Sem `?aba=`, a ficha abre em Conta e sistema.
  await soCartoesDa(page, "Conta e sistema");
  for (const aba of ["Proposta", "Contrato", "Negócio", "Atividades", "Arquivos", "Conta e sistema"] as const) {
    await abrirAba(page, aba);
    await soCartoesDa(page, aba);
    // O ganho fica no cabeçalho, fora das abas: está em todas, uma vez só.
    await expect(ganho).toHaveCount(1);
  }
});

test("venda concluída: contrato pago na aba, link da obra e reabertura no cabeçalho", async ({ page }) => {
  const { data: obra } = await clienteServico().from("obras").select("negocio_id, numero").eq("id", base.obras.o02).single();
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${obra!.negocio_id}`);

  await expect(page.getByRole("navigation", { name: "Seções do negócio" }).getByRole("link", { name: /^Contrato/ })).toContainText("pago");
  await expect(page.getByRole("link", { name: `Ver obra nº ${obra!.numero}` })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Reabrir negócio" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Marcar como ganho" })).toHaveCount(0);

  await abrirAba(page, "Contrato");
  await expect(cartao(page, "Contrato")).toBeVisible();
  await expect(cartao(page, "Pagamento")).toBeVisible();
  await expect(page.locator("#contrato")).toHaveCount(1);
  await expect(page.locator("#pagamento")).toHaveCount(1);
});

test("SDR: sem ações de fechamento e sem a aba de proposta e contrato", async ({ page }) => {
  const id = await negocioAberto(`Ficha SDR ${Date.now()}`, "sdr");
  await entrarComo(page, base.usuarios.sdr, base.senha);
  await page.goto(`/negocios/${id}`);

  await expect(page.getByRole("button", { name: "Marcar como ganho" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mais ações de fechamento" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Seções do negócio" }).getByRole("link")).toHaveText([
    /^Conta e sistema/,
    /^Negócio/,
    /^Atividades/,
    /^Arquivos/,
  ]);
  await abrirAba(page, "Negócio");
  await expect(cartao(page, "Perfil do lead")).toBeVisible();
  await expect(cartao(page, "Oportunidade")).toBeVisible();
});
