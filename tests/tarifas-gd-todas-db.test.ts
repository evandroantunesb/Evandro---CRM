/**
 * Tarifas ANEEL de todas as distribuidoras (migration 20261219100000, item 6 entrega 1). A carga é gerada por
 * scripts/aneel/gerar-tarifas.mjs (fonte em .aurora/fontes/aneel-componentes-2026-b1-todas.json). B2 rural e B3
 * (migration 20261228100000, item 11): scripts/aneel/gerar-tarifas-b2-b3.mjs (.aurora/fontes/aneel-componentes-2026-b2-b3-todas.json).
 * CEEE-D e DMED nas três classes (migration 20261230100000, vigência de 22/11/2026): scripts/aneel/gerar-tarifas-distribuidoras.mjs
 * (.aurora/fontes/aneel-componentes-2026-ceee-d-dmed.json).
 */
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import {
  COLUNAS_TARIFA_GD,
  ENQUADRAMENTO_DEMAIS_CLASSES,
  ENQUADRAMENTO_P0,
  ENQUADRAMENTO_RURAL,
  resolverTarifa,
  tarifaGdDaLinha,
  type TarifaGd,
} from "@/lib/tarifa-gd";
import { criarUsuario, servico } from "./ajuda";

type Fonte = { carregadas: { distribuidora: string; vigencia_inicio: string }[] };
const fonte: Fonte = JSON.parse(readFileSync(".aurora/fontes/aneel-componentes-2026-b1-todas.json", "utf8"));
const fonteB2B3: { carregadas: { subgrupo: string; distribuidora: string; vigencia_inicio: string }[] } = JSON.parse(
  readFileSync(".aurora/fontes/aneel-componentes-2026-b2-b3-todas.json", "utf8"),
);
const fonteNovas: { carregadas: { subgrupo: string; distribuidora: string; vigencia_inicio: string; nomes_aceitos: string[] }[] } = JSON.parse(
  readFileSync(".aurora/fontes/aneel-componentes-2026-ceee-d-dmed.json", "utf8"),
);
const novasB1 = fonteNovas.carregadas.filter((c) => c.subgrupo === "B1");

let tarifas: TarifaGd[];
let linhas: { distribuidora: string; subgrupo: string; nomes_aceitos: string[]; pendencias_fonte: string[]; base_tributaria: string }[];

beforeAll(async () => {
  const { data, error } = await servico.from("tarifas_gd_aneel").select(COLUNAS_TARIFA_GD);
  if (error) throw error;
  tarifas = data.map(tarifaGdDaLinha);
  linhas = data;
});

