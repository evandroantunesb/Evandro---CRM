/**
 * Proposta simples (M2 P0; esquema 6 em 24/11/2026): capa, "Sobre a empresa" (só com conteúdo institucional escrito
 * pela empresa), sistema e oferta com próximos passos, no layout aprovado pelo Evandro (artefato "Proposta comercial:
 * antes e depois"), SEM economia, payback, Fio B nem tipo de ligação. Puro (sem I/O, sem
 * "server-only").
 *
 * A emissão nunca altera os modelos publicados da empresa. Só LÊ deles o conteúdo que a empresa escreveu (condições,
 * inclusões, exclusões, garantias, etapas); texto padrão do renderizador nunca vira promessa ao cliente. Os dados
 * exibidos são congelados na emissão (`DadosEmissaoSimples`, gravado em `propostas_emissoes.dados`) e o PDF é gerado
 * uma única vez a partir deles.
 *
 * ORIGEM DOS NÚMEROS (nenhum vem do cálculo salvo em `calculos_solares`, que é legado e não comprovável):
 *  - potência (kWp) = soma dos módulos do kit emitido (`kit_componentes`: quantidade × potência_w / 1000);
 *  - geração (kWh/mês) = potência × `parametros_calculadora.produtividade_kwh_kwp_mes` da empresa (2 casas), e SÓ
 *    entra na proposta se o admin da empresa confirmou essa produtividade (`produtividade_confirmada_*`, migration
 *    20261022110000): sem confirmação válida (valor confirmado = valor atual) a proposta sai sem o número de geração;
 *  - consumo e preço = os do negócio (`negocios.consumo_medio_kwh`, `negocios.valor`).
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { nomeKitPersonalizado, potenciaKitPersonalizadoKwp, type ComponenteKit } from "@/lib/calculadora";
import {
  esquemaCondicoesEmitidas,
  MENSAGEM_NENHUMA_CONDICAO,
  montarCondicoesPagamento,
  type EntradaCondicoes,
  type RegrasCondicoes,
} from "@/lib/condicoes-pagamento-proposta";
import { linhasCondicoesEmitidas } from "@/lib/condicoes-pagamento-exibicao";
import { valorComoPersistido } from "@/lib/consumo-persistido";
import { TIPOS_COMPONENTE_KIT, TIPOS_SISTEMA, TIPO_SISTEMA_PADRAO, type TipoSistema } from "@/lib/tipos";
import { distribuirGeracaoMensal, mediaDosMeses } from "@/lib/geracao-mensal";
import { esquemaEconomiaEmitida, type EconomiaEmitida } from "./economia-emissao";
import { ANOS_FIO_B_PROPOSTA, fraseParcelaEconomia } from "./textos-economia";

/** A tela de emissão usa a mesma regra da economia (ver `economia-emissao.ts`). */
export { avisoDaEconomia } from "./economia-emissao";

/** Identificação do layout que gera o PDF; muda quando o conteúdo/estrutura do modelo simples mudar. */
export const RENDERIZADOR_SIMPLES = "simples-v9";

/** Rodapé aprovado (proposta COM a geração estimada). */
export const RODAPE_SIMPLES =
  "Esta proposta apresenta o sistema e sua geração estimada. Não inclui estimativa de economia ou prazo de retorno.";

/** Variante para a proposta SEM geração (produtividade não confirmada): não promete um número que não está nela. */
export const RODAPE_SIMPLES_SEM_GERACAO = "Esta proposta apresenta o sistema. Não inclui estimativa de geração, economia ou prazo de retorno.";

/** Rodapé aprovado da proposta COM economia (esquema 7, decisão do Evandro em 25/11/2026). */
export const RODAPE_COM_ECONOMIA = "Estimativas comerciais; a geração e a economia reais variam com clima, consumo e tarifas.";

export const rodapeDaProposta = (temGeracao: boolean, temEconomia = false) =>
  temEconomia ? RODAPE_COM_ECONOMIA : temGeracao ? RODAPE_SIMPLES : RODAPE_SIMPLES_SEM_GERACAO;

/** Limites da identificação da confirmação da produtividade (cabem na linha de premissa da página 2). */
export const LIMITES_CONFIRMACAO = { fonteMin: 10, fonteMax: 120, responsavelMin: 3, responsavelMax: 60 } as const;

/**
 * Limites que mantêm cada página A4 sem cortar nada: passou do limite, a emissão é recusada com a orientação, em vez
 * de truncar o texto que a empresa confirmou.
 */
export const LIMITES_SIMPLES = {
  incluso: 5,
  exclusos: 4,
  garantias: 3,
  etapas: 5,
  posVenda: 3,
  sobreTexto: 600,
  numeros: 4,
  numeroRotulo: 30,
  numeroValor: 20,
  projetos: 3,
  projetoTitulo: 40,
  projetoDescricao: 90,
  depoimentos: 2,
  depoimentoNome: 40,
  depoimentoTexto: 240,
  equipe: 2,
  equipeNome: 50,
  equipeRegistro: 50,
  equipeTexto: 90,
  textoItem: 70,
  etapaTitulo: 28,
  etapaPrazo: 20,
  etapaDescricao: 50,
  componentes: 8,
  descricaoComponente: 70,
  condicoes: 240,
  clienteNome: 60,
  clienteEndereco: 100,
} as const;

// ---------------------------------------------------------------------------
// Conteúdo confirmado pela empresa (lido do modelo padrão publicado, só leitura)
// ---------------------------------------------------------------------------

export type Etapa = { titulo: string; prazo: string | null; descricao: string | null };

export type ConteudoDoModelo = {
  /** Texto sugerido das condições de pagamento (bloco "Condições comerciais"). */
  condicoes: string;
  /** Inclusões escritas pela empresa ("Inclusões e exclusões" ou "O que está incluso"); nulo = sem conteúdo. */
  incluso: string[] | null;
  /** Exclusões escritas pela empresa; nulo = sem conteúdo. */
  exclusos: string[] | null;
  /** Garantias escritas pela empresa; nulo = sem conteúdo. */
  garantias: string[] | null;
  /** Etapas ("título | prazo | descrição") escritas pela empresa; nulo = sem conteúdo. */
  etapas: Etapa[] | null;
  /** Suporte e manutenção depois da instalação (bloco "Suporte e manutenção"); nulo = sem conteúdo. */
  posVenda: string[] | null;
  /** Página "Sobre a empresa" (blocos institucionais ativos e escritos); nulo = página omitida. */
  institucional: Institucional | null;
};

