#!/usr/bin/env node
/**
 * Gera a distribuidora de cada município para sugerir no novo negócio, pelo CEP ou pela cidade (pedido do Evandro de
 * 01/12/2026: "quando selecionar o CEP e a cidade, já puxar a concessionária; o vendedor altera se quiser").
 *
 *   node scripts/aneel/gerar-distribuidora-municipio.mjs <empreendimento-geracao-distribuida.csv> <arquivo-json-de-saida>
 *
 * Fonte: ANEEL, dados abertos, "Relação de empreendimentos de Mini e Micro Geração Distribuída"
 * (https://dadosabertos.aneel.gov.br/dataset/relacao-de-empreendimentos-de-geracao-distribuida, arquivo
 * empreendimento-geracao-distribuida.zip, CSV com ";" em UTF-8). Cada sistema ligado traz o município (código IBGE, nome
 * e UF) e a distribuidora (CNPJ e sigla). Para cada município, fica a distribuidora com mais sistemas ligados (empate:
 * o menor CNPJ, para o resultado não depender da ordem do arquivo). Onde há mais de uma (cooperativas, divisas), a
 * sugestão é a mais comum e o vendedor troca.
 *
 * Só as colunas de município e distribuidora são lidas; nada do titular (nome, CPF/CNPJ, CEP) sai do arquivo. A sigla
 * da tabela de tarifas é resolvida no servidor pelo CNPJ (`tarifas_gd_aneel.cnpj`); a sigla daqui é a reserva para
 * distribuidora sem tarifa carregada. Não conecta a banco nenhum.
 */
import { createReadStream, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const [entrada, saida] = process.argv.slice(2);
if (!entrada || !saida) {
  console.error("Uso: node scripts/aneel/gerar-distribuidora-municipio.mjs <csv-da-aneel> <json-de-saida>");
  process.exit(1);
}

/** Linha do CSV da ANEEL: campos entre aspas, separados por ";" (aspas internas dobradas). */
function campos(linha) {
  const out = [];
  let atual = "";
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === '"' && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else if (c === '"') aspas = false;
      else atual += c;
    } else if (c === '"') aspas = true;
    else if (c === ";") {
      out.push(atual);
      atual = "";
    } else atual += c;
  }
  out.push(atual);
  return out;
}

const leitor = createInterface({ input: createReadStream(entrada, "utf8"), crlfDelay: Infinity });
let indice = null;
let linhas = 0;
let dataConjunto = null;
const municipios = new Map(); // ibge -> { nome, uf, contagem: Map<cnpj, n> }
const agentes = new Map(); // cnpj -> sigla

for await (const linha of leitor) {
  if (!linha) continue;
  const f = campos(linha);
  if (!indice) {
    const col = (nome) => {
      const i = f.indexOf(nome);
      if (i < 0) throw new Error(`Coluna ausente no CSV: ${nome}`);
      return i;
    };
    indice = {
      data: col("DatGeracaoConjuntoDados"),
      cnpj: col("NumCNPJDistribuidora"),
      sigla: col("SigAgente"),
      ibge: col("CodMunicipioIbge"),
      municipio: col("NomMunicipio"),
      uf: col("SigUF"),
    };
    continue;
  }
  linhas++;
  dataConjunto ??= f[indice.data];
  const ibge = f[indice.ibge].trim();
  const cnpj = f[indice.cnpj].trim();
  if (!/^\d{7}$/.test(ibge) || !/^\d{14}$/.test(cnpj)) continue;
  if (!agentes.has(cnpj)) agentes.set(cnpj, f[indice.sigla].trim());
  let m = municipios.get(ibge);
  if (!m) {
    m = { nome: f[indice.municipio].trim(), uf: f[indice.uf].trim(), contagem: new Map() };
    municipios.set(ibge, m);
  }
  m.contagem.set(cnpj, (m.contagem.get(cnpj) ?? 0) + 1);
}

const resultado = {};
for (const ibge of [...municipios.keys()].sort()) {
  const m = municipios.get(ibge);
  const [cnpj] = [...m.contagem].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  resultado[ibge] = [m.nome, m.uf, cnpj];
}
const usados = new Set(Object.values(resultado).map((r) => r[2]));
const siglas = Object.fromEntries([...agentes].filter(([cnpj]) => usados.has(cnpj)).sort((a, b) => a[0].localeCompare(b[0])));

writeFileSync(
  saida,
  `${JSON.stringify({
    fonte: {
      conjunto: "relacao-de-empreendimentos-de-geracao-distribuida",
      arquivo: "empreendimento-geracao-distribuida.csv",
      dataDoConjunto: dataConjunto,
      linhasLidas: linhas,
    },
    siglas,
    municipios: resultado,
  })}\n`,
);
console.log(`${Object.keys(resultado).length} municípios, ${Object.keys(siglas).length} distribuidoras, ${linhas} linhas lidas.`);
