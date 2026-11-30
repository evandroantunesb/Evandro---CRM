import { describe, expect, it } from "vitest";
import {
  MENSAGEM_NENHUMA_CONDICAO,
  ORIENTACAO_APROVACAO,
  descontoAVistaMaximo,
  descontoDoValor,
  descontoTotal,
  excessoAVista,
  montarCondicoesPagamento,
  parcelaPrice,
  pendenciaValorNegocio,
  precoMinimoCentavos,
  referenciaDesconto,
  taxaPeloVendedor,
  valorParcela,
  type CondicoesEmitidas,
  type EntradaCondicoes,
  type RegrasCondicoes,
} from "@/lib/condicoes-pagamento-proposta";
import { linhasCondicoesEmitidas, secoesCondicoesEmitidas } from "@/lib/condicoes-pagamento-exibicao";

const PRECO = 30000;
const HOJE = "2026-11-02";
const REGRAS: RegrasCondicoes = {
  personalizadoAtivo: true,
  taxas: {
    cartao: [
      { parcelas: 1, taxa: 3 },
      { parcelas: 3, taxa: 5 },
      { parcelas: 10, taxa: 10.12 },
    ],
    boleto: [],
  },
  limiteDesconto: 5,
  descontoAprovado: 0,
};
const VAZIA: EntradaCondicoes = { aVista: null, parcelado: null, financiamento: null, personalizado: null, observacao: "" };

const montar = (entrada: Partial<EntradaCondicoes>, regras: Partial<RegrasCondicoes> = {}) =>
  montarCondicoesPagamento({ ...VAZIA, ...entrada }, { ...REGRAS, ...regras }, PRECO, HOJE);

function pendencias(r: ReturnType<typeof montar>) {
  return r.ok ? [] : r.pendencias;
}