export type Institucional = {
  sobre: string | null;
  numeros: { rotulo: string; valor: string }[] | null;
  projetos: { titulo: string; descricao: string | null }[] | null;
  depoimentos: { nome: string; texto: string }[] | null;
  equipe: { nome: string; registro: string | null; texto: string | null }[] | null;
};

function listaEscrita(valor: unknown): string[] | null {
  if (!Array.isArray(valor)) return null;
  const itens = valor
    .filter((i): i is string => typeof i === "string")
    .map((i) => i.trim())
    .filter((i) => i.length > 0);
  return itens.length ? itens : null;
}

const itensDe = (config: unknown) => listaEscrita(config && typeof config === "object" ? (config as { itens?: unknown }).itens : null);

/** Só blocos ATIVOS e só texto presente na configuração; nada é completado com o padrão do renderizador. */
export function extrairConteudoDoModelo(blocos: { tipo: string; ativo: boolean; config: unknown }[] | null | undefined): ConteudoDoModelo {
  const ativo = (tipo: string) => (blocos ?? []).find((b) => b.tipo === tipo && b.ativo)?.config;
  const texto = (ativo("commercial_conditions") as { texto?: unknown } | null | undefined)?.texto;
  const escopo = ativo("scope_inclusions_exclusions") as { incluido?: unknown; excluido?: unknown } | null | undefined;
  const etapas = (itensDe(ativo("project_steps")) ?? [])
    .map((linha) => {
      const [titulo = "", prazo = "", descricao = ""] = linha.split("|").map((p) => p.trim());
      return { titulo, prazo: prazo || null, descricao: descricao || null };
    })
    .filter((e) => e.titulo);
  return {
    condicoes: typeof texto === "string" ? texto.trim() : "",
    incluso: listaEscrita(escopo?.incluido) ?? itensDe(ativo("included_services")),
    exclusos: listaEscrita(escopo?.excluido),
    garantias: itensDe(ativo("warranties")),
    etapas: etapas.length ? etapas : null,
    posVenda: itensDe(ativo("support_maintenance")),
    institucional: institucionalDoModelo(ativo),
  };
}

/** Linhas "a | b | c" de um bloco de lista, com as partes aparadas; linha sem a primeira parte é descartada. */
function linhasComPartes(config: unknown): string[][] {
  return (itensDe(config) ?? []).map((linha) => linha.split("|").map((p) => p.trim())).filter((partes) => partes[0]);
}

function ouNulo<T>(lista: T[]): T[] | null {
  return lista.length ? lista : null;
}

/** Conteúdo institucional dos blocos ATIVOS, só o que a empresa escreveu; tudo vazio = nulo (sem a página). */
function institucionalDoModelo(ativo: (tipo: string) => unknown): Institucional | null {
  const sobreBruto = (ativo("about_company") as { texto?: unknown } | null | undefined)?.texto;
  const sobre = typeof sobreBruto === "string" && sobreBruto.trim() ? sobreBruto.trim() : null;
  const numeros = ouNulo(
    linhasComPartes(ativo("company_numbers"))
      .filter((p) => p[1])
      .map(([rotulo, valor]) => ({ rotulo: rotulo!, valor: valor! })),
  );
  const projetos = ouNulo(linhasComPartes(ativo("portfolio")).map(([titulo, descricao]) => ({ titulo: titulo!, descricao: descricao || null })));
  const depoimentos = ouNulo(
    linhasComPartes(ativo("testimonials"))
      .filter((p) => p[1])
      .map(([nome, texto]) => ({ nome: nome!, texto: texto! })),
  );
  const equipe = ouNulo(
    linhasComPartes(ativo("team_and_certifications")).map(([nome, registro, texto]) => ({ nome: nome!, registro: registro || null, texto: texto || null })),
  );
  if (!sobre && !numeros && !projetos && !depoimentos && !equipe) return null;
  return { sobre, numeros, projetos, depoimentos, equipe };
}

/** Validade padrão da proposta quando o modelo não define uma (decisão do Evandro, 29/10/2026). */
export const VALIDADE_PADRAO_DIAS = 10;

/**
 * Dias de validade sugeridos na emissão: o "Validade (dias)" do bloco "Dados do documento" do modelo padrão,
 * entre 1 e 180; senão, 10. É só a sugestão do campo "Válida até": o vendedor pode trocar a data.
 */
export function validadePadraoDoModelo(blocos: { tipo: string; config: unknown }[] | null | undefined): number {
  const config = (blocos ?? []).find((b) => b.tipo === "proposal_identity")?.config as { validadeDias?: unknown } | null | undefined;
  const dias = Number(typeof config?.validadeDias === "string" ? config.validadeDias.trim() : config?.validadeDias);
  return Number.isInteger(dias) && dias >= 1 && dias <= 180 ? dias : VALIDADE_PADRAO_DIAS;
}

/** AAAA-MM-DD somado de `dias` (calendário, sem fuso). */
/** Validade sugerida na emissão: a da empresa (admin/gestor) quando válida; senão a do modelo padrão; senão 10 dias. */
export function validadePadraoDaEmpresa(
  diasDaEmpresa: number | null | undefined,
  blocos: { tipo: string; config: unknown }[] | null | undefined,
): number {
  return Number.isInteger(diasDaEmpresa) && diasDaEmpresa! >= 1 && diasDaEmpresa! <= 180 ? diasDaEmpresa! : validadePadraoDoModelo(blocos);
}

