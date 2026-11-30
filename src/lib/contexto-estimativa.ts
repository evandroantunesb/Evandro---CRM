import { tarifaPadraoDaConta, type TarifaPadraoConta } from "@/lib/consumo-estimado";
import { hojeIso } from "@/lib/estimativa-financeira";
import type { Database } from "@/lib/supabase/database.types";
import { COLUNAS_TARIFA_GD, tarifaGdDaLinha, type ContextoEstimativa } from "@/lib/tarifa-gd";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Dados do negócio que entram no contexto regulatório (qualificação SDR). */
export type NegocioParaEstimativa = { tipoCliente: string | null; distribuidoraInformada: string | null };

/**
 * Contexto regulatório do cálculo: data de hoje em São Paulo, qualificação do negócio e as linhas oficiais de
 * `tarifas_gd_aneel` (tabela pequena e só de leitura). Falha de leitura = `null` (estimativa incompleta, nunca um valor
 * presumido). Funciona com o cliente do usuário (RLS) ou com o admin.
 */
export async function carregarContextoEstimativa(
  supabase: SupabaseClient<Database>,
  negocio: NegocioParaEstimativa,
  dataReferencia: string = hojeIso(),
): Promise<ContextoEstimativa | null> {
  const { data, error } = await supabase.from("tarifas_gd_aneel").select(COLUNAS_TARIFA_GD);
  if (error || !data) return null;
  return {
    dataReferencia,
    tipoCliente: negocio.tipoCliente,
    distribuidoraInformada: negocio.distribuidoraInformada,
    tarifas: data.map(tarifaGdDaLinha),
  };
}

/**
 * Padrão para estimar o consumo só pelo valor da conta (30/11/2026): tarifa oficial do negócio com os tributos
 * (`tarifaPadraoDaConta`): o ICMS do negócio quando informado, senão o da empresa, e o PIS/Cofins da empresa. Lê só quando
 * há conta sem kWh nem tarifa da conta; falha de leitura = sem padrão.
 */
export async function carregarTarifaPadraoConta(
  supabase: SupabaseClient<Database>,
  empresaId: string,
  negocio: NegocioParaEstimativa,
  iluminacaoPublica: number,
  icmsNegocio: number | null,
): Promise<TarifaPadraoConta | null> {
  const [contexto, { data: p, error }] = await Promise.all([
    carregarContextoEstimativa(supabase, negocio),
    supabase.from("parametros_calculadora").select("icms, pis_cofins").eq("empresa_id", empresaId).maybeSingle(),
  ]);
  if (error || p?.icms == null || p.pis_cofins == null) return null;
  return tarifaPadraoDaConta(contexto, { icms: icmsNegocio ?? Number(p.icms), pisCofins: Number(p.pis_cofins) }, iluminacaoPublica);
}

/** Há valor da conta, sem consumo em kWh nem tarifa da conta: só aí a estimativa precisa do padrão. */
export const precisaTarifaPadrao = (consumoKwh: number | null | undefined, valorConta: number | null | undefined, tarifaConta: number | null | undefined) =>
  !(consumoKwh != null && consumoKwh > 0) && valorConta != null && valorConta > 0 && tarifaConta == null;