describe("modalidades", () => {
  it("exige pelo menos uma modalidade (a observação sozinha não basta)", () => {
    expect(pendencias(montar({ observacao: "Combinar com o vendedor" }))).toEqual([MENSAGEM_NENHUMA_CONDICAO]);
  });

  it("à vista: valor com o desconto em centavos", () => {
    const r = montar({ aVista: { desconto: "5" } });
    expect(r.ok && r.condicoes.aVista).toEqual({ descontoPercentual: 5, valor: 28500 });
    const quebrado = montar({ aVista: { desconto: "4,75" } });
    expect(quebrado.ok && quebrado.condicoes.aVista).toEqual({ descontoPercentual: 4.75, valor: 28575 });
  });

  it("parcelado: o servidor calcula a parcela pela tabela, com e sem repasse da taxa", () => {
    expect(valorParcela(PRECO, 1, 3, true)).toBe(30927.84); // 30.000 ÷ 0,97
    expect(valorParcela(PRECO, 3, 5, true)).toBe(10526.32); // 30.000 ÷ 0,95 ÷ 3
    expect(valorParcela(PRECO, 3, 5, false)).toBe(10000);
    const r = montar({ parcelado: { meio: "cartao", parcelas: [10, 1, 1], repassarTaxas: true } });
    expect(r.ok && r.condicoes.parcelado).toEqual({
      meio: "cartao",
      repassarTaxas: true,
      opcoes: [
        { parcelas: 1, taxaPercentual: 3, valorParcela: 30927.84 },
        { parcelas: 10, taxaPercentual: 10.12, valorParcela: 3337.78 },
      ],
    });
  });

  it("parcelado: recusa parcela não configurada, meio sem tabela e nenhuma parcela marcada", () => {
    expect(montar({ parcelado: { meio: "cartao", parcelas: [12], repassarTaxas: false } }).ok).toBe(false);
    expect(montar({ parcelado: { meio: "boleto", parcelas: [1], repassarTaxas: false } }).ok).toBe(false);
    expect(montar({ parcelado: { meio: "cartao", parcelas: [], repassarTaxas: false } }).ok).toBe(false);
  });

  it("financiamento manual: entrada e carência únicas, até 5 opções digitadas, até 84x", () => {
    const fin = { instituicao: " Banco X ", entrada: "1.000", carenciaDias: 90, modo: "manual" as const, taxaMensal: "" };
    const opcao = { parcelas: "60", valorParcela: "690,00" };
    const r = montar({ financiamento: { ...fin, opcoes: [opcao, { parcelas: "84", valorParcela: "560" }] } });
    expect(r.ok && r.condicoes.financiamento).toEqual({
      instituicao: "Banco X",
      entrada: 1000,
      carenciaDias: 90,
      opcoes: [
        { entrada: 1000, parcelas: 60, valorParcela: 690, carenciaDias: 90 },
        { entrada: 1000, parcelas: 84, valorParcela: 560, carenciaDias: 90 },
      ],
    });
    const semInstituicao = montar({ financiamento: { ...fin, instituicao: "", entrada: "", opcoes: [opcao] } });
    expect(semInstituicao.ok && semInstituicao.condicoes.financiamento).toMatchObject({ instituicao: null, entrada: 0 });
    for (const ruim of [{ parcelas: "85" }, { parcelas: "0" }, { parcelas: "12,5" }, { valorParcela: "" }, { valorParcela: "1.2" }]) {
      expect(montar({ financiamento: { ...fin, opcoes: [{ ...opcao, ...ruim }] } }).ok, JSON.stringify(ruim)).toBe(false);
    }
    expect(montar({ financiamento: { ...fin, carenciaDias: 45, opcoes: [opcao] } }).ok).toBe(false);
    expect(montar({ financiamento: { ...fin, entrada: "30.000", opcoes: [opcao] } }).ok).toBe(false);
    expect(montar({ financiamento: { ...fin, opcoes: [] } }).ok).toBe(false);
    expect(montar({ financiamento: { ...fin, opcoes: Array.from({ length: 5 }, () => opcao) } }).ok).toBe(true);
    expect(montar({ financiamento: { ...fin, opcoes: Array.from({ length: 6 }, () => opcao) } }).ok).toBe(false);
  });

  it("financiamento automático: parcelas pela tabela Price em 24, 36, 48 e 60x sobre o preço menos a entrada", () => {
    expect(parcelaPrice(25000, 2.5, 24)).toBe(1397.82);
    expect(parcelaPrice(1200, 0, 24)).toBe(50);
    const fin = { instituicao: "", entrada: "5.000", carenciaDias: 60, modo: "automatico" as const, taxaMensal: "2,5", opcoes: [] };
    const r = montar({ financiamento: fin });
    expect(r.ok && r.condicoes.financiamento).toEqual({
      instituicao: null,
      entrada: 5000,
      carenciaDias: 60,
      taxaMensal: 2.5,
      opcoes: [
        { entrada: 5000, parcelas: 24, valorParcela: 1397.82, carenciaDias: 60 },
        { entrada: 5000, parcelas: 36, valorParcela: 1061.29, carenciaDias: 60 },
        { entrada: 5000, parcelas: 48, valorParcela: 900.15, carenciaDias: 60 },
        { entrada: 5000, parcelas: 60, valorParcela: 808.83, carenciaDias: 60 },
      ],
    });
    for (const taxaMensal of ["", "-1", "10,01", "abc"]) expect(montar({ financiamento: { ...fin, taxaMensal } }).ok, taxaMensal).toBe(false);
  });

  it("cartão sem taxas da empresa: o vendedor informa a taxa ao mês (1x sem juros) ou parcela a parcela", () => {
    const semTabela = { taxas: { cartao: [], boleto: [] } };
    expect(taxaPeloVendedor("cartao", semTabela)).toBe(true);
    expect(taxaPeloVendedor("cartao", REGRAS)).toBe(false);
    expect(taxaPeloVendedor("boleto", semTabela)).toBe(false);
    const mensal = { modo: "mensal" as const, mensal: "2,99", porParcela: [] };
    const r = montar({ parcelado: { meio: "cartao", parcelas: [12, 1, 3], repassarTaxas: true, taxaVendedor: mensal } }, semTabela);
    expect(r.ok && r.condicoes.parcelado).toEqual({
      meio: "cartao",
      repassarTaxas: true,
      taxaMensal: 2.99,
      opcoes: [
        { parcelas: 1, taxaPercentual: 0, valorParcela: 30000 },
        { parcelas: 3, taxaPercentual: 5.69, valorParcela: 10603.87 },
        { parcelas: 12, taxaPercentual: 17, valorParcela: 3012.06 },
      ],
    });
    const semRepasse = montar({ parcelado: { meio: "cartao", parcelas: [3], repassarTaxas: false, taxaVendedor: mensal } }, semTabela);
    expect(semRepasse.ok && semRepasse.condicoes.parcelado?.opcoes).toEqual([{ parcelas: 3, taxaPercentual: 5.69, valorParcela: 10000 }]);

    const porParcela = { modo: "parcela" as const, mensal: "", porParcela: [{ parcelas: 3, taxa: "5" }, { parcelas: 1, taxa: "4" }] };
    const p = montar({ parcelado: { meio: "cartao", parcelas: [1, 3], repassarTaxas: true, taxaVendedor: porParcela } }, semTabela);
    expect(p.ok && p.condicoes.parcelado).toEqual({
      meio: "cartao",
      repassarTaxas: true,
      opcoes: [
        { parcelas: 1, taxaPercentual: 4, valorParcela: 31250 },
        { parcelas: 3, taxaPercentual: 5, valorParcela: 10526.32 },
      ],
    });

    // Sem taxa, taxa fora do limite, parcela sem taxa, nenhuma parcela ou parcela fora de 1 a 24: recusa.
    expect(montar({ parcelado: { meio: "cartao", parcelas: [3], repassarTaxas: true } }, semTabela).ok).toBe(false);
    expect(montar({ parcelado: { meio: "cartao", parcelas: [3], repassarTaxas: true, taxaVendedor: { ...mensal, mensal: "11" } } }, semTabela).ok).toBe(false);
    expect(montar({ parcelado: { meio: "cartao", parcelas: [1, 3, 6], repassarTaxas: true, taxaVendedor: porParcela } }, semTabela).ok).toBe(false);
    expect(montar({ parcelado: { meio: "cartao", parcelas: [], repassarTaxas: true, taxaVendedor: mensal } }, semTabela).ok).toBe(false);
    expect(montar({ parcelado: { meio: "cartao", parcelas: [25], repassarTaxas: true, taxaVendedor: mensal } }, semTabela).ok).toBe(false);
  });

  it("parcelado com entrada (30/11/2026): parcelas e juros só sobre o saldo; vazia ou zero = sem entrada", () => {
    const semTabela = { taxas: { cartao: [], boleto: [{ parcelas: 10, taxa: 0 }] } };
    const mensal = { modo: "mensal" as const, mensal: "2,99", porParcela: [] };
    const cartao = (entrada?: { valor: string; forma: string }) =>
      montar({ parcelado: { meio: "cartao", parcelas: [10], repassarTaxas: true, taxaVendedor: mensal, entrada } }, semTabela);
    // 30.000 − 5.000 = 25.000 em 10x a 2,99% ao mês pela tabela Price.
    const r = cartao({ valor: "5.000,00", forma: "pix" });
    expect(r.ok && r.condicoes.parcelado).toEqual({
      meio: "cartao",
      repassarTaxas: true,
      entrada: { valor: 5000, forma: "pix" },
      taxaMensal: 2.99,
      opcoes: [{ parcelas: 10, taxaPercentual: 14.65, valorParcela: parcelaPrice(25000, 2.99, 10) }],
    });
    // Sem entrada (vazia, zero ou ausente): como antes, sobre o preço inteiro e sem o campo.
    for (const e of [undefined, { valor: "", forma: "pix" }, { valor: "0", forma: "x" }]) {
      const sem = cartao(e);
      expect(sem.ok && sem.condicoes.parcelado?.opcoes[0]!.valorParcela, JSON.stringify(e)).toBe(parcelaPrice(30000, 2.99, 10));
      expect(sem.ok && "entrada" in sem.condicoes.parcelado!, JSON.stringify(e)).toBe(false);
    }
    // Boleto também (decisão de 30/11): 25.000 ÷ 10.
    const boleto = montar({ parcelado: { meio: "boleto", parcelas: [10], repassarTaxas: true, entrada: { valor: "5000", forma: "dinheiro" } } }, semTabela);
    expect(boleto.ok && boleto.condicoes.parcelado).toMatchObject({ entrada: { valor: 5000, forma: "dinheiro" }, opcoes: [{ parcelas: 10, valorParcela: 2500 }] });
    // Entrada igual ou acima do preço, forma fora da lista ou texto inválido: recusa.
    expect(pendencias(cartao({ valor: "30.000,00", forma: "pix" }))).toEqual(["Parcelado: a entrada precisa ser menor que o preço."]);
    expect(pendencias(cartao({ valor: "5.000,00", forma: "cartao" }))).toEqual(["Parcelado: escolha a forma da entrada."]);
    expect(pendencias(cartao({ valor: "abc", forma: "pix" }))).toEqual(["Parcelado: a entrada precisa ser um valor em reais."]);
  });

  it("parcelado com entrada no texto e na seção da proposta", () => {
    const nbsp = "\u00a0";
    const c: CondicoesEmitidas = {
      aVista: null,
      parcelado: { meio: "cartao", repassarTaxas: true, entrada: { valor: 5000, forma: "transferencia" }, opcoes: [{ parcelas: 10, taxaPercentual: 0, valorParcela: 2500 }] },
      financiamento: null,
      personalizado: null,
      observacao: null,
    };
    expect(linhasCondicoesEmitidas(c)).toEqual([`Cartão: entrada de R$${nbsp}5.000,00 (Transferência) + 10x de R$${nbsp}2.500,00`]);
    expect(secoesCondicoesEmitidas(c)).toEqual([
      {
        modalidade: "parcelado",
        titulo: "Cartão de crédito",
        subtitulo: `Entrada de R$${nbsp}5.000,00 (Transferência), e o saldo no cartão:`,
        itens: [{ valor: `10x de R$${nbsp}2.500,00`, detalhe: null }],
      },
    ]);
  });

  it("cartão com a taxa ao mês pré-configurada pela empresa: as parcelas da tabela pela tabela Price (1x sem juros)", () => {
    const r = montar({ parcelado: { meio: "cartao", parcelas: [1, 3], repassarTaxas: true } }, { taxaMensalCartao: 2.99 });
    expect(r.ok && r.condicoes.parcelado).toEqual({
      meio: "cartao",
      repassarTaxas: true,
      taxaMensal: 2.99,
      opcoes: [
        { parcelas: 1, taxaPercentual: 3, valorParcela: 30000 },
        { parcelas: 3, taxaPercentual: 5, valorParcela: 10603.87 },
      ],
    });
    // Parcela fora da tabela continua recusada; o boleto não usa a taxa ao mês do cartão.
    expect(montar({ parcelado: { meio: "cartao", parcelas: [12], repassarTaxas: true } }, { taxaMensalCartao: 2.99 }).ok).toBe(false);
  });

  it("cartão com taxas da empresa: a taxa que o vendedor mandar é ignorada (vale a tabela)", () => {
    const r = montar({ parcelado: { meio: "cartao", parcelas: [1], repassarTaxas: true, taxaVendedor: { modo: "mensal", mensal: "0", porParcela: [] } } });
    expect(r.ok && r.condicoes.parcelado).toEqual({ meio: "cartao", repassarTaxas: true, opcoes: [{ parcelas: 1, taxaPercentual: 3, valorParcela: 30927.84 }] });
  });

  it("personalizado: partes com valor, forma e momento; data só no momento 'data' e a partir de hoje", () => {
    const partes = [
      { valor: "10.000", forma: "pix", momento: "assinatura", data: "2026-12-01", observacao: "" },
      { valor: "20.000", forma: "dinheiro", momento: "data", data: "2026-12-01", observacao: " sinal " },
    ];
    const r = montar({ personalizado: { partes } });
    expect(r.ok && r.condicoes.personalizado).toEqual({
      partes: [
        { valor: 10000, forma: "pix", momento: "assinatura", data: null, observacao: null },
        { valor: 20000, forma: "dinheiro", momento: "data", data: "2026-12-01", observacao: "sinal" },
      ],
      total: 30000,
    });
    for (const ruim of [{ valor: "0" }, { forma: "cheque" }, { momento: "quando der" }, { momento: "data", data: "2026-11-01" }, { momento: "data", data: "" }]) {
      expect(montar({ personalizado: { partes: [{ ...partes[0]!, ...ruim }, partes[1]!] } }).ok, JSON.stringify(ruim)).toBe(false);
    }
    expect(montar({ personalizado: { partes } }, { personalizadoAtivo: false }).ok).toBe(false);
  });
});