export function somarDias(dataIso: string, dias: number): string {
  const [a, m, d] = dataIso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Dados congelados da emissão
// ---------------------------------------------------------------------------

const textoCurto = z.string().trim().min(1).max(300);
const numeroPositivo = z.number().finite().positive();
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const listaDeItens = z.array(z.string().trim().min(1).max(300)).min(1).max(20).nullable();

const comum = {
  cliente: z.object({ nome: textoCurto, endereco: z.string().max(400).nullable() }),
  sistema: z.object({
    kitNome: textoCurto,
    /** Soma dos módulos do kit emitido. */
    potenciaKwp: numeroPositivo,
    consumoMedioKwh: numeroPositivo,
    /** Módulos do kit: quantidade total e potência (nula se houver módulos de potências diferentes). */
    modulos: z.object({ quantidade: z.number().int().positive(), potenciaW: numeroPositivo.nullable() }).nullable(),
    /**
     * Geração estimada: potência × produtividade da empresa. Nula = produtividade NÃO confirmada pelo admin na
     * emissão, e a proposta sai sem esse número.
     */
    geracao: z
      .object({
        kwhMes: numeroPositivo,
        produtividadeKwhKwpMes: numeroPositivo,
        /** Quando o admin da empresa confirmou essa produtividade (ISO), de onde veio o valor e quem o validou. */
        confirmadaEm: z.string().min(10),
        fonte: z.string().trim().min(LIMITES_CONFIRMACAO.fonteMin).max(LIMITES_CONFIRMACAO.fonteMax),
        responsavel: z.string().trim().min(LIMITES_CONFIRMACAO.responsavelMin).max(LIMITES_CONFIRMACAO.responsavelMax),
      })
      .nullable(),
    componentes: z
      .array(
        z.object({
          tipo: z.enum(TIPOS_COMPONENTE_KIT),
          descricao: z.string().trim().min(1).max(300),
          quantidade: z.number().int().positive(),
          potenciaW: z.number().finite().positive().nullable(),
        }),
      )
      .min(1),
  }),
  preco: z.object({ valor: numeroPositivo }),
  identidade: z.object({
    nomeExibicao: z.string().max(200),
    corPrimaria: z.string().max(7),
    corDestaque: z.string().max(7),
    whatsapp: z.string().max(40),
  }),
  emissao: z.object({ versao: z.number().int().positive(), emitidaEm: z.string().min(10) }),
  rodape: z.string(),
};

const comercialComum = {
  validadeAte: dataIso,
  /** Conteúdo confirmado pela empresa no modelo; nulo = bloco omitido na proposta. */
  incluso: listaDeItens,
  exclusos: listaDeItens,
  garantias: listaDeItens,
  etapas: z
    .array(z.object({ titulo: z.string().trim().min(1).max(100), prazo: z.string().max(100).nullable(), descricao: z.string().max(300).nullable() }))
    .min(1)
    .max(8)
    .nullable(),
};

/** Esquema 4 (até a PR 3 das condições de pagamento): condições em texto livre, uma opção por linha. Só leitura. */
const esquemaV4 = z.object({
  esquema: z.literal(4),
  ...comum,
  comercial: z.object({ ...comercialComum, condicoesPagamento: z.string().trim().min(1).max(LIMITES_SIMPLES.condicoes) }),
});

/** Esquema 5: condições escolhidas por modalidade e conferidas no servidor (ver `montarCondicoesPagamento`). Só leitura. */
const esquemaV5 = z.object({
  esquema: z.literal(5),
  ...comum,
  comercial: z.object({ ...comercialComum, condicoesPagamento: esquemaCondicoesEmitidas }),
});

const textoInst = z.string().trim().min(1).max(600);
const textoInstNulo = textoInst.nullable();

/** Esquema 6 (24/11/2026): o 5 com o pós-venda e o conteúdo institucional da empresa ("Sobre a empresa"). */
const esquemaV6 = z.object({
  esquema: z.literal(6),
  ...comum,
  comercial: z.object({ ...comercialComum, condicoesPagamento: esquemaCondicoesEmitidas, posVenda: listaDeItens }),
  institucional: z
    .object({
      sobre: textoInstNulo,
      numeros: z.array(z.object({ rotulo: textoInst, valor: textoInst })).min(1).max(8).nullable(),
      projetos: z.array(z.object({ titulo: textoInst, descricao: textoInstNulo })).min(1).max(8).nullable(),
      depoimentos: z.array(z.object({ nome: textoInst, texto: textoInst })).min(1).max(8).nullable(),
      equipe: z.array(z.object({ nome: textoInst, registro: textoInstNulo, texto: textoInstNulo })).min(1).max(8).nullable(),
    })
    .nullable(),
});

/**
 * Esquema 7 (25/11/2026, proposta completa PR 3): o 6 com a economia do cálculo v2 vigente (conta, economia, retorno e
 * os anos escolhidos no modelo). Nula = a proposta sai sem economia (modelo sem blocos ou cálculo não vigente).
 */
const esquemaV7 = esquemaV6.extend({ esquema: z.literal(7), economia: esquemaEconomiaEmitida.nullable() });

/** Geração e consumo mês a mês congelados na emissão (janeiro a dezembro; ver `src/lib/geracao-mensal.ts`). */
const esquemaMensalEmitido = z.object({
  geracaoKwh: z.array(z.number().int().nonnegative()).length(12),
  consumoKwh: z.array(z.number().nonnegative()).length(12),
  consumoOrigem: z.enum(["informado", "media"]),
});
export type MensalEmitido = z.infer<typeof esquemaMensalEmitido>;

/**
 * Esquema 8 (25/11/2026, proposta completa PR 4): o 7 com a geração e o consumo mês a mês. Nulo = sem o gráfico
 * (empresa sem curva de geração ou proposta sem geração).
 */
const esquemaV8 = esquemaV7.extend({ esquema: z.literal(8), mensal: esquemaMensalEmitido.nullable() });

/** Fio B congelado na emissão: o ano da emissão (destacado no gráfico) e a tabela mostrada ao cliente. */
const esquemaFioBEmitido = z.object({
  anoEmissao: z.number().int().min(2023).max(2100),
  anos: z.array(z.object({ ano: z.number().int(), percentual: z.number().min(0).max(1), premissa: z.boolean() })).min(1).max(12),
});
export type FioBEmitido = z.infer<typeof esquemaFioBEmitido>;

/**
 * Esquema 9 (26/11/2026, textos aprovados pelo Evandro): o 8 com "Como funciona a conta com energia solar" (Fio B) e a
 * frase da parcela do financiamento × economia, já prontos na emissão. Os dois só existem com economia; nulos = a
 * proposta sai sem eles (sem economia, ou sem financiamento no caso da frase).
 */
const esquemaV9 = esquemaV8.extend({
  esquema: z.literal(9),
  textosEconomia: z.object({ fioB: esquemaFioBEmitido, parcelaEconomia: z.string().min(1).max(400).nullable() }).nullable(),
});
type TextosEconomia = z.infer<typeof esquemaV9>["textosEconomia"];

/**
 * Esquema 10 (proposta rápida, 30/11/2026): o consumo é opcional e diz de onde veio. A proposta sai só com o valor da
 * conta (consumo estimado pela conta) ou sem consumo nenhum (sem cobertura nem gráfico mês a mês).
 */
const esquemaV10 = esquemaV9.extend({
  esquema: z.literal(10),
  sistema: esquemaV9.shape.sistema.extend({
    consumoMedioKwh: numeroPositivo.nullable(),
    consumoOrigem: z.enum(["informado", "estimado"]).nullable(),
  }),
});

/**
 * Esquema 11 (tipo de sistema, prévia aprovada em 30/11/2026): on-grid, híbrido, off-grid ou BESS. O off-grid sai sem a
 * economia na conta de luz (não há créditos na rede); híbrido e BESS mantêm a mesma conta, com o aviso da bateria.
 */
const esquemaV11 = esquemaV10.extend({
  esquema: z.literal(11),
  sistema: esquemaV10.shape.sistema.extend({ tipo: z.enum(TIPOS_SISTEMA) }),
});

/** Tipo de sistema da versão emitida; nulo antes do esquema 11 (as anteriores não diziam o tipo). */
export const tipoSistemaDaEmissao = (d: { esquema: number; sistema: object }): TipoSistema | null =>
  d.esquema >= 11 ? ((d.sistema as { tipo?: TipoSistema }).tipo ?? null) : null;

/** O off-grid nunca sai com economia na conta de luz. */
const tipoConfere = (d: { esquema: number; sistema: object; economia?: EconomiaEmitida | null }) =>
  tipoSistemaDaEmissao(d) !== "offgrid" || economiaDaEmissao(d) == null;

/** Consumo da versão emitida: até o esquema 9 sempre informado; no 10, informado, estimado pela conta ou nenhum. */
export type ConsumoEmitido = { kwh: number; origem: "informado" | "estimado" };
export function consumoDaEmissao(d: {
  esquema: number;
  sistema: { consumoMedioKwh: number | null; consumoOrigem?: "informado" | "estimado" | null };
}): ConsumoEmitido | null {
  if (d.sistema.consumoMedioKwh == null) return null;
  return { kwh: d.sistema.consumoMedioKwh, origem: d.esquema >= 10 ? (d.sistema.consumoOrigem ?? "informado") : "informado" };
}

/** No esquema 10, consumo e origem andam juntos, e o gráfico mês a mês só existe com consumo. */
function consumoConfere(d: {
  esquema: number;
  mensal?: MensalEmitido | null;
  sistema: { consumoMedioKwh: number | null; consumoOrigem?: string | null };
}): boolean {
  if (d.esquema < 10) return true;
  if ((d.sistema.consumoMedioKwh == null) !== (d.sistema.consumoOrigem == null)) return false;
  return d.sistema.consumoMedioKwh != null || !d.mensal;
}

/** Economia da versão emitida (só os esquemas 7 em diante podem tê-la). */
export const economiaDaEmissao = (d: { esquema: number; economia?: EconomiaEmitida | null }): EconomiaEmitida | null =>
  d.esquema >= 7 ? (d.economia ?? null) : null;

/** Geração e consumo mês a mês da versão emitida (só os esquemas 8 em diante podem tê-los). */
export const mensalDaEmissao = (d: { esquema: number; mensal?: MensalEmitido | null }): MensalEmitido | null =>
  d.esquema >= 8 ? (d.mensal ?? null) : null;

type ComTextos = { esquema: number; textosEconomia?: TextosEconomia };

/** Fio B da versão emitida (só o esquema 9 em diante). */
export const fioBDaEmissao = (d: ComTextos): FioBEmitido | null => (d.esquema >= 9 ? (d.textosEconomia?.fioB ?? null) : null);

/** Frase da parcela × economia da versão emitida (só o esquema 9 em diante). */
export const parcelaEconomiaDaEmissao = (d: ComTextos): string | null => (d.esquema >= 9 ? (d.textosEconomia?.parcelaEconomia ?? null) : null);

/** Versões com o pós-venda e o conteúdo institucional da empresa (esquema 6 em diante). */
export const temConteudoV6 = <D extends { esquema: number }>(d: D): d is Extract<D, { esquema: 6 | 7 | 8 | 9 | 10 | 11 }> => d.esquema >= 6;

/** Os textos do esquema 9 acompanham a economia: sem ela, nenhum dos dois. */
const textosConferem = (d: ComTextos & { economia?: EconomiaEmitida | null }) =>
  d.esquema < 9 || (economiaDaEmissao(d) != null) === (d.textosEconomia != null);

/** O gráfico mês a mês só existe com geração, e reparte exatamente o total do ano. */
function mensalConfere(d: { esquema: number; mensal?: MensalEmitido | null; sistema: { geracao: { kwhMes: number } | null } }): boolean {
  const mensal = mensalDaEmissao(d);
  if (!mensal) return true;
  if (!d.sistema.geracao) return false;
  return mensal.geracaoKwh.reduce((a, b) => a + b, 0) === Math.round(d.sistema.geracao.kwhMes * 12);
}

export const esquemaDadosEmissaoSimples = z
  .discriminatedUnion("esquema", [esquemaV4, esquemaV5, esquemaV6, esquemaV7, esquemaV8, esquemaV9, esquemaV10, esquemaV11])
  // O rodapé acompanha o que a proposta promete: com economia, o aviso das estimativas; sem ela, o da geração.
  .refine((d) => d.rodape === rodapeDaProposta(d.sistema.geracao != null, economiaDaEmissao(d) != null), {
    path: ["rodape"],
    message: "Rodapé não confere com a proposta.",
  })
  .refine(mensalConfere, { path: ["mensal"], message: "Geração mês a mês não confere com a geração da proposta." })
  .refine(textosConferem, { path: ["textosEconomia"], message: "Os textos da economia acompanham a economia." })
  .refine(consumoConfere, { path: ["sistema", "consumoOrigem"], message: "Consumo e origem do consumo não conferem." })
  .refine(tipoConfere, { path: ["economia"], message: "O sistema off-grid sai sem economia." });

/** Qualquer versão já emitida (leitura). */
export type DadosEmissaoSimples = z.infer<typeof esquemaDadosEmissaoSimples>;
/** O que uma emissão nova grava. */
export type DadosEmissaoAtual = z.infer<typeof esquemaV11>;

/** JSON canônico (chaves ordenadas): o mesmo conteúdo gera sempre os mesmos bytes, não importa a ordem do jsonb. */
export function jsonCanonico(valor: unknown): string {
  const ordenar = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(ordenar);
    if (v && typeof v === "object") {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>)
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([k, x]) => [k, ordenar(x)]),
      );
    }
    return v;
  };
  return JSON.stringify(ordenar(valor));
}

