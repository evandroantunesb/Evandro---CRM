#!/usr/bin/env node
/**
 * Gera a carga das tarifas oficiais B1 residencial, B2 rural geral e B3 (demais classes), convencionais, de distribuidoras
 * que ainda não têm tarifa carregada (ex.: CEEE-D e DMED, vigência de 22/11/2026, publicadas depois da carga de 23/11;
 * pedido do Evandro de 30/11/2026).
 *
 *   node scripts/aneel/gerar-tarifas-distribuidoras.mjs <arquivo-sql-de-saida> <arquivo-fonte-json> <SIGLA>...
 *
 * Consulta o conjunto "Componentes Tarifárias 2026" da ANEEL (dados abertos) só para as siglas pedidas, aplica
 * `extrairTarifas` com as três classes (mesma regra das cargas anteriores) e grava:
 *   - o arquivo-fonte pedido: consulta reproduzível, hash da resposta, linhas usadas (verbatim) e as recusadas com o motivo;
 *   - o arquivo SQL pedido, com um insert por classe.
 * Exige que cada sigla tenha as três classes (senão para, sem gravar nada) e que nenhuma já esteja carregada. Os nomes
 * aceitos são os mesmos nas três classes e nunca repetem um nome já carregado (B1 de todas e Copel); o apelido curto só
 * entra quando nenhuma distribuidora, nova ou carregada, tem o mesmo. Não conecta a banco nenhum.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { CLASSES, extrairTarifas, nomesAceitos, normalizarNome, sqlCarga } from "./tarifas-regra.mjs";

const RECURSO_ID = "e8717aa8-2521-453f-bf16-fbb9a16eea39"; // componentes-tarifarias-2026.csv (datastore)
const LIMITE = 10000;
const ARQUIVO_B1 = ".aurora/fontes/aneel-componentes-2026-b1-todas.json";
const COPEL = "COPEL-DIS";
const NOMES_COPEL = ["copel", "copel-dis", "copel dis", "copel distribuicao", "copel distribuicao s.a.", "copel distribuicao sa"];

function urlPagina(siglas, offset) {
  const u = new URL("https://dadosabertos.aneel.gov.br/api/3/action/datastore_search");
  u.searchParams.set("resource_id", RECURSO_ID);
  u.searchParams.set(
    "filters",
    JSON.stringify({
      SigNomeAgente: siglas,
      DscSubGrupoTarifario: ["B1", "B2", "B3"],
      DscModalidadeTarifaria: "Convencional",
      DscComponenteTarifario: ["TE", "TUSD", "TUSD_FioB"],
      DscUnidade: "R$/MWh",
    }),
  );
  u.searchParams.set("limit", String(LIMITE));
  u.searchParams.set("offset", String(offset));
  return u;
}

async function consultar(siglas) {
  const hash = createHash("sha256");
  const linhas = [];
  for (let offset = 0; ; offset += LIMITE) {
    const resposta = await fetch(urlPagina(siglas, offset));
    if (!resposta.ok) throw new Error(`ANEEL respondeu ${resposta.status}`);
    const texto = await resposta.text();
    hash.update(texto);
    const corpo = JSON.parse(texto);
    if (!corpo.success) throw new Error("ANEEL: consulta sem sucesso");
    linhas.push(...corpo.result.records);
    if (corpo.result.records.length < LIMITE) return { linhas, total: corpo.result.total, sha256: hash.digest("hex") };
  }
}

/** Distribuidoras e nomes já carregados (B1 de todas e Copel). */
function carregadas() {
  const b1 = JSON.parse(readFileSync(ARQUIVO_B1, "utf8"));
  const siglas = new Set([COPEL, ...b1.carregadas.map((c) => c.distribuidora)]);
  const nomes = [...NOMES_COPEL, ...b1.carregadas.flatMap((c) => c.nomes_aceitos)];
  return { siglas, nomes };
}