describe("à vista: o vendedor digita o desconto em % ou o valor em R$", () => {
  it("valor digitado vale exato; o desconto é calculado (2 casas)", () => {
    const r = montar({ aVista: { desconto: "5,56", valor: "28.333,00" } }, { descontoAprovado: 6 });
    expect(r.ok && r.condicoes.aVista).toEqual({ descontoPercentual: 5.56, valor: 28333 });
    const redondo = montar({ aVista: { desconto: "", valor: "28.500" } });
    expect(redondo.ok && redondo.condicoes.aVista).toEqual({ descontoPercentual: 5, valor: 28500 });
  });

  it("o % para pedir aprovação arredonda para cima, para cobrir o valor digitado", () => {
    expect(descontoDoValor(PRECO, 28500)).toBe(5);
    expect(descontoDoValor(PRECO, 28333)).toBe(5.56); // 5,5567%
    expect(descontoDoValor(PRECO, 27000)).toBe(10);
  });

  it("valor abaixo do permitido bloqueia com a orientação; acima do preço, zero ou fora do padrão é recusado", () => {
    expect(pendencias(montar({ aVista: { desconto: "", valor: "28.499,99" } })).join(" ")).toContain(ORIENTACAO_APROVACAO);
    expect(montar({ aVista: { desconto: "", valor: "28.499,99" } }, { descontoAprovado: 5.01 }).ok).toBe(true);
    for (const ruim of ["30.000,01", "0", "28.500.00", "abc"]) expect(montar({ aVista: { desconto: "", valor: ruim } }).ok, ruim).toBe(false);
  });

  it("sem valor digitado, vale o %", () => {
    const r = montar({ aVista: { desconto: "4,75", valor: "" } });
    expect(r.ok && r.condicoes.aVista).toEqual({ descontoPercentual: 4.75, valor: 28575 });
  });
});

