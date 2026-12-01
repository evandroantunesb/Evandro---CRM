import { Cartao } from "@/components/ui";
import { env } from "@/lib/env";
import { hojeEmSaoPaulo } from "@/lib/formatacao";
import type { ComponentProps } from "react";
import { carregarUltimoAviso } from "@/lib/avisos-pagamento";
import { pastaComprovante } from "@/lib/avisos-pagamento-regras";
import { criarClienteServidor } from "@/lib/supabase/server";
import { CONFIRMAR_PAGAMENTO, CORRIGIR_VALOR_GANHO, INFORMAR_PAGAMENTO, PAGAMENTO_SOLO, PROPOSTA_E_CONTRATO, pode } from "@/lib/permissoes";
import { type StatusContrato, type StatusPagamentoContrato } from "@/lib/tipos";
import { Contrato } from "./contrato";
import { DadosCliente } from "./dados-cliente";
import { mensagemPendenciasContrato } from "@/lib/dados-cliente-contrato";
import { mensagemPendenciasDocumentos, pendenciasDocumentosContrato, recusasAtivas } from "@/lib/documentos-cliente";
import { DocumentosCliente } from "./documentos-cliente";
import { Pagamento } from "./pagamento";
import { Procuracao } from "./procuracao";
import { PagamentoSolo } from "./pagamento-solo";
import type { Ficha } from "./dados-ficha";

/**
 * Aba Contrato (solar; prévia aprovada em 01/12/2026): dados do cliente, documentos, contrato, procuração e pagamento,
 * com as âncoras dos marcos (#contrato, #pagamento). A proposta fica na aba Proposta.
 */
