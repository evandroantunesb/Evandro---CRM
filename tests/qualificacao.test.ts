import { describe, expect, it } from "vitest";
import { calcularStatusQualificacao, esquemaRespostaPerfil } from "@/lib/qualificacao";

describe("calcularStatusQualificacao: telefone + prazo + decisor", () => {
  it("os 3 critérios dão Qualificado", () => {
    expect(calcularStatusQualificacao(true, "ate_30_dias", true)).toMatchObject({ rotulo: "Qualificado", tom: "positivo", atendidos: 3, total: 3 });
  });

  it("decisor 'não' também conta como respondido", () => {
    expect(calcularStatusQualificacao(true, "3_6_meses", false).rotulo).toBe("Qualificado");
  });

  it("prazo sem decisor dá Parcialmente qualificado", () => {
    expect(calcularStatusQualificacao(true, "ate_30_dias", null)).toMatchObject({ rotulo: "Parcialmente qualificado", tom: "atencao", atendidos: 2 });
  });

  it("nada respondido dá Não qualificado", () => {
    expect(calcularStatusQualificacao(false, null, null)).toMatchObject({ rotulo: "Não qualificado", tom: "neutro", atendidos: 0, total: 3 });
  });

  it("sem prazo o negócio não fica qualificado", () => {
    expect(calcularStatusQualificacao(true, null, true).rotulo).toBe("Parcialmente qualificado");
  });
});

describe("esquemaRespostaPerfil", () => {
  it("aceita forma de pagamento válida e null", () => {
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_forma_pagamento", valor: "cartao" }).success).toBe(true);
    const nulo = esquemaRespostaPerfil.safeParse({ campo: "qualif_forma_pagamento", valor: null });
    expect(nulo.success).toBe(true);
    expect(nulo.data?.valor).toBeNull();
  });

  it("recusa forma de pagamento fora da lista", () => {
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_forma_pagamento", valor: "boleto" }).success).toBe(false);
  });

  it("recusa campo fora da lista", () => {
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_tipo_cliente", valor: "residencial" }).success).toBe(false);
  });

  it("prazo: aceita os valores e null, recusa outro", () => {
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_prazo_instalacao", valor: "imediatamente" }).success).toBe(true);
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_prazo_instalacao", valor: null }).success).toBe(true);
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_prazo_instalacao", valor: "amanha" }).success).toBe(false);
  });

  it("booleanos: aceita true, false e null, recusa texto", () => {
    for (const campo of ["qualif_e_decisor", "qualif_orcamento_outra_empresa"] as const) {
      expect(esquemaRespostaPerfil.safeParse({ campo, valor: true }).success).toBe(true);
      expect(esquemaRespostaPerfil.safeParse({ campo, valor: false }).success).toBe(true);
      expect(esquemaRespostaPerfil.safeParse({ campo, valor: null }).success).toBe(true);
      expect(esquemaRespostaPerfil.safeParse({ campo, valor: "sim" }).success).toBe(false);
    }
  });

  it("observações em branco viram null e o texto é aparado", () => {
    expect(esquemaRespostaPerfil.parse({ campo: "qualif_observacoes", valor: "  " }).valor).toBeNull();
    expect(esquemaRespostaPerfil.parse({ campo: "qualif_observacoes", valor: "  oi " }).valor).toBe("oi");
    expect(esquemaRespostaPerfil.parse({ campo: "qualif_participantes_decisao", valor: null }).valor).toBeNull();
  });

  it("texto passa de 500 caracteres: recusa", () => {
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_observacoes", valor: "a".repeat(501) }).success).toBe(false);
    expect(esquemaRespostaPerfil.safeParse({ campo: "qualif_observacoes", valor: "a".repeat(500) }).success).toBe(true);
  });
});