describe("desconto: limite de quem emite ou o maior aprovado no negócio", () => {
  it("à vista acima do permitido bloqueia com a orientação de pedir aprovação", () => {
    const r = montar({ aVista: { desconto: "8" } });
    expect(r.ok).toBe(false);
    expect(pendencias(r).join(" ")).toContain(ORIENTACAO_APROVACAO);
  });

  it("vale o maior entre o próprio limite e o aprovado no negócio", () => {
    expect(montar({ aVista: { desconto: "8" } }, { descontoAprovado: 8 }).ok).toBe(true);
    expect(montar({ aVista: { desconto: "8,01" } }, { descontoAprovado: 8 }).ok).toBe(false);
    expect(montar({ aVista: { desconto: "5" } }, { limiteDesconto: 5, descontoAprovado: 2 }).ok).toBe(true);
  });

  it("personalizado abaixo do preço conta como desconto; igual ou acima do preço passa", () => {
    const parte = (valor: string) => ({ valor, forma: "pix", momento: "assinatura", data: "", observacao: "" });
    // 25.000 de 30.000 = 16,67% de desconto (para cima: é o % a pedir)
    const r = montar({ personalizado: { partes: [parte("10.000"), parte("15.000")] } });
    expect(pendencias(r).join(" ")).toContain("16,67%");
    expect(pendencias(r).join(" ")).toContain(ORIENTACAO_APROVACAO);
    expect(montar({ personalizado: { partes: [parte("28.500")] } }).ok).toBe(true); // exatamente 5%
    expect(montar({ personalizado: { partes: [parte("28.499,99")] } }).ok).toBe(false);
    expect(montar({ personalizado: { partes: [parte("31.000")] } }).ok).toBe(true);
    expect(montar({ personalizado: { partes: [parte("10.000"), parte("15.000")] } }, { descontoAprovado: 17 }).ok).toBe(true);
  });
});

