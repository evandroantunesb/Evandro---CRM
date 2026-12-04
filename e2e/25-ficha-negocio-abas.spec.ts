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

const pergunta = (page: Page, legenda: string) => page.getByRole("group", { name: legenda });

test("Perfil do lead: um toque salva, tocar de novo limpa, e 'Com outra pessoa' pede quem mais decide", async ({ page }) => {
  const id = await negocioAberto(`Perfil toque ${Date.now()}`, "vendedor");
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${id}`);
  await abrirAba(page, "Negócio");

  await expect(page.getByText("0 de 4 respondidas · um toque em cada")).toBeVisible();
  const prazo = pergunta(page, "Quando quer instalar?");
  const ate30 = prazo.getByRole("button", { name: "Até 30 dias" });
  expect((await ate30.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await ate30.click();
  await expect(ate30).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 de 4 respondidas · um toque em cada")).toBeVisible();

  await pergunta(page, "Como pretende pagar?").getByRole("button", { name: "Financiamento" }).click();
  await pergunta(page, "Tem orçamento de outra empresa?").getByRole("button", { name: "Não" }).click();
  await expect(page.getByText("3 de 4 respondidas · um toque em cada")).toBeVisible();

  // Sem "Com outra pessoa", o campo dos demais decisores não aparece.
  await expect(page.getByLabel("Quem mais decide?")).toHaveCount(0);
  await pergunta(page, "Quem decide?").getByRole("button", { name: "Com outra pessoa" }).click();
  await page.getByLabel("Quem mais decide?").fill("Esposa");
  await page.getByLabel("Observações").click(); // sai do campo: salva
  await expect(page.getByText("Salva ao tocar. As respostas mudam a temperatura na hora.")).toBeVisible();

  const s = clienteServico();
  await expect
    .poll(async () => (await s.from("negocios").select("qualif_prazo_instalacao, qualif_forma_pagamento, qualif_orcamento_outra_empresa, qualif_e_decisor, qualif_participantes_decisao").eq("id", id).single()).data)
    .toEqual({
      qualif_prazo_instalacao: "ate_30_dias",
      qualif_forma_pagamento: "financiamento",
      qualif_orcamento_outra_empresa: false,
      qualif_e_decisor: false,
      qualif_participantes_decisao: "Esposa",
    });

  // Recarregada, a tela mostra o que foi salvo; tocar de novo na marcada limpa a resposta.
  await page.reload();
  await expect(ate30).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Quem mais decide?")).toHaveValue("Esposa");
  await ate30.click();
  await expect(ate30).toHaveAttribute("aria-pressed", "false");
  await expect
    .poll(async () => (await s.from("negocios").select("qualif_prazo_instalacao").eq("id", id).single()).data?.qualif_prazo_instalacao)
    .toBeNull();
});

test("Perfil do lead: 'Anotado antes' só aparece com objetivo; vendedor responsável não vê 'Enviar para vendas', o SDR vê", async ({ page }) => {
  const semObjetivo = await negocioAberto(`Perfil sem objetivo ${Date.now()}`, "vendedor");
  const comObjetivo = await negocioAberto(`Perfil com objetivo ${Date.now()}`, "vendedor");
  const { error } = await clienteServico().from("negocios").update({ qualif_objetivo: "reduzir a conta de luz" }).eq("id", comObjetivo);
  if (error) throw error;

  await entrarComo(page, base.usuarios.vendedor, base.senha);
  await page.goto(`/negocios/${semObjetivo}`);
  await abrirAba(page, "Negócio");
  await expect(page.getByRole("group", { name: "Quando quer instalar?" })).toBeVisible();
  await expect(page.getByText("Anotado antes:")).toHaveCount(0);
  await expect(page.getByText("Enviar para vendas")).toHaveCount(0);

  await page.goto(`/negocios/${comObjetivo}`);
  await abrirAba(page, "Negócio");
  await expect(page.getByText("Anotado antes: reduzir a conta de luz")).toBeVisible();
});

test("Perfil do lead: SDR vê 'Enviar para vendas' e negócio fechado fica só para leitura", async ({ page }) => {
  const id = await negocioAberto(`Perfil SDR ${Date.now()}`, "sdr");
  await entrarComo(page, base.usuarios.sdr, base.senha);
  await page.goto(`/negocios/${id}`);
  await abrirAba(page, "Negócio");
  await expect(page.getByText("Enviar para vendas")).toBeVisible();

  const { data: obra } = await clienteServico().from("obras").select("negocio_id").eq("id", base.obras.o02).single();
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${obra!.negocio_id}`);
  await abrirAba(page, "Negócio");
  await expect(page.getByText("Negócio fechado: o perfil fica só para leitura.")).toBeVisible();
  await expect(pergunta(page, "Quando quer instalar?").getByRole("button", { name: "Até 30 dias" })).toBeDisabled();
  await expect(page.getByLabel("Observações")).toHaveJSProperty("readOnly", true);
});

