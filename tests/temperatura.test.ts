import { describe, expect, it } from "vitest";
import {
  ancoraPrimeiraPergunta,
  detalheRegra,
  montarRegrasDoNegocio,
  rotuloRegra,
  temperaturaDaFicha,
  textoPorque,
  type DadosPerfilNegocio,
  type LinhaRegraTemperatura,
  type RegraDoNegocio,
} from "@/lib/temperatura";

const etapas = new Map([
  ["e1", "Visita"],
  ["e2", "Proposta"],
]);
const vazio: DadosPerfilNegocio = { prazo: null, eDecisor: null, formaPagamento: null, orcamentoOutra: null };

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
  const d = (sinal: Parameters<typeof detalheRegra>[0], dias: number | null, negocio = vazio, atendida = false, parametros: Parameters<typeof detalheRegra>[4] = {}) =>
    detalheRegra(sinal, dias, negocio, atendida, parametros);

  it("prazo", () => {
    expect(d("prazo_instalacao", null)).toBe("Prazo: não informado");
    expect(d("prazo_instalacao", null, { ...vazio, prazo: "ate_30_dias" })).toBe("Prazo: Até 30 dias");
  });
  it("prazo que exige decisor acrescenta a resposta dele", () => {
    const exige = { exige_decisor: true };
    expect(d("prazo_instalacao", null, vazio, false, exige)).toBe("Prazo: não informado · Decisor: não informado");
    expect(d("prazo_instalacao", null, { ...vazio, prazo: "ate_30_dias", eDecisor: true }, true, exige)).toBe("Prazo: Até 30 dias · Decisor: sim");
    expect(d("prazo_instalacao", null, { ...vazio, prazo: "ate_30_dias", eDecisor: false }, false, exige)).toBe("Prazo: Até 30 dias · Decisor: não");
    expect(d("prazo_instalacao", null, vazio, false, { exige_decisor: false })).toBe("Prazo: não informado");
    expect(d("prazo_instalacao", null, vazio, false, null)).toBe("Prazo: não informado");
  });
  it("decisor", () => {
    expect(d("decisor", null)).toBe("Quem decide: não informado");
    expect(d("decisor", null, { ...vazio, eDecisor: true })).toBe("Quem decide: Ele mesmo");
    expect(d("decisor", null, { ...vazio, eDecisor: false })).toBe("Quem decide: Com outra pessoa");
  });
  it("forma de pagamento", () => {
    expect(d("busca_financiamento", null, { ...vazio, formaPagamento: "financiamento" })).toBe("Pagamento: Financiamento");
    expect(d("busca_financiamento", null)).toBe("Pagamento: não informado");
  });
  it("orçamento em outra empresa", () => {
    expect(d("orcamento_outra_empresa", null)).toBe("Orçamento em outra empresa: não informado");
    expect(d("orcamento_outra_empresa", null, { ...vazio, orcamentoOutra: true })).toBe("Orçamento em outra empresa: sim");
    expect(d("orcamento_outra_empresa", null, { ...vazio, orcamentoOutra: false })).toBe("Orçamento em outra empresa: não");
  });
  it("sinais de tempo", () => {
    expect(d("sem_atividade", 2)).toBe("Última atividade há 2 dias");
    expect(d("tarefa_atrasada", null)).toBe("Nenhuma tarefa atrasada");
    expect(d("tarefa_atrasada", -1)).toBe("Nenhuma tarefa atrasada");
    expect(d("tarefa_atrasada", 3)).toBe("Tarefa atrasada há 3 dias");
    expect(d("tarefa_atrasada", 0)).toBe("Tarefa atrasada desde hoje");
    expect(d("proposta_emitida", 5)).toBe("Proposta emitida há 5 dias");
    expect(d("proposta_emitida", null)).toBe("Nenhuma proposta emitida");
  });
  it("sinais de sim ou não dizem a situação, atendidos ou não", () => {
    expect(d("contrato_gerado", null, vazio, false)).toBe("Ainda não");
    expect(d("contrato_gerado", null, vazio, true)).toBe("Sim");
    expect(d("somente_pesquisando", null, vazio, false)).toBe("Não marcado");
    expect(d("somente_pesquisando", null, vazio, true)).toBe("Marcado");
  });
  it("demais sinais não têm detalhe", () => {
    for (const s of ["etapa", "etapa_negociacao"] as const) {
      expect(d(s, null)).toBeNull();
    }
  });
});

