import { Text, View } from "@react-pdf/renderer";
import { secoesCondicoesEmitidas, type SecaoCondicao } from "@/lib/condicoes-pagamento-exibicao";
import type { CondicoesEmitidas } from "@/lib/condicoes-pagamento-proposta";
import type { PaletaPdf } from "./pdf-simples";

const TITULO = { fontFamily: "Manrope", fontWeight: 800 } as const;
const NEGRITO = { fontFamily: "Inter", fontWeight: 600 } as const;

/**
 * Condições de parcelamento da proposta (prévia em fundo branco aprovada pelo Evandro em 30/11/2026): um cartão por
 * modalidade, lado a lado. O à vista não aparece aqui: o valor à vista já é a faixa do investimento (com o desconto,
 * quando houver). No esquema 9 com economia e financiamento, a frase da parcela × economia (já pronta na emissão) vem
 * logo abaixo; a observação da empresa, por último.
 */
export function CondicoesPagamentoPdf({ condicoes, p, parcelaEconomia = null }: { condicoes: CondicoesEmitidas; p: PaletaPdf; parcelaEconomia?: string | null }) {
  const secoes = secoesCondicoesEmitidas(condicoes).filter((s) => s.modalidade !== "aVista");
  if (!secoes.length && !condicoes.observacao) return null;
  const temFinanciamento = secoes.some((s) => s.modalidade === "financiamento");
  return (
    <View wrap={false} style={{ marginTop: 12 }}>
      {secoes.length ? (
        <>
          <Text style={{ ...TITULO, fontSize: 13, color: p.escuro, textAlign: "center" }}>Condições de parcelamento</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 8 }}>
            {secoes.map((s) => (
              <Modalidade key={s.modalidade} secao={s} p={p} largura={secoes.length === 1 ? "62%" : "48.8%"} />
            ))}
          </View>
        </>
      ) : null}
      {parcelaEconomia && temFinanciamento ? (
        <Text style={{ fontSize: 8, lineHeight: 1.35, color: p.escuro, backgroundColor: p.fundoClaro, borderLeftWidth: 2, borderLeftColor: p.acento, borderRadius: 4, paddingVertical: 5, paddingHorizontal: 8, marginTop: 8 }}>
          {parcelaEconomia}
        </Text>
      ) : null}
      {condicoes.observacao ? <Text style={{ fontSize: 8, color: p.suave, marginTop: 6, lineHeight: 1.35 }}>{condicoes.observacao}</Text> : null}
    </View>
  );
}

function Modalidade({ secao, p, largura }: { secao: SecaoCondicao; p: PaletaPdf; largura: string }) {
  const personalizado = secao.modalidade === "personalizado";
  return (
    <View style={{ width: largura, backgroundColor: p.fundoClaro, borderTopWidth: 2.5, borderTopColor: p.acento, borderRadius: 6, paddingVertical: 9, paddingHorizontal: 11 }}>
      <Text style={{ ...TITULO, fontSize: 11, color: p.escuro, textAlign: "center" }}>{secao.titulo}</Text>
      {secao.subtitulo ? <Text style={{ fontSize: 7.5, color: p.suave, textAlign: "center", marginTop: 2 }}>{secao.subtitulo}</Text> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 12, rowGap: 3, marginTop: 6 }}>
        {secao.itens.map((it, i) => (
          <View key={i} style={personalizado ? { width: "46%" } : {}}>
            <Text style={{ ...NEGRITO, fontSize: 10, color: p.escuro, textAlign: "center" }}>{it.valor}</Text>
            {it.detalhe ? <Text style={{ fontSize: 7, color: p.suave, textAlign: "center" }}>{it.detalhe}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}
