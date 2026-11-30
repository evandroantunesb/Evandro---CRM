import { describe, expect, it } from "vitest";
import { resolverConsumo, tarifaPadraoDaConta } from "@/lib/consumo-estimado";
import type { ContextoEstimativa, TarifaGd } from "@/lib/tarifa-gd";

describe("consumo informado ou estimado pela fatura", () => {
  it("usa kWh informado e descarta a tarifa efetiva, mesmo com conta preenchida", () => {
    expect(resolverConsumo(510, 400, 0.95)).toEqual({ origem: "informado", kwh: 510, tarifaEfetiva: null });
  });

  it("arredonda a conta e a tarifa como o banco antes de estimar kWh", () => {
    expect(resolverConsumo(null, 450.005, 0.95005)).toEqual({ origem: "estimado", kwh: 473.64, tarifaEfetiva: 0.9501 });
  });

  it("só pela conta, sem tarifa da conta nem padrão: ausente", () => {
    expect(resolverConsumo(null, 450, null)).toEqual({ origem: "ausente", kwh: null, tarifaEfetiva: null });
  });
});

// Tarifa oficial da Copel (REH 3.592/2026), a mesma dos testes do cálculo v2.
const COPEL: TarifaGd = {
  id: "ref-copel",
  distribuidora: "COPEL-DIS",
  nomesAceitos: ["copel"],
  ato: "REH 3.592/2026",
  subgrupo: "B1",
  subclasse: "residencial",
  modalidade: "convencional",
  baseTributaria: "sem_tributos",
  teRsMwh: 310.85,
  tusdRsMwh: 457.17,
  fioBRsMwh: 214.535600374,
  vigenciaInicio: "2026-06-24",
  vigenciaFim: "2027-06-23",
  pendenciasFonte: [],
};
const contexto = (tipoCliente: string | null, distribuidora: string | null = "Copel"): ContextoEstimativa => ({
  dataReferencia: "2026-11-30",
  tipoCliente,
  distribuidoraInformada: distribuidora,
  tarifas: [COPEL],
});
const TRIBUTOS = { icms: 0.19, pisCofins: 0.0763 };

describe("só o valor da conta: tarifa oficial com tributos (decisão de 30/11/2026)", () => {
  it("tarifa cheia = (TE + TUSD) ÷ (1 − ICMS − PIS/Cofins), com a iluminação da conta", () => {
    const padrao = tarifaPadraoDaConta(contexto("residencial"), TRIBUTOS, 20)!;
    expect(padrao.tarifaCheiaRsKwh).toBeCloseTo(0.76802 / (1 - 0.19 - 0.0763), 10);
    expect(padrao.iluminacaoPublica).toBe(20);
  });

  it("estima (conta − iluminação) ÷ tarifa cheia e não grava tarifa da conta", () => {
    const padrao = tarifaPadraoDaConta(contexto("residencial"), TRIBUTOS, 20);
    // (600 − 20) ÷ 1,0467766 = 554,08 kWh
    expect(resolverConsumo(null, 600, null, padrao)).toEqual({ origem: "estimado", kwh: 554.08, tarifaEfetiva: null });
  });

  it("a tarifa da conta, quando informada, vence o padrão; o kWh informado vence os dois", () => {
    const padrao = tarifaPadraoDaConta(contexto("residencial"), TRIBUTOS, 20);
    expect(resolverConsumo(null, 450.005, 0.95005, padrao)).toEqual({ origem: "estimado", kwh: 473.64, tarifaEfetiva: 0.9501 });
    expect(resolverConsumo(510, 600, null, padrao)).toEqual({ origem: "informado", kwh: 510, tarifaEfetiva: null });
  });

  it("sem tipo de cliente vale a tarifa residencial; classe sem regra, sem distribuidora ou sem tributos: sem padrão", () => {
    expect(tarifaPadraoDaConta(contexto(null), TRIBUTOS, 20)).not.toBeNull();
    expect(tarifaPadraoDaConta(contexto("comercial"), TRIBUTOS, 20)).toBeNull();
    expect(tarifaPadraoDaConta(contexto("residencial", null), TRIBUTOS, 20)).toBeNull();
    expect(tarifaPadraoDaConta(contexto("residencial", "Distribuidora fictícia"), TRIBUTOS, 20)).toBeNull();
    expect(tarifaPadraoDaConta(contexto("residencial"), null, 20)).toBeNull();
    expect(tarifaPadraoDaConta(null, TRIBUTOS, 20)).toBeNull();
  });

  it("conta menor ou igual à iluminação não vira consumo", () => {
    const padrao = tarifaPadraoDaConta(contexto("residencial"), TRIBUTOS, 20);
    expect(resolverConsumo(null, 20, null, padrao)).toEqual({ origem: "ausente", kwh: null, tarifaEfetiva: null });
  });
});
