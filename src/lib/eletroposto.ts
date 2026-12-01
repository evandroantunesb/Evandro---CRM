/**
 * Eletroposto (carregador veicular DC, duas saídas) vendido por POTÊNCIA (decisão do Evandro de 30/11/2026): sem
 * modelos nem marca de terceiros. A proposta traz de uma a três potências, cada uma com o seu preço à vista (o de
 * 80 kW vem sugerido), e o escopo é sempre chave na mão. Cada potência é uma alternativa: os preços nunca se somam.
 *
 * A simulação comercial é um cenário de referência, igual para todo cliente e proporcional à potência (7.000 kWh por
 * mês no carregador de 80 kW), sem desconto na energia; não é calculada pelo perfil do cliente e não é promessa de
 * resultado (a proposta diz isso). O Evandro revisa esses parâmetros depois.
 *
 * No banco (`negocios_eletroposto.modelos`/`precos`), cada opção é a potência em kW como texto ("80") com o preço. As
 * propostas anteriores guardam os modelos antigos (`basic`, `full`, `screen`), todos de 80 kW: são lidas como
 * carregador de 80 kW com o preço que congelaram.
 */

export const POTENCIA_PADRAO_KW = 80;
/** Preço sugerido para o carregador de 80 kW, chave na mão (o vendedor pode mudar). */
export const PRECO_SUGERIDO_80KW = 119900;
export const MAX_OPCOES_ELETROPOSTO = 3;
export const POTENCIA_MIN_KW = 1;
export const POTENCIA_MAX_KW = 999;
export const PRECO_MAX_ELETROPOSTO = 10_000_000;

/** O que o preço inclui (chave na mão). */
export const ESCOPO_ELETROPOSTO = [
  "Carregador instalado, com software de gestão e cobrança",
  "Projeto, ART e trâmites na concessionária",
  "Padrão de entrada de energia homologado",
  "Comissionamento, ativação e treinamento de operação",
  "Assistência técnica e peças de reposição",
] as const;

/** Modelos das propostas anteriores a 30/11/2026: todos eram o carregador de 80 kW. */
const MODELOS_ANTIGOS = ["basic", "full", "screen"] as const;

/** Premissas fixas do cenário de referência. */
export const PREMISSAS_ELETROPOSTO = {
  pontosRecarga: 2,
  /** Energia vendida por mês no carregador de 80 kW; as outras potências, na proporção. */
  kwhMesReferencia: 7000,
  potenciaReferenciaKw: 80,
  kwhPorRecarga: 50,
  /** Preço de venda ao motorista (R$/kWh). */
  vendaKwh: 1.8,
  /** Tarifa de referência da concessionária, com o uso da rede (R$/kWh). */
  tarifaKwh: 1.05,
  validadeDias: 7,
} as const;

export type OpcaoEletroposto = { potenciaKw: number; preco: number };

/** Margem por kWh vendido, depois da energia e do uso da rede (sem desconto na energia). */
export function margemPorKwh(): number {
  return PREMISSAS_ELETROPOSTO.vendaKwh - PREMISSAS_ELETROPOSTO.tarifaKwh;
}

/** Cenário mensal da potência: energia vendida, faturamento, custo de energia e rede, resultado e recargas. */
export function cenarioMensal(potenciaKw: number) {
  const p = PREMISSAS_ELETROPOSTO;
  const kwhMes = Math.round((p.kwhMesReferencia * potenciaKw) / p.potenciaReferenciaKw);
  const faturamento = kwhMes * p.vendaKwh;
  const resultado = kwhMes * margemPorKwh();
  return { kwhMes, faturamento, custo: faturamento - resultado, resultado, recargas: Math.round(kwhMes / p.kwhPorRecarga) };
}

/** Meses para a opção se pagar no cenário (arredondado para cima); nulo se o resultado não for positivo. */
export function paybackMeses(opcao: OpcaoEletroposto): number | null {
  const resultado = cenarioMensal(opcao.potenciaKw).resultado;
  if (!(resultado > 0)) return null;
  return Math.ceil(opcao.preco / resultado);
}

/** Chave da opção no banco: a potência em kW, como texto. */
export const chaveDaPotencia = (potenciaKw: number) => String(potenciaKw);

/** Potência válida: inteiro de 1 a 999 kW. */
export function potenciaValida(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= POTENCIA_MIN_KW && v <= POTENCIA_MAX_KW;
}

/**
 * Opções gravadas no registro, por potência crescente. Modelo antigo vira 80 kW com o preço que congelou; chave sem
 * preço positivo, ou desconhecida, é ignorada (a leitura nunca inventa preço).
 */
export function opcoesDoRegistro(modelos: readonly string[] | null | undefined, precos: unknown): OpcaoEletroposto[] {
  const tabela = precos && typeof precos === "object" ? (precos as Record<string, unknown>) : {};
  const opcoes: OpcaoEletroposto[] = [];
  for (const chave of modelos ?? []) {
    const preco = tabela[chave];
    if (typeof preco !== "number" || !(preco > 0)) continue;
    const potenciaKw = (MODELOS_ANTIGOS as readonly string[]).includes(chave) ? POTENCIA_PADRAO_KW : Number(chave);
    if (!potenciaValida(potenciaKw)) continue;
    opcoes.push({ potenciaKw, preco });
  }
  return opcoes.sort((a, b) => a.potenciaKw - b.potenciaKw || a.preco - b.preco);
}

/** Opções → colunas do registro (`modelos` com as potências, `precos` com o preço de cada). */
export function registroDasOpcoes(opcoes: readonly OpcaoEletroposto[]): { modelos: string[]; precos: Record<string, number> } {
  return { modelos: opcoes.map((o) => chaveDaPotencia(o.potenciaKw)), precos: Object.fromEntries(opcoes.map((o) => [chaveDaPotencia(o.potenciaKw), o.preco])) };
}

/** Com uma opção só, o negócio já tem valor; com várias, fica sem valor até o cliente escolher. */
export function valorDoNegocio(opcoes: readonly OpcaoEletroposto[]): number | null {
  return opcoes.length === 1 ? opcoes[0]!.preco : null;
}

/** "Carregador de 80 kW". */
export const rotuloOpcao = (o: Pick<OpcaoEletroposto, "potenciaKw">) => `Carregador de ${o.potenciaKw.toLocaleString("pt-BR")} kW`;

/** Celular brasileiro com DDD (11 dígitos, nono dígito 9). */
export function whatsappValido(valor: string): boolean {
  return /^\d{2}9\d{8}$/.test(valor.replace(/\D/g, ""));
}

/** Máscara do WhatsApp enquanto digita: (45) 99999-9999. */
export function mascararWhatsapp(valor: string): string {
  const n = valor.replace(/\D/g, "").slice(0, 11);
  if (!n) return "";
  if (n.length <= 2) return `(${n}`;
  return `(${n.slice(0, 2)}) ${n.slice(2, 7)}${n.length > 7 ? `-${n.slice(7)}` : ""}`;
}

/** Número exibido da proposta: EV- e o número do negócio (único por empresa). */
export function numeroPropostaEletroposto(numeroNegocio: number): string {
  return `EV-${String(numeroNegocio).padStart(4, "0")}`;
}