describe("tarifas_gd_aneel com todas as distribuidoras", () => {
  it("carrega todas as distribuidoras/vigências da fonte, além da Copel, da CEEE-D e da DMED", () => {
    const esperadas = new Set([...fonte.carregadas, ...novasB1].map((c) => c.distribuidora));
    expect(new Set(tarifas.map((t) => t.distribuidora)).size).toBe(esperadas.size + 1);
    for (const c of [...fonte.carregadas, ...fonteNovas.carregadas]) expect(tarifas.some((t) => t.distribuidora === c.distribuidora && t.vigenciaInicio === c.vigencia_inicio)).toBe(true);
  });

  it("a linha da Copel continua a mesma", () => {
    const copel = tarifas.filter((t) => t.distribuidora === "COPEL-DIS" && t.subgrupo === "B1");
    expect(copel).toHaveLength(1);
    expect(copel[0]).toMatchObject({ ato: "REH 3.592/2026", teRsMwh: 310.85, tusdRsMwh: 457.17, fioBRsMwh: 214.535600374, vigenciaInicio: "2026-06-24" });
  });

  it("nenhum nome aceito casa com duas distribuidoras", () => {
    const dono = new Map<string, string>();
    for (const l of linhas)
      for (const n of l.nomes_aceitos) {
        expect(dono.get(n) ?? l.distribuidora, `nome "${n}"`).toBe(l.distribuidora);
        dono.set(n, l.distribuidora);
      }
  });

  it("linhas novas: sem tributos e com a pendência da Tabela 4", () => {
    for (const l of linhas.filter((x) => x.distribuidora !== "COPEL-DIS")) {
      expect(l.base_tributaria).toBe("sem_tributos");
      expect(l.pendencias_fonte).toEqual(["tabela4_nao_conferida"]);
    }
  });

  it("distribuidora informada por texto livre casa com a tarifa oficial vigente", () => {
    const r = resolverTarifa(tarifas, "Cemig", ENQUADRAMENTO_P0, "2026-12-01");
    expect(r.situacao).toBe("ok");
    expect(r.situacao === "ok" && r.tarifa.distribuidora).toBe("CEMIG-D");
    // Duas vigências no ano: escolhe pela data.
    const antes = resolverTarifa(tarifas, "ENEL CE", ENQUADRAMENTO_P0, "2026-05-01");
    const depois = resolverTarifa(tarifas, "enel-ce", ENQUADRAMENTO_P0, "2026-12-01");
    expect(antes.situacao === "ok" && antes.tarifa.vigenciaInicio).toBe("2026-04-22");
    expect(depois.situacao === "ok" && depois.tarifa.vigenciaInicio).toBe("2026-08-26");
    // Apelido ambíguo não casa com ninguém.
    expect(resolverTarifa(tarifas, "Enel", ENQUADRAMENTO_P0, "2026-12-01").situacao).toBe("sem_tarifa");
  });

  it("B2 rural e B3: uma linha por distribuidora/vigência da B1, com os mesmos nomes e valores", () => {
    const b1 = tarifas.filter((t) => t.subgrupo === "B1");
    for (const [subgrupo, subclasse] of [["B2", "rural"], ["B3", "demais_classes"]] as const) {
      const daClasse = tarifas.filter((t) => t.subgrupo === subgrupo);
      expect(daClasse).toHaveLength(b1.length);
      expect([...fonteB2B3.carregadas, ...fonteNovas.carregadas].filter((c) => c.subgrupo === subgrupo)).toHaveLength(b1.length);
      for (const t of b1) {
        const par = daClasse.find((c) => c.distribuidora === t.distribuidora && c.vigenciaInicio === t.vigenciaInicio);
        expect(par, `${subgrupo} ${t.distribuidora} ${t.vigenciaInicio}`).toMatchObject({
          subclasse,
          modalidade: "convencional",
          baseTributaria: "sem_tributos",
          nomesAceitos: t.nomesAceitos,
          vigenciaFim: t.vigenciaFim,
          teRsMwh: t.teRsMwh,
          tusdRsMwh: t.tusdRsMwh,
          fioBRsMwh: t.fioBRsMwh,
        });
      }
    }
  });

  it("CEEE-D e DMED: vigência de 22/11/2026 nas três classes, pela sigla ou pelo apelido", () => {
    for (const [digitado, sigla] of [["CEEE-D", "CEEE-D"], ["Ceee", "CEEE-D"], ["dmed", "DMED"]] as const)
      for (const [enquadramento, subgrupo] of [[ENQUADRAMENTO_P0, "B1"], [ENQUADRAMENTO_RURAL, "B2"], [ENQUADRAMENTO_DEMAIS_CLASSES, "B3"]] as const) {
        const r = resolverTarifa(tarifas, digitado, enquadramento, "2026-12-01");
        expect(r.situacao === "ok" && [r.tarifa.distribuidora, r.tarifa.subgrupo, r.tarifa.vigenciaInicio], `${digitado} ${subgrupo}`).toEqual([sigla, subgrupo, "2026-11-22"]);
      }
    // Antes do reajuste não há linha carregada: fora da vigência, nunca reaproveita a de 22/11.
    expect(resolverTarifa(tarifas, "CEEE-D", ENQUADRAMENTO_P0, "2026-11-01").situacao).toBe("fora_da_vigencia");
  });

  it("rural e comercial casam com a linha da própria classe", () => {
    const rural = resolverTarifa(tarifas, "Copel", ENQUADRAMENTO_RURAL, "2026-12-01");
    const comercial = resolverTarifa(tarifas, "Cemig", ENQUADRAMENTO_DEMAIS_CLASSES, "2026-12-01");
    expect(rural.situacao === "ok" && [rural.tarifa.distribuidora, rural.tarifa.subgrupo]).toEqual(["COPEL-DIS", "B2"]);
    expect(comercial.situacao === "ok" && [comercial.tarifa.distribuidora, comercial.tarifa.subgrupo]).toEqual(["CEMIG-D", "B3"]);
  });

  it("usuário do app continua só lendo", async () => {
    const { cliente } = await criarUsuario("tarifas-leitura");
    const { data } = await cliente.from("tarifas_gd_aneel").select("id").limit(1);
    expect(data?.length).toBe(1);
    const { error } = await cliente.from("tarifas_gd_aneel").update({ te_rs_mwh: 1 }).eq("distribuidora", "CEMIG-D");
    expect(error).not.toBeNull();
  });
});
