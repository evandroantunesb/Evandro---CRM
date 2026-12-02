/**
 * Fechamento da venda (ficha do negócio): marcos (função pura), o que o SDR recebe, situação curta das abas,
 * ganho/perda/reabertura no cabeçalho (02/12/2026, no lugar da faixa de marcos) e aviso de reabertura.
 * Nada aqui toca banco: as regras de servidor e os gatilhos não mudaram.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// `Fechamento` usa a Server Action `alterarStatus`, que puxa o cliente do Supabase e o `env.ts`.
// Aqui só importa a renderização: a action vira um stub e o teste roda sem Supabase nem variáveis.
// (A action em si não mudou nesta PR; os testes de integração cobrem o servidor.)
vi.mock("@/lib/acoes/negocios", () => ({ alterarStatus: vi.fn(async () => null) }));
import { AvisoReabertura, Fechamento } from "@/app/(app)/negocios/[id]/fechamento";
import { PROPOSTA_E_CONTRATO, pode } from "@/lib/permissoes";
import type { Papel, StatusPagamentoContrato } from "@/lib/tipos";
import { ABAS_FICHA, fichaInteira, fonteFicha } from "./fonte-ficha";
import {
  avisoReabertura,
  cartaoFechamento,
  marcosDaVenda,
  situacaoAbaContrato,
  type SituacaoContrato,
  type StatusNegocio,
} from "@/lib/venda";

const NEGOCIOS: StatusNegocio[] = ["aberto", "ganho", "perdido"];
const CONTRATOS: SituacaoContrato[] = ["nao_gerado", "rascunho", "aguardando_assinatura", "assinado"];
const PAGAMENTOS: (StatusPagamentoContrato | null)[] = [null, "pendente", "confirmado", "estornado"];
const COMBINACOES = NEGOCIOS.flatMap((negocio) =>
  CONTRATOS.flatMap((contrato) => PAGAMENTOS.map((pagamento) => ({ negocio, contrato, pagamento }))),
);

const fonte = (...partes: string[]) => readFileSync(join(__dirname, "..", ...partes), "utf8");
const PASTA = ["src", "app", "(app)", "negocios", "[id]"];

describe("marcosDaVenda", () => {
  it("conta exatamente os marcos cumpridos em todas as combinações", () => {
    for (const c of COMBINACOES) {
      const m = marcosDaVenda(c);
      const esperado =
        Number(c.negocio === "ganho") + Number(c.contrato === "assinado") + Number(c.pagamento === "confirmado");
      expect(m.concluidos, JSON.stringify(c)).toBe(esperado);
      expect(m.concluida, JSON.stringify(c)).toBe(esperado === 3);
    }
  });

  it("venda concluída só com ganho + assinado + confirmado", () => {
    const concluidas = COMBINACOES.filter((c) => marcosDaVenda(c).concluida);
    expect(concluidas).toEqual([{ negocio: "ganho", contrato: "assinado", pagamento: "confirmado" }]);
    const m = marcosDaVenda(concluidas[0]);
    expect(m.progresso).toBe("3 de 3 marcos concluídos");
  });

  it("marco Venda ganha reflete o status do negócio", () => {
    const rotulos = NEGOCIOS.map((negocio) => marcosDaVenda({ negocio, contrato: "nao_gerado", pagamento: null }).venda);
    expect(rotulos.map((v) => [v.rotulo, v.estado])).toEqual([
      ["Em andamento", "pendente"],
      ["Ganho", "cumprido"],
      ["Perdido", "pendente"],
    ]);
  });

  it("marco Contrato: só 'assinado' cumpre; rótulos de cada situação; âncora #contrato", () => {
    const linhas = CONTRATOS.map((contrato) => marcosDaVenda({ negocio: "aberto", contrato, pagamento: null }).contrato);
    expect(linhas.map((c) => [c.rotulo, c.estado, c.ancora])).toEqual([
      ["Não gerado", "pendente", "#contrato"],
      ["Rascunho", "pendente", "#contrato"],
      ["Aguardando assinatura", "pendente", "#contrato"],
      ["Assinado", "cumprido", "#contrato"],
    ]);
  });

  it("marco Pagamento: sem status fica bloqueado e sem âncora (o cartão Pagamento não existe)", () => {
    const p = marcosDaVenda({ negocio: "ganho", contrato: "aguardando_assinatura", pagamento: null }).pagamento;
    expect(p).toEqual({
      titulo: "Pagamento confirmado",
      estado: "bloqueado",
      rotulo: "Aguardando contrato assinado",
      ancora: null,
    });
  });

  it("marco Pagamento: pendente, confirmado e estornado; estornado não conta", () => {
    const pag = (pagamento: StatusPagamentoContrato) =>
      marcosDaVenda({ negocio: "ganho", contrato: "assinado", pagamento });
    expect(pag("pendente").pagamento).toMatchObject({ estado: "pendente", rotulo: "A confirmar", ancora: "#pagamento" });
    expect(pag("confirmado").pagamento).toMatchObject({ estado: "cumprido", rotulo: "Confirmado", ancora: "#pagamento" });
    expect(pag("estornado").pagamento).toMatchObject({ estado: "pendente", rotulo: "Estornado", ancora: "#pagamento" });
    expect(pag("estornado").concluidos).toBe(2);
    expect(pag("estornado").concluida).toBe(false);
    expect(pag("estornado").progresso).toBe("2 de 3 marcos concluídos");
  });

  it("progresso é factual e nunca fala de obra nem de etapas faltantes", () => {
    for (const c of COMBINACOES) {
      const m = marcosDaVenda(c);
      const texto = JSON.stringify(m);
      expect(texto).not.toMatch(/obra/i);
      expect(texto).not.toMatch(/faltam/i);
      if (c.negocio === "perdido") expect(m.progresso).toBeNull();
      else expect(m.progresso).toBe(`${m.concluidos} de 3 marcos concluídos`);
    }
  });
});

describe("cartaoFechamento: o que cada papel recebe", () => {
  const entrada = { negocio: "ganho" as const, contrato: "assinado" as const, pagamento: "confirmado" as const };

  it("quem não vê contrato/pagamento recebe só a situação comercial (nada de contrato, pagamento ou marcos)", () => {
    const cartao = cartaoFechamento(false, entrada);
    expect(cartao).toEqual({ tipo: "situacao", titulo: "Situação", negocio: "ganho" });
    const json = JSON.stringify(cartao);
    for (const proibido of ["contrato", "pagamento", "marcos", "assinado", "confirmado", "concluídos"]) {
      expect(json).not.toContain(proibido);
    }
  });

  it("SDR recebe a situação; admin, gestor e vendedor recebem os marcos", () => {
    const tipoPorPapel = (papel: Papel) => cartaoFechamento(pode(papel, PROPOSTA_E_CONTRATO), entrada).tipo;
    expect(tipoPorPapel("sdr")).toBe("situacao");
    expect(tipoPorPapel("admin")).toBe("marcos");
    expect(tipoPorPapel("gestor")).toBe("marcos");
    expect(tipoPorPapel("vendedor")).toBe("marcos");
  });

  it("com permissão, o cartão vira 'Fechamento da venda' com os marcos calculados", () => {
    const cartao = cartaoFechamento(true, entrada);
    expect(cartao.tipo).toBe("marcos");
    expect(cartao.titulo).toBe("Fechamento da venda");
    if (cartao.tipo === "marcos") expect(cartao.marcos).toEqual(marcosDaVenda(entrada));
  });
});

describe("situação curta da aba Contrato", () => {
  const situacao = (c: { negocio: StatusNegocio; contrato: SituacaoContrato; pagamento: StatusPagamentoContrato | null }) =>
    situacaoAbaContrato(marcosDaVenda(c));

  it("segue o contrato até o pagamento: não gerado, rascunho, aguardando assinatura, assinado", () => {
    expect(situacao({ negocio: "aberto", contrato: "nao_gerado", pagamento: null })).toEqual({ texto: "não gerado", feita: false });
    expect(situacao({ negocio: "ganho", contrato: "rascunho", pagamento: null })).toEqual({ texto: "rascunho", feita: false });
    expect(situacao({ negocio: "ganho", contrato: "aguardando_assinatura", pagamento: null })).toEqual({ texto: "aguardando assinatura", feita: false });
    expect(situacao({ negocio: "ganho", contrato: "assinado", pagamento: "pendente" })).toEqual({ texto: "assinado", feita: true });
  });

  it("pagamento confirmado vira 'pago'; estornado volta a mostrar o contrato", () => {
    expect(situacao({ negocio: "ganho", contrato: "assinado", pagamento: "confirmado" })).toEqual({ texto: "pago", feita: true });
    expect(situacao({ negocio: "ganho", contrato: "assinado", pagamento: "estornado" })).toEqual({ texto: "assinado", feita: true });
  });

  it("Solo: registro manual ativo é 'pago', mesmo sem contrato", () => {
    const m = marcosDaVenda({ negocio: "ganho", contrato: "nao_gerado", pagamento: null, registro: { ativo: true, disponivel: true } });
    expect(situacaoAbaContrato(m)).toEqual({ texto: "pago", feita: true });
  });
});

describe("Fechamento no cabeçalho", () => {
  it("negócio aberto: 'Marcar como ganho' é a ação dourada da faixa e a perda fica no menu", () => {
    const h = renderToStaticMarkup(createElement(Fechamento, { negocioId: "n1", status: "aberto", motivos: [] }));
    expect(h).toMatch(/bg-dourado[^>]*>.*Marcar como ganho/);
    expect(h).toContain('aria-label="Mais ações de fechamento"');
    expect(h).not.toContain("Fechar negócio");
  });

  it("quem não fecha negócio (SDR, arquivado) não recebe o componente: a situação fica no selo", () => {
    expect(fonteFicha("page.tsx")).toContain('atual.papel === "sdr" || arquivado ? null : (');
    expect(fonteFicha("fechamento.tsx")).not.toContain("somenteLeitura");
    expect(fonteFicha("cabecalho.tsx")).toContain('{negocio.status === "ganho" ? "Ganho" : "Perdido"}');
  });

  it("com 'Marcar como ganho' na tela, 'Adicionar produto' vira secundário: nunca dois botões dourados", () => {
    expect(fonteFicha("cabecalho.tsx")).toContain(
      'className={fechamento && negocio.status === "aberto" ? CLASSE_VIDRO_CABECALHO : CLASSE_ACAO_CABECALHO}',
    );
  });
});

describe("reabertura com confirmação", () => {
  it("negócio ganho: aviso aprovado, palavra por palavra", () => {
    expect(avisoReabertura("ganho")).toEqual({
      titulo: "Confirmar reabertura da venda?",
      linhas: [
        "Ao reabrir este negócio, ele voltará para o status Aberto.",
        "O contrato assinado, o pagamento confirmado e a obra, caso existam, não serão cancelados automaticamente.",
        'Se já houver obra, ela receberá o alerta "Venda alterada", que não será removido automaticamente caso a venda seja ganha novamente.',
        "Os pontos concedidos pela venda ganha serão estornados, incluindo os pontos do SDR de origem, quando aplicável.",
      ],
    });
  });

  it("negócio perdido: confirmação simples, sem efeitos da saída de 'ganho'", () => {
    const aviso = avisoReabertura("perdido");
    expect(aviso).toEqual({
      titulo: "Confirmar reabertura do negócio?",
      linhas: ["Ao reabrir este negócio, ele voltará para o status Aberto."],
    });
    const texto = JSON.stringify(aviso);
    expect(texto).not.toMatch(/pontos|obra|Venda alterada|estorn/i);
  });

  it("reabrir não é apresentado como cancelamento de venda", () => {
    for (const status of ["ganho", "perdido"] as const) {
      const { titulo, linhas } = avisoReabertura(status);
      expect(titulo).not.toMatch(/cancel/i);
      expect(linhas.filter((l) => /cancel/i.test(l)).every((l) => /não serão cancelados/.test(l))).toBe(true);
    }
  });

  it("AvisoReabertura renderiza título e linhas", () => {
    const h = renderToStaticMarkup(createElement(AvisoReabertura, { status: "ganho" }));
    expect(h).toContain("Confirmar reabertura da venda?");
    expect(h).toContain("Os pontos concedidos pela venda ganha serão estornados");
  });

  it("Fechamento de negócio ganho/perdido mostra só o botão 'Reabrir negócio' até a confirmação", () => {
    for (const status of ["ganho", "perdido"] as const) {
      const h = renderToStaticMarkup(createElement(Fechamento, { negocioId: "n1", status, motivos: [] }));
      expect(h).toContain("Reabrir negócio");
      expect(h).not.toContain("<form");
      expect(h).not.toContain('value="aberto"');
      expect(h).not.toContain("Confirmar reabertura");
    }
  });

  it("o formulário de reabertura só existe no passo de confirmação, com Voltar e Confirmar reabertura", () => {
    const f = fonte(...PASTA, "fechamento.tsx");
    const inicio = f.indexOf("if (reabrindo)");
    const fim = f.indexOf("Reabrir negócio");
    expect(inicio).toBeGreaterThan(0);
    const confirmacao = f.slice(inicio, fim);
    expect(confirmacao).toContain('name="status" value="aberto"');
    expect(confirmacao).toContain("Voltar");
    expect(confirmacao).toContain("Confirmar reabertura");
    expect(f.match(/value="aberto"/g)).toHaveLength(1);
    // O mock acima não substitui a ação real: o componente continua usando `alterarStatus`.
    expect(f).toContain('import { alterarStatus } from "@/lib/acoes/negocios";');
    expect(f).toContain("useActionState(alterarStatus, null)");
  });
});

describe("ficha do negócio (fonte)", () => {
  // A ficha é dividida em página, dados, cabeçalho e abas: o que vale para a tela vale para os arquivos juntos.
  const page = fichaInteira();

  it("um único Fechamento na página: a ação de escrita não é duplicada", () => {
    expect(page.match(/<Fechamento\b/g)).toHaveLength(1);
    expect(page).not.toContain('titulo="Situação"');
  });

  it("permissão decide os dados do cartão antes de renderizar", () => {
    expect(page).toContain("cartaoFechamento(pode(atual.papel, PROPOSTA_E_CONTRATO)");
    expect(page).toContain('cartao.tipo === "marcos"');
  });

  it("âncoras nos cartões existentes e link da obra no cabeçalho mantido", () => {
    expect(page).toContain('id="contrato"');
    expect(page).toContain('id="pagamento"');
    expect(page).toContain("Ver obra nº {obraDoNegocio.numero}");
  });
});

describe("ficha do negócio: cabeçalho com o fechamento, abas e cartões", () => {
  // A página monta cabeçalho, fechamento, navegação e uma aba por vez; cada aba vive no seu arquivo (ABAS_FICHA).
  const page = fonteFicha("page.tsx");
  const inicioJsx = page.indexOf("\n  return (\n");
  const jsx = page.slice(inicioJsx);
  const pos = (trecho: string) => {
    const i = jsx.indexOf(trecho);
    expect(i, trecho).toBeGreaterThanOrEqual(0);
    return i;
  };
  const COMPONENTE_DA_ABA = { visao: "AbaVisao", sistema: "AbaSistema", proposta: "AbaProposta", contrato: "AbaContrato", atividades: "AbaAtividades", arquivos: "AbaArquivos" };
  // Cartão → aba onde ele aparece.
  const CARTOES_DAS_ABAS: [string, keyof typeof ABAS_FICHA][] = [
    ['<CartaoRecolhivel titulo="Oportunidade"', "visao"],
    ['<Cartao titulo="Kit personalizado">', "sistema"],
    ['<CartaoRecolhivel titulo="Perfil do lead"', "visao"],
    ['<Cartao titulo="Proposta">', "proposta"],
    ['<Cartao titulo="Contrato">', "contrato"],
    ['<Cartao titulo="Pagamento">', "contrato"],
    ['<Cartao titulo="Tarefas">', "atividades"],
    ['<Cartao titulo="Notas e linha do tempo">', "atividades"],
    ['<Cartao titulo="Contato">', "visao"],
    ['<Cartao titulo="Etiquetas">', "visao"],
    ["<Cartao titulo={`Arquivos", "arquivos"],
  ];

  it("sem faixa de fechamento: depois do cabeçalho vêm as abas; o fechamento é renderizado dentro do cabeçalho", () => {
    expect(inicioJsx).toBeGreaterThan(0);
    const nav = pos('aria-label="Seções do negócio"');
    expect(nav).toBeGreaterThan(pos("<Cabecalho ficha={ficha} fechamento={fechamento} />"));
    expect(jsx.slice(0, nav).match(/<Cartao(Recolhivel)?\b/g)).toBeNull();
    expect(fichaInteira()).not.toContain("Fechamento da venda");
    expect(fonteFicha("cabecalho.tsx")).toContain("{fechamento}");
    // Os cartões das abas não ficam na página nem no cabeçalho: só dentro da aba.
    for (const [c] of CARTOES_DAS_ABAS) expect(page, c).not.toContain(c);
    expect(fonteFicha("cabecalho.tsx")).not.toMatch(/<Cartao(Recolhivel)?\b/);
  });

  it("ordem das abas (02/12/2026): Conta e sistema, Proposta, Contrato, Negócio, Atividades, Arquivos; abre na primeira", () => {
    const dados = fonteFicha("dados-ficha.ts");
    const ids = ["sistema", "proposta", "contrato", "visao", "atividades", "arquivos"].map((id) => dados.indexOf(`id: "${id}"`));
    expect(ids.every((i) => i > 0)).toBe(true);
    expect([...ids].sort((a, b) => a - b)).toEqual(ids);
    expect(dados).toContain("abas.find((a) => a.id === abaParam)?.id ?? abas[0].id");
  });

  it("cada aba renderiza só os seus cartões", () => {
    for (const [a, componente] of Object.entries(COMPONENTE_DA_ABA)) expect(page).toContain(`{aba === "${a}" && <${componente} ficha={ficha}`);
    for (const [cartao, aba] of CARTOES_DAS_ABAS)
      for (const [a, arquivo] of Object.entries(ABAS_FICHA))
        if (a === aba) expect(fonteFicha(arquivo), `${cartao} em ${a}`).toContain(cartao);
        else expect(fonteFicha(arquivo), `${cartao} fora de ${a}`).not.toContain(cartao);
  });

  it("arquivamento: uma única instância, no topo quando arquivado e no fim da Visão geral quando não", () => {
    expect(fichaInteira().match(/<Arquivamento\b/g)).toHaveLength(1);
    expect(page.match(/<Arquivamento\b/g)).toHaveLength(1);
    expect(pos("{arquivado && arquivamento}")).toBeLessThan(pos('aria-label="Seções do negócio"'));
    // Sem arquivar, a mesma instância vai à Visão geral, no fim da coluna lateral (depois de contato e etiquetas).
    expect(page).toContain('{aba === "visao" && <AbaVisao ficha={ficha} arquivamento={!arquivado && arquivamento} />}');
    const visao = fonteFicha(ABAS_FICHA.visao);
    expect(visao.match(/\{arquivamento\}/g)).toHaveLength(1);
    expect(visao.indexOf("{arquivamento}")).toBeGreaterThan(visao.indexOf('<Cartao titulo="Etiquetas">'));
  });

  it("uma única instância das ações de fechamento, sem versões escondidas por CSS", () => {
    const ficha = fichaInteira();
    expect(ficha.match(/<Fechamento\b/g)).toHaveLength(1);
    // Passado pela página ao cabeçalho e renderizado uma vez lá.
    expect(ficha.match(/\{fechamento\}/g)).toHaveLength(2);
    expect(ficha).not.toMatch(/\b(lg|md|sm|xl):hidden\b/);
    expect(ficha).not.toMatch(/\bhidden (lg|md|sm|xl):(block|flex|grid)\b/);
  });
});