export function sha256Hex(entrada: string | Uint8Array): string {
  return createHash("sha256").update(entrada).digest("hex");
}

export function hashDosDados(dados: unknown): string {
  // Passa por JSON para igualar o que o jsonb devolve (sem undefined, números normalizados).
  return sha256Hex(jsonCanonico(JSON.parse(JSON.stringify(dados))));
}

/** Lê `dados` do banco: confere o formato E o hash gravado. Qualquer divergência = indisponível (nunca exibe). */
export function lerDadosDaEmissao(dados: unknown, hashGravado: string): { ok: true; dados: DadosEmissaoSimples } | { ok: false } {
  const analisado = esquemaDadosEmissaoSimples.safeParse(dados);
  if (!analisado.success) return { ok: false };
  if (hashDosDados(dados) !== hashGravado) return { ok: false };
  return { ok: true, dados: analisado.data };
}

// ---------------------------------------------------------------------------
// Produtividade confirmada
// ---------------------------------------------------------------------------

export type ParametrosProdutividade = {
  produtividade_kwh_kwp_mes: number;
  produtividade_confirmada_valor: number | null;
  produtividade_confirmada_em: string | null;
  produtividade_confirmada_fonte: string | null;
  produtividade_confirmada_responsavel: string | null;
};

export type ProdutividadeConfirmada = { valor: number; em: string; fonte: string; responsavel: string };

