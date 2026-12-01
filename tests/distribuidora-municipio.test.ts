// Distribuidora sugerida pelo local do cliente (01/12/2026): base gerada da relação de micro e minigeração da ANEEL.
import { describe, expect, it } from "vitest";
import { distribuidoraDoMunicipio } from "@/lib/distribuidora-municipio";

const COPEL = { cnpj: "04368898000106", sigla: "COPEL-DIS" };

describe("distribuidora do município", () => {
  it("pelo código IBGE que o ViaCEP devolve", () => {
    expect(distribuidoraDoMunicipio({ ibge: "4106902" })).toEqual(COPEL);
  });

  it("sem o código, pelo nome da cidade e a UF, sem diferença de acento, caixa ou espaço", () => {
    expect(distribuidoraDoMunicipio({ cidade: " curitiba ", uf: "pr" })).toEqual(COPEL);
    expect(distribuidoraDoMunicipio({ cidade: "Sao Paulo", uf: "SP" })?.sigla).toBe("ELETROPAULO");
  });

  it("município com distribuidora própria fica com ela (Campo Largo, Cocel)", () => {
    expect(distribuidoraDoMunicipio({ cidade: "Campo Largo", uf: "PR" })?.sigla).toBe("COCEL");
  });

  it("a UF desfaz cidades de mesmo nome", () => {
    const pr = distribuidoraDoMunicipio({ cidade: "Toledo", uf: "PR" });
    const mg = distribuidoraDoMunicipio({ cidade: "Toledo", uf: "MG" });
    expect(pr?.sigla).toBe("COPEL-DIS");
    expect(mg?.sigla).not.toBe("COPEL-DIS");
  });

  it("cidade fora da base, sem UF ou sem nada: sem sugestão", () => {
    expect(distribuidoraDoMunicipio({ cidade: "Cidade Inventada", uf: "PR" })).toBeNull();
    expect(distribuidoraDoMunicipio({ cidade: "Curitiba" })).toBeNull();
    expect(distribuidoraDoMunicipio({})).toBeNull();
  });
});
