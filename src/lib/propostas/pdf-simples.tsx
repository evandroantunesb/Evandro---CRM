import { Defs, Document, Font, Image, LinearGradient, Page, Rect, Stop, Svg, Text, View } from "@react-pdf/renderer";
import QRCode from "qrcode";
import type { ReactNode } from "react";
import { secoesCondicoesEmitidas } from "@/lib/condicoes-pagamento-exibicao";
import { formatarMoeda } from "@/lib/formatacao";
import { FRASE_SISTEMA_PROPOSTA, ROTULO_SISTEMA_PROPOSTA, type TipoComponenteKit } from "@/lib/tipos";
import { FONTES_PDF } from "./fontes-pdf";
import { CondicoesPagamentoPdf } from "./pdf-condicoes";
import { RetornoPdf } from "./pdf-economia";
import { SecaoGeracaoMensal } from "./pdf-geracao-mensal";
import {
  coberturaDoConsumo,
  consumoDaEmissao,
  dataBr,
  dataBrSaoPaulo,
  economiaDaEmissao,
  linhasCondicoesPagamento,
  linkWhatsappDaProposta,
  mensalDaEmissao,
  parcelaEconomiaDaEmissao,
  temConteudoV6,
  tipoSistemaDaEmissao,
  valorAVistaDaEmissao,
  type DadosEmissaoSimples,
  type Institucional,
} from "./proposta-simples";

// Manrope nos títulos e Inter nos textos (identidade do Raion), embutidas: nada é buscado na rede na hora de gerar.
for (const fonte of FONTES_PDF) Font.register({ family: fonte.family, src: fonte.src, fontWeight: fonte.fontWeight });

const TITULO = { fontFamily: "Manrope", fontWeight: 800 } as const;
const NEGRITO = { fontFamily: "Inter", fontWeight: 600 } as const;

/**
 * PDF da proposta solar em fundo branco, para imprimir (prévia aprovada pelo Evandro em 30/11/2026, com a estrutura da
 * proposta de referência que ele trouxe e a identidade do Raion):
 *   - capa: foto da empresa dissolvendo no branco, título, "Preparado para", faixa escura com três números e o resumo
 *     (economia mensal e conta atual × prevista quando há economia; senão, cobertura do consumo ou o sistema);
 *   - "O que você recebe": tabela do projeto, garantias, incluso, geração mês a mês, etapas e pós-venda;
 *   - "Seu investimento", por último: valor à vista (já com o desconto), parcelamento, retorno e o contato.
 * Saíram, por pedido dele: a premissa da geração, a explicação do Fio B, o cartão "À vista" e o "% de desconto". As
 * seções correm em fluxo contínuo (seção ausente não deixa espaço); o investimento abre folha própria quando a proposta
 * tem economia ou o gráfico mês a mês. Cores: as da empresa emissora (padrão: carvão e dourado do Raion).
 */

export type ImagensDoPdf = { logoUrl: string | null; fotoCapaUrl: string | null };

const HEX = /^#[0-9a-fA-F]{6}$/;

function rgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${c(ar, br)}${c(ag, bg)}${c(ab, bb)}`;
}
function luminancia(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Paleta clara derivada da identidade da empresa: papel branco, a cor principal escurecida e a de destaque. */
export function paletaDaEmpresa(primaria: string, destaque: string) {
  const base = HEX.test(primaria) ? primaria : "#0F0F10";
  const escuro = luminancia(base) > 0.06 ? mix(base, "#000000", 0.7) : base;
  const acento = HEX.test(destaque) ? destaque : "#D4AF37";
  return {
    escuro,
    escuro2: mix(escuro, "#FFFFFF", 0.1),
    acento,
    /** Destaque legível sobre o branco (texto). */
    acentoTexto: luminancia(acento) > 0.18 ? mix(acento, "#000000", 0.45) : acento,
    /** Destaque legível sobre o escuro (texto claro). */
    acentoClaro: mix("#FFFFFF", acento, 0.22),
    fundoClaro: mix("#F3F4F6", acento, 0.1),
    suave: "#4B5563",
    linha: "#E5E7EB",
    cinzaBarra: "#C9CCD2",
    sobreEscuro: "#D1D5DB",
    whatsapp: "#15803D",
  };
}
export type PaletaPdf = ReturnType<typeof paletaDaEmpresa>;

const numero = (n: number, casas = 0) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const reais = (v: number) => formatarMoeda(Math.round(v * 100) / 100);
const MARGEM = 42;

// ---------------------------------------------------------------------------
// Moldura
// ---------------------------------------------------------------------------

function Faixa({ p }: { p: PaletaPdf }) {
  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, flexDirection: "row" }} fixed>
      <View style={{ width: "24%", backgroundColor: p.acento }} />
      <View style={{ flex: 1, backgroundColor: p.escuro }} />
    </View>
  );
}

function Topo({ dados, imagens, p }: { dados: DadosEmissaoSimples; imagens: ImagensDoPdf; p: PaletaPdf }) {
  const emitida = dataBrSaoPaulo(dados.emissao.emitidaEm);
  return (
    <View style={{ position: "absolute", top: 30, left: MARGEM, right: MARGEM, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }} fixed>
      {imagens.logoUrl ? (
        // eslint-disable-next-line jsx-a11y/alt-text
        <Image src={imagens.logoUrl} style={{ height: 32, width: 120, objectFit: "contain", objectPosition: "left" }} />
      ) : (
        <Text style={{ ...TITULO, fontSize: 15, color: p.escuro }}>{dados.identidade.nomeExibicao || "Proposta comercial"}</Text>
      )}
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ ...NEGRITO, fontSize: 8, letterSpacing: 1, color: p.escuro }}>PROPOSTA COMERCIAL</Text>
        <Text style={{ fontSize: 8, color: p.suave, marginTop: 3 }}>{`Nº ${dados.emissao.versao} · ${emitida}`}</Text>
      </View>
    </View>
  );
}

/** Rodapé de toda folha: a empresa e o WhatsApp; na última, o aviso aprovado da proposta. */
function Rodape({ dados, p }: { dados: DadosEmissaoSimples; p: PaletaPdf }) {
  const nome = dados.identidade.nomeExibicao || "Proposta de energia solar";
  return (
    <View style={{ position: "absolute", bottom: 22, left: MARGEM, right: MARGEM, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 16, borderTopWidth: 1, borderTopColor: p.linha, paddingTop: 8 }} fixed>
      <Text style={{ flex: 1, fontSize: 7.5, color: p.suave }} render={({ pageNumber, totalPages }) => (pageNumber === totalPages ? dados.rodape : nome)} />
      {dados.identidade.whatsapp ? <Text style={{ ...NEGRITO, fontSize: 7.5, color: p.escuro }}>{`WhatsApp ${dados.identidade.whatsapp}`}</Text> : null}
      <Text style={{ fontSize: 7.5, color: p.suave }} render={({ pageNumber, totalPages }) => `${String(pageNumber).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`} />
    </View>
  );
}

function Sobretitulo({ texto, p }: { texto: string; p: PaletaPdf }) {
  return <Text style={{ ...NEGRITO, fontSize: 7.5, letterSpacing: 1.3, color: p.acentoTexto }}>{texto}</Text>;
}

function TituloSecao({ sobre, titulo, p, espacoMinimo = 120 }: { sobre: string; titulo: string; p: PaletaPdf; espacoMinimo?: number }) {
  return (
    <View style={{ marginBottom: 8 }} minPresenceAhead={espacoMinimo}>
      <Sobretitulo texto={sobre} p={p} />
      <Text style={{ ...TITULO, fontSize: 24, color: p.escuro, marginTop: 4 }}>{titulo}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Capa
// ---------------------------------------------------------------------------

/** Foto da empresa dissolvendo no branco em cima e embaixo (sem foto: um painel em tom claro, sem esmaecer). */
function FotoCapa({ url, p }: { url: string | null; p: PaletaPdf }) {
  const ALTURA = 315;
  const LARGURA = 595.28;
  const TOPO = ALTURA * 0.16;
  const BASE = ALTURA * 0.45;
  return (
    <View style={{ position: "absolute", top: 88, left: 0, right: 0, height: ALTURA }}>
      {url ? (
        <>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <Svg width={LARGURA} height={ALTURA} style={{ position: "absolute", top: 0, left: 0 }}>
            <Defs>
              <LinearGradient id="esmaecerTopo" x1={0} y1={0} x2={0} y2={TOPO} gradientUnits="userSpaceOnUse">
                <Stop offset={0} stopColor="#FFFFFF" stopOpacity={1} />
                <Stop offset={1} stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id="esmaecerBase" x1={0} y1={ALTURA - BASE} x2={0} y2={ALTURA} gradientUnits="userSpaceOnUse">
                <Stop offset={0} stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset={1} stopColor="#FFFFFF" stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={LARGURA} height={TOPO} fill="url(#esmaecerTopo)" />
            <Rect x={0} y={ALTURA - BASE} width={LARGURA} height={BASE} fill="url(#esmaecerBase)" />
          </Svg>
        </>
      ) : (
        <View style={{ position: "absolute", left: MARGEM, right: MARGEM, top: 12, height: ALTURA - 100, backgroundColor: p.fundoClaro, borderRadius: 10 }} />
      )}
    </View>
  );
}

function FaixaNumeros({ itens, p }: { itens: { rotulo: string; valor: string; unidade: string }[]; p: PaletaPdf }) {
  return (
    <View style={{ position: "absolute", top: 478, left: MARGEM, right: MARGEM, flexDirection: "row", backgroundColor: p.escuro, borderTopWidth: 3, borderTopColor: p.acento, borderRadius: 7, paddingVertical: 12 }}>
      {itens.map((it, i) => (
        <View key={it.rotulo} style={{ flex: 1, paddingHorizontal: 14, borderLeftWidth: i ? 1 : 0, borderLeftColor: mix(p.escuro, "#FFFFFF", 0.22) }}>
          <Text style={{ ...NEGRITO, fontSize: 7.5, letterSpacing: 0.8, color: p.sobreEscuro }}>{it.rotulo}</Text>
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, marginTop: 4 }}>
            <Text style={{ ...TITULO, fontSize: 22, color: "#FFFFFF" }}>{it.valor}</Text>
            <Text style={{ fontSize: 8.5, color: "#FFFFFF", marginBottom: 3 }}>{it.unidade}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Duas linhas comparadas, cada uma com o rótulo, o valor e uma barra proporcional. */
function Comparacao({ linhas, nota, p }: { linhas: { rotulo: string; valor: string; fracao: number; cor: string }[]; nota: ReactNode; p: PaletaPdf }) {
  return (
    <View style={{ flex: 1, backgroundColor: p.fundoClaro, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 14, justifyContent: "center", gap: 9 }}>
      {linhas.map((l) => (
        <View key={l.rotulo}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 8.5, color: p.suave }}>{l.rotulo}</Text>
            <Text style={{ ...TITULO, fontSize: 11, color: p.escuro }}>{l.valor}</Text>
          </View>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: p.linha, marginTop: 4 }}>
            <View style={{ width: `${Math.max(2, Math.min(100, l.fracao * 100))}%`, height: 4, borderRadius: 2, backgroundColor: l.cor }} />
          </View>
        </View>
      ))}
      <Text style={{ fontSize: 8.5, color: p.escuro }}>{nota}</Text>
    </View>
  );
}

function Destaque({ rotulo, valor, sub, p }: { rotulo: string; valor: string; sub: ReactNode; p: PaletaPdf }) {
  return (
    <View style={{ flex: 1, backgroundColor: p.acentoClaro, borderLeftWidth: 3, borderLeftColor: p.acento, borderRadius: 8, paddingVertical: 13, paddingHorizontal: 15 }}>
      <Text style={{ ...NEGRITO, fontSize: 7.5, letterSpacing: 0.8, color: p.acentoTexto }}>{rotulo}</Text>
      <Text style={{ ...TITULO, fontSize: 26, color: p.escuro, marginTop: 6 }}>{valor}</Text>
      <Text style={{ fontSize: 8.5, color: p.escuro, marginTop: 4 }}>{sub}</Text>
    </View>
  );
}

function ResumoCapa({ dados, p }: { dados: DadosEmissaoSimples; p: PaletaPdf }) {
  const s = dados.sistema;
  const economia = economiaDaEmissao(dados);
  const consumo = consumoDaEmissao(dados);
  const cobertura = coberturaDoConsumo(dados);
  const tipo = tipoSistemaDaEmissao(dados);
  const fraseTipo = tipo ? FRASE_SISTEMA_PROPOSTA[tipo] : null;
  const cabecalho = (titulo: string, direita: string) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 9 }}>
      <Text style={{ ...TITULO, fontSize: 14, color: p.escuro }}>{titulo}</Text>
      <Text style={{ ...NEGRITO, fontSize: 7, letterSpacing: 0.8, color: p.suave }}>{direita}</Text>
    </View>
  );

  let corpo: ReactNode;
  let nota: string | null = fraseTipo;
  if (economia) {
    const reducao = Math.max(0, 1 - economia.contaComSolar / economia.contaSemSolar);
    corpo = (
      <>
        {cabecalho("A economia aparece todo mês.", "SIMULAÇÃO DO PROJETO")}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Destaque
            rotulo="ECONOMIA MENSAL ESTIMADA"
            valor={reais(economia.economiaMensal)}
            sub={
              <>
                <Text style={{ ...NEGRITO, color: p.acentoTexto }}>{reais(economia.economiaPrimeiroAno)}</Text> de economia no 1º ano
              </>
            }
            p={p}
          />
          <Comparacao
            linhas={[
              { rotulo: "Conta atual", valor: reais(economia.contaSemSolar), fracao: 1, cor: p.escuro2 },
              { rotulo: "Conta prevista", valor: reais(economia.contaComSolar), fracao: economia.contaComSolar / economia.contaSemSolar, cor: p.acento },
            ]}
            nota={
              <>
                <Text style={{ ...NEGRITO, color: p.acentoTexto }}>{`${numero(reducao * 100, 1)}%`}</Text> de redução estimada
              </>
            }
            p={p}
          />
        </View>
      </>
    );
    nota = [
      fraseTipo,
      "A conta prevista mantém a taxa mínima da distribuidora e a iluminação pública; as premissas estão junto do investimento. Parcelas do financiamento ou do cartão não estão incluídas na economia.",
    ]
      .filter(Boolean)
      .join(" ");
  } else if (cobertura != null && consumo && s.geracao) {
    const maior = Math.max(consumo.kwh, s.geracao.kwhMes);
    corpo = (
      <>
        {cabecalho("O seu sistema, em resumo.", "ESTIMATIVA DO PROJETO")}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Destaque
            rotulo="COBERTURA DO CONSUMO"
            valor={`${numero(cobertura)}%`}
            sub={`da média de ${numero(consumo.kwh)} kWh/mês ${consumo.origem === "estimado" ? "estimada pela conta" : "informada"}`}
            p={p}
          />
          <Comparacao
            linhas={[
              { rotulo: "Consumo médio", valor: `${numero(consumo.kwh)} kWh/mês`, fracao: consumo.kwh / maior, cor: p.escuro2 },
              { rotulo: "Geração estimada", valor: `${numero(Math.round(s.geracao.kwhMes))} kWh/mês`, fracao: s.geracao.kwhMes / maior, cor: p.acento },
            ]}
            nota={
              <>
                <Text style={{ ...NEGRITO, color: p.acentoTexto }}>{`${numero(Math.round(s.geracao.kwhMes * 12))} kWh`}</Text> gerados por ano
              </>
            }
            p={p}
          />
        </View>
      </>
    );
    nota = [fraseTipo, "Estimativa comercial; a geração real varia com local, sombreamento, orientação e clima."].filter(Boolean).join(" ");
  } else {
    const equipamentos = s.componentes.slice(0, 4);
    corpo = (
      <>
        {cabecalho("O seu sistema, em resumo.", "EQUIPAMENTOS DO KIT")}
        <View style={{ flexDirection: "row", gap: 10 }}>
          {s.geracao ? (
            <Destaque rotulo="GERAÇÃO ESTIMADA" valor={`${numero(Math.round(s.geracao.kwhMes))} kWh/mês`} sub={`cerca de ${numero(Math.round(s.geracao.kwhMes * 12))} kWh por ano`} p={p} />
          ) : (
            <Destaque rotulo="POTÊNCIA DO SISTEMA" valor={`${numero(s.potenciaKwp, 2)} kWp`} sub="soma dos módulos do kit" p={p} />
          )}
          <View style={{ flex: 1, backgroundColor: p.fundoClaro, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 14, gap: 5, justifyContent: "center" }}>
            {equipamentos.map((c, i) => (
              <Text key={i} style={{ fontSize: 8.5, color: p.escuro }}>
                <Text style={NEGRITO}>{`${c.quantidade}x `}</Text>
                {c.descricao}
              </Text>
            ))}
          </View>
        </View>
      </>
    );
    if (s.geracao) nota = [fraseTipo, "Estimativa comercial; a geração real varia com local, sombreamento, orientação e clima."].filter(Boolean).join(" ");
  }
  return (
    <View style={{ position: "absolute", top: 572, left: MARGEM, right: MARGEM }}>
      {corpo}
      {nota ? <Text style={{ fontSize: 7.5, color: p.suave, marginTop: 7, lineHeight: 1.4 }}>{nota}</Text> : null}
    </View>
  );
}

function Capa({ dados, imagens, p }: { dados: DadosEmissaoSimples; imagens: ImagensDoPdf; p: PaletaPdf }) {
  const s = dados.sistema;
  const consumo = consumoDaEmissao(dados);
  const inversores = s.componentes.filter((c) => c.tipo === "inversor").reduce((a, c) => a + c.quantidade, 0);
  const segundo = s.geracao
    ? { rotulo: "GERAÇÃO ESTIMADA", valor: numero(Math.round(s.geracao.kwhMes)), unidade: "kWh/mês" }
    : consumo
      ? { rotulo: "CONSUMO MÉDIO", valor: numero(consumo.kwh), unidade: "kWh/mês" }
      : { rotulo: "INVERSORES", valor: numero(inversores), unidade: inversores === 1 ? "unidade" : "unidades" };
  const terceiro = s.modulos
    ? { rotulo: "MÓDULOS SOLARES", valor: numero(s.modulos.quantidade), unidade: s.modulos.potenciaW ? `× ${numero(s.modulos.potenciaW)} W` : "módulos" }
    : { rotulo: "EQUIPAMENTOS", valor: numero(s.componentes.length), unidade: "itens no kit" };
  return (
    <Page size="A4" style={{ backgroundColor: "#FFFFFF", fontFamily: "Inter", color: p.escuro }}>
      <Faixa p={p} />
      <Topo dados={dados} imagens={imagens} p={p} />
      <FotoCapa url={imagens.fotoCapaUrl} p={p} />
      {/* Sem título de efeito (pedido do Evandro, 30/11/2026): a capa abre com o nome do cliente. */}
      <View style={{ position: "absolute", top: 392, left: MARGEM, right: MARGEM, borderLeftWidth: 3, borderLeftColor: p.acento, paddingLeft: 11 }}>
        <Text style={{ ...NEGRITO, fontSize: 8, letterSpacing: 1.3, color: p.suave }}>PREPARADO PARA</Text>
        <Text style={{ ...TITULO, fontSize: 26, lineHeight: 1.15, color: p.escuro, marginTop: 3 }}>{dados.cliente.nome}</Text>
        {dados.cliente.endereco ? <Text style={{ fontSize: 9.5, color: p.suave, marginTop: 3 }}>{dados.cliente.endereco}</Text> : null}
      </View>
      <FaixaNumeros itens={[{ rotulo: "POTÊNCIA DO KIT", valor: numero(s.potenciaKwp, 2), unidade: "kWp" }, segundo, terceiro]} p={p} />
      <ResumoCapa dados={dados} p={p} />
      <Rodape dados={dados} p={p} />
    </Page>
  );
}

// ---------------------------------------------------------------------------
// O que você recebe
// ---------------------------------------------------------------------------

const ROTULO_LINHA: Record<TipoComponenteKit, string> = { modulo: "Módulos solares", inversor: "Inversor", bateria: "Bateria", outro: "Estrutura e outros itens" };

function TabelaProjeto({ dados, p }: { dados: DadosEmissaoSimples; p: PaletaPdf }) {
  const s = dados.sistema;
  const tipo = tipoSistemaDaEmissao(dados);
  const linhas: { rotulo: string; itens: string[]; sub: string | null }[] = [];
  if (tipo) linhas.push({ rotulo: "Tipo de sistema", itens: [ROTULO_SISTEMA_PROPOSTA[tipo]], sub: FRASE_SISTEMA_PROPOSTA[tipo] });
  for (const t of ["modulo", "inversor", "bateria", "outro"] as const) {
    const cs = s.componentes.filter((c) => c.tipo === t);
    if (!cs.length) continue;
    const sub =
      t === "modulo"
        ? [`${numero(s.potenciaKwp, 2)} kWp no total`, s.geracao ? `geração média de ${numero(Math.round(s.geracao.kwhMes))} kWh/mês (${numero(Math.round(s.geracao.kwhMes * 12))} kWh/ano)` : null]
            .filter(Boolean)
            .join(" · ")
        : null;
    linhas.push({ rotulo: ROTULO_LINHA[t], itens: cs.map((c) => `${c.quantidade}x ${c.descricao}`), sub });
  }
  return (
    <View>
      {linhas.map((l, i) => (
        <View key={l.rotulo} style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: p.linha }} wrap={false}>
          <View style={{ width: 150, backgroundColor: p.fundoClaro, paddingVertical: 6, paddingHorizontal: 11, borderBottomWidth: i < linhas.length - 1 ? 1.5 : 0, borderBottomColor: "#FFFFFF" }}>
            <Text style={{ ...NEGRITO, fontSize: 9, color: p.escuro }}>{l.rotulo}</Text>
          </View>
          <View style={{ flex: 1, paddingVertical: 6, paddingHorizontal: 11 }}>
            {l.itens.map((it, k) => (
              <Text key={k} style={{ ...NEGRITO, fontSize: 9, color: p.escuro, marginTop: k ? 2 : 0 }}>
                {it}
              </Text>
            ))}
            {l.sub ? <Text style={{ fontSize: 7.5, color: p.suave, marginTop: 3, lineHeight: 1.35 }}>{l.sub}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function Garantias({ itens, p }: { itens: string[]; p: PaletaPdf }) {
  return (
    <View style={{ marginTop: 10 }} wrap={false}>
      <Text style={{ ...TITULO, fontSize: 12, color: p.escuro, marginBottom: 6 }}>Garantias</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {itens.map((g, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: p.escuro2, borderTopWidth: 2.5, borderTopColor: p.acento, borderRadius: 6, paddingVertical: 9, paddingHorizontal: 11 }}>
            <Text style={{ ...NEGRITO, fontSize: 8.5, color: "#FFFFFF", lineHeight: 1.35 }}>{g}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Lista({ titulo, itens, cor, p }: { titulo: string; itens: string[]; cor: string; p: PaletaPdf }) {
  return (
    <View style={{ flex: 1, backgroundColor: p.fundoClaro, borderRadius: 7, paddingVertical: 9, paddingHorizontal: 11 }}>
      <Text style={{ ...NEGRITO, fontSize: 7.5, letterSpacing: 0.8, color: cor, marginBottom: 5 }}>{titulo}</Text>
      {itens.map((it, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 6, marginTop: i ? 3 : 0 }}>
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: cor, marginTop: 3.5 }} />
          <Text style={{ flex: 1, fontSize: 8.5, color: p.escuro, lineHeight: 1.35 }}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

function Incluso({ dados, p }: { dados: DadosEmissaoSimples; p: PaletaPdf }) {
  const { incluso, exclusos } = dados.comercial;
  if (!incluso && !exclusos) return null;
  return (
    <View style={{ marginTop: 10 }} wrap={false}>
      <Text style={{ ...TITULO, fontSize: 12, color: p.escuro, marginBottom: 6 }}>O que está incluso</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {incluso ? <Lista titulo="INCLUSO" itens={incluso} cor={p.acentoTexto} p={p} /> : null}
        {exclusos ? <Lista titulo="NÃO INCLUSO" itens={exclusos} cor={p.suave} p={p} /> : null}
      </View>
    </View>
  );
}

function Etapas({ etapas, p }: { etapas: NonNullable<DadosEmissaoSimples["comercial"]["etapas"]>; p: PaletaPdf }) {
  const meia = 50 / etapas.length;
  return (
    <View style={{ marginTop: 12 }} wrap={false}>
      <Text style={{ ...TITULO, fontSize: 14, color: p.escuro, marginBottom: 8 }}>Do contrato à energia ligada</Text>
      <View style={{ position: "relative", flexDirection: "row" }}>
        {etapas.length > 1 ? <View style={{ position: "absolute", top: 11, left: `${meia}%`, right: `${meia}%`, borderTopWidth: 1.2, borderTopColor: p.cinzaBarra, borderStyle: "dashed" }} /> : null}
        {etapas.map((et, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center", paddingHorizontal: 4 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: p.escuro, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ ...TITULO, fontSize: 9, color: "#FFFFFF" }}>{i + 1}</Text>
            </View>
            <Text style={{ ...NEGRITO, fontSize: 9, color: p.escuro, marginTop: 6, textAlign: "center" }}>{et.titulo}</Text>
            {et.prazo ? <Text style={{ ...NEGRITO, fontSize: 7.5, color: p.acentoTexto, marginTop: 2, textAlign: "center" }}>{et.prazo}</Text> : null}
            {et.descricao ? <Text style={{ fontSize: 7.5, color: p.suave, marginTop: 2, lineHeight: 1.35, textAlign: "center" }}>{et.descricao}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function PosVenda({ itens, p }: { itens: string[]; p: PaletaPdf }) {
  return (
    <View style={{ marginTop: 10 }} wrap={false}>
      <Text style={{ ...TITULO, fontSize: 12, color: p.escuro, marginBottom: 6 }}>Depois da instalação</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {itens.map((it, i) => (
          <View key={i} style={{ flex: 1, flexDirection: "row", gap: 6, backgroundColor: p.fundoClaro, borderRadius: 7, padding: 9 }}>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: p.acento, marginTop: 3.5 }} />
            <Text style={{ flex: 1, fontSize: 8.5, color: p.escuro, lineHeight: 1.35 }}>{it}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** "Sobre a empresa": só o que a empresa escreveu nos blocos institucionais do modelo; seção vazia não aparece. */
function SecoesSobre({ inst, p }: { inst: Institucional; p: PaletaPdf }) {
  const caixa = { flex: 1, backgroundColor: p.fundoClaro, borderRadius: 7, padding: 9 } as const;
  const titulo = (t: string) => <Text style={{ ...TITULO, fontSize: 12, color: p.escuro, marginBottom: 7 }}>{t}</Text>;
  return (
    <View style={{ marginBottom: 14 }}>
      {inst.sobre ? (
        <View wrap={false}>
          {titulo("Quem somos")}
          <Text style={{ fontSize: 9, lineHeight: 1.5, color: p.escuro }}>{inst.sobre}</Text>
        </View>
      ) : null}
      {inst.numeros ? (
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }} wrap={false}>
          {inst.numeros.map((n, i) => (
            <View key={i} style={caixa}>
              <Text style={{ ...TITULO, fontSize: 14, color: p.acentoTexto }}>{n.valor}</Text>
              <Text style={{ fontSize: 7.5, color: p.suave, marginTop: 2 }}>{n.rotulo}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {inst.projetos ? (
        <View style={{ marginTop: 12 }} wrap={false}>
          {titulo("Projetos que já entregamos")}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {inst.projetos.map((pr, i) => (
              <View key={i} style={caixa}>
                <Text style={{ ...NEGRITO, fontSize: 9, color: p.escuro }}>{pr.titulo}</Text>
                {pr.descricao ? <Text style={{ fontSize: 7.5, color: p.suave, marginTop: 2 }}>{pr.descricao}</Text> : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {inst.depoimentos ? (
        <View style={{ marginTop: 12 }} wrap={false}>
          {titulo("O que nossos clientes dizem")}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {inst.depoimentos.map((d, i) => (
              <View key={i} style={caixa}>
                <Text style={{ fontSize: 8.5, lineHeight: 1.45, color: p.escuro }}>{`“${d.texto}”`}</Text>
                <Text style={{ ...NEGRITO, fontSize: 7.5, color: p.acentoTexto, marginTop: 5 }}>{d.nome}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {inst.equipe ? (
        <View style={{ marginTop: 12 }} wrap={false}>
          {titulo("Nossa equipe")}
          {inst.equipe.map((m, i) => (
            <Text key={i} style={{ fontSize: 8.5, color: p.escuro, marginTop: i ? 3 : 0 }}>
              <Text style={NEGRITO}>{m.registro ? `${m.nome} · ${m.registro}` : m.nome}</Text>
              {m.texto ? ` — ${m.texto}` : ""}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Seu investimento
// ---------------------------------------------------------------------------

function FaixaValor({ dados, p }: { dados: DadosEmissaoSimples; p: PaletaPdf }) {
  const { valor, aVista } = valorAVistaDaEmissao(dados);
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: p.escuro, borderLeftWidth: 4, borderLeftColor: p.acento, borderRadius: 7, paddingVertical: 12, paddingHorizontal: 16 }} wrap={false}>
      <View>
        <Text style={{ ...NEGRITO, fontSize: 7.5, letterSpacing: 1.2, color: "#FFFFFF" }}>{aVista ? "VALOR À VISTA · SISTEMA INSTALADO" : "INVESTIMENTO · SISTEMA INSTALADO"}</Text>
        <Text style={{ ...TITULO, fontSize: 26, color: "#FFFFFF", marginTop: 4 }}>{formatarMoeda(valor)}</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ ...NEGRITO, fontSize: 8.5, color: p.acentoClaro }}>{`Proposta nº ${dados.emissao.versao}`}</Text>
        <Text style={{ ...NEGRITO, fontSize: 8.5, color: p.acentoClaro, marginTop: 3 }}>{`Válida até ${dataBr(dados.comercial.validadeAte)}`}</Text>
      </View>
    </View>
  );
}

/** QR code desenhado em vetor (nítido em qualquer zoom), uma faixa por sequência de módulos escuros na linha. */
function QrCodePdf({ texto, tamanho }: { texto: string; tamanho: number }) {
  const { modules } = QRCode.create(texto, { errorCorrectionLevel: "M" });
  const n = modules.size;
  const faixas: { x: number; y: number; w: number }[] = [];
  for (let y = 0; y < n; y++) {
    let inicio = -1;
    for (let x = 0; x <= n; x++) {
      const escuro = x < n && modules.get(y, x);
      if (escuro && inicio < 0) inicio = x;
      if (!escuro && inicio >= 0) {
        faixas.push({ x: inicio, y, w: x - inicio });
        inicio = -1;
      }
    }
  }
  const borda = 2;
  return (
    <Svg width={tamanho} height={tamanho} viewBox={`0 0 ${n + borda * 2} ${n + borda * 2}`}>
      <Rect x={0} y={0} width={n + borda * 2} height={n + borda * 2} fill="#FFFFFF" />
      {faixas.map((f, i) => (
        <Rect key={i} x={f.x + borda} y={f.y + borda} width={f.w} height={1} fill="#000000" />
      ))}
    </Svg>
  );
}

/** Fechamento: próximos passos, WhatsApp e validade; com QR do WhatsApp quando o número é um telefone válido. */
function Fechamento({ dados, p }: { dados: DadosEmissaoSimples; p: PaletaPdf }) {
  const link = temConteudoV6(dados) ? linkWhatsappDaProposta(dados) : null;
  return (
    <View style={{ marginTop: 16, flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: p.escuro, borderLeftWidth: 4, borderLeftColor: p.acento, borderRadius: 7, paddingVertical: 13, paddingHorizontal: 16 }} wrap={false}>
      {link ? (
        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 5, padding: 4 }}>
          <QrCodePdf texto={link} tamanho={62} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ ...TITULO, fontSize: 14, color: "#FFFFFF" }}>Vamos tirar o seu projeto do papel?</Text>
        <Text style={{ fontSize: 8.5, color: p.sobreEscuro, marginTop: 4, lineHeight: 1.35 }}>
          {link ? "Aponte a câmera para o QR code e fale com o seu consultor pelo WhatsApp." : "Fale com o seu consultor para tirar dúvidas e avançar com a sua proposta."}
        </Text>
        {dados.identidade.whatsapp || dados.identidade.nomeExibicao ? (
          <Text style={{ ...NEGRITO, fontSize: 9, color: "#FFFFFF", marginTop: 5 }}>
            {[dados.identidade.nomeExibicao, dados.identidade.whatsapp ? `WhatsApp ${dados.identidade.whatsapp}` : ""].filter(Boolean).join(" · ")}
          </Text>
        ) : null}
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontSize: 8.5, color: p.sobreEscuro }}>Proposta válida até</Text>
        <Text style={{ ...TITULO, fontSize: 12, color: p.acentoClaro, marginTop: 2 }}>{dataBr(dados.comercial.validadeAte)}</Text>
      </View>
    </View>
  );
}

function SecaoInvestimento({ dados, p }: { dados: DadosEmissaoSimples; p: PaletaPdf }) {
  const economia = economiaDaEmissao(dados);
  const linhasTexto = dados.esquema === 4 ? linhasCondicoesPagamento(dados) : [];
  // Condições curtas (sem o Personalizado e com poucas opções) ficam no mesmo bloco do título e do valor, que nunca se
  // separam; as longas podem abrir a folha seguinte sozinhas, sem que um bloco passe da folha.
  const secoes = dados.esquema !== 4 ? secoesCondicoesEmitidas(dados.comercial.condicoesPagamento).filter((x) => x.modalidade !== "aVista") : [];
  const curtas = !secoes.some((x) => x.modalidade === "personalizado") && secoes.reduce((a, x) => a + x.itens.length, 0) <= 14 && linhasTexto.length <= 6;
  const condicoes =
    dados.esquema !== 4 ? (
        <CondicoesPagamentoPdf condicoes={dados.comercial.condicoesPagamento} p={p} parcelaEconomia={parcelaEconomiaDaEmissao(dados)} />
      ) : linhasTexto.length ? (
        // Esquema 4 (texto livre): uma opção por linha.
        <View style={{ marginTop: 12 }} wrap={false}>
          <Text style={{ ...TITULO, fontSize: 13, color: p.escuro, marginBottom: 6 }}>Condições de pagamento</Text>
          {linhasTexto.map((l, i) => (
            <Text key={i} style={{ fontSize: 9, color: p.escuro, marginTop: i ? 3 : 0 }}>{`• ${l}`}</Text>
          ))}
        </View>
      ) : null;
  const cabeca = (
    <>
      <TituloSecao sobre="INVESTIMENTO E PRÓXIMOS PASSOS" titulo="Seu investimento." p={p} />
      <FaixaValor dados={dados} p={p} />
    </>
  );
  return (
    <>
      {curtas ? (
        <View wrap={false}>
          {cabeca}
          {condicoes}
        </View>
      ) : (
        <>
          <View wrap={false}>{cabeca}</View>
          {condicoes}
        </>
      )}
      {economia ? (
        <View style={{ marginTop: 16 }}>
          <RetornoPdf economia={economia} p={p} />
        </View>
      ) : null}
      <Fechamento dados={dados} p={p} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Documento
// ---------------------------------------------------------------------------

export function PropostaSimplesPdfDocument({ dados, imagens }: { dados: DadosEmissaoSimples; imagens: ImagensDoPdf }) {
  const p = paletaDaEmpresa(dados.identidade.corPrimaria, dados.identidade.corDestaque);
  const institucional = temConteudoV6(dados) ? dados.institucional : null;
  const posVenda = temConteudoV6(dados) ? dados.comercial.posVenda : null;
  const mensal = mensalDaEmissao(dados);
  const comEconomia = economiaDaEmissao(dados) != null;
  return (
    <Document title={`Proposta - ${dados.cliente.nome}`}>
      <Capa dados={dados} imagens={imagens} p={p} />
      <Page size="A4" style={{ backgroundColor: "#FFFFFF", fontFamily: "Inter", color: p.escuro, paddingTop: 84, paddingBottom: 62, paddingHorizontal: MARGEM }}>
        <Faixa p={p} />
        <Topo dados={dados} imagens={imagens} p={p} />
        {institucional ? <SecoesSobre inst={institucional} p={p} /> : null}
        <TituloSecao sobre="EQUIPAMENTOS, GARANTIAS E GERAÇÃO" titulo="O que você recebe." p={p} />
        <TabelaProjeto dados={dados} p={p} />
        {dados.comercial.garantias ? <Garantias itens={dados.comercial.garantias} p={p} /> : null}
        <Incluso dados={dados} p={p} />
        {mensal ? (
          <View style={{ marginTop: 12 }}>
            <SecaoGeracaoMensal mensal={mensal} p={p} />
          </View>
        ) : null}
        {dados.comercial.etapas ? <Etapas etapas={dados.comercial.etapas} p={p} /> : null}
        {posVenda ? <PosVenda itens={posVenda} p={p} /> : null}
        {/* O investimento vem depois de tudo o que o cliente recebe. Com economia, abre folha própria; na rápida, segue
            na mesma folha quando cabe. Título e valor nunca se separam (nem das condições curtas); nunca o bloco inteiro,
            que no pior caso passa de uma folha. */}
        <View break={comEconomia} style={{ marginTop: comEconomia ? 0 : 16 }}>
          <SecaoInvestimento dados={dados} p={p} />
        </View>
        <Rodape dados={dados} p={p} />
      </Page>
    </Document>
  );
}