function regra(parcial: Partial<RegraDoNegocio>): RegraDoNegocio {
  return { regraId: "r", sinal: "decisor", temperatura: "quente", atendida: false, rotulo: "É o decisor", detalhe: null, ...parcial };
}

describe("temperaturaDaFicha", () => {
  const quente = { temperatura: "quente" as const, porque: "É o decisor" };
  it("usa o rótulo completo da primeira regra atendida", () => {
    const regras = [regra({ regraId: "a" }), regra({ regraId: "b", atendida: true, sinal: "sem_atividade", temperatura: "quente", rotulo: "7 dias ou mais sem atividade" })];
    expect(temperaturaDaFicha(quente, regras, "Proposta")).toEqual({ temperatura: "quente", porque: "7 dias ou mais sem atividade" });
  });
  it("regra por etapa mostra só a etapa atual, não a lista escolhida", () => {
    const regras = [regra({ sinal: "etapa", atendida: true, rotulo: "Está na etapa Visita, Proposta" })];
    expect(temperaturaDaFicha(quente, regras, "Proposta")).toEqual({ temperatura: "quente", porque: "Está na etapa Proposta" });
  });
  it("mantém o motivo curto quando a regra e o banco discordam, sem regra atendida ou sem regras", () => {
    expect(temperaturaDaFicha(quente, [regra({ atendida: true, temperatura: "frio" })], "Proposta")).toBe(quente);
    expect(temperaturaDaFicha(quente, [regra({})], "Proposta")).toBe(quente);
    expect(temperaturaDaFicha(quente, [], "Proposta")).toBe(quente);
    expect(temperaturaDaFicha(quente, null, "Proposta")).toBe(quente);
    expect(temperaturaDaFicha(null, [regra({ atendida: true })], "Proposta")).toBeNull();
  });
  it("morno com regra atendida (instantes diferentes) não vira o rótulo da regra", () => {
    const morno = { temperatura: "morno" as const, porque: "Sem sinais ainda" };
    expect(temperaturaDaFicha(morno, [regra({ atendida: true })], "Proposta")).toBe(morno);
  });
});

describe("montarRegrasDoNegocio", () => {
  const linha = (parcial: Partial<LinhaRegraTemperatura>): LinhaRegraTemperatura => ({
    atendida: false,
    dias: null as unknown as number,
    negocio_id: "n",
    ordem: 1,
    parametros: {},
    regra_id: "r",
    sinal: "contrato_gerado",
    temperatura: "quente",
    ...parcial,
  });
  it("ordena pela prioridade e leva atendida e parâmetros ao detalhe", () => {
    const regras = montarRegrasDoNegocio(
      [
        linha({ regra_id: "b", ordem: 2, sinal: "somente_pesquisando", temperatura: "frio" }),
        linha({ regra_id: "a", ordem: 1, sinal: "prazo_instalacao", parametros: { exige_decisor: true } }),
      ],
      vazio,
      etapas,
    );
    expect(regras.map((r) => r.regraId)).toEqual(["a", "b"]);
    expect(regras[0].detalhe).toBe("Prazo: não informado · Decisor: não informado");
    expect(regras[1].detalhe).toBe("Não marcado");
  });
});

describe("ancoraPrimeiraPergunta", () => {
  it("leva à primeira pergunta sem resposta, na ordem da tela", () => {
    expect(ancoraPrimeiraPergunta(vazio)).toBe("pergunta-prazo");
    expect(ancoraPrimeiraPergunta({ ...vazio, prazo: "ate_30_dias" })).toBe("pergunta-decisor");
    expect(ancoraPrimeiraPergunta({ ...vazio, prazo: "ate_30_dias", eDecisor: false })).toBe("pergunta-pagamento");
    expect(ancoraPrimeiraPergunta({ prazo: "ate_30_dias", eDecisor: false, formaPagamento: "financiamento", orcamentoOutra: null })).toBe("pergunta-orcamento");
  });
  it("com tudo respondido, volta à do prazo", () => {
    expect(ancoraPrimeiraPergunta({ prazo: "ate_30_dias", eDecisor: false, formaPagamento: "financiamento", orcamentoOutra: false })).toBe("pergunta-prazo");
  });
});
