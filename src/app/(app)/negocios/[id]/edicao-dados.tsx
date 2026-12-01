import { EDITAR_VALOR_NEGOCIO, ESCOLHER_RESPONSAVEL_NEGOCIO, RESPONSAVEL_COMERCIAL, pode } from "@/lib/permissoes";
import { EdicaoNegocio } from "./edicao";
import type { Ficha } from "./dados-ficha";

/** Dados do negócio em dois cartões: Oportunidade (aba Negócio) e Conta de luz e local (aba Conta e sistema). */
export function EdicaoDados({ ficha, secao }: { ficha: Ficha; secao: "comercial" | "tecnico" }) {
  const { atual, negocio, config, ehEletroposto, parametros } = ficha;
  return (
    <EdicaoNegocio
      secao={secao}
      // Os campos usam defaultValue: desarquivar com novo responsável (ou arquivar) muda os dados por fora do
      // editor, e sem remontar ele mostraria o responsável antigo e o gravaria no próximo "Salvar".
      key={`${secao}:${negocio.responsavel_id ?? ""}:${negocio.arquivado_em ?? ""}`}
      empresaId={negocio.empresa_id}
      negocio={{
        id: negocio.id,
        titulo: negocio.titulo,
        origemId: negocio.origem_id,
        responsavelId: negocio.responsavel_id,
        valor: negocio.valor,
        descricao: negocio.descricao,
        tipoTelhado: negocio.tipo_telhado,
        enderecoInstalacao: negocio.endereco_instalacao,
        unidadeConsumidora: negocio.unidade_consumidora,
        padraoCliente: negocio.padrao_cliente,
        consumoMedioKwh: negocio.consumo_medio_kwh,
        consumoEstimadoKwh: negocio.consumo_estimado_kwh,
        tarifaEfetivaKwh: negocio.tarifa_efetiva_kwh,
        valorContaEnergia: negocio.valor_conta_energia,
        autoconsumoFracao: negocio.autoconsumo_percentual == null ? null : Number(negocio.autoconsumo_percentual),
        iluminacaoPublica: Number(negocio.iluminacao_publica_mensal),
        icms: negocio.icms == null ? null : Number(negocio.icms),
        icmsEmpresa: parametros?.icms == null ? null : Number(parametros.icms),
        tipoCliente: negocio.qualif_tipo_cliente,
        distribuidora: negocio.qualif_distribuidora,
        consumoMensalKwh: negocio.consumo_mensal_kwh?.map(Number) ?? null,
        fechamentoPrevistoEm: negocio.fechamento_previsto_em,
        fechamentoPrevisto: negocio.fechamento_previsto,
      }}
      origens={config.origens.filter((o) => o.ativa || o.id === negocio.origem_id)}
      responsaveis={pode(atual.papel, ESCOLHER_RESPONSAVEL_NEGOCIO) ? config.membros.filter((m) => m.ativo && pode(m.papel, RESPONSAVEL_COMERCIAL)) : []}
      podeEditarValor={pode(atual.papel, EDITAR_VALOR_NEGOCIO)}
      precoSugerido={ficha.precoSugeridoKit}
      eletroposto={ehEletroposto}
      // A fatura enviada no Novo negócio (ou aqui) já está nos arquivos: a mais recente, para não pedir de novo.
      faturaAnexada={ficha.anexos?.find((a) => a.categoria === "fatura_gerador")?.nome ?? null}
    />
  );
}
