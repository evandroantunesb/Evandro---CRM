// E0 — a interface nunca afirma compatibilidade técnica sem uma validação real.
// Antes: o assistente de novo negócio exibia sempre "Combinação compatível · MPPT validado · Voc validado"
// e um botão que mostrava alertas de exemplo, sem nenhuma conferência por trás. Depois veio o aviso
// "Compatibilidade técnica não verificada", que saiu em 30/11/2026 a pedido do Evandro: a conferência técnica do
// kit é da engenharia de cada empresa, e o Raion não fala dela (nem que confere, nem que não confere).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function arquivosFonte(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivosFonte(caminho);
    return /\.(ts|tsx)$/.test(nome) && !caminho.includes("database.types") ? [caminho] : [];
  });
}

const fontes = arquivosFonte("src").map((caminho) => ({ caminho, texto: readFileSync(caminho, "utf8") }));
const FORMULARIO = join("src", "app", "(app)", "negocios", "novo", "formulario.tsx");

// Afirmações de validação ou compatibilidade que só podem existir quando calculadas de verdade.
const AFIRMACOES_FIXAS = [
  /MPPT validado/i,
  /Voc validado/i,
  /Combinação compatível/i,
  /Combinação incompatível/i,
  /Overload acima do recomendado/i,
  /exemplos? de alerta técnico/i,
];

describe("compatibilidade técnica: nenhum texto fixo de validação", () => {
  it("nenhum arquivo de src afirma compatibilidade, MPPT ou Voc validados", () => {
    const achados = fontes.flatMap(({ caminho, texto }) => AFIRMACOES_FIXAS.filter((re) => re.test(texto)).map((re) => `${caminho}: ${re}`));
    expect(achados).toEqual([]);
  });

  it("o assistente de novo negócio não fala de compatibilidade técnica", () => {
    const formulario = readFileSync(FORMULARIO, "utf8");
    expect(formulario).not.toContain("Compatibilidade técnica não verificada");
    expect(formulario).not.toContain("mostrarAlertasExemplo");
  });

  it("o inversor não aparece como 'exemplo de catálogo'", () => {
    expect(readFileSync(FORMULARIO, "utf8")).not.toContain("exemplo de catálogo");
  });
});
