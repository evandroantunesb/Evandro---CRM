import { describe, expect, it } from "vitest";
import { detalheRegra, rotuloRegra, textoPorque } from "@/lib/temperatura";

const etapas = new Map([
  ["e1", "Visita"],
  ["e2", "Proposta"],
]);
const vazio = { prazo: null, eDecisor: null, formaPagamento: null, orcamentoOutra: null };

describe("rotuloRegra", () => {
  it("sinais sem parâmetro", () => {
    expect(rotuloRegra("contrato_gerado", {}, etapas)).toBe("Contrato gerado");
    expect(rotuloRegra("etapa_negociacao", {}, etapas)).toBe("Etapa de negociação");
    expect(rotuloRegra("decisor", {}, etapas)).toBe("É o decisor");
    expect(rotuloRegra("busca_financiamento", {}, etapas)).toBe("Vai financiar");
    expect(rotuloRegra("orcamento_outra_empresa", {}, etapas)).toBe("Tem orçamento de outra empresa");
    expect(rotuloRegra("somente_pesquisando", {}, etapas)).toBe("Só pesquisando");
  });

  it("prazo de instalação, com e sem decisor", () => {
    expect(rotuloRegra("prazo_instalacao", { prazos: ["imediatamente"], exige_decisor: true }, etapas)).toBe(
      "Quer instalar logo e é o decisor",
    );
    expect(rotuloRegra("prazo_instalacao", { prazos: ["imediatamente"], exige_decisor: false }, etapas)).toBe("Quer instalar logo");
    expect(rotuloRegra("prazo_instalacao", { prazos: ["imediatamente"] }, etapas)).toBe("Quer instalar logo");
  });

  it("etapa lista os nomes e ignora ids desconhecidos", () => {
    expect(rotuloRegra("etapa", { etapas: ["e1", "e2"] }, etapas)).toBe("Está na etapa Visita, Proposta");
    expect(rotuloRegra("etapa", { etapas: ["e1", "x"] }, etapas)).toBe("Está na etapa Visita");
    expect(rotuloRegra("etapa", { etapas: [] }, etapas)).toBe("Está na etapa");
  });

  it("sinais com dias", () => {
    expect(rotuloRegra("proposta_emitida", { dias: 7 }, etapas)).toBe("Proposta emitida há até 7 dias");
    expect(rotuloRegra("sem_atividade", { dias: 7 }, etapas)).toBe("7 dias ou mais sem atividade");
    expect(rotuloRegra("tarefa_atrasada", { dias: 3 }, etapas)).toBe("Tarefa atrasada há 3 dias");
    expect(rotuloRegra("tarefa_atrasada", { dias: 1 }, etapas)).toBe("Tarefa atrasada há 1 dia");
    expect(rotuloRegra("sem_atividade", {}, etapas)).toBe("Sem atividade");
  });
});

describe("textoPorque", () => {
  it("sem regra decisiva", () => {
    expect(textoPorque(null, null)).toBe("Sem sinais ainda");
  });
  it("mantém os textos com dias", () => {
    expect(textoPorque("sem_atividade", 4)).toBe("Sem atividade há 4 dias");
    expect(textoPorque("tarefa_atrasada", 1)).toBe("Tarefa atrasada há 1 dia");
    expect(textoPorque("proposta_emitida", 0)).toBe("Proposta emitida hoje");
    expect(textoPorque("proposta_emitida", 5)).toBe("Proposta emitida há 5 dias");
  });
});

describe("detalheRegra", () => {
  it("prazo", () => {
    expect(detalheRegra("prazo_instalacao", null, vazio)).toBe("Prazo: não informado");
    expect(detalheRegra("prazo_instalacao", null, { ...vazio, prazo: "ate_30_dias" })).toBe("Prazo: Até 30 dias");
  });
  it("decisor", () => {
    expect(detalheRegra("decisor", null, vazio)).toBe("Quem decide: não informado");
    expect(detalheRegra("decisor", null, { ...vazio, eDecisor: true })).toBe("Quem decide: Ele mesmo");
    expect(detalheRegra("decisor", null, { ...vazio, eDecisor: false })).toBe("Quem decide: Com outra pessoa");
  });
  it("forma de pagamento", () => {
    expect(detalheRegra("busca_financiamento", null, { ...vazio, formaPagamento: "financiamento" })).toBe("Pagamento: Financiamento");
    expect(detalheRegra("busca_financiamento", null, vazio)).toBe("Pagamento: não informado");
  });
  it("orçamento em outra empresa", () => {
    expect(detalheRegra("orcamento_outra_empresa", null, vazio)).toBe("Orçamento em outra empresa: não informado");
    expect(detalheRegra("orcamento_outra_empresa", null, { ...vazio, orcamentoOutra: true })).toBe("Orçamento em outra empresa: sim");
    expect(detalheRegra("orcamento_outra_empresa", null, { ...vazio, orcamentoOutra: false })).toBe("Orçamento em outra empresa: não");
  });
  it("sinais de tempo", () => {
    expect(detalheRegra("sem_atividade", 2, vazio)).toBe("Última atividade há 2 dias");
    expect(detalheRegra("tarefa_atrasada", null, vazio)).toBe("Nenhuma tarefa atrasada");
    expect(detalheRegra("tarefa_atrasada", -1, vazio)).toBe("Nenhuma tarefa atrasada");
    expect(detalheRegra("tarefa_atrasada", 3, vazio)).toBe("Tarefa atrasada há 3 dias");
    expect(detalheRegra("tarefa_atrasada", 0, vazio)).toBe("Tarefa atrasada desde hoje");
    expect(detalheRegra("proposta_emitida", 5, vazio)).toBe("Proposta emitida há 5 dias");
    expect(detalheRegra("proposta_emitida", null, vazio)).toBe("Nenhuma proposta emitida");
  });
  it("demais sinais não têm detalhe", () => {
    for (const s of ["contrato_gerado", "etapa", "etapa_negociacao", "somente_pesquisando"] as const) {
      expect(detalheRegra(s, null, vazio)).toBeNull();
    }
  });
});
