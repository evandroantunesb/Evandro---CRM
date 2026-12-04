import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { carregarLeadsParados } from "@/lib/leads-parados";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Cliente falso do Supabase: cada tabela é uma lista de linhas; `range` fatia como o PostgREST (e `.in`/`.lt` filtram),
 * com o teto de 1000 linhas por resposta. `falhar` faz a consulta daquela tabela devolver erro.
 */
function clienteFalso(tabelas: Record<string, Record<string, unknown>[]>, falhar: string[] = []) {
  const chamadas: { tabela: string; de: number; ate: number }[] = [];
  const cliente = {
    from(tabela: string) {
      let linhas = tabelas[tabela] ?? [];
      const construtor = {
        select: () => construtor,
        eq: () => construtor,
        is: () => construtor,
        lt: (coluna: string, valor: string) => {
          linhas = linhas.filter((l) => new Date(l[coluna] as string) < new Date(valor));
          return construtor;
        },
        in: (coluna: string, valores: string[]) => {
          linhas = linhas.filter((l) => valores.includes(l[coluna] as string));
          return construtor;
        },
        order: () => construtor,
        range: (de: number, ate: number) => {
          chamadas.push({ tabela, de, ate });
          if (falhar.includes(tabela)) return Promise.resolve({ data: null, error: { message: "falhou" } });
          return Promise.resolve({ data: linhas.slice(de, Math.min(ate + 1, de + 1000)), error: null });
        },
      };
      return construtor;
    },
  };
  return { cliente: cliente as unknown as SupabaseClient<Database>, chamadas };
}

const DIA = 86_400_000;
const antes = (dias: number) => new Date(Date.now() - dias * DIA).toISOString();

const negocio = (i: number, diasEtapa: number) => ({
  id: `n${i}`,
  numero: i,
  titulo: `Negócio ${i}`,
  etapa_desde: antes(diasEtapa),
  responsavel_id: null,
  contatos: { nome: `Cliente ${i}` },
});

describe("carregarLeadsParados", () => {
  it("lê todas as páginas de negócios (passa de 1000) e só traz quem mudou de etapa antes do limite", async () => {
    const negocios = Array.from({ length: 2500 }, (_, i) => negocio(i, 30)).concat([negocio(9000, 1)]);
    const { cliente, chamadas } = clienteFalso({ negocios, notas: [] });
    const parados = await carregarLeadsParados(cliente, "e1", { diasLimite: 7 });
    expect(parados).toHaveLength(2500);
    expect(parados.some((p) => p.id === "n9000")).toBe(false);
    expect(chamadas.filter((c) => c.tabela === "negocios").map((c) => c.de)).toEqual([0, 1000, 2000]);
  });

  it("pagina as notas: uma nota recente depois da linha 1000 ainda tira o negócio dos parados", async () => {
    const negocios = [negocio(1, 30), negocio(2, 30)];
    // Mil notas antigas do negócio 1 e, na página seguinte, a nota nova do negócio 2.
    const notas = [
      ...Array.from({ length: 1000 }, () => ({ negocio_id: "n1", created_at: antes(20) })),
      { negocio_id: "n2", created_at: antes(1) },
    ];
    const { cliente, chamadas } = clienteFalso({ negocios, notas });
    const parados = await carregarLeadsParados(cliente, "e1", { diasLimite: 7 });
    expect(parados.map((p) => p.id)).toEqual(["n1"]);
    expect(chamadas.filter((c) => c.tabela === "notas")).toHaveLength(2);
  });

  it("uma nota nova depois de `etapa_desde` conta como atividade", async () => {
    const { cliente } = clienteFalso({ negocios: [negocio(1, 30)], notas: [{ negocio_id: "n1", created_at: antes(2) }] });
    expect(await carregarLeadsParados(cliente, "e1", { diasLimite: 7 })).toEqual([]);
  });

  it("devolve a última atividade e ordena do mais parado ao menos parado", async () => {
    const negocios = [negocio(1, 10), negocio(2, 30)];
    const notas = [{ negocio_id: "n1", created_at: antes(9) }];
    const { cliente } = clienteFalso({ negocios, notas });
    const parados = await carregarLeadsParados(cliente, "e1", { diasLimite: 7 });
    expect(parados.map((p) => p.id)).toEqual(["n2", "n1"]);
    expect(parados[1].ultimaAtividadeEm).toBe(notas[0].created_at);
  });

  it("lança o erro da consulta de negócios", async () => {
    const { cliente } = clienteFalso({ negocios: [negocio(1, 30)] }, ["negocios"]);
    await expect(carregarLeadsParados(cliente, "e1")).rejects.toThrow(/negócios/);
  });

  it("lança o erro da consulta de notas, em vez de devolver lista vazia ou marcar parado por engano", async () => {
    const { cliente } = clienteFalso({ negocios: [negocio(1, 30)], notas: [] }, ["notas"]);
    await expect(carregarLeadsParados(cliente, "e1")).rejects.toThrow(/notas/);
  });
});
