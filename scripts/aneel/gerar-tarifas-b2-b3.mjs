#!/usr/bin/env node
/**
 * Gera a carga das tarifas oficiais B2 rural geral e B3 (demais classes), convencionais, das distribuidoras que já têm a
 * B1 residencial carregada (item 11, decisão do Evandro de 30/11/2026).
 *
 *   node scripts/aneel/gerar-tarifas-b2-b3.mjs <arquivo-sql-de-saida>
 *
 * Consulta o conjunto "Componentes Tarifárias 2026" da ANEEL (dados abertos), aplica `extrairTarifas` com a classe B2 e
 * com a B3 (mesma regra de componentes da B1) e grava:
 *   - .aurora/fontes/aneel-componentes-2026-b2-b3-todas.json: consulta reproduzível, hash da resposta, linhas usadas
 *     (verbatim) e as recusadas com o motivo;
 *   - o arquivo SQL pedido, com um insert por classe.
 * Os nomes aceitos de cada distribuidora são os mesmos da linha B1 dela (.aurora/fontes/aneel-componentes-2026-b1-todas.json
 * e os da Copel, carregados pela 20261023210000): a distribuidora sem B1 carregada é recusada (`sem_b1`), para o mesmo
 * nome nunca apontar para distribuidoras diferentes conforme a classe. Não conecta a banco nenhum.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { CLASSES, extrairTarifas, sqlCarga } from "./tarifas-regra.mjs";

const RECURSO_ID = "e8717aa8-2521-453f-bf16-fbb9a16eea39"; // componentes-tarifarias-2026.csv (datastore)
const FILTROS = {
  DscSubGrupoTarifario: ["B2", "B3"],
  DscModalidadeTarifaria: "Convencional",
  DscComponenteTarifario: ["TE", "TUSD", "TUSD_FioB"],
  DscUnidade: "R$/MWh",
};
const LIMITE = 10000;
const ARQUIVO_B1 = ".aurora/fontes/aneel-componentes-2026-b1-todas.json";
const ARQUIVO_FONTE = ".aurora/fontes/aneel-componentes-2026-b2-b3-todas.json";

// Copel: carregada pela migration 20261023210000, fora do arquivo da B1 de todas.
const COPEL = "COPEL-DIS";
const NOMES_COPEL = ["copel", "copel-dis", "copel dis", "copel distribuicao", "copel distribuicao s.a.", "copel distribuicao sa"];

function urlPagina(offset) {
  const u = new URL("https://dadosabertos.aneel.gov.br/api/3/action/datastore_search");
  u.searchParams.set("resource_id", RECURSO_ID);
  u.searchParams.set("filters", JSON.stringify(FILTROS));
  u.searchParams.set("limit", String(LIMITE));
  u.searchParams.set("offset", String(offset));
  return u;
}

async function consultar() {
  const hash = createHash("sha256");
  const linhas = [];
  for (let offset = 0; ; offset += LIMITE) {
    const resposta = await fetch(urlPagina(offset));
    if (!resposta.ok) throw new Error(`ANEEL respondeu ${resposta.status}`);
    const texto = await resposta.text();
    hash.update(texto);
    const corpo = JSON.parse(texto);
    if (!corpo.success) throw new Error("ANEEL: consulta sem sucesso");
    linhas.push(...corpo.result.records);
    if (corpo.result.records.length < LIMITE) return { linhas, total: corpo.result.total, sha256: hash.digest("hex") };
  }
}

/** Nomes aceitos da B1 já carregada, por distribuidora. */
function nomesDaB1() {
  const b1 = JSON.parse(readFileSync(ARQUIVO_B1, "utf8"));
  const nomes = new Map([[COPEL, NOMES_COPEL]]);
  for (const c of b1.carregadas) {
    const atual = nomes.get(c.distribuidora);
    if (atual && JSON.stringify(atual) !== JSON.stringify(c.nomes_aceitos)) throw new Error(`Nomes divergentes na B1: ${c.distribuidora}`);
    nomes.set(c.distribuidora, c.nomes_aceitos);
  }
  return nomes;
}

async function principal() {
  const saidaSql = process.argv[2];
  if (!saidaSql) throw new Error("Uso: node scripts/aneel/gerar-tarifas-b2-b3.mjs <arquivo-sql-de-saida>");

  const extraidaEm = new Date().toISOString();
  const { linhas, total, sha256 } = await consultar();
  if (linhas.length !== total) throw new Error(`Paginação incompleta: ${linhas.length} de ${total}`);
  const nomes = nomesDaB1();
  const fonte = { recursoId: RECURSO_ID, extraidaEm, sha256 };

  const sql = [];
  const carregadas = [];
  const recusadas = [];
  const usadas = new Set();
  for (const classe of [CLASSES.B2, CLASSES.B3]) {
    const r = extrairTarifas(linhas, classe);
    const comB1 = r.tarifas.filter((t) => nomes.has(t.distribuidora));
    for (const t of r.tarifas.filter((t) => !nomes.has(t.distribuidora)))
      recusadas.push({ subgrupo: classe.subgrupo, distribuidora: t.distribuidora, vigenciaInicio: t.vigenciaInicio, motivo: "sem_b1" });
    for (const t of r.recusadas) recusadas.push({ subgrupo: classe.subgrupo, ...t });
    for (const t of comB1) {
      carregadas.push({ subgrupo: classe.subgrupo, distribuidora: t.distribuidora, vigencia_inicio: t.vigenciaInicio });
      for (const id of Object.values(t.fonteLinhas).flat()) usadas.add(id);
    }
    sql.push(sqlCarga(comB1, nomes, fonte, classe));
  }
  writeFileSync(saidaSql, sql.join("\n"));

  writeFileSync(
    ARQUIVO_FONTE,
    `${JSON.stringify(
      {
        descricao:
          "Linhas BRUTAS (verbatim da API) da ANEEL, Componentes Tarifarias 2026, Convencional, Tarifa de Aplicacao: B2 Rural (subclasse 'Nao se aplica', rural geral) e B3 (classe e subclasse 'Nao se aplica'); TE e TUSD do detalhe 'Nao se aplica', TUSD_FioB do SCEE (mesma regra da B1). So as distribuidoras com B1 carregada, com os mesmos nomes aceitos.",
        fonte: { conjunto: "https://dadosabertos.aneel.gov.br/dataset/componentes-tarifarias", recurso_id: RECURSO_ID },
        extracao: {
          quando: extraidaEm,
          consulta_reproduzivel: urlPagina(0).toString(),
          resposta_completa_registros: total,
          resposta_completa_sha256: sha256,
          observacao: "A resposta completa nao fica no repositorio; o hash identifica a copia usada (paginas concatenadas na ordem).",
        },
        carregadas,
        recusadas,
        linhas: linhas.filter((l) => usadas.has(l._id)),
      },
      null,
      1,
    )}\n`,
  );

  for (const sg of ["B2", "B3"]) console.log(`${sg}: ${carregadas.filter((c) => c.subgrupo === sg).length} carregadas`);
  console.log(`Recusadas: ${recusadas.length}`);
  for (const r of recusadas) console.log(`  - ${r.subgrupo} ${r.distribuidora} (${r.vigenciaInicio}): ${r.motivo}`);
}

principal().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
