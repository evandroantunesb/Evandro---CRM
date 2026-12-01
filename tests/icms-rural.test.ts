// ICMS da conta do produtor rural por distribuidora (valores aprovados pelo Evandro em 01/12/2026).
import { describe, expect, it } from "vitest";
import { REGRAS_ICMS_RURAL, icmsRuralEfetivo, regraIcmsRural } from "@/lib/icms-rural";

describe("ICMS de produtor rural", () => {
  it("Copel, CPFL Paulista e Coelba: 0%, com ou sem consumo", () => {
    for (const sigla of ["COPEL-DIS", "CPFL-PAULISTA", "COELBA"]) {
      expect(icmsRuralEfetivo(regraIcmsRural(sigla)!, 800)).toBe(0);
      expect(icmsRuralEfetivo(regraIcmsRural(sigla)!, null)).toBe(0);
    }
  });

  it("Equatorial Goiás: 12%", () => {
    expect(icmsRuralEfetivo(regraIcmsRural("EQUATORIAL GO")!, 1200)).toBe(0.12);
  });

  it("Celesc: 12% até 500 kWh e 17% no que passar, pela média do consumo", () => {
    const celesc = regraIcmsRural("CELESC")!;
    expect(icmsRuralEfetivo(celesc, 400)).toBe(0.12);
    expect(icmsRuralEfetivo(celesc, 500)).toBe(0.12);
    expect(icmsRuralEfetivo(celesc, 600)).toBe(0.1283); // (500 × 12% + 100 × 17%) ÷ 600
    expect(icmsRuralEfetivo(celesc, 1000)).toBe(0.145);
    expect(icmsRuralEfetivo(celesc, null)).toBe(0.12);
  });

  it("Cemig, Energisa MT e MS ficam manuais; distribuidora desconhecida também", () => {
    for (const sigla of ["CEMIG-D", "EMT", "EMS", "OUTRA", "", null]) expect(regraIcmsRural(sigla)).toBeNull();
  });

  it("toda regra termina numa faixa sem limite", () => {
    for (const r of Object.values(REGRAS_ICMS_RURAL)) expect(r.faixas.at(-1)!.ateKwh).toBeNull();
  });
});