describe("desconto sobre o preço sugerido (Compras P4c)", () => {
  // Sugerido 31.600: o valor do negócio (30.000) já está 5,07% abaixo dele.
  const SUGERIDO = 31600;
  const base = (entrada: Partial<EntradaCondicoes>, regras: Partial<RegrasCondicoes> = {}) => montar(entrada, { precoSugerido: SUGERIDO, ...regras });
  const parcelado = { meio: "cartao" as const, parcelas: [3], repassarTaxas: false };

  it("referência e mínimo: o maior entre o sugerido e o preço do negócio", () => {
    expect(referenciaDesconto(PRECO, SUGERIDO)).toBe(SUGERIDO);
    expect(referenciaDesconto(PRECO, 20000)).toBe(PRECO);
    expect(referenciaDesconto(PRECO, null)).toBe(PRECO);
    expect(precoMinimoCentavos(PRECO, { limiteDesconto: 5, descontoAprovado: 0, precoSugerido: SUGERIDO })).toBe(3002000);
  });

  it("valor do negócio abaixo do sugerido além do permitido trava a proposta, em qualquer condição", () => {
    // 30.000 de 31.600 = 5,07% > 5%
    const r = base({ parcelado });
    expect(r.ok).toBe(false);
    expect(pendencias(r)).toHaveLength(1);
    expect(pendencias(r)[0]).toContain("5,07% abaixo do preço sugerido");
    expect(pendencias(r)[0]).toContain(ORIENTACAO_APROVACAO);
    expect(base({ parcelado }, { descontoAprovado: 5.07 }).ok).toBe(true);
    expect(base({ parcelado }, { precoSugerido: 31578.95 }).ok).toBe(true); // exatamente 5%
  });

  it("à vista soma com o que já está abaixo do sugerido: vale o preço final", () => {
    const regras = { precoSugerido: 31000, limiteDesconto: 10 };
    // 30.000 × 0,93 = 27.900 de 31.000 = 10% exato: passa; 7,01% passa do limite
    expect(base({ aVista: { desconto: "7" } }, regras).ok).toBe(true);
    const r = base({ aVista: { desconto: "7,01" } }, regras);
    expect(pendencias(r).join(" ")).toContain("sobre o preço sugerido");
    expect(descontoAVistaMaximo(PRECO, { limiteDesconto: 10, descontoAprovado: 0, precoSugerido: 31000 })).toBe(7);
    expect(descontoTotal(27900, PRECO, { precoSugerido: 31000 })).toBe(10);
    const r10 = { limiteDesconto: 10, descontoAprovado: 0, precoSugerido: 31000 };
    expect(excessoAVista(PRECO, 7, r10)).toBeNull();
    expect(excessoAVista(PRECO, 8, r10)).toEqual({ pedir: 10.97, maximoAVista: 7 }); // 27.600 de 31.000
    // O próprio valor já passa: a tela mostra a pendência do valor, não o pedido do à vista.
    expect(excessoAVista(PRECO, 1, { ...r10, precoSugerido: 40000 })).toBeNull();
  });

  it("personalizado também é medido contra o sugerido", () => {
    const parte = (valor: string) => ({ valor, forma: "pix", momento: "assinatura", data: "", observacao: "" });
    const regras = { precoSugerido: 31000, limiteDesconto: 10 };
    expect(base({ personalizado: { partes: [parte("27.900")] } }, regras).ok).toBe(true);
    expect(base({ personalizado: { partes: [parte("27.899,99")] } }, regras).ok).toBe(false);
  });

  it("sugerido abaixo do valor do negócio não muda nada (referência é o valor)", () => {
    expect(base({ aVista: { desconto: "5" } }, { precoSugerido: 20000 }).ok).toBe(true);
    expect(base({ aVista: { desconto: "5,01" } }, { precoSugerido: 20000 }).ok).toBe(false);
    expect(pendenciaValorNegocio(PRECO, { limiteDesconto: 0, descontoAprovado: 0, precoSugerido: 20000 })).toBeNull();
  });
});

