import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { PASTA_CAPTURAS, RESOLUCOES, capturar, clienteDe, entrarComo, lerBase, semRolagemHorizontal, type Resolucao } from "./ajuda";

/**
 * Tarefas em calendário (15/12/2026): o vendedor cria a tarefa pela janela "Nova tarefa" (com descrição, duração e
 * negócio), acha no calendário, abre a janela Tarefa, reagenda para amanhã, escreve uma nota (salva sozinha), conclui
 * antes do horário (a janela fecha) e reabre a concluída para ajustar o título. As capturas mostram Mês, Semana,
 * Agenda e as duas janelas em cada resolução; nenhuma deve ter rolagem horizontal.
 */

const TITULO = `Ligar para retomar proposta ${Date.now().toString(36)}`;

async function novoNegocio(nome: string) {
  const { usuarios, senha, empresaA } = lerBase();
  const v = usuarios.vendedor;
  const c = await clienteDe(v, senha);
  const { data: funil } = await c.from("funis").select("id").eq("empresa_id", empresaA).single();
  const { data: etapa } = await c.from("etapas").select("id").eq("funil_id", funil!.id).order("ordem").limit(1).single();
  const { data: contato, error: e1 } = await c
    .from("contatos")
    .insert({ empresa_id: empresaA, nome, telefone: "(41) 99812-4410", cidade: "Curitiba", uf: "PR" })
    .select("id")
    .single();
  if (e1) throw e1;
  const { data: negocio, error: e2 } = await c
    .from("negocios")
    .insert({ empresa_id: empresaA, titulo: `Sistema solar — ${nome}`, contato_id: contato!.id, funil_id: funil!.id, etapa_id: etapa!.id, responsavel_id: v.membroId, valor: 23900 })
    .select("id, numero")
    .single();
  if (e2) throw e2;
  return negocio!;
}