async function principal() {
  const [saidaSql, saidaFonte, ...siglas] = process.argv.slice(2);
  if (!saidaSql || !saidaFonte || !siglas.length)
    throw new Error("Uso: node scripts/aneel/gerar-tarifas-distribuidoras.mjs <arquivo-sql> <arquivo-fonte-json> <SIGLA>...");

  const ja = carregadas();
  for (const s of siglas) if (ja.siglas.has(s)) throw new Error(`${s} já está carregada`);

  const extraidaEm = new Date().toISOString();
  const { linhas, total, sha256 } = await consultar(siglas);
  if (linhas.length !== total) throw new Error(`Paginação incompleta: ${linhas.length} de ${total}`);

  // Apelido curto só se nenhuma distribuidora (nova ou carregada) tiver o mesmo: conta todas e devolve só as novas.
  const curto = (d) => normalizarNome(d).split(/[-\s]/)[0];
  const curtosCarregados = new Set([...ja.siglas].map(curto));
  const nomes = nomesAceitos(siglas, { reservados: ja.nomes });
  for (const [s, ns] of nomes) if (curtosCarregados.has(curto(s))) nomes.set(s, ns.filter((n) => n !== curto(s)));

  const fonte = { recursoId: RECURSO_ID, extraidaEm, sha256 };
  const sql = [];
  const carregadasAgora = [];
  const recusadas = [];
  const usadas = new Set();
  for (const classe of [CLASSES.B1, CLASSES.B2, CLASSES.B3]) {
    const r = extrairTarifas(linhas, classe);
    for (const t of r.recusadas) recusadas.push({ subgrupo: classe.subgrupo, ...t });
    for (const s of siglas)
      if (!r.tarifas.some((t) => t.distribuidora === s)) throw new Error(`${s} sem tarifa ${classe.subgrupo} aceita (recusadas: ${JSON.stringify(recusadas)})`);
    for (const t of r.tarifas) {
      carregadasAgora.push({ subgrupo: classe.subgrupo, distribuidora: t.distribuidora, vigencia_inicio: t.vigenciaInicio, nomes_aceitos: nomes.get(t.distribuidora) });
      for (const id of Object.values(t.fonteLinhas).flat()) usadas.add(id);
    }
    sql.push(sqlCarga(r.tarifas, nomes, fonte, classe));
  }
  writeFileSync(saidaSql, sql.join("\n"));

  writeFileSync(
    saidaFonte,
    `${JSON.stringify(
      {
        descricao: `Linhas BRUTAS (verbatim da API) da ANEEL, Componentes Tarifarias 2026, Convencional, Tarifa de Aplicacao, so das distribuidoras ${siglas.join(", ")}: B1 Residencial, B2 Rural (subclasse 'Nao se aplica', rural geral) e B3 (classe e subclasse 'Nao se aplica'); TE e TUSD do detalhe 'Nao se aplica', TUSD_FioB do SCEE (mesma regra das cargas anteriores).`,
        fonte: { conjunto: "https://dadosabertos.aneel.gov.br/dataset/componentes-tarifarias", recurso_id: RECURSO_ID },
        extracao: {
          quando: extraidaEm,
          consulta_reproduzivel: urlPagina(siglas, 0).toString(),
          resposta_completa_registros: total,
          resposta_completa_sha256: sha256,
          observacao: "A resposta completa nao fica no repositorio; o hash identifica a copia usada (paginas concatenadas na ordem).",
        },
        carregadas: carregadasAgora,
        recusadas,
        linhas: linhas.filter((l) => usadas.has(l._id)),
      },
      null,
      1,
    )}\n`,
  );

  for (const c of carregadasAgora) console.log(`${c.subgrupo} ${c.distribuidora} (${c.vigencia_inicio}): ${c.nomes_aceitos.join(", ")}`);
  console.log(`Recusadas: ${recusadas.length}`);
  for (const r of recusadas) console.log(`  - ${r.subgrupo} ${r.distribuidora} (${r.vigenciaInicio}): ${r.motivo}`);
}

principal().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
