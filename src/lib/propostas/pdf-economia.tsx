import { Text, View } from "@react-pdf/renderer";
import { textoPaybackAnosMeses } from "@/lib/projecao-exibicao";
import { paybackDepoisDoHorizonte, textoPremissasEconomia, type EconomiaEmitida } from "./economia-emissao";
import type { PaletaPdf } from "./pdf-simples";

/**
 * Retorno do investimento no PDF (prévia em fundo branco aprovada pelo Evandro em 30/11/2026): "Seu sistema se paga em"
 * com uma barra por ano da economia acumulada contra a linha tracejada do investimento; cinza enquanto paga, cor de
 * destaque depois. Sem payback ou sem o bloco de retorno no modelo, só a economia acumulada e as premissas (nunca
 * "0 meses" nem número inventado).
 */

const TITULO = { fontFamily: "Manrope", fontWeight: 800 } as const;
const NEGRITO = { fontFamily: "Inter", fontWeight: 600 } as const;
const ALTURA = 92;

const reais = (v: number) => `${v < 0 ? "−" : ""}R$ ${Math.abs(Math.round(v)).toLocaleString("pt-BR")}`;

/** Economia acumulada ano a ano, já descontada a troca do inversor (= saldo + investimento). */
export function economiaAcumulada(e: EconomiaEmitida): number[] {
  let soma = 0;
  return e.anos.map((a) => (soma += a.economia - a.trocaInversor));
}

function Grafico({ e, p }: { e: EconomiaEmitida; p: PaletaPdf }) {
  const acum = economiaAcumulada(e);
  const maximo = Math.max(e.investimento, ...acum) * 1.15;
  const h = (v: number) => Math.max(1, (Math.max(v, 0) / maximo) * ALTURA);
  const n = acum.length;
  const passoRotulo = n <= 10 ? 1 : 5;
  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ flexDirection: "row", height: ALTURA + 12, borderBottomWidth: 1, borderBottomColor: p.linha, position: "relative" }}>
        {acum.map((v, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end" }}>
            {i === n - 1 ? <Text style={{ ...NEGRITO, fontSize: 7.5, color: p.escuro, marginBottom: 2 }}>{`R$ ${Math.round(v / 1000).toLocaleString("pt-BR")} mil`}</Text> : null}
            <View style={{ width: "58%", height: h(v), backgroundColor: v >= e.investimento ? p.acento : p.cinzaBarra, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
          </View>
        ))}
        <View style={{ position: "absolute", left: 0, right: 0, bottom: h(e.investimento), borderTopWidth: 1.2, borderTopColor: p.escuro, borderStyle: "dashed" }} />
        <Text style={{ position: "absolute", left: 2, width: 220, bottom: h(e.investimento) + 3, ...NEGRITO, fontSize: 7.5, color: p.escuro, paddingHorizontal: 2 }}>
          {`Investimento: ${reais(e.investimento)}`}
        </Text>
      </View>
      <View style={{ flexDirection: "row", marginTop: 3 }}>
        {e.anos.map((a) => (
          <Text key={a.ano} style={{ flex: 1, textAlign: "center", fontSize: 6.8, color: p.suave }}>
            {a.ano === 1 || a.ano % passoRotulo === 0 ? `${a.ano}º ano` : ""}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 14, marginTop: 6 }}>
        {(
          [
            [p.cinzaBarra, "Ainda pagando o sistema"],
            [p.acento, "Sistema já pago: a economia fica com você"],
          ] as const
        ).map(([cor, texto]) => (
          <View key={texto} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: cor }} />
            <Text style={{ fontSize: 7.5, color: p.suave }}>{texto}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function RetornoPdf({ economia, p }: { economia: EconomiaEmitida; p: PaletaPdf }) {
  const N = economia.horizonteAnos;
  const payback = textoPaybackAnosMeses(economia.paybackMeses);
  const comGrafico = economia.blocos.retorno && payback != null;
  const depois = paybackDepoisDoHorizonte(economia);
  return (
    <View wrap={false} style={{ borderTopWidth: 1, borderTopColor: p.linha, paddingTop: 10 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
        <View>
          <Text style={{ ...NEGRITO, fontSize: 7.5, letterSpacing: 1.2, color: p.acentoTexto }}>{payback ? "SEU SISTEMA SE PAGA EM" : "SUA ECONOMIA"}</Text>
          <Text style={{ ...TITULO, fontSize: 24, color: p.escuro, marginTop: 3 }}>{payback ?? `${reais(economia.economiaMensal)} por mês`}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ fontSize: 8, color: p.suave }}>{`Economia acumulada em ${N} anos`}</Text>
          <Text style={{ ...TITULO, fontSize: 12, color: p.escuro, marginTop: 2 }}>{reais(economia.economiaNoHorizonte)}</Text>
        </View>
      </View>
      {comGrafico ? <Grafico e={economia} p={p} /> : null}
      {comGrafico && depois ? (
        <Text style={{ ...NEGRITO, fontSize: 8, color: p.escuro, marginTop: 5 }}>{`O sistema se paga em ${payback}, depois do período mostrado. A partir daí, a economia fica com você.`}</Text>
      ) : null}
      <Text style={{ fontSize: 7.5, color: p.suave, marginTop: 6, lineHeight: 1.4 }}>{textoPremissasEconomia(economia)}</Text>
    </View>
  );
}