/**
 * Condição para a geração valer numa proposta emitida: o admin da empresa confirmou o valor ATUAL da produtividade,
 * dizendo de onde ele vem (fonte) e quem o validou (responsável). Valor confirmado diferente do atual, ou sem fonte
 * ou responsável, = não validada.
 */
export function produtividadeConfirmada(p: ParametrosProdutividade | null | undefined): ProdutividadeConfirmada | null {
  if (!p || p.produtividade_confirmada_valor == null || !p.produtividade_confirmada_em) return null;
  const fonte = p.produtividade_confirmada_fonte?.trim() ?? "";
  const responsavel = p.produtividade_confirmada_responsavel?.trim() ?? "";
  if (fonte.length < LIMITES_CONFIRMACAO.fonteMin || responsavel.length < LIMITES_CONFIRMACAO.responsavelMin) return null;
  if (valorComoPersistido(p.produtividade_confirmada_valor, 2) !== valorComoPersistido(p.produtividade_kwh_kwp_mes, 2)) return null;
  return { valor: p.produtividade_kwh_kwp_mes, em: p.produtividade_confirmada_em, fonte, responsavel };
}

// ---------------------------------------------------------------------------
// Requisitos para emitir
// ---------------------------------------------------------------------------

export type EntradaEmissaoSimples = {
  contatoNome: string | null;
  contatoEndereco: string | null;
  /** Valor do negócio (preço da proposta). */
  valorNegocio: number | null;
  /** Consumo do NEGÓCIO (nunca do cálculo salvo). */
  consumoMedioKwhNegocio: number | null;
  /** Consumo estimado pelo valor da conta (negócio sem consumo informado); nulo = sem estimativa. */
  consumoEstimadoKwhNegocio?: number | null;
  /** Itens ATUAIS do kit do negócio (`kit_componentes`), na ordem. */
  componentes: { tipo: string; descricao: string; quantidade: number; potencia_w: number | null }[];
  /** Produtividade confirmada pelo admin (ver `produtividadeConfirmada`); nulo = geração fora da proposta. */
  produtividadeConfirmada: ProdutividadeConfirmada | null;
  /** Informada pelo vendedor (AAAA-MM-DD); sem padrão. */
  validadeAte: string | null;
  /** O que o vendedor escolheu (nulo = não veio) e o que a empresa permite a quem emite, lido no servidor. */
  condicoes: { entrada: EntradaCondicoes | null; regras: RegrasCondicoes };
  conteudo: Pick<ConteudoDoModelo, "incluso" | "exclusos" | "garantias" | "etapas" | "posVenda" | "institucional">;
  identidade: { nomeExibicao: string; corPrimaria: string; corDestaque: string; whatsapp: string };
  versao: number;
  emitidaEm: string;
  /** AAAA-MM-DD de hoje em São Paulo. */
  hoje: string;
  /** Economia do cálculo v2 vigente (`situacaoDaEconomia`); nulo = a proposta sai sem economia. */
  economia?: EconomiaEmitida | null;
  /** `negocios.tipo_sistema` (30/11/2026); ausente = on-grid. No off-grid a economia não vai para a proposta. */
  tipoSistema?: TipoSistema;
  /** Curva de geração da empresa (12 valores > 0); nula = a proposta sai sem o gráfico mês a mês. */
  curvaGeracao?: number[] | null;
  /** Consumo dos 12 meses do NEGÓCIO; nulo = o gráfico usa o consumo médio. */
  consumoMensalKwhNegocio?: number[] | null;
};

