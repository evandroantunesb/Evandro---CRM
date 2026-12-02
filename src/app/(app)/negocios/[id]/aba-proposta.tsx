import { Cartao } from "@/components/ui";
import { env } from "@/lib/env";
import { formatarMoeda, hojeEmSaoPaulo } from "@/lib/formatacao";
import {
  PROPOSTA_E_CONTRATO,
  VALIDADE_PROPOSTA,
  pode,
} from "@/lib/permissoes";
import { type ModoPreco } from "@/lib/tipos";
import { DescontoNegocio } from "./desconto";
import { EletropostoNegocio } from "./eletroposto";
import { opcoesDoRegistro } from "@/lib/eletroposto";
import { EmitirProposta } from "./emitir-proposta";
import { AncoraContrato } from "./ancora-contrato";
import { Proposta } from "./proposta";
import type { Ficha } from "./dados-ficha";

/** Aba Proposta (ou Eletroposto): desconto e proposta, com a âncora do marco. O contrato e o pagamento ficam na aba Contrato. */
export function AbaProposta({ ficha }: { ficha: Ficha }) {
  const {
    atual,
    negocio,
    contato,
    nomes,
    arquivado,
    souAdmin,
    ehEletroposto,
    eletroposto,
    emissoesAusente,
    emissoes,
    validadePadraoDias,
    conteudoModelo,
    regrasCondicoes,
    geracaoConfirmada,
    economiaEmissao,
    bloqueioEmissao,
    proposta,
    precoDesatualizado,
    condicaoRegistrada,
    bloqueioProposta,
    modelosProposta,
    aberturas,
    desconto,
  } = ficha;
  // Pedido de desconto: nas condições de pagamento, logo abaixo do à vista (02/12/2026, sem o cartão "Desconto").
  const pedidoDesconto = desconto && (
    <DescontoNegocio
      negocioId={negocio.id}
      limite={desconto.limite}
      souAdmin={souAdmin}
      possoDecidir={desconto.possoDecidir}
      podePedir={!arquivado}
      valor={negocio.valor}
      regras={regrasCondicoes}
      resumo={desconto.resumo}
      pedidos={desconto.pedidos.map((p) => ({
        id: p.id,
        percentual: Number(p.percentual),
        motivo: p.motivo,
        status: p.status as "pendente" | "aprovado" | "recusado" | "cancelado",
        solicitante: nomes.membro(p.solicitado_por),
        meu: p.solicitado_por === atual.membroId,
        precoSugerido: p.preco_sugerido == null ? null : Number(p.preco_sugerido),
        decisor: p.decidido_por ? nomes.membro(p.decidido_por) : null,
        decididoEm: p.decidido_em,
        motivoDecisao: p.motivo_decisao,
        criadoEm: p.created_at,
      }))}
    />
  );
  const condicoesNaTela = pode(atual.papel, PROPOSTA_E_CONTRATO) && !emissoesAusente && !!regrasCondicoes;

  return ehEletroposto ? (
    <div id="proposta" className="scroll-mt-4">
      <Cartao titulo="Eletroposto">
        <EletropostoNegocio
          negocioId={negocio.id}
          siteUrl={env.siteUrl}
          telefoneCliente={contato.telefone}
          podeEditar={!arquivado}
          escolheModelos={pode(atual.papel, PROPOSTA_E_CONTRATO)}
          registro={
            eletroposto
              ? {
                  token: eletroposto.token,
                  opcoes: opcoesDoRegistro(eletroposto.modelos, eletroposto.precos),
                  localProprio: eletroposto.local_proprio,
                  usinaFv: eletroposto.usina_fv,
                  emitidaEm: eletroposto.emitida_em,
                }
              : null
          }
        />
      </Cartao>
    </div>
  ) : (
    <div id="proposta" className="mx-auto flex w-full max-w-3xl scroll-mt-4 flex-col gap-4 [&>*]:min-w-0">
      {pode(atual.papel, PROPOSTA_E_CONTRATO) && <AncoraContrato negocioId={negocio.id} />}
      {/* Sem as condições na tela (tabela de emissões ausente), o pedido continua acessível num cartão próprio. */}
      {pedidoDesconto && !condicoesNaTela && <Cartao titulo="Desconto">{pedidoDesconto}</Cartao>}
      {pode(atual.papel, PROPOSTA_E_CONTRATO) && (
        <>
          {!emissoesAusente && regrasCondicoes && (
            <Cartao titulo="Proposta">
            <EmitirProposta
              negocioId={negocio.id}
              hoje={hojeEmSaoPaulo()}
              validadePadraoDias={validadePadraoDias}
              podeAjustarValidade={pode(atual.papel, VALIDADE_PROPOSTA)}
              conteudoModelo={conteudoModelo}
              preco={negocio.valor}
              regrasCondicoes={regrasCondicoes}
              geracaoConfirmada={geracaoConfirmada}
              economia={economiaEmissao}
              bloqueio={arquivado ? "Negócio arquivado: não é possível emitir proposta." : bloqueioEmissao}
              avisoValor={
                condicaoRegistrada && negocio.valor !== condicaoRegistrada.precoProposta
                  ? `O valor do negócio (${formatarMoeda(negocio.valor)}) foi ajustado pela condição escolhida no contrato; a proposta v${condicaoRegistrada.versao} era de ${formatarMoeda(condicaoRegistrada.precoProposta)}. Confira o preço antes de emitir uma nova.`
                  : null
              }
              siteUrl={env.siteUrl}
              emissoes={emissoes.map((e) => ({ versao: e.versao, token: e.token, validadeAte: e.validade_ate, emitidaEm: e.emitida_em }))}
              pedidoDesconto={pedidoDesconto}
            />
            </Cartao>
          )}
          {/* Link pelo modelo (com economia): fica escondido enquanto a economia não for validada pela engenharia
              (hoje a geração é sempre bloqueada). Um link já gerado continua à vista para copiar. */}
          {proposta && (
          <Cartao titulo="Proposta por link (modelo completo)">
          <Proposta
            negocioId={negocio.id}
            precoDesatualizado={precoDesatualizado}
            bloqueio={bloqueioProposta}
            siteUrl={env.siteUrl}
            modelos={(modelosProposta ?? []).map((m) => ({ id: m.id, nome: m.nome, padrao: m.padrao }))}
            proposta={
              proposta
                ? {
                    token: proposta.token,
                    modoPreco: proposta.modo_preco as ModoPreco,
                    mostrarSistema: proposta.mostrar_sistema,
                    mostrarEconomia: proposta.mostrar_economia,
                    aberturas: aberturas?.length ?? 0,
                    ultimaAbertura: aberturas?.[0]?.aberta_em ?? null,
                  }
                : null
            }
          />
          </Cartao>
          )}
        </>
      )}
    </div>
  );
}
