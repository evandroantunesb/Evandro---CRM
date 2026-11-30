/** Consumo da fatura, separado da tarifa base (TE + TUSD) do cálculo GD II. */
import { consumoComoPersistido, valorComoPersistido } from "@/lib/consumo-persistido";
import { comTributos } from "@/lib/projecao-financeira";
import { enquadramentoDoTipoCliente, resolverTarifa, tarifaOficialRsKwh, type ContextoEstimativa } from "@/lib/tarifa-gd";

export type ConsumoResolvido =
  | { origem: "informado"; kwh: number; tarifaEfetiva: null }
  /** `tarifaEfetiva` nula = estimado pela tarifa oficial com tributos (`TarifaPadraoConta`), não pela da conta. */
  | { origem: "estimado"; kwh: number; tarifaEfetiva: number | null }
  | { origem: "ausente"; kwh: null; tarifaEfetiva: null };

/**
 * Padrão para estimar o consumo só pelo valor da conta, sem a tarifa da conta (decisão do Evandro em 30/11/2026):
 * a tarifa oficial do negócio com os tributos da empresa, e a iluminação pública, que a conta também cobra.
 */
export type TarifaPadraoConta = { tarifaCheiaRsKwh: number; iluminacaoPublica: number };

/**
 * Tarifa oficial (TE + TUSD, sem tributos) da distribuidora do negócio na data, com ICMS e PIS/Cofins por dentro.
 * Sem tipo de cliente, vale a tarifa residencial (decisão de 30/11/2026). Nulo quando não há tarifa oficial que se
 * aplique (distribuidora fora da tabela, classe ainda sem regra, fora da vigência) ou sem os tributos da empresa.
 */
export function tarifaPadraoDaConta(
  contexto: ContextoEstimativa | null,
  tributos: { icms: number; pisCofins: number } | null,
  iluminacaoPublica: number,
): TarifaPadraoConta | null {
  if (!contexto || !tributos) return null;
  const enq = enquadramentoDoTipoCliente(contexto.tipoCliente?.trim() ? contexto.tipoCliente : "residencial");
  if (enq.situacao !== "ok") return null;
  const t = resolverTarifa(contexto.tarifas, contexto.distribuidoraInformada, enq.enquadramento, contexto.dataReferencia);
  if (t.situacao !== "ok" || t.tarifa.baseTributaria !== "sem_tributos") return null;
  const { icms, pisCofins } = tributos;
  if (!(icms >= 0 && pisCofins >= 0 && icms + pisCofins < 1)) return null;
  const tarifaCheiaRsKwh = comTributos(tarifaOficialRsKwh(t.tarifa), icms, pisCofins);
  if (!Number.isFinite(tarifaCheiaRsKwh) || tarifaCheiaRsKwh <= 0) return null;
  return { tarifaCheiaRsKwh, iluminacaoPublica: Number.isFinite(iluminacaoPublica) && iluminacaoPublica > 0 ? iluminacaoPublica : 0 };
}

/**
 * Arredonda primeiro as entradas como o banco (conta: 2 casas, tarifa efetiva: 4). Ordem: consumo informado; conta ÷
 * tarifa da conta; (conta − iluminação pública) ÷ tarifa oficial com tributos (`padrao`); senão, ausente.
 */
export function resolverConsumo(
  consumoInformado: number | null,
  valorConta: number | null,
  tarifaEfetiva: number | null,
  padrao: TarifaPadraoConta | null = null,
): ConsumoResolvido {
  if (consumoInformado != null && consumoInformado > 0) {
    const kwh = consumoComoPersistido(consumoInformado);
    if (Number.isFinite(kwh) && kwh > 0) return { origem: "informado", kwh, tarifaEfetiva: null };
  }
  if (valorConta != null && tarifaEfetiva != null) {
    const conta = valorComoPersistido(valorConta, 2);
    const tarifa = valorComoPersistido(tarifaEfetiva, 4);
    if (conta > 0 && tarifa > 0) {
      const kwh = consumoComoPersistido(conta / tarifa);
      if (Number.isFinite(kwh) && kwh > 0) return { origem: "estimado", kwh, tarifaEfetiva: tarifa };
    }
  }
  if (valorConta != null && tarifaEfetiva == null && padrao) {
    const energia = valorComoPersistido(valorConta, 2) - padrao.iluminacaoPublica;
    if (energia > 0) {
      const kwh = consumoComoPersistido(energia / padrao.tarifaCheiaRsKwh);
      if (Number.isFinite(kwh) && kwh > 0) return { origem: "estimado", kwh, tarifaEfetiva: null };
    }
  }
  return { origem: "ausente", kwh: null, tarifaEfetiva: null };
}
