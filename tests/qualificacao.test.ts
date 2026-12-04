import { describe, expect, it } from "vitest";
import { alternarResposta, valorAposFalha, calcularStatusQualificacao, esquemaRespostaPerfil, motivoPerfilSomenteLeitura, perguntasAoAvancar } from "@/lib/qualificacao";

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

  it("limite de texto por campo: observações 2000, participantes 200", () => {
    const ok = (campo: string, n: number) => esquemaRespostaPerfil.safeParse({ campo, valor: "a".repeat(n) }).success;
    expect(ok("qualif_observacoes", 2000)).toBe(true);
    expect(ok("qualif_observacoes", 2001)).toBe(false);
    expect(ok("qualif_participantes_decisao", 200)).toBe(true);
    expect(ok("qualif_participantes_decisao", 201)).toBe(false);
  });
});

describe("motivoPerfilSomenteLeitura", () => {
  const mensagem = "Negócio fechado: o perfil fica só para leitura.";

  it("negócio aberto e não arquivado aceita edição", () => {
    expect(motivoPerfilSomenteLeitura("aberto", null)).toBeNull();
  });

  it("ganho e perdido ficam só para leitura", () => {
    expect(motivoPerfilSomenteLeitura("ganho", null)).toBe(mensagem);
    expect(motivoPerfilSomenteLeitura("perdido", null)).toBe(mensagem);
  });

  it("aberto porém arquivado fica só para leitura", () => {
    expect(motivoPerfilSomenteLeitura("aberto", "2026-12-01T10:00:00Z")).toBe(mensagem);
  });
});

describe("alternarResposta: um toque marca, tocar no marcado desmarca", () => {
  it("tocar no marcado devolve null", () => {
    expect(alternarResposta("a", "a")).toBeNull();
  });
  it("sem resposta, tocar marca", () => {
    expect(alternarResposta<string>(null, "a")).toBe("a");
  });
  it("tocar em outra opção troca a resposta", () => {
    expect(alternarResposta("a", "b")).toBe("b");
  });
  it("vale para sim/não: false é uma resposta, não ausência", () => {
    expect(alternarResposta<boolean>(false, false)).toBeNull();
    expect(alternarResposta<boolean>(false, true)).toBe(true);
    expect(alternarResposta<boolean>(null, false)).toBe(false);
  });
});

describe("valorAposFalha: o botão volta ao confirmado; o texto digitado fica", () => {
  it("botão: A salvo e B recusado volta para A (o confirmado de agora), não para o valor de antes do toque", () => {
    const confirmadoAgora = "a"; // o envio de A gravou antes da resposta de B
    expect(valorAposFalha("botao", confirmadoAgora, "b")).toBe("a");
  });
  it("botão sem nada salvo volta para vazio", () => {
    expect(valorAposFalha<string | null>("botao", null, "b")).toBeNull();
  });
  it("texto: mantém o que foi digitado", () => {
    expect(valorAposFalha("texto", "antigo", "novo texto")).toBe("novo texto");
  });
});

describe("perguntasAoAvancar: só ao ir para frente, para etapa de chance 40 ou mais, e só o que falta", () => {
  const nada = { prazo: null, eDecisor: null };
  const origem = { ordem: 2 };

  it("não pergunta ao mover para trás nem para a mesma ordem", () => {
    expect(perguntasAoAvancar(origem, { ordem: 1, chance: 60 }, nada)).toEqual([]);
    expect(perguntasAoAvancar(origem, { ordem: 2, chance: 60 }, nada)).toEqual([]);
  });
  it("não pergunta ao ir para etapa de ganho ou de perda", () => {
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: 80, fechaComo: "ganho" }, nada)).toEqual([]);
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: 80, fechaComo: "perdido" }, nada)).toEqual([]);
  });
  it("não pergunta com chance nula ou abaixo de 40", () => {
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: null }, nada)).toEqual([]);
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: 39 }, nada)).toEqual([]);
  });
  it("não pergunta quando as duas já foram respondidas ('não' do decisor conta)", () => {
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: 40 }, { prazo: "ate_30_dias", eDecisor: false })).toEqual([]);
  });
  it("com chance 40 e nada respondido, pergunta prazo e decisor, nessa ordem", () => {
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: 40 }, nada)).toEqual(["prazo", "decisor"]);
  });
  it("com chance 60 e só o decisor respondido, pergunta só o prazo; e o inverso, só o decisor", () => {
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: 60 }, { prazo: null, eDecisor: true })).toEqual(["prazo"]);
    expect(perguntasAoAvancar(origem, { ordem: 3, chance: 60 }, { prazo: "1_3_meses", eDecisor: null })).toEqual(["decisor"]);
  });
});
