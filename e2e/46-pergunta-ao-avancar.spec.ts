import { expect, test, type Page } from "@playwright/test";
import { clienteServico, entrarComo, lerBase } from "./ajuda";
import type { BaseFicticia } from "./base-ficticia";

/**
 * Pergunta ao avançar de etapa (04/12/2026): ao mover para frente, para uma etapa com chance de 40% ou mais, o CRM
 * pergunta "Quando quer instalar?" e "Quem decide?" (só as que faltam), sem travar a mudança. O arrasto no Kanban
 * usa a mesma regra (`perguntasAoAvancar`, coberta em tests/qualificacao.test.ts) e não tem e2e aqui: o gesto de
 * arrastar é frágil no navegador automatizado.
 */

let base: BaseFicticia;
test.beforeAll(() => {
  base = lerBase();
});

/** Funil da empresa A: a etapa de destino (primeira com chance de 40% ou mais que não fecha) e a que vem logo antes. */
async function etapasDoFunil() {
  const s = clienteServico();
  const { data: funil } = await s.from("funis").select("id").eq("empresa_id", base.empresaA).limit(1).single();
  const { data: etapas } = await s
    .from("etapas")
    .select("id, nome, ordem, chance_fechamento, fecha_como")
    .eq("funil_id", funil!.id)
    .eq("ativa", true)
    .order("ordem");
  const lista = etapas!;
  const indice = lista.findIndex((e) => !e.fecha_como && (e.chance_fechamento ?? 0) >= 40);
  if (indice < 1) throw new Error("O funil da base fictícia precisa de uma etapa de chance 40+ depois de outra etapa.");
  return { funilId: funil!.id, antes: lista[indice - 1], destino: lista[indice], primeira: lista[0] };
}

async function negocioNaEtapa(nome: string, funilId: string, etapaId: string) {
  const s = clienteServico();
  const { data: contato, error: e1 } = await s
    .from("contatos")
    .insert({ empresa_id: base.empresaA, nome, telefone: "(45) 90000-0046", cidade: "Cascavel", uf: "PR" })
    .select("id")
    .single();
  if (e1) throw e1;
  const { data: negocio, error: e2 } = await s
    .from("negocios")
    .insert({
      empresa_id: base.empresaA,
      titulo: `Sistema solar — ${nome}`,
      contato_id: contato!.id,
      funil_id: funilId,
      etapa_id: etapaId,
      responsavel_id: base.usuarios.vendedor.membroId,
      valor: 18000,
    })
    .select("id")
    .single();
  if (e2) throw e2;
  return negocio!.id;
}

const lerNegocio = async (id: string) => {
  const { data } = await clienteServico().from("negocios").select("etapa_id, qualif_prazo_instalacao, qualif_e_decisor").eq("id", id).single();
  return data!;
};

async function abrirFicha(page: Page, id: string) {
  await entrarComo(page, base.usuarios.admin, base.senha);
  await page.goto(`/negocios/${id}?aba=visao`);
}

test("Avançar para etapa de chance 40+ pergunta; 'Agora não, só mover' move sem gravar", async ({ page }) => {
  const { funilId, antes, destino } = await etapasDoFunil();
  const cliente = `Pergunta agora nao ${Date.now()}`;
  const id = await negocioNaEtapa(cliente, funilId, antes.id);
  await abrirFicha(page, id);

  await page.getByRole("button", { name: new RegExp(`^Avançar para ${destino.nome}`) }).click();
  const janela = page.getByRole("dialog");
  const titulo = janela.getByRole("heading", { name: `Duas perguntas antes de ${destino.nome}` });
  await expect(titulo).toBeVisible();
  // A linha "Cliente → Etapa" do desenho fica acima do título.
  const linhaCliente = janela.getByTestId("cliente-etapa");
  await expect(linhaCliente).toHaveText(`${cliente} → ${destino.nome}`);
  const [caixaLinha, caixaTitulo] = [await linhaCliente.boundingBox(), await titulo.boundingBox()];
  expect(caixaLinha!.y).toBeLessThan(caixaTitulo!.y);
  await expect(janela.getByText("Elas ajudam a preparar a visita e a prever o fechamento.")).toBeVisible();
  await expect(janela.getByRole("group", { name: "Quando quer instalar?" })).toBeVisible();
  await expect(janela.getByRole("group", { name: "Quem decide?" })).toBeVisible();

  // O comentário continua obrigatório nos dois botões.
  await expect(janela.getByRole("button", { name: "Salvar e mover" })).toBeDisabled();
  await expect(janela.getByRole("button", { name: "Agora não, só mover" })).toBeDisabled();
  await janela.getByLabel("Comentário sobre a mudança de etapa").fill("Cliente pediu a visita");
  await janela.getByRole("button", { name: "Agora não, só mover" }).click();
  await expect(janela).toHaveCount(0);

  await expect.poll(async () => (await lerNegocio(id)).etapa_id).toBe(destino.id);
  const n = await lerNegocio(id);
  expect(n.qualif_prazo_instalacao).toBeNull();
  expect(n.qualif_e_decisor).toBeNull();
});

