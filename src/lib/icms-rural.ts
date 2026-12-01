/**
 * ICMS da conta do produtor rural por distribuidora (valores aprovados pelo Evandro em 01/12/2026, a partir da pesquisa
 * nas distribuidoras e na legislação estadual). Na ficha, "Aplicar ICMS de produtor rural" preenche o ICMS da conta do
 * negócio com a alíquota efetiva; o vendedor continua podendo mudar. Só vale para quem tem o benefício na distribuidora
 * (cadastro de produtor rural e pedido feito): por isso é um botão, nunca automático.
 *
 * Cemig, Energisa MT e Energisa MS ficam de fora (fontes conflitantes ou sem regra geral): o ICMS segue manual.
 * Chave: a sigla da tabela de tarifas (`tarifas_gd_aneel.distribuidora`), a mesma gravada em `qualif_distribuidora`.
 */

export type FaixaIcms = {
  /** Consumo mensal até onde vale a alíquota (kWh); nulo = sem limite. */
  ateKwh: number | null;
  /** Fração (0,12 = 12%). */
  aliquota: number;
};

export type RegraIcmsRural = {
  nome: string;
  /** Faixas em ordem crescente; a última sem limite. */
  faixas: FaixaIcms[];
  /** Resumo da regra, como aparece na ficha. */
  regra: string;
  /** O que o cliente precisa ter para o benefício valer. */
  exigencia: string;
};

export const REGRAS_ICMS_RURAL: Readonly<Record<string, RegraIcmsRural>> = {
  "COPEL-DIS": {
    nome: "Copel",
    faixas: [{ ateKwh: null, aliquota: 0 }],
    regra: "ICMS diferido (100%)",
    exigencia: "titular inscrito no CAD/PRO, energia usada na atividade agropecuária e pedido à Copel",
  },
  "CPFL-PAULISTA": {
    nome: "CPFL Paulista",
    faixas: [{ ateKwh: null, aliquota: 0 }],
    regra: "ICMS diferido (100%)",
    exigencia: "inscrição estadual de produtor rural ativa (Cadesp) no endereço da instalação e pedido à CPFL",
  },
  COELBA: {
    nome: "Coelba",
    faixas: [{ ateKwh: null, aliquota: 0 }],
    regra: "isento (art. 264, IV, do RICMS-BA)",
    exigencia: "medição só com carga da atividade rural e pedido de isenção à Neoenergia",
  },
  CELESC: {
    nome: "Celesc",
    faixas: [
      { ateKwh: 500, aliquota: 0.12 },
      { ateKwh: null, aliquota: 0.17 },
    ],
    regra: "12% até 500 kWh por mês e 17% no que passar (art. 26, III, do RICMS-SC)",
    exigencia: "produtor rural",
  },
  "EQUATORIAL GO": {
    nome: "Equatorial Goiás",
    faixas: [{ ateKwh: null, aliquota: 0.12 }],
    regra: "12% (Código Tributário de Goiás, art. 27, II)",
    exigencia: "cadastro ativo de produtor rural na Sefaz-GO",
  },
};

/** Regra da distribuidora do negócio; nula quando ela não tem regra cadastrada. */
export function regraIcmsRural(distribuidora: string | null | undefined): RegraIcmsRural | null {
  return (distribuidora && REGRAS_ICMS_RURAL[distribuidora.trim()]) || null;
}

/**
 * Alíquota efetiva (fração) para o consumo mensal: a média das faixas pelo consumo. Sem consumo, vale a primeira faixa.
 * Arredondada em 0,01 ponto percentual.
 */
export function icmsRuralEfetivo(regra: RegraIcmsRural, consumoKwh: number | null): number {
  if (consumoKwh == null || !(consumoKwh > 0)) return regra.faixas[0].aliquota;
  let restante = consumoKwh;
  let anterior = 0;
  let imposto = 0;
  for (const f of regra.faixas) {
    const tamanho = f.ateKwh == null ? restante : Math.min(restante, f.ateKwh - anterior);
    imposto += tamanho * f.aliquota;
    restante -= tamanho;
    if (f.ateKwh != null) anterior = f.ateKwh;
    if (restante <= 0) break;
  }
  return Math.round((imposto / consumoKwh) * 10000) / 10000;
}