test("vendedor cria, encontra, reagenda e conclui uma tarefa pelo calendário", async ({ page }) => {
  const { usuarios, senha } = lerBase();
  const cliente = `Mariana E2E ${Date.now().toString(36)}`;
  const negocio = await novoNegocio(cliente);
  await page.setViewportSize(RESOLUCOES.desktop);
  await entrarComo(page, usuarios.vendedor, senha);
  await page.goto("/tarefas?visao=agenda");

  await page.getByRole("button", { name: "Nova tarefa" }).click();
  const nova = page.getByRole("dialog", { name: "Nova tarefa" });
  await nova.getByRole("button", { name: "Ligação" }).click();
  await nova.getByLabel("Título").fill(TITULO);
  await nova.getByLabel("Descrição").fill("Cliente pediu para falar depois das 14h.");
  await nova.getByLabel("Horário").fill("14:30");
  await nova.getByLabel("Duração").selectOption("60");
  await expect(nova.getByText("Termina às 15:30.")).toBeVisible();
  await nova.getByLabel("Negócio (opcional)").fill(`${cliente} #${negocio.numero}`);
  await page.waitForTimeout(500); // fim da animação de abertura
  await capturar(page, "desktop", "47-nova-tarefa");
  await nova.getByRole("button", { name: "Agendar tarefa" }).click();
  await expect(nova).toBeHidden();

  // A data padrão é a próxima hora cheia: hoje ou amanhã, então está na Agenda que começa hoje.
  const naAgenda = page.getByRole("link", { name: new RegExp(TITULO) });
  await expect(naAgenda).toBeVisible();
  await naAgenda.click();

  const janela = page.getByRole("dialog", { name: "Tarefa" });
  await expect(janela.getByLabel("Título")).toHaveValue(TITULO);
  await expect(janela.getByText("14:30 às 15:30")).toBeVisible();
  await expect(janela.getByText(cliente, { exact: true })).toBeVisible();
  await expect(janela.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", "https://wa.me/5541998124410");
  await page.waitForTimeout(500); // fim da animação de abertura
  await capturar(page, "desktop", "47-janela-tarefa");

  // Reagendar: amanhã, mesmo horário; vira atividade no histórico do negócio.
  await janela.getByRole("button", { name: "Amanhã" }).click();
  await janela.getByRole("tab", { name: "Histórico" }).click();
  await expect(janela.getByText(`Tarefa reagendada: ${TITULO}`, { exact: false })).toBeVisible();

  // Descrição salva sozinha ao sair do campo.
  const descricao = janela.getByLabel("Descrição");
  await descricao.fill("Confirmar se o sogro também decide.");
  await descricao.blur();
  await page.reload();
  await expect(page.getByRole("dialog", { name: "Tarefa" }).getByLabel("Descrição")).toHaveValue("Confirmar se o sogro também decide.");

  // Nota do negócio salva sozinha ao sair do campo, sem botão.
  const reaberta = page.getByRole("dialog", { name: "Tarefa" });
  const nota = reaberta.getByLabel("Nova nota");
  await nota.fill("Cliente pediu simulação com financiamento.");
  await nota.blur();
  await expect(reaberta.getByText("Nota salva.")).toBeVisible();
  await expect(reaberta.getByText("Cliente pediu simulação com financiamento.")).toBeVisible();
  await expect(nota).toHaveValue("");

  // Concluir exige o resultado (ligação), vale antes do horário previsto (a tarefa está para amanhã) e fecha a janela.
  await reaberta.getByLabel("Resultado").selectOption("contato_realizado");
  await reaberta.getByRole("button", { name: "Concluir tarefa" }).click();
  await expect(reaberta).toBeHidden();

  // A concluída continua no calendário (riscada) e ainda abre para ajustar título e descrição.
  await page.goto("/tarefas?visao=agenda");
  const concluida = page.getByRole("link", { name: new RegExp(TITULO) });
  await expect(concluida).toBeVisible();
  await concluida.click();
  const vista = page.getByRole("dialog", { name: "Tarefa" });
  await expect(vista.getByText("Concluída: Contato realizado")).toBeVisible();
  const titulo = vista.getByLabel("Título");
  await titulo.fill(`${TITULO} (ok)`);
  await titulo.blur();
  await page.reload();
  await expect(page.getByRole("dialog", { name: "Tarefa" }).getByLabel("Título")).toHaveValue(`${TITULO} (ok)`);
});

/** Hoje + `dias`, às `hora`, em Brasília. */
function emBrasilia(dias: number, hora: string) {
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const d = new Date(`${hoje}T${hora}:00-03:00`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString();
}

// Tarefas de exemplo para as capturas: títulos longos, um dia com mais de 3, uma atrasada e uma concluída.
test.beforeAll(async () => {
  const { usuarios, senha, empresaA } = lerBase();
  const v = usuarios.vendedor;
  const c = await clienteDe(v, senha);
  const marca = Date.now().toString(36);
  const exemplos: [number, string, "ligacao" | "whatsapp" | "visita" | "reuniao" | "email" | "outro", string][] = [
    [-1, "11:00", "email", "Enviar contrato revisado"],
    [0, "09:30", "whatsapp", "Confirmar documentos da instalação"],
    [0, "10:00", "visita", "Visita técnica no Sítio Boa Vista com o engenheiro"],
    [0, "16:00", "ligacao", "Retorno sobre a proposta de 6,6 kWp"],
    [0, "17:30", "reuniao", "Apresentação para o síndico do condomínio"],
    [1, "13:00", "visita", "Visita Fazenda Ipê"],
    [2, "08:00", "outro", "Conferir fatura da concessionária"],
    [3, "15:00", "reuniao", "Reunião com a Padaria Sol"],
  ];
  const { error } = await c.from("tarefas").insert(
    exemplos.map(([dias, hora, tipo, titulo]) => ({
      empresa_id: empresaA,
      titulo: `${titulo} (${marca})`,
      tipo,
      vence_em: emBrasilia(dias, hora),
      responsavel_id: v.membroId,
    })),
  );
  if (error) throw error;
  // A concluída fica no calendário, riscada.
  const { error: e2 } = await c.from("tarefas").insert({
    empresa_id: empresaA,
    titulo: `Enviar proposta assinada (${marca})`,
    tipo: "email",
    vence_em: emBrasilia(0, "08:30"),
    concluida_em: new Date().toISOString(),
    responsavel_id: v.membroId,
  });
  if (e2) throw e2;
});

for (const [resolucao, tamanho] of Object.entries(RESOLUCOES) as [Resolucao, { width: number; height: number }][]) {
  test(`capturas do calendário — ${resolucao}`, async ({ page }) => {
    const { usuarios, senha } = lerBase();
    await page.setViewportSize(tamanho);
    await entrarComo(page, usuarios.admin, senha);
    for (const visao of ["mes", "semana", "agenda"] as const) {
      await page.goto(`/tarefas?visao=${visao}&responsavel=`);
      await expect(page.getByRole("region", { name: "Calendário de tarefas" })).toBeVisible();
      await semRolagemHorizontal(page, `tarefas ${visao}`);
      await capturar(page, resolucao, `47-tarefas-${visao}`);
    }
    // O menu "Exibir" abre por cima de tudo (antes ficava cortado pela faixa, atrás dos cards).
    await page.goto("/tarefas?visao=mes&responsavel=");
    await page.getByRole("button", { name: "Exibir" }).click();
    const menu = page.getByRole("menu");
    await expect(menu.getByLabel("Abertas")).toBeChecked();
    await expect(menu.getByLabel("Concluídas")).toBeChecked();
    const caixa = await menu.boundingBox();
    expect(caixa!.x, "o menu Exibir não pode sair da tela").toBeGreaterThanOrEqual(0);
    expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(tamanho.width);
    await page.waitForTimeout(300); // fim da animação de abertura
    // Só a parte visível: a captura da página inteira redimensiona a tela, e o menu fecha ao redimensionar.
    await page.screenshot({ path: join(PASTA_CAPTURAS, resolucao, "47-tarefas-exibir.png") });
  });
}

// 1024 px: a grade do mês passa a mostrar os títulos ao lado do menu lateral, o caso mais apertado.
test("calendário em 1024 px sem rolagem horizontal", async ({ page }) => {
  const { usuarios, senha } = lerBase();
  await page.setViewportSize({ width: 1024, height: 768 });
  await entrarComo(page, usuarios.admin, senha);
  for (const visao of ["mes", "semana"] as const) {
    await page.goto(`/tarefas?visao=${visao}&responsavel=`);
    await expect(page.getByRole("region", { name: "Calendário de tarefas" })).toBeVisible();
    await semRolagemHorizontal(page, `tarefas ${visao} 1024`);
    await page.screenshot({ path: join(PASTA_CAPTURAS, "notebook-1024", `47-tarefas-${visao}.png`), fullPage: true });
  }
});
