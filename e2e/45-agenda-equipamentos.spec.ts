import { expect, test } from "@playwright/test";
import { RESOLUCOES, capturar, entrarComo, lerBase, semRolagemHorizontal, type Resolucao } from "./ajuda";

/**
 * Evidência visual das telas que entraram sem passar no navegador (01/12/2026):
 * Agenda operacional e equipes de instalação (#411) e envio da lista de equipamentos (#412).
 * As capturas só abrem as telas; o último teste cadastra uma equipe fictícia.
 */

for (const [resolucao, tamanho] of Object.entries(RESOLUCOES) as [Resolucao, { width: number; height: number }][]) {
  test.describe(`agenda e equipamentos — ${resolucao} (${tamanho.width}×${tamanho.height})`, () => {
    test.use({ viewport: tamanho });

    test("admin: agenda (semana e mês), equipes e lista de equipamentos", async ({ page }) => {
      const { usuarios, senha } = lerBase();
      await entrarComo(page, usuarios.admin, senha);

      await page.goto("/obras/agenda");
      await expect(page.getByRole("heading", { name: "Agenda", exact: true })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Período" })).toBeVisible();
      await semRolagemHorizontal(page, "agenda semana");
      await capturar(page, resolucao, "45-agenda-semana");

      await page.getByRole("navigation", { name: "Período" }).getByRole("link", { name: "Mês" }).click();
      await expect(page).toHaveURL(/modo=mes/);
      await semRolagemHorizontal(page, "agenda mês");
      await capturar(page, resolucao, "45-agenda-mes");

      await page.getByRole("link", { name: "Equipes de instalação" }).click();
      await expect(page.getByRole("heading", { name: "Equipes de instalação", exact: true })).toBeVisible();
      await semRolagemHorizontal(page, "equipes de instalação");
      await capturar(page, resolucao, "45-agenda-equipes");

      await page.goto("/compras/precos/equipamentos");
      await expect(page.getByRole("heading", { name: "Enviar lista de equipamentos", exact: true })).toBeVisible();
      await semRolagemHorizontal(page, "lista de equipamentos");
      await capturar(page, resolucao, "45-lista-equipamentos");
    });
  });
}

test("equipe de instalação: cadastra e a linha salva sozinha, sem botão Salvar", async ({ page }) => {
  const { usuarios, senha } = lerBase();
  await entrarComo(page, usuarios.admin, senha);
  await page.goto("/obras/agenda/equipes");
  await page.getByLabel("Nome da equipe").fill("Equipe Fictícia E2E");
  await page.getByRole("button", { name: "Cadastrar" }).click();

  // O primeiro par de campos é o "Nova equipe"; o segundo, a equipe cadastrada.
  await expect(page.getByLabel("Nome da equipe").nth(1)).toHaveValue("Equipe Fictícia E2E");
  await expect(page.getByRole("button", { name: "Salvar" })).toHaveCount(0);

  const telefone = page.getByLabel("Telefone").nth(1);
  await telefone.fill("(45) 99999-0000");
  await telefone.blur();
  await expect(page.getByText("Salvo.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Telefone").nth(1)).toHaveValue("(45) 99999-0000");
});