test("Perfil do lead: gravação que falha devolve o botão ao salvo e mantém o texto digitado", async ({ page }) => {
  const id = await negocioAberto(`Perfil falha ${Date.now()}`, "vendedor");
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${id}`);
  await abrirAba(page, "Negócio");

  const prazo = pergunta(page, "Quando quer instalar?");
  await prazo.getByRole("button", { name: "Até 30 dias" }).click();
  await expect(prazo.getByRole("button", { name: "Até 30 dias" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 de 4 respondidas · um toque em cada")).toBeVisible();

  // A partir daqui toda gravação (ação do servidor, POST na própria ficha) falha por rede.
  await page.route(`**/negocios/${id}*`, (rota) => (rota.request().method() === "POST" ? rota.abort() : rota.continue()));

  await prazo.getByRole("button", { name: "Já" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Não foi possível salvar" })).toBeVisible();
  await expect(prazo.getByRole("button", { name: "Já" })).toHaveAttribute("aria-pressed", "false");
  await expect(prazo.getByRole("button", { name: "Até 30 dias" })).toHaveAttribute("aria-pressed", "true");

  const observacoes = page.getByLabel("Observações");
  await observacoes.fill("texto que não pode sumir");
  await page.getByRole("button", { name: "Financiamento" }).focus(); // sai do campo
  await expect(page.getByRole("alert").filter({ hasText: "Não foi possível salvar" })).toBeVisible();
  await expect(observacoes).toHaveValue("texto que não pode sumir");
});

const resumo = (page: Page) => page.getByRole("region", { name: "Resumo do lead" });

test("Resumo do lead: 'Responder' em qualquer aba leva ao perfil e foca a pergunta; a resposta aparece no bloco", async ({ page }) => {
  const id = await negocioAberto(`Resumo lead ${Date.now()}`, "vendedor");
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${id}`);

  // Fica acima das abas e vale para toda ficha, na aba que estiver aberta.
  const bloco = resumo(page);
  await expect(bloco.getByRole("heading", { name: "O lead" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Seções do negócio" });
  expect((await bloco.boundingBox())!.y).toBeLessThan((await nav.boundingBox())!.y);
  await expect(bloco.getByRole("link", { name: "Editar" })).toBeVisible();
  await expect(bloco.getByRole("link", { name: /Responder/ })).toHaveCount(4);
  for (const rotulo of ["Quer instalar", "Quem decide", "Como paga", "Outro orçamento?"]) await expect(bloco.getByText(rotulo)).toBeVisible();

  // De outra aba (Conta e sistema): o link muda de aba, mostra o perfil e põe o foco na pergunta.
  await bloco.getByRole("link", { name: /Quer instalar/ }).click();
  await expect(page).toHaveURL(/aba=visao#pergunta-prazo$/);
  const prazo = pergunta(page, "Quando quer instalar?");
  await expect(prazo).toBeVisible();
  await expect(prazo.getByRole("button").first()).toBeFocused();

  // O mesmo vale com o cartão recolhido, já na aba do perfil.
  const perfil = page.locator("details").filter({ has: cartao(page, "Perfil do lead") });
  await perfil.locator("summary").click();
  await expect(perfil).not.toHaveAttribute("open", "");
  await bloco.getByRole("link", { name: /Como paga/ }).click();
  await expect(perfil).toHaveAttribute("open", "");
  await expect(pergunta(page, "Como pretende pagar?").getByRole("button").first()).toBeFocused();

  // Respondida, a pergunta sai do "Responder" e o bloco mostra a resposta.
  await prazo.getByRole("button", { name: "Até 30 dias" }).click();
  await pergunta(page, "Quem decide?").getByRole("button", { name: "Com outra pessoa" }).click();
  await pergunta(page, "Tem orçamento de outra empresa?").getByRole("button", { name: "Não" }).click();
  await expect(bloco.getByText("Até 30 dias")).toBeVisible();
  await expect(bloco.getByText("Com outra pessoa")).toBeVisible();
  await expect(bloco.getByText("Não", { exact: true })).toBeVisible();
  await expect(bloco.getByRole("link", { name: /Responder/ })).toHaveCount(1);

  // Já na aba do perfil, "Editar" foca a resposta marcada (não a primeira opção) e põe a pergunta no endereço.
  await bloco.getByRole("link", { name: "Editar" }).click();
  await expect(prazo.getByRole("button", { name: "Até 30 dias" })).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`/negocios/${id}[?]aba=visao#pergunta-prazo$`));

  // Ctrl+clique não é interceptado: o link abre em nova aba e esta fica onde está.
  const [nova] = await Promise.all([
    page.context().waitForEvent("page"),
    bloco.getByRole("link", { name: /Como paga/ }).click({ modifiers: ["Control"] }),
  ]);
  await expect(nova).toHaveURL(new RegExp(`/negocios/${id}[?]aba=visao#pergunta-pagamento$`));
  await nova.close();

  // Em outra aba o bloco continua lá, com as respostas.
  await abrirAba(page, "Atividades");
  await expect(bloco.getByText("Até 30 dias")).toBeVisible();

  // Endereço com a pergunta (link compartilhado): abre direto nela.
  await page.goto(`/negocios/${id}?aba=visao#pergunta-pagamento`);
  await expect(pergunta(page, "Como pretende pagar?").getByRole("button").first()).toBeFocused();
});

test("Resumo do lead: negócio fechado fica só para leitura, sem 'Editar' nem 'Responder'", async ({ page }) => {
  const { data: obra } = await clienteServico().from("obras").select("negocio_id").eq("id", base.obras.o02).single();
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${obra!.negocio_id}`);

  const bloco = resumo(page);
  await expect(bloco.getByRole("heading", { name: "O lead" })).toBeVisible();
  await expect(bloco.getByRole("link", { name: "Editar" })).toHaveCount(0);
  await expect(bloco.getByRole("link", { name: /Responder/ })).toHaveCount(0);
  const { data: n } = await clienteServico().from("negocios").select("qualif_prazo_instalacao").eq("id", obra!.negocio_id).single();
  if (n!.qualif_prazo_instalacao == null) await expect(bloco.getByText("Não informado").first()).toBeVisible();
});

test("Temperatura: tocar no selo abre o quadro das regras; Esc e toque fora fecham e o foco volta ao selo", async ({ page }) => {
  const id = await negocioAberto(`Quadro temperatura ${Date.now()}`, "vendedor");
  const s = clienteServico();
  const { data: neg } = await s.from("negocios").select("etapa_id").eq("id", id).single();
  const { data: etapa } = await s.from("etapas").select("nome, chance_fechamento").eq("id", neg!.etapa_id).single();
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${id}`);

  // O selo da etapa diz a chance quando a etapa tem uma.
  if (etapa!.chance_fechamento != null) await expect(page.getByText(`${etapa!.nome} · ${etapa!.chance_fechamento}%`)).toBeVisible();

  const selo = page.getByRole("button", { name: /Ver as regras da temperatura/ });
  await expect(selo).toHaveAttribute("aria-haspopup", "dialog");
  expect((await selo.boundingBox())!.height).toBeGreaterThanOrEqual(32);
  await selo.click();

  const quadro = page.getByRole("dialog");
  await expect(quadro).toBeVisible();
  await expect(quadro.getByRole("heading", { name: "Esquenta · +10 pontos na chance" })).toBeVisible();
  await expect(quadro.getByRole("heading", { name: "Esfria · −10 pontos na chance" })).toBeVisible();
  await expect(quadro.getByText("Regras definidas pela empresa em Configurações › Temperatura")).toBeVisible();
  await expect(quadro.getByRole("link", { name: "Responder no perfil do lead" })).toHaveAttribute("href", `/negocios/${id}?aba=visao#pergunta-prazo`);

  await page.keyboard.press("Escape");
  await expect(quadro).toHaveCount(0);
  await expect(selo).toBeFocused();

  // Tocar fora (no fundo escurecido) também fecha.
  await selo.click();
  await expect(quadro).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(quadro).toHaveCount(0);
  await expect(selo).toBeFocused();

  // De outra aba, o botão do quadro leva ao perfil do lead, já na primeira pergunta sem resposta.
  await selo.click();
  await quadro.getByRole("link", { name: "Responder no perfil do lead" }).click();
  await expect(page).toHaveURL(new RegExp(`/negocios/${id}[?]aba=visao#pergunta-prazo$`));
  await expect(page.getByRole("heading", { name: "Perfil do lead" })).toBeVisible();
  const prazo = pergunta(page, "Quando quer instalar?");
  await expect(prazo.getByRole("button").first()).toBeFocused();

  // Já na aba do perfil: o quadro fecha, o endereço fica com a pergunta e o foco vai para o perfil, não de volta ao selo.
  await selo.click();
  await expect(quadro).toBeVisible();
  await quadro.getByRole("link", { name: "Responder no perfil do lead" }).click();
  await expect(quadro).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`/negocios/${id}[?]aba=visao#pergunta-prazo$`));
  await expect(prazo.getByRole("button").first()).toBeFocused();
  await expect(selo).not.toBeFocused();

  // Com o prazo respondido, o botão passa à próxima pergunta sem resposta.
  await prazo.getByRole("button", { name: "Até 30 dias" }).click();
  await expect(resumo(page).getByText("Até 30 dias")).toBeVisible();
  await page.reload();
  await selo.click();
  await expect(quadro.getByRole("link", { name: "Responder no perfil do lead" })).toHaveAttribute("href", `/negocios/${id}?aba=visao#pergunta-decisor`);
});

test("Temperatura: negócio fechado não tem o selo de temperatura", async ({ page }) => {
  const { data: obra } = await clienteServico().from("obras").select("negocio_id").eq("id", base.obras.o02).single();
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${obra!.negocio_id}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: /Ver as regras da temperatura/ })).toHaveCount(0);
});