describe("texto das condições emitidas (PDF e página até a PR 3b)", () => {
  it("uma linha por modalidade e a observação por último", () => {
    const r = montar({
      aVista: { desconto: "5" },
      parcelado: { meio: "cartao", parcelas: [1, 3], repassarTaxas: false },
      financiamento: { instituicao: "Banco X", entrada: "1.000", carenciaDias: 90, modo: "manual", taxaMensal: "", opcoes: [{ parcelas: "60", valorParcela: "690" }] },
      personalizado: { partes: [{ valor: "30.000", forma: "pix", momento: "data", data: "2026-12-01", observacao: "" }] },
      observacao: "Valores válidos até a validade",
    });
    if (!r.ok) throw new Error(r.pendencias.join(" "));
    const nbsp = " ";
    expect(linhasCondicoesEmitidas(r.condicoes)).toEqual([
      `À vista: R$${nbsp}28.500,00 (5% de desconto)`,
      `Cartão: 1x de R$${nbsp}30.000,00 · 3x de R$${nbsp}10.000,00`,
      `Financiamento (Banco X): entrada de R$${nbsp}1.000,00; 60x de R$${nbsp}690,00; carência de 90 dias`,
      `Personalizado, total de R$${nbsp}30.000,00: R$${nbsp}30.000,00 (PIX) em 01/12/2026`,
      "Valores válidos até a validade",
    ]);
  });
});

