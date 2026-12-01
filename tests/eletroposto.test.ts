import { describe, expect, it } from "vitest";
import {
  cenarioMensal,
  margemPorKwh,
  mascararWhatsapp,
  numeroPropostaEletroposto,
  opcoesDoRegistro,
  paybackMeses,
  registroDasOpcoes,
  rotuloOpcao,
  valorDoNegocio,
  whatsappValido,
} from "@/lib/eletroposto";

// Eletroposto por potência (30/11/2026): 7.000 kWh/mês no de 80 kW, proporcional à potência, sem desconto na energia.
describe("simulação do eletroposto", () => {
  it("cenário do carregador de 80 kW", () => {
    const c = cenarioMensal(80);
    expect(c.kwhMes).toBe(7000);
    expect(Math.round(c.faturamento)).toBe(12600);
    expect(Math.round(c.custo)).toBe(7350);
    expect(Math.round(c.resultado)).toBe(5250);
    expect(c.recargas).toBe(140);
    expect(margemPorKwh().toFixed(2)).toBe("0.75");
  });

  it("proporcional à potência", () => {
    expect(cenarioMensal(60).kwhMes).toBe(5250);
    expect(cenarioMensal(40).kwhMes).toBe(3500);
    expect(Math.round(cenarioMensal(40).resultado)).toBe(2625);
  });

  it("payback pelo preço de cada potência", () => {
    expect(paybackMeses({ potenciaKw: 80, preco: 119900 })).toBe(23);
    expect(paybackMeses({ potenciaKw: 60, preco: 98500 })).toBe(26);
  });
});

describe("opções da proposta", () => {
  it("grava a potência como chave e o preço de cada; lê de volta por potência crescente", () => {
    const opcoes = [
      { potenciaKw: 60, preco: 98500 },
      { potenciaKw: 80, preco: 119900 },
    ];
    expect(registroDasOpcoes(opcoes)).toEqual({ modelos: ["60", "80"], precos: { "60": 98500, "80": 119900 } });
    expect(opcoesDoRegistro(["80", "60"], { "60": 98500, "80": 119900 })).toEqual(opcoes);
  });

  it("propostas antigas (modelos) viram 80 kW com o preço congelado; chave sem preço é ignorada", () => {
    expect(opcoesDoRegistro(["full"], { full: 119900 })).toEqual([{ potenciaKw: 80, preco: 119900 }]);
    expect(opcoesDoRegistro(["basic", "screen"], { basic: 99900, screen: 149900 })).toEqual([
      { potenciaKw: 80, preco: 99900 },
      { potenciaKw: 80, preco: 149900 },
    ]);
    expect(opcoesDoRegistro(["80", "outro"], { "80": 0 })).toEqual([]);
    expect(opcoesDoRegistro([], {})).toEqual([]);
  });

  it("uma opção dá valor ao negócio; várias, não", () => {
    expect(valorDoNegocio([{ potenciaKw: 80, preco: 119900 }])).toBe(119900);
    expect(valorDoNegocio([{ potenciaKw: 60, preco: 1 }, { potenciaKw: 80, preco: 2 }])).toBeNull();
    expect(rotuloOpcao({ potenciaKw: 80 })).toBe("Carregador de 80 kW");
  });

  it("número da proposta a partir do número do negócio", () => {
    expect(numeroPropostaEletroposto(7)).toBe("EV-0007");
    expect(numeroPropostaEletroposto(12345)).toBe("EV-12345");
  });
});

describe("WhatsApp", () => {
  it("aceita celular com DDD e recusa o resto", () => {
    expect(whatsappValido("(45) 99999-9999")).toBe(true);
    expect(whatsappValido("45999999999")).toBe(true);
    expect(whatsappValido("(45) 3333-3333")).toBe(false);
    expect(whatsappValido("999999999")).toBe(false);
  });

  it("máscara enquanto digita, no máximo 11 dígitos", () => {
    expect(mascararWhatsapp("4")).toBe("(4");
    expect(mascararWhatsapp("45999")).toBe("(45) 999");
    expect(mascararWhatsapp("459999999990000")).toBe("(45) 99999-9999");
    expect(mascararWhatsapp("")).toBe("");
  });
});
