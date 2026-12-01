import "server-only";
import dados from "@/lib/dados/distribuidora-por-municipio.json";
import { normalizarNome } from "@/lib/tarifa-gd";

/**
 * Distribuidora de cada município (pedido do Evandro de 01/12/2026): a sugestão do novo negócio pelo CEP ou pela cidade.
 * Base gerada por `scripts/aneel/gerar-distribuidora-municipio.mjs` a partir da relação de micro e minigeração
 * distribuída da ANEEL: a distribuidora com mais sistemas ligados no município. Só sugestão: o vendedor troca.
 */
type Base = {
  siglas: Record<string, string>;
  /** Código IBGE → [nome do município, UF, CNPJ da distribuidora]. */
  municipios: Record<string, [string, string, string]>;
};
const base = dados as unknown as Base;

let porNome: Map<string, string> | null = null;
const chaveNome = (cidade: string, uf: string) => `${normalizarNome(cidade)}|${uf.trim().toUpperCase()}`;

/** Pelo código IBGE (o ViaCEP devolve) ou, sem ele, pelo nome da cidade e a UF. Nulo quando o município não está na base. */
export function distribuidoraDoMunicipio(local: { ibge?: string | null; cidade?: string | null; uf?: string | null }): { cnpj: string; sigla: string } | null {
  let registro = local.ibge ? base.municipios[local.ibge.trim()] : undefined;
  if (!registro && local.cidade?.trim() && local.uf?.trim()) {
    porNome ??= new Map(Object.entries(base.municipios).map(([ibge, [nome, uf]]) => [chaveNome(nome, uf), ibge]));
    const ibge = porNome.get(chaveNome(local.cidade, local.uf));
    registro = ibge ? base.municipios[ibge] : undefined;
  }
  if (!registro) return null;
  return { cnpj: registro[2], sigla: base.siglas[registro[2]] ?? "" };
}