test("'Salvar e mover' grava as respostas, move e o perfil e o bloco 'O lead' mostram as respostas", async ({ page }) => {
  const { funilId, antes, destino } = await etapasDoFunil();
  const id = await negocioNaEtapa(`Pergunta salvar ${Date.now()}`, funilId, antes.id);
  await abrirFicha(page, id);

  // O perfil já está na tela, ainda sem respostas, quando a pergunta grava: ele precisa se atualizar.
  const perfil = page.getByRole("group", { name: "Quando quer instalar?" }).last();
  await expect(perfil.getByRole("button", { name: "Até 30 dias" })).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: new RegExp(`^Avançar para ${destino.nome}`) }).click();
  const janela = page.getByRole("dialog");
  await janela.getByRole("button", { name: "Até 30 dias" }).click();
  await janela.getByRole("button", { name: "Ele mesmo" }).click();
  await janela.getByLabel("Comentário sobre a mudança de etapa").fill("Cliente confirmou prazo e decisão");
  await janela.getByRole("button", { name: "Salvar e mover" }).click();
  await expect(janela).toHaveCount(0);

  await expect.poll(async () => (await lerNegocio(id)).etapa_id).toBe(destino.id);
  const n = await lerNegocio(id);
  expect(n.qualif_prazo_instalacao).toBe("ate_30_dias");
  expect(n.qualif_e_decisor).toBe(true);

  const resumo = page.getByRole("region", { name: "Resumo do lead" });
  await expect(resumo.getByText("Até 30 dias")).toBeVisible();
  await expect(resumo.getByText("Ele mesmo")).toBeVisible();
  await expect(perfil.getByRole("button", { name: "Até 30 dias" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("group", { name: "Quem decide?" }).last().getByRole("button", { name: "Ele mesmo" })).toHaveAttribute("aria-pressed", "true");
});

test("Só pergunta o que falta: com o prazo já respondido, é 'Uma pergunta' só sobre quem decide", async ({ page }) => {
  const { funilId, antes, destino } = await etapasDoFunil();
  const id = await negocioNaEtapa(`Pergunta so decisor ${Date.now()}`, funilId, antes.id);
  await clienteServico().from("negocios").update({ qualif_prazo_instalacao: "1_3_meses" }).eq("id", id);
  await abrirFicha(page, id);

  await page.getByRole("button", { name: new RegExp(`^Avançar para ${destino.nome}`) }).click();
  const janela = page.getByRole("dialog");
  await expect(janela.getByRole("heading", { name: `Uma pergunta antes de ${destino.nome}` })).toBeVisible();
  await expect(janela.getByRole("group", { name: "Quando quer instalar?" })).toHaveCount(0);
  await expect(janela.getByRole("group", { name: "Quem decide?" })).toBeVisible();
});

test("Mover para trás não pergunta: o popup é o de sempre", async ({ page }) => {
  const { funilId, destino, primeira } = await etapasDoFunil();
  const id = await negocioNaEtapa(`Pergunta para tras ${Date.now()}`, funilId, destino.id);
  await abrirFicha(page, id);

  await page.getByRole("button", { name: "Opções do negócio" }).click();
  await page.getByRole("menuitem", { name: primeira.nome, exact: true }).click();
  const janela = page.getByRole("dialog");
  await expect(janela.getByRole("heading", { name: `Mover para “${primeira.nome}”` })).toBeVisible();
  await expect(janela.getByRole("group", { name: "Quando quer instalar?" })).toHaveCount(0);
  await expect(janela.getByTestId("cliente-etapa")).toHaveCount(0);
  await expect(janela.getByRole("button", { name: "Salvar e mover" })).toHaveCount(0);
  await janela.getByLabel("Comentário sobre a mudança de etapa").fill("Voltou para refazer o contato");
  await janela.getByRole("button", { name: "Mover", exact: true }).click();
  await expect(janela).toHaveCount(0);
  await expect.poll(async () => (await lerNegocio(id)).etapa_id).toBe(primeira.id);
});
