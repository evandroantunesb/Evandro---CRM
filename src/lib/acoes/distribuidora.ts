"use server";

import { z } from "zod";
import { distribuidoraDoMunicipio } from "@/lib/distribuidora-municipio";
import { NEGOCIOS } from "@/lib/permissoes";
import { exigirPapel } from "@/lib/sessao";
import { criarClienteServidor } from "@/lib/supabase/server";

const esquema = z.object({
  ibge: z.string().trim().regex(/^\d{7}$/).nullish(),
  cidade: z.string().trim().max(120).nullish(),
  uf: z.string().trim().max(2).nullish(),
});

/**
 * Distribuidora sugerida para o local do cliente (novo negócio): a sigla da tabela de tarifas quando a distribuidora tem
 * tarifa oficial (casada pelo CNPJ), senão a sigla da ANEEL, que vai como texto, igual a uma distribuidora digitada.
 */
export async function sugerirDistribuidora(local: z.input<typeof esquema>): Promise<string | null> {
  await exigirPapel(...NEGOCIOS);
  const dados = esquema.safeParse(local);
  if (!dados.success) return null;
  const achada = distribuidoraDoMunicipio(dados.data);
  if (!achada) return null;
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("tarifas_gd_aneel").select("distribuidora").eq("cnpj", achada.cnpj).limit(1).maybeSingle();
  return data?.distribuidora ?? (achada.sigla || null);
}
