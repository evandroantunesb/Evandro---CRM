import { Text, View } from "@react-pdf/renderer";
import { legendaConsumo, MESES_ABREV, NOTA_GERACAO_MENSAL, resumoGeracaoMensal, type SerieMensal } from "@/lib/geracao-mensal";
import type { PaletaPdf } from "./pdf-simples";

/**
 * "Geração e consumo mês a mês" do PDF (prévia em fundo branco aprovada pelo Evandro em 30/11/2026): uma barra por mês
 * com a geração escrita em cima e o consumo como uma marca tracejada em cada mês (na mesma altura quando é a média).
 * Só com os dados congelados na emissão.
 */

const TITULO = { fontFamily: "Manrope", fontWeight: 800 } as const;
const NEGRITO = { fontFamily: "Inter", fontWeight: 600 } as const;
const ALTURA = 82;

export function SecaoGeracaoMensal({ mensal, p }: { mensal: SerieMensal; p: PaletaPdf }) {
  const maximo = Math.max(...mensal.geracaoKwh, ...mensal.consumoKwh) * 1.15 || 1;
  const h = (v: number) => Math.max(1, (v / maximo) * ALTURA);
  return (
    <View wrap={false}>
      <Text style={{ ...TITULO, fontSize: 14, color: p.escuro }}>Geração e consumo mês a mês</Text>
      <View style={{ flexDirection: "row", height: ALTURA + 12, marginTop: 10, borderBottomWidth: 1, borderBottomColor: p.linha }}>
        {mensal.geracaoKwh.map((g, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", position: "relative" }}>
            <Text style={{ ...NEGRITO, fontSize: 7, color: p.escuro, marginBottom: 2 }}>{g.toLocaleString("pt-BR")}</Text>
            <View style={{ width: "62%", height: h(g), backgroundColor: p.acento, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
            {/* Consumo do mês: marca tracejada na altura do consumo. */}
            <View style={{ position: "absolute", left: 1, right: 1, bottom: h(mensal.consumoKwh[i] ?? 0), borderTopWidth: 1.2, borderTopColor: p.escuro, borderStyle: "dashed" }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", marginTop: 3 }}>
        {MESES_ABREV.map((m) => (
          <Text key={m} style={{ flex: 1, textAlign: "center", fontSize: 7, color: p.suave }}>
            {m}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 14, marginTop: 6, alignItems: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: p.acento }} />
          <Text style={{ fontSize: 7.5, color: p.suave }}>Geração estimada</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <View style={{ width: 12, borderTopWidth: 1.2, borderTopColor: p.escuro, borderStyle: "dashed" }} />
          <Text style={{ fontSize: 7.5, color: p.suave }}>{legendaConsumo(mensal)}</Text>
        </View>
        <Text style={{ fontSize: 7.5, color: p.escuro, marginLeft: "auto" }}>{resumoGeracaoMensal(mensal)}</Text>
      </View>
      <Text style={{ fontSize: 7.5, color: p.suave, marginTop: 6, lineHeight: 1.4 }}>{NOTA_GERACAO_MENSAL}</Text>
    </View>
  );
}