describe("condições por modalidade (PDF e página, PR 3b)", () => {
  it("uma seção por modalidade marcada, na ordem da tela, com títulos e opções prontos para exibir", () => {
    const r = montar({
      aVista: { desconto: "5" },
      parcelado: { meio: "cartao", parcelas: [1, 3], repassarTaxas: false },
      financiamento: { instituicao: "", entrada: "", carenciaDias: 90, modo: "manual", taxaMensal: "", opcoes: [{ parcelas: "60", valorParcela: "690" }] },
      personalizado: { partes: [{ valor: "30.000", forma: "transferencia", momento: "conexao", data: "", observacao: "após a vistoria" }] },
    });
    if (!r.ok) throw new Error(r.pendencias.join(" "));
    const nbsp = " ";
    expect(secoesCondicoesEmitidas(r.condicoes)).toEqual([
      { modalidade: "aVista", titulo: "À vista", subtitulo: "5% de desconto", itens: [{ valor: `R$${nbsp}28.500,00`, detalhe: null }] },
      {
        modalidade: "parcelado",
        titulo: "Cartão de crédito",
        subtitulo: null,
        itens: [
          { valor: `1x de R$${nbsp}30.000,00`, detalhe: null },
          { valor: `3x de R$${nbsp}10.000,00`, detalhe: null },
        ],
      },
      {
        modalidade: "financiamento",
        titulo: "Financiamento",
        subtitulo: "Sem entrada · carência de 90 dias",
        itens: [{ valor: `60x de R$${nbsp}690,00`, detalhe: null }],
      },
      {
        modalidade: "personalizado",
        titulo: "Personalizado",
        subtitulo: `Total de R$${nbsp}30.000,00`,
        itens: [{ valor: `R$${nbsp}30.000,00 · Transferência`, detalhe: "Na conexão — após a vistoria" }],
      },
    ]);
  });

  it("financiamento emitido antes da entrada única: entrada e carência em cada opção, como antes", () => {
    const nbsp = " ";
    const antiga: CondicoesEmitidas = {
      aVista: null,
      parcelado: null,
      financiamento: { instituicao: "Banco X", opcoes: [{ entrada: 1000, parcelas: 60, valorParcela: 690, carenciaDias: 90 }] },
      personalizado: null,
      observacao: null,
    };
    expect(secoesCondicoesEmitidas(antiga)).toEqual([
      {
        modalidade: "financiamento",
        titulo: "Financiamento",
        subtitulo: "Banco X",
        itens: [{ valor: `60x de R$${nbsp}690,00`, detalhe: `Entrada de R$${nbsp}1.000,00 · carência de 90 dias` }],
      },
    ]);
    expect(linhasCondicoesEmitidas(antiga)).toEqual([`Financiamento (Banco X): entrada de R$${nbsp}1.000,00 + 60x de R$${nbsp}690,00, carência de 90 dias`]);
  });

  it("modalidade não marcada não aparece; à vista sem desconto fica sem linha de apoio", () => {
    const r = montar({ aVista: { desconto: "0" } });
    if (!r.ok) throw new Error(r.pendencias.join(" "));
    expect(secoesCondicoesEmitidas(r.condicoes)).toEqual([
      { modalidade: "aVista", titulo: "À vista", subtitulo: null, itens: [{ valor: "R$ 30.000,00", detalhe: null }] },
    ]);
  });
});