export function AbaContrato({ ficha }: { ficha: Ficha }) {
  const {
    atual,
    negocio,
    contato,
    nomes,
    arquivado,
    precoContratoDesatualizado,
    escolhaCondicao,
    condicaoRegistrada,
    contrato,
    pendenciasCliente,
    anexos,
    bloqueioContrato,
    mostrarPagamentoSolo,
    mostrarPagamentoPro,
    registroManualIndisponivel,
    situacaoPagamentoSolo,
    statusPagamento,
    registrosPagamento,
    recusasDocumentos,
    procuracao,
  } = ficha;
  // Documentos do cliente que faltam nos anexos do negócio (o banco confere de novo ao gerar o contrato).
  const pendenciasDocumentos = pendenciasDocumentosContrato((anexos ?? []).map((a) => a.categoria), contato?.tipo);
  // Depois do contrato, o cartão volta só quando a Engenharia recusou um documento que continua anexado.
  const temRecusa = recusasAtivas(anexos ?? [], recusasDocumentos).size > 0;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 [&>*]:min-w-0">
      {pode(atual.papel, PROPOSTA_E_CONTRATO) && (
        <div id="contrato" className="flex scroll-mt-4 flex-col gap-4">
          {!arquivado && (!contrato || contrato.status === "rascunho") && (
            <Cartao titulo="Dados do cliente para o contrato">
              <DadosCliente negocioId={negocio.id} contato={contato} pendencias={pendenciasCliente} />
            </Cartao>
          )}
          {!arquivado && (!contrato || contrato.status === "rascunho" || temRecusa) && (
            <div id="documentos-cliente" className="scroll-mt-4">
              <Cartao titulo="Documentos do cliente">
                <DocumentosCliente
                  empresaId={atual.empresaId}
                  negocioId={negocio.id}
                  tipoCliente={contato?.tipo}
                  anexos={anexos ?? []}
                  recusas={recusasDocumentos}
                  podeAnexar
                />
              </Cartao>
            </div>
          )}
          <Cartao titulo="Contrato">
            <Contrato
              negocioId={negocio.id}
              siteUrl={env.siteUrl}
              precoDesatualizado={precoContratoDesatualizado}
              bloqueio={
                bloqueioContrato ??
                (precoContratoDesatualizado
                  ? null
                  : pendenciasCliente.length
                    ? mensagemPendenciasContrato(pendenciasCliente)
                    : pendenciasDocumentos.length
                      ? mensagemPendenciasDocumentos(pendenciasDocumentos)
                      : null)
              }
              contrato={
                contrato
                  ? {
                      token: contrato.token,
                      status: contrato.status as StatusContrato,
                      conteudo: contrato.conteudo,
                      editadoEm: contrato.texto_editado_em,
                      editadoPorNome: contrato.texto_editado_por ? nomes.membro(contrato.texto_editado_por) : null,
                    }
                  : null
              }
              cliente={{ nome: contato?.nome ?? null, telefone: contato?.telefone ?? null }}
              podeEditar={atual.papel === "admin" || atual.papel === "gestor" || (atual.papel === "vendedor" && negocio.responsavel_id === atual.membroId)}
              escolha={
                escolhaCondicao
                  ? { versao: escolhaCondicao.emissao.versao, validadeAte: escolhaCondicao.emissao.validadeAte, opcoes: escolhaCondicao.opcoes }
                  : null
              }
              condicaoRegistrada={condicaoRegistrada}
              valorNegocio={negocio.valor}
              ganhoSemPermissao={negocio.status === "ganho" && !pode(atual.papel, CORRIGIR_VALOR_GANHO)}
            />
          </Cartao>
          {procuracao && (
            <div id="procuracao" className="scroll-mt-4">
              <Cartao titulo="Procuração">
                <Procuracao
                  negocioId={negocio.id}
                  temModelo={procuracao.temModelo}
                  faltando={procuracao.faltando}
                  podeCadastrarModelo={procuracao.podeCadastrarModelo}
                />
              </Cartao>
            </div>
          )}
        </div>
      )}
      {(mostrarPagamentoSolo || mostrarPagamentoPro) && (
        <div id="pagamento" className="scroll-mt-4">
          <Cartao titulo="Pagamento">
            <div className="flex flex-col gap-4">
              {registroManualIndisponivel && (
                <p className="text-xs text-zinc-500" role="status">
                  Registro manual de pagamento temporariamente indisponível.
                </p>
              )}
              {mostrarPagamentoSolo && (
                <PagamentoSolo
                  negocioId={negocio.id}
                  hoje={hojeEmSaoPaulo()}
                  situacao={situacaoPagamentoSolo}
                  podeRetificar={pode(atual.papel, PAGAMENTO_SOLO)}
                  confirmacaoProAtiva={statusPagamento === "confirmado"}
                  registros={(registrosPagamento ?? []).map((r) => ({
                    id: r.id,
                    dataRecebimento: r.data_recebimento,
                    observacao: r.observacao,
                    autor: nomes.membro(r.registrado_por_membro_id),
                    registradoEm: r.registrado_em,
                    substituiId: r.substitui_id,
                    estornadoEm: r.estornado_em,
                    estornadoPor: r.estornado_por_membro_id ? nomes.membro(r.estornado_por_membro_id) : null,
                    motivoEstorno: r.motivo_estorno,
                  }))}
                />
              )}
              {mostrarPagamentoPro && contrato && (
                <PagamentoPro
                  atual={atual}
                  negocioId={negocio.id}
                  contratoId={contrato.id}
                  status={statusPagamento as StatusPagamentoContrato}
                  podeConfirmar={pode(atual.papel, CONFIRMAR_PAGAMENTO)}
                  podeInformar={!arquivado && pode(atual.papel, INFORMAR_PAGAMENTO)}
                  pastaComprovante={pastaComprovante(atual.empresaId, contrato.id)}
                  hoje={hojeEmSaoPaulo()}
                />
              )}
            </div>
          </Cartao>
        </div>
      )}
    </div>
  );
}

/** Cartão do Pro com o último aviso do vendedor ("o cliente pagou", com comprovante), lido só quando há contrato. */
async function PagamentoPro({
  atual,
  ...props
}: Omit<ComponentProps<typeof Pagamento>, "aviso"> & { atual: { empresaId: string; membroId: string } }) {
  const aviso = await carregarUltimoAviso(await criarClienteServidor(), atual, props.contratoId);
  return <Pagamento {...props} aviso={aviso} />;
}
