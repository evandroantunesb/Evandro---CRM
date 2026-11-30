/** Conversor único de números digitados no padrão brasileiro (M2-a) e a ida e volta com a reabertura do kit. */
import { describe, expect, it } from "vitest";
import { completarMoedaBr, digitarMoedaBr, formatarNumeroBr, lerNumeroBr } from "@/lib/formatacao";
import { estadoSalvoDoKit } from "@/lib/kit-formulario";

describe("lerNumeroBr", () => {
  it.each([
    ["1200", 1200],
    ["1.200", 1200],
    ["1.200,50", 1200.5],
    ["1200,50", 1200.5],
    ["0,95", 0.95],
    ["0,9512", 0.9512],
    ["12.345", 12345],
    ["12.345,6", 12345.6],
    ["1.234.567,89", 1234567.89],
    ["550", 550],
    ["  1.200,5  ", 1200.5],
    ["-1.200,5", -1200.5],
    ["0", 0],
  ])("%s → %d", (texto, esperado) => {
    expect(lerNumeroBr(texto)).toBe(esperado);
  });

  it("vazio, só espaços, null e undefined viram null (campo não preenchido)", () => {
    for (const v of ["", "   ", null, undefined]) expect(lerNumeroBr(v)).toBeNull();
  });

  it.each([
    // Ambíguos: ponto que não separa grupos de 3 dígitos (ponto decimal à moda americana).
    "1.2",
    "1.20",
    "1200.50",
    "0.95",
    "1.2345",
    "12.34,5",
    // Malformados.
    "1,2,3",
    "1.200.",
    ",5",
    "1,",
    "1 200",
    "R$ 10",
    "abc",
    "1e3",
    "--1",
    "1.200,5.0",
  ])("recusa %s (NaN, nunca outro valor)", (texto) => {
    expect(lerNumeroBr(texto)).toBeNaN();
  });
});

describe("formatarNumeroBr ↔ lerNumeroBr (reabrir e salvar sem editar)", () => {
  it.each([1200, 1200.5, 0.95, 0.9512, 12345, 12345.6, 1234567.89, 550, 5.5, 25000, 0.6, 99.7, 1, 0.0001])(
    "%d volta igual",
    (valor) => {
      expect(lerNumeroBr(formatarNumeroBr(valor))).toBe(valor);
    },
  );

  it("formata com milhar e vírgula", () => {
    expect(formatarNumeroBr(1200)).toBe("1.200");
    expect(formatarNumeroBr(1200.5)).toBe("1.200,5");
    expect(formatarNumeroBr(0.9512)).toBe("0,9512");
  });

  it("o estado reaberto do kit relido dá os mesmos números gravados (1200 kWh não vira 1,2)", () => {
    // Consumo e conta vêm do negócio; o cálculo só fornece a tarifa.
    const calculo = { tipoLigacao: "trifasico" as const, consumoMedioKwh: 700, valorFaturaMedio: 900, tarifaKwh: 0.9512 };
    const estado = estadoSalvoDoKit({
      componentesSalvos: [{ tipo: "modulo", descricao: "Módulo 550 W", potenciaW: 550, quantidade: 10 }],
      calculo,
      estruturaTelhado: null,
      consumoMedioKwhPadrao: 1200,
      valorFaturaMedioPadrao: 1234.56,
    });
    expect(estado.consumoMedioKwh).toBe("1.200");
    expect(lerNumeroBr(estado.consumoMedioKwh)).toBe(1200);
    expect(lerNumeroBr(estado.valorFaturaMedio)).toBe(1234.56);
    // Antes a reabertura cortava em 2 casas e a tarifa salva de novo mudava (0,9512 → 0,95).
    expect(lerNumeroBr(estado.tarifaKwh)).toBe(0.9512);
    expect(lerNumeroBr(estado.linhas[0].potenciaW)).toBe(550);
  });
});

describe("digitarMoedaBr e completarMoedaBr (valor em reais digitado)", () => {
  it("separa o milhar enquanto se digita: 24000 é vinte e quatro mil", () => {
    expect(digitarMoedaBr("24000")).toBe("24.000");
    expect(digitarMoedaBr("1234567")).toBe("1.234.567");
    expect(digitarMoedaBr("24.0000")).toBe("240.000");
    expect(digitarMoedaBr("R$ 5000")).toBe("5.000");
    expect(digitarMoedaBr("")).toBe("");
    expect(digitarMoedaBr("abc")).toBe("");
    expect(digitarMoedaBr("12345678901234567")).toBe("1.234.567.890.123");
  });

  it("aceita vírgula com até 2 casas e ignora uma segunda vírgula", () => {
    expect(digitarMoedaBr("24000,")).toBe("24.000,");
    expect(digitarMoedaBr("24000,5")).toBe("24.000,5");
    expect(digitarMoedaBr("24000,567")).toBe("24.000,56");
    expect(digitarMoedaBr("24000,5,6")).toBe("24.000,56");
    expect(digitarMoedaBr(",5")).toBe("0,5");
    expect(digitarMoedaBr("0007")).toBe("7");
  });

  it("completa os centavos ao sair do campo", () => {
    expect(completarMoedaBr("24.000")).toBe("24.000,00");
    expect(completarMoedaBr("24.000,5")).toBe("24.000,50");
    expect(completarMoedaBr("24.000,")).toBe("24.000,00");
    expect(completarMoedaBr("")).toBe("");
  });

  it("o texto sempre volta ao mesmo número por lerNumeroBr", () => {
    for (const [digitado, numero] of [
      ["24000", 24000],
      ["24000,5", 24000.5],
      ["1234567,89", 1234567.89],
      ["0,9", 0.9],
    ] as const) {
      expect(lerNumeroBr(digitarMoedaBr(digitado))).toBe(numero);
      expect(lerNumeroBr(completarMoedaBr(digitado))).toBe(numero);
    }
  });
});
