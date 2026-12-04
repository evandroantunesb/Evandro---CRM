import Link from "next/link";
import { AVISOS_CRIACAO, avisosDaUrl } from "@/lib/negocio-dados";
import { formatarDataHora } from "@/lib/crm";
import { exigirPapel } from "@/lib/sessao";
import { ARQUIVAR_NEGOCIO, NEGOCIOS, RESPONSAVEL_COMERCIAL, pode } from "@/lib/permissoes";
import { motivoPerfilSomenteLeitura } from "@/lib/qualificacao";
import { Arquivamento } from "./arquivamento";
import { Fechamento } from "./fechamento";
import { AbaArquivos } from "./aba-arquivos";
import { AbaAtividades } from "./aba-atividades";
import { AbaContrato } from "./aba-contrato";
import { AbaProposta } from "./aba-proposta";
import { AbaSistema } from "./aba-sistema";
import { AbaVisao } from "./aba-visao";
import { Cabecalho } from "./cabecalho";
import { carregarFicha } from "./dados-ficha";
import { ResumoLead } from "./resumo-lead";

export default async function DetalheNegocio({ params, searchParams }: PageProps<"/negocios/[id]">) {
  const { atual } = await exigirPapel(...NEGOCIOS);
  const { id } = await params;
  // Gravação parcial na criação (códigos fixos; ver `criarNegocioComCliente`).
  const { avisos: avisosParam, aba: abaParam } = await searchParams;
  const avisos = avisosDaUrl(avisosParam);
  const ficha = await carregarFicha(atual, id, abaParam);
  const {
    negocio,
    config,
    nomes,
    arquivado,
    responsavelInativo,
    conferencia,
    semArquivo,
    abas,
    aba,
  } = ficha;

  // Ganho, perda e reabertura ficam no cabeçalho (02/12/2026). SDR não fecha negócio (spec RAION_SDR_REGRAS_PERMISSOES
  // §39) e arquivado não muda: para eles a situação fica só no selo do cabeçalho.
  const fechamento =
    atual.papel === "sdr" || arquivado ? null : (
      <Fechamento
        negocioId={negocio.id}
        status={negocio.status}
        motivos={config.motivos.filter((m) => m.ativo || m.id === negocio.motivo_perda_id)}
      />
    );

  // Uma única instância (tem ações de escrita); a página a põe no topo ou no fim da Visão geral.
  const arquivamento = (
    <Arquivamento
      negocioId={negocio.id}
      arquivamento={
        arquivado
          ? {
              quando: formatarDataHora(negocio.arquivado_em!),
              autor: negocio.arquivado_por ? nomes.membro(negocio.arquivado_por) : null,
              motivo: negocio.motivo_arquivamento ?? "",
            }
          : null
      }
      podeArquivar={pode(atual.papel, ARQUIVAR_NEGOCIO)}
      responsavelInativo={responsavelInativo}
      responsaveis={config.membros.filter((m) => m.ativo && pode(m.papel, RESPONSAVEL_COMERCIAL))}
    />
  );

  return (
    <div className="mx-auto flex max-w-6xl animate-entrar flex-col gap-5">
      <Cabecalho ficha={ficha} fechamento={fechamento} />
      {negocio.status === "perdido" && negocio.motivo_perda_id && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          Motivo da perda: {nomes.motivo(negocio.motivo_perda_id)}
          {negocio.motivo_perda_detalhe && <> · {negocio.motivo_perda_detalhe}</>}
        </p>
      )}

      {/* O perfil do lead à vista em qualquer aba (04/12/2026); as respostas se editam na aba Negócio. */}
      <ResumoLead
        negocioId={negocio.id}
        prazo={negocio.qualif_prazo_instalacao}
        eDecisor={negocio.qualif_e_decisor}
        formaPagamento={negocio.qualif_forma_pagamento}
        orcamentoOutra={negocio.qualif_orcamento_outra_empresa}
        somenteLeitura={motivoPerfilSomenteLeitura(negocio.status, negocio.arquivado_em) != null}
      />

      {/* Arquivado: o aviso (e o desarquivar) fica no topo, em todas as abas. Senão, o botão vai ao fim da Visão geral. */}
      {arquivado && arquivamento}

      {avisos.length > 0 && (
        <div role="alert" className="flex flex-col gap-1 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <p className="font-medium">O negócio foi criado, mas nem tudo foi salvo:</p>
          <ul className="list-disc pl-5">
            {avisos.map((a) => (
              <li key={a}>{AVISOS_CRIACAO[a]}</li>
            ))}
          </ul>
          <Link href={`/negocios/${negocio.id}`} className="self-start text-xs font-medium underline">
            Entendi
          </Link>
        </div>
      )}
      {!conferencia.conferido && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Não foi possível conferir os arquivos deste negócio agora. Pode haver arquivo enviado pela metade; recarregue a
          página para conferir de novo.
        </p>
      )}
      {conferencia.conferido && (conferencia.semRegistro.length > 0 || semArquivo.size > 0) && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Há arquivos com envio incompleto. Veja em Arquivos.
        </p>
      )}

      <nav aria-label="Seções do negócio" className="-mx-4 flex gap-1 overflow-x-auto border-b border-linha px-4 [scrollbar-width:none] md:mx-0 md:px-0">
        {abas.map((a) => (
          <Link
            key={a.id}
            href={`/negocios/${negocio.id}?aba=${a.id}`}
            scroll={false}
            aria-current={aba === a.id ? "page" : undefined}
            className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors duration-200 ease-raion ${
              aba === a.id ? "border-dourado font-semibold text-texto" : "border-transparent text-texto-2 hover:text-texto"
            }`}
          >
            {a.rotulo}
            {a.situacao && (
              <span className={`text-xs font-normal ${a.situacao.feita ? "text-dourado-texto" : "text-texto-2"}`}>· {a.situacao.texto}</span>
            )}
            {a.contador ? <span className="rounded-full bg-superficie-2 px-1.5 text-xs text-texto-2 tabular-nums">{a.contador}</span> : null}
          </Link>
        ))}
      </nav>

      {/* Cada aba renderiza só o seu conteúdo. */}
      {aba === "visao" && <AbaVisao ficha={ficha} arquivamento={!arquivado && arquivamento} />}
      {aba === "sistema" && <AbaSistema ficha={ficha} />}
      {/* Eletroposto: a aba mostra só o eletroposto (proposta própria; contrato e pagamento ficam de fora). */}
      {aba === "proposta" && <AbaProposta ficha={ficha} />}
      {aba === "contrato" && <AbaContrato ficha={ficha} />}
      {aba === "atividades" && <AbaAtividades ficha={ficha} />}
      {aba === "arquivos" && <AbaArquivos ficha={ficha} />}
    </div>
  );
}