export const MENSAGEM_VALIDADE_OBRIGATORIA = "Informe até quando a proposta é válida.";
export const MENSAGEM_VALIDADE_PASSADA = "A validade não pode ser anterior a hoje.";

/** Esquema 4: uma opção de pagamento por linha do texto das condições; texto de uma linha só vira parágrafo na proposta. */
export const opcoesDePagamento = (texto: string | null | undefined): string[] =>
  (texto ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•*-]+/, "").trim())
    .filter(Boolean);

/** Data AAAA-MM-DD existente no calendário. */
export function dataIsoValida(texto: string | null | undefined): texto is string {
  if (!texto || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [a, m, d] = texto.split("-").map(Number) as [number, number, number];
  const data = new Date(Date.UTC(a, m - 1, d));
  return data.getUTCFullYear() === a && data.getUTCMonth() === m - 1 && data.getUTCDate() === d;
}

type SistemaDoKit = {
  potenciaKwp: number;
  modulos: { quantidade: number; potenciaW: number | null };
  geracao: { kwhMes: number; produtividadeKwhKwpMes: number; confirmadaEm: string; fonte: string; responsavel: string } | null;
};

/** Potência (kWp), módulos e geração (kWh/mês) como a proposta os mostra. `geracao` nulo = não confirmada. */
export function sistemaDoKit(componentes: EntradaEmissaoSimples["componentes"], confirmada: EntradaEmissaoSimples["produtividadeConfirmada"]): SistemaDoKit | null {
  const potenciaKwp = potenciaKitPersonalizadoKwp(componentes.map((c) => ({ tipo: c.tipo, potenciaW: c.potencia_w, quantidade: c.quantidade })));
  if (!(potenciaKwp > 0)) return null;
  const modulos = componentes.filter((c) => c.tipo === "modulo" && c.potencia_w);
  const potencias = new Set(modulos.map((m) => m.potencia_w));
  const produtividade = confirmada?.valor;
  const geracao =
    confirmada && typeof produtividade === "number" && Number.isFinite(produtividade) && produtividade > 0
      ? { kwhMes: valorComoPersistido(potenciaKwp * produtividade, 2), produtividadeKwhKwpMes: produtividade, confirmadaEm: confirmada.em, fonte: confirmada.fonte, responsavel: confirmada.responsavel }
      : null;
  return {
    potenciaKwp,
    modulos: { quantidade: modulos.reduce((s, m) => s + m.quantidade, 0), potenciaW: potencias.size === 1 ? (modulos[0]!.potencia_w as number) : null },
    geracao,
  };
}

export type ResultadoMontagem = { ok: true; dados: DadosEmissaoAtual } | { ok: false; pendencias: string[] };

/** Confere os requisitos e monta os dados congelados. Nunca completa dado ausente com padrão ou zero. */
export function montarDadosEmissaoSimples(e: EntradaEmissaoSimples): ResultadoMontagem {
  const pendencias: string[] = [];
  const L = LIMITES_SIMPLES;
  if (!e.contatoNome?.trim()) pendencias.push("O negócio precisa ter um contato com nome.");
  if (e.componentes.length === 0) pendencias.push("O kit do negócio não tem itens.");
  const sistema = sistemaDoKit(e.componentes, e.produtividadeConfirmada);
  if (e.componentes.length > 0 && !sistema) pendencias.push("O kit precisa de módulos com potência informada para calcular a potência.");
  if (e.componentes.length > L.componentes) pendencias.push(`O kit tem mais de ${L.componentes} itens: a proposta simples comporta até ${L.componentes}. Agrupe itens do kit.`);
  if (e.componentes.some((c) => c.descricao.trim().length > L.descricaoComponente)) {
    pendencias.push(`Há item do kit com descrição acima de ${L.descricaoComponente} caracteres. Encurte a descrição no kit.`);
  }
  if ((e.contatoNome?.trim().length ?? 0) > L.clienteNome) pendencias.push(`O nome do contato passa de ${L.clienteNome} caracteres.`);
  if ((e.contatoEndereco?.trim().length ?? 0) > L.clienteEndereco) pendencias.push(`O endereço do contato passa de ${L.clienteEndereco} caracteres.`);
  for (const [nome, itens, max] of [
    ["Incluso", e.conteudo.incluso, L.incluso],
    ["Não incluso", e.conteudo.exclusos, L.exclusos],
    ["Garantias", e.conteudo.garantias, L.garantias],
    ["Suporte e manutenção", e.conteudo.posVenda, L.posVenda],
  ] as const) {
    if (!itens) continue;
    if (itens.length > max) pendencias.push(`O modelo da empresa tem ${itens.length} itens em "${nome}": a proposta simples comporta até ${max}. Reduza no modelo.`);
    if (itens.some((i) => i.length > L.textoItem)) pendencias.push(`Há item de "${nome}" com mais de ${L.textoItem} caracteres. Encurte no modelo.`);
  }
  if (e.conteudo.etapas) {
    if (e.conteudo.etapas.length > L.etapas) pendencias.push(`O modelo da empresa tem ${e.conteudo.etapas.length} etapas: a proposta simples comporta até ${L.etapas}.`);
    if (e.conteudo.etapas.some((s) => s.titulo.length > L.etapaTitulo || (s.prazo?.length ?? 0) > L.etapaPrazo || (s.descricao?.length ?? 0) > L.etapaDescricao)) {
      pendencias.push(`Há etapa com texto acima do limite (título ${L.etapaTitulo}, prazo ${L.etapaPrazo}, descrição ${L.etapaDescricao} caracteres). Encurte no modelo.`);
    }
  }
  pendencias.push(...pendenciasInstitucional(e.conteudo.institucional));
  const temPreco = typeof e.valorNegocio === "number" && e.valorNegocio > 0;
  if (!temPreco) pendencias.push("Informe o valor do negócio (preço da proposta).");
  // As condições dependem do preço (desconto, parcelas): sem preço, só a pendência dele.
  const condicoes = !temPreco
    ? null
    : e.condicoes.entrada
      ? montarCondicoesPagamento(e.condicoes.entrada, e.condicoes.regras, e.valorNegocio!, e.hoje)
      : ({ ok: false, pendencias: [MENSAGEM_NENHUMA_CONDICAO] } as const);
  if (condicoes && !condicoes.ok) pendencias.push(...condicoes.pendencias);
  if (!e.validadeAte) pendencias.push(MENSAGEM_VALIDADE_OBRIGATORIA);
  else if (!dataIsoValida(e.validadeAte)) pendencias.push("Validade inválida.");
  else if (e.validadeAte < e.hoje) pendencias.push(MENSAGEM_VALIDADE_PASSADA);
  if (pendencias.length || !sistema || !condicoes?.ok) return { ok: false, pendencias };

  const componentes = e.componentes.map((c) => ({
    tipo: c.tipo,
    descricao: c.descricao,
    quantidade: c.quantidade,
    potenciaW: c.potencia_w != null && c.potencia_w > 0 ? c.potencia_w : null,
  }));
  const consumo = consumoDaProposta(e);
  // Gráfico mês a mês: só com geração (produtividade confirmada), curva da empresa e algum consumo: o dos 12 meses
  // ou a média.
  const geracaoMensal = sistema.geracao && e.curvaGeracao && consumo ? distribuirGeracaoMensal(sistema.geracao.kwhMes, e.curvaGeracao) : null;
  const mensal =
    geracaoMensal && consumo
      ? e.consumoMensalKwhNegocio
        ? { geracaoKwh: geracaoMensal, consumoKwh: [...e.consumoMensalKwhNegocio], consumoOrigem: "informado" as const }
        : { geracaoKwh: geracaoMensal, consumoKwh: Array<number>(12).fill(consumo.kwh), consumoOrigem: "media" as const }
      : null;
  const tipoSistema = e.tipoSistema ?? TIPO_SISTEMA_PADRAO;
  // Off-grid: sem créditos na rede, a proposta sai sem a economia na conta de luz (30/11/2026).
  const economia = tipoSistema === "offgrid" ? null : (e.economia ?? null);
  const candidato = {
    esquema: 11 as const,
    cliente: { nome: e.contatoNome!.trim(), endereco: e.contatoEndereco?.trim() || null },
    sistema: {
      kitNome: nomeKitPersonalizado(
        e.componentes.map((c): ComponenteKit => ({ tipo: c.tipo as ComponenteKit["tipo"], descricao: c.descricao, potenciaW: c.potencia_w, quantidade: c.quantidade })),
      ),
      potenciaKwp: sistema.potenciaKwp,
      consumoMedioKwh: consumo?.kwh ?? null,
      consumoOrigem: consumo?.origem ?? null,
      modulos: sistema.modulos.quantidade > 0 ? sistema.modulos : null,
      geracao: sistema.geracao,
      componentes,
      tipo: tipoSistema,
    },
    preco: { valor: e.valorNegocio! },
    comercial: {
      validadeAte: e.validadeAte!,
      condicoesPagamento: condicoes.condicoes,
      incluso: e.conteudo.incluso,
      exclusos: e.conteudo.exclusos,
      garantias: e.conteudo.garantias,
      etapas: e.conteudo.etapas,
      posVenda: e.conteudo.posVenda,
    },
    institucional: e.conteudo.institucional,
    identidade: e.identidade,
    emissao: { versao: e.versao, emitidaEm: e.emitidaEm },
    economia,
    mensal,
    // Textos do esquema 9, só com economia: o ano da emissão destaca o Fio B do ano; a frase usa a menor parcela.
    textosEconomia: economia
      ? {
          fioB: { anoEmissao: Number(e.emitidaEm.slice(0, 4)), anos: ANOS_FIO_B_PROPOSTA.map((a) => ({ ...a })) },
          parcelaEconomia: fraseParcelaEconomia(condicoes.condicoes, economia.economiaMensal),
        }
      : null,
    rodape: rodapeDaProposta(sistema.geracao != null, economia != null),
  };
  const analisado = esquemaV11.safeParse(candidato);
  if (
    !analisado.success ||
    analisado.data.rodape !== rodapeDaProposta(analisado.data.sistema.geracao != null, analisado.data.economia != null) ||
    !mensalConfere(analisado.data) ||
    !textosConferem(analisado.data) ||
    !consumoConfere(analisado.data) ||
    !tipoConfere(analisado.data)
  )
    return { ok: false, pendencias: ["Os dados do negócio não passaram na conferência da proposta. Revise o kit e o cliente."] };
  return { ok: true, dados: analisado.data };
}

/**
 * Consumo que vai na proposta (30/11/2026: não é obrigatório): o médio informado; senão a média dos 12 meses; senão
 * o estimado pelo valor da conta; senão nenhum.
 */
function consumoDaProposta(e: EntradaEmissaoSimples): ConsumoEmitido | null {
  const positivo = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
  if (positivo(e.consumoMedioKwhNegocio)) return { kwh: e.consumoMedioKwhNegocio, origem: "informado" };
  const meses = e.consumoMensalKwhNegocio;
  if (meses?.length === 12 && positivo(mediaDosMeses(meses))) return { kwh: mediaDosMeses(meses), origem: "informado" };
  if (positivo(e.consumoEstimadoKwhNegocio)) return { kwh: Math.round(e.consumoEstimadoKwhNegocio * 100) / 100, origem: "estimado" };
  return null;
}

/** Limites da página "Sobre a empresa": acima deles a emissão é recusada com a orientação (nada é cortado). */
function pendenciasInstitucional(inst: Institucional | null): string[] {
  if (!inst) return [];
  const L = LIMITES_SIMPLES;
  const p: string[] = [];
  const n = (t: string | null) => t?.length ?? 0;
  const conferir = (bloco: string, quantidade: number, max: number, regra: string, longo: boolean) => {
    if (quantidade > max) p.push(`O modelo da empresa tem ${quantidade} itens em "${bloco}": a proposta comporta até ${max}. Reduza no modelo.`);
    if (longo) p.push(`Há item de "${bloco}" com texto acima do limite (${regra}). Encurte no modelo.`);
  };
  if (n(inst.sobre) > L.sobreTexto) p.push(`O texto de "Quem somos" passa de ${L.sobreTexto} caracteres. Encurte no modelo.`);
  if (inst.numeros) {
    const longo = inst.numeros.some((x) => n(x.rotulo) > L.numeroRotulo || n(x.valor) > L.numeroValor);
    conferir("Nossos números", inst.numeros.length, L.numeros, `rótulo ${L.numeroRotulo}, valor ${L.numeroValor} caracteres`, longo);
  }
  if (inst.projetos) {
    const longo = inst.projetos.some((x) => n(x.titulo) > L.projetoTitulo || n(x.descricao) > L.projetoDescricao);
    conferir("Nossos projetos", inst.projetos.length, L.projetos, `título ${L.projetoTitulo}, descrição ${L.projetoDescricao} caracteres`, longo);
  }
  if (inst.depoimentos) {
    const longo = inst.depoimentos.some((x) => n(x.nome) > L.depoimentoNome || n(x.texto) > L.depoimentoTexto);
    conferir("Depoimentos", inst.depoimentos.length, L.depoimentos, `nome ${L.depoimentoNome}, depoimento ${L.depoimentoTexto} caracteres`, longo);
  }
  if (inst.equipe) {
    const longo = inst.equipe.some((x) => n(x.nome) > L.equipeNome || n(x.registro) > L.equipeRegistro || n(x.texto) > L.equipeTexto);
    conferir("Equipe e qualificações", inst.equipe.length, L.equipe, `nome ${L.equipeNome}, registro ${L.equipeRegistro}, texto ${L.equipeTexto} caracteres`, longo);
  }
  return p;
}

/** Quanto do consumo a geração estimada cobre (%, inteiro); nulo sem geração confirmada ou sem consumo. */
export function coberturaDoConsumo(dados: DadosEmissaoSimples): number | null {
  const consumo = consumoDaEmissao(dados);
  return dados.sistema.geracao && consumo ? Math.round((dados.sistema.geracao.kwhMes / consumo.kwh) * 100) : null;
}

/**
 * Link do WhatsApp da empresa com a mensagem pronta, para o QR code do fechamento (decisão do Evandro em 24/11/2026):
 * o link da proposta on-line só existe depois da gravação (o token é sorteado no banco), então o QR leva ao consultor.
 * Número brasileiro sem o 55 ganha o código do país; número que não parece celular ou fixo com DDD (ex.: 0800) = sem QR.
 */
export function linkWhatsappDaProposta(dados: DadosEmissaoSimples): string | null {
  const digitos = dados.identidade.whatsapp.replace(/\D/g, "");
  const numero = digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos;
  if (!/^55[1-9]\d{9,10}$/.test(numero)) return null;
  const mensagem = `Olá! Quero falar sobre a proposta nº ${dados.emissao.versao} de ${dados.cliente.nome}.`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}

// ---------------------------------------------------------------------------
// Textos
// ---------------------------------------------------------------------------

/** Data de um instante (ISO com fuso) no calendário de São Paulo: 21h30 de 20/10 em Brasília é 21/10 em UTC. */
export function dataBrSaoPaulo(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export function dataBr(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

const brNumero = (n: number) => n.toLocaleString("pt-BR");

/** Premissa da geração, com a origem dos números (potência do kit × produtividade confirmada da empresa). */
export function textoPremissaGeracao(dados: DadosEmissaoSimples): string {
  const s = dados.sistema;
  if (!s.geracao) return "";
  return (
    `Geração estimada = potência do kit (${brNumero(s.potenciaKwp)} kWp, soma dos módulos listados) × produtividade média de ` +
    `${brNumero(s.geracao.produtividadeKwhKwpMes)} kWh por kWp ao mês, valor confirmado pela empresa em ${dataBrSaoPaulo(s.geracao.confirmadaEm)} (fonte: ${s.geracao.fonte}; responsável pela validação: ${s.geracao.responsavel}). ` +
    "Estimativa comercial, sem simulação de engenharia; a geração real varia com local, sombreamento, orientação e clima."
  );
}

/**
 * Valor mostrado como investimento (decisão do Evandro de 30/11/2026): o à vista da proposta, já com o desconto,
 * quando a empresa ofereceu à vista; senão, o preço. Esquema 4 (texto livre) não tem à vista estruturado.
 */
export function valorAVistaDaEmissao(dados: DadosEmissaoSimples): { valor: number; aVista: boolean } {
  const aVista = dados.esquema !== 4 ? dados.comercial.condicoesPagamento.aVista : null;
  return aVista ? { valor: aVista.valor, aVista: true } : { valor: dados.preco.valor, aVista: false };
}

/** As condições de pagamento da versão emitida, uma opção por linha (texto livre no esquema 4, por modalidade no 5). */
export function linhasCondicoesPagamento(dados: DadosEmissaoSimples): string[] {
  return dados.esquema === 4 ? opcoesDePagamento(dados.comercial.condicoesPagamento) : linhasCondicoesEmitidas(dados.comercial.condicoesPagamento);
}

/** Texto das condições comerciais na página web da proposta emitida. */
export function textoCondicoesComerciais(dados: DadosEmissaoSimples): string {
  const partes = [`Proposta válida até ${dataBr(dados.comercial.validadeAte)}.`];
  const linhas = linhasCondicoesPagamento(dados);
  if (linhas.length) partes.push(`Condições de pagamento: ${linhas.join("\n")}`);
  return partes.join("\n\n");
}
