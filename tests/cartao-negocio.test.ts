import { describe, expect, it } from "vitest";
import { dadosDoCartao, linhaProximoPasso, textoChancePrevisto } from "@/lib/cartao-negocio";

// 04/12/2026, 12h em Brasília.
const agora = new Date("2026-12-04T15:00:00Z");

describe("linhaProximoPasso", () => {
  it("mostra a tarefa com o prazo relativo", () => {
    expect(linhaProximoPasso({ tarefaTitulo: "Ligar", tarefaVenceEm: "2026-12-05T13:00:00Z", diasSemAtividade: null }, agora)).toEqual({
      tipo: "tarefa",
      texto: "Ligar amanhã, 10h",
    });
  });

  it("usa hoje, ontem, o dia da semana e a data", () => {
    const texto = (iso: string) => linhaProximoPasso({ tarefaTitulo: "Retorno", tarefaVenceEm: iso, diasSemAtividade: null }, agora)?.texto;
    expect(texto("2026-12-04T17:30:00Z")).toBe("Retorno hoje, 14h30");
    expect(texto("2026-12-03T17:00:00Z")).toBe("Retorno ontem, 14h");
    expect(texto("2026-12-08T17:00:00Z")).toBe("Retorno ter, 14h");
    expect(texto("2026-12-20T17:00:00Z")).toBe("Retorno 20/12, 14h");
  });

  it("a tarefa vence o aviso de parado", () => {
    expect(linhaProximoPasso({ tarefaTitulo: "Ligar", tarefaVenceEm: "2026-12-05T13:00:00Z", diasSemAtividade: 9 }, agora)?.tipo).toBe("tarefa");
  });

  it("sem tarefa e parado, avisa que falta o próximo passo", () => {
    expect(linhaProximoPasso({ tarefaTitulo: null, tarefaVenceEm: null, diasSemAtividade: 9 }, agora)).toEqual({
      tipo: "parado",
      texto: "Sem atividade há 9 dias · sem próximo passo",
    });
  });

  it("sem tarefa e não parado, nada", () => {
    expect(linhaProximoPasso({ tarefaTitulo: null, tarefaVenceEm: null, diasSemAtividade: null }, agora)).toBeNull();
  });
});

describe("textoChancePrevisto", () => {
  it("junta a chance e a data", () => {
    expect(textoChancePrevisto(70, { data: "2026-12-20", estimada: false }, agora)).toBe("70% · previsto 20/12");
  });

  it("marca a data estimada e mostra o ano quando não é o atual", () => {
    expect(textoChancePrevisto(60, { data: "2027-01-10", estimada: true }, agora)).toBe("60% · previsto 10/01/2027 (estimada)");
    expect(textoChancePrevisto(60, { data: "2026-12-28", estimada: true }, agora)).toBe("60% · previsto 28/12 (estimada)");
  });

  it("mostra só um dos dois", () => {
    expect(textoChancePrevisto(70, null, agora)).toBe("70%");
    expect(textoChancePrevisto(null, { data: "2026-12-20", estimada: false }, agora)).toBe("previsto 20/12");
  });

  it("data vencida não afirma o futuro: '(vencida)', o termo do Forecast", () => {
    expect(textoChancePrevisto(70, { data: "2026-10-10", estimada: false }, agora)).toBe("70% · previsto 10/10 (vencida)");
    expect(textoChancePrevisto(60, { data: "2026-12-03", estimada: true }, agora)).toBe("60% · previsto 03/12 (estimada, vencida)");
    expect(textoChancePrevisto(null, { data: "2025-12-20", estimada: false }, agora)).toBe("previsto 20/12/2025 (vencida)");
  });

  it("a data de hoje ainda não venceu", () => {
    expect(textoChancePrevisto(null, { data: "2026-12-04", estimada: false }, agora)).toBe("previsto 04/12");
  });

  it("o dia vira à meia-noite de Brasília, não à do UTC", () => {
    // 05/12 01:00 UTC ainda é 04/12 22h em Brasília: a data de 04/12 não venceu.
    expect(textoChancePrevisto(null, { data: "2026-12-04", estimada: false }, new Date("2026-12-05T01:00:00Z"))).toBe("previsto 04/12");
    expect(textoChancePrevisto(null, { data: "2026-12-04", estimada: false }, new Date("2026-12-05T03:30:00Z"))).toBe("previsto 04/12 (vencida)");
  });

  it("sem nenhum dos dois, nada", () => {
    expect(textoChancePrevisto(null, null)).toBeNull();
  });
});

describe("dadosDoCartao", () => {
  const base = { aberto: true, chanceBase: 60, temperatura: null, previsoes: new Map(), ultimaAtividade: new Map<string, string>(), agora: agora.getTime() };

  it("etapa sem chance fica sem número", () => {
    expect(dadosDoCartao("a", { ...base, chanceBase: null }).chance).toBeNull();
  });

  it("a chance só é calculada para negócio aberto", () => {
    expect(dadosDoCartao("a", { ...base, aberto: false }).chance).toBeNull();
    expect(dadosDoCartao("a", { ...base, aberto: false, temperatura: "quente" }).chance).toBeNull();
    expect(dadosDoCartao("a", { ...base, aberto: true }).chance).toBe(60);
  });

  it("quente soma pontos, frio tira e morno mantém", () => {
    expect(dadosDoCartao("a", { ...base, temperatura: "quente" }).chance).toBe(70);
    expect(dadosDoCartao("a", { ...base, temperatura: "frio" }).chance).toBe(50);
    expect(dadosDoCartao("a", { ...base, temperatura: "morno" }).chance).toBe(60);
  });

  it("negócio sem chave no mapa de previsões fica sem data", () => {
    const previsoes = new Map([["b", { data: "2026-12-20", estimada: false }]]);
    expect(dadosDoCartao("a", { ...base, previsoes }).previsto).toBeNull();
    expect(dadosDoCartao("b", { ...base, previsoes }).previsto).toEqual({ data: "2026-12-20", estimada: false });
  });

  it("repassa a data estimada, que o texto marca como (estimada)", () => {
    const previsoes = new Map([["a", { data: "2027-01-10", estimada: true }]]);
    const { chance, previsto } = dadosDoCartao("a", { ...base, previsoes });
    expect(textoChancePrevisto(chance, previsto, agora)).toBe("60% · previsto 10/01/2027 (estimada)");
  });

  it("dias sem atividade só para quem está no mapa dos parados", () => {
    const ultimaAtividade = new Map([["b", "2026-11-25T15:00:00Z"]]);
    expect(dadosDoCartao("a", { ...base, ultimaAtividade }).diasSemAtividade).toBeNull();
    expect(dadosDoCartao("b", { ...base, ultimaAtividade }).diasSemAtividade).toBe(9);
  });
});
