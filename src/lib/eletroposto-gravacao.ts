import "server-only";
import { z } from "zod";
import {
  MAX_OPCOES_ELETROPOSTO,
  PRECO_MAX_ELETROPOSTO,
  potenciaValida,
  registroDasOpcoes,
  valorDoNegocio,
  whatsappValido,
  type OpcaoEletroposto,
} from "@/lib/eletroposto";
import { lerNumeroBr } from "@/lib/formatacao";
import { mensagemErro } from "@/lib/erros";
import { completarContato, type AvisoCriacao } from "@/lib/negocio-dados";
import type { Atual, ResultadoCriacao } from "@/lib/negocios-gravacao";
import { ESCOLHER_RESPONSAVEL_NEGOCIO, PROPOSTA_E_CONTRATO, pode } from "@/lib/permissoes";
import type { SupabaseServidor } from "@/lib/supabase/server";
import type { ResultadoAcao } from "@/lib/tipos";

/**
 * Núcleo da gravação do negócio de eletroposto (como `negocios-gravacao.ts` para o solar): o cliente vem por
 * parâmetro, as ações em `@/lib/acoes/eletroposto.ts` cuidam de sessão e revalidação. A proposta é por potência
 * (30/11/2026): de uma a três opções, cada uma com a potência em kW e o preço à vista que o vendedor informa,
 * congeladas no registro (`modelos` guarda as potências; `precos`, o preço de cada).
 */

const uuidOpcional = z
  .string()
  .optional()
  .transform((v) => (v ? v : null))
  .pipe(z.string().uuid().nullable());

const simNao = (rotulo: string) =>
  z.enum(["sim", "nao"], { error: `Informe se o cliente ${rotulo}.` }).transform((v) => v === "sim");

const esquemaNovo = z.object({
  funil_id: z.string().uuid(),
  etapa_id: uuidOpcional,
  origem_id: uuidOpcional,
  responsavel_id: uuidOpcional,
  contato_id: uuidOpcional,
  contato_tipo: z.enum(["pf", "pj"]).default("pj"),
  contato_nome: z.string().trim().max(100, "Nome muito longo (máximo de 100 caracteres).").optional(),
  contato_telefone: z.string().trim().optional(),
  contato_endereco: z.string().trim().max(240, "Endereço muito longo (máximo de 240 caracteres).").optional(),
  local_proprio: simNao("tem local próprio para a instalação"),
  usina_fv: simNao("tem usina fotovoltaica para fornecer a energia"),
});

export const MENSAGEM_SEM_OPCAO = "Informe pelo menos uma potência de carregador, com o preço.";

/**
 * Opções do formulário (campos `potencia` e `preco` repetidos, na mesma ordem): linha toda vazia é ignorada; potência
 * de 1 a 999 kW, sem repetir; preço à vista positivo. Volta as opções por potência crescente, ou a mensagem do erro.
 */
export function opcoesDoFormulario(formData: FormData): { ok: true; opcoes: OpcaoEletroposto[] } | { ok: false; mensagem: string } {
  const potencias = formData.getAll("potencia").map((v) => String(v).trim());
  const precos = formData.getAll("preco").map((v) => String(v).trim());
  const opcoes: OpcaoEletroposto[] = [];
  for (let i = 0; i < Math.max(potencias.length, precos.length); i++) {
    const textoPotencia = potencias[i] ?? "";
    const textoPreco = precos[i] ?? "";
    if (!textoPotencia && !textoPreco) continue;
    const potenciaKw = /^\d+$/.test(textoPotencia) ? Number(textoPotencia) : NaN;
    if (!potenciaValida(potenciaKw)) return { ok: false, mensagem: "Informe a potência do carregador em kW (número inteiro de 1 a 999)." };
    const preco = lerNumeroBr(textoPreco);
    if (preco == null || !(preco > 0) || preco > PRECO_MAX_ELETROPOSTO) return { ok: false, mensagem: `Informe o preço à vista do carregador de ${potenciaKw} kW.` };
    if (opcoes.some((o) => o.potenciaKw === potenciaKw)) return { ok: false, mensagem: `A potência de ${potenciaKw} kW está repetida na proposta.` };
    opcoes.push({ potenciaKw, preco: Math.round(preco * 100) / 100 });
  }
  if (!opcoes.length) return { ok: false, mensagem: MENSAGEM_SEM_OPCAO };
  if (opcoes.length > MAX_OPCOES_ELETROPOSTO) return { ok: false, mensagem: `A proposta leva no máximo ${MAX_OPCOES_ELETROPOSTO} potências.` };
  return { ok: true, opcoes: opcoes.sort((a, b) => a.potenciaKw - b.potenciaKw) };
}

/** Mesmos preços por potência, sem depender da ordem das chaves (o jsonb reordena). */
function mesmosPrecos(gravados: unknown, novos: Record<string, number>): boolean {
  const tabela = gravados && typeof gravados === "object" ? (gravados as Record<string, unknown>) : {};
  const chaves = Object.keys(novos);
  return Object.keys(tabela).length === chaves.length && chaves.every((k) => tabela[k] === novos[k]);
}

/**
 * Cria o contato (ou completa o existente), o negócio de eletroposto e o registro com as potências e a proposta.
 * O SDR cria sem potências (sem preço nem proposta, que ele não vê): o vendedor informa depois, na ficha.
 */
export async function criarNegocioEletropostoComCliente(supabase: SupabaseServidor, atual: Atual, formData: FormData): Promise<ResultadoCriacao> {
  const dados = esquemaNovo.safeParse(Object.fromEntries(formData));
  if (!dados.success) return { ok: false, mensagem: dados.error.issues[0].message };
  const d = dados.data;
  const escolheModelos = pode(atual.papel, PROPOSTA_E_CONTRATO);
  let opcoes: OpcaoEletroposto[] = [];
  if (escolheModelos) {
    const lidas = opcoesDoFormulario(formData);
    if (!lidas.ok) return { ok: false, mensagem: lidas.mensagem };
    opcoes = lidas.opcoes;
  }
  const endereco = d.contato_endereco || null;
  if (!d.contato_id && !endereco) return { ok: false, mensagem: "Informe o endereço do cliente." };

  const avisos: AvisoCriacao[] = [];
  let contatoId = d.contato_id;
  let contatoCriado: string | undefined;
  let nomeCliente = d.contato_nome ?? "";
  if (contatoId) {
    const { data: existente } = await supabase.from("contatos").select("id, nome, endereco, cidade, uf").eq("id", contatoId).maybeSingle();
    if (!existente) return { ok: false, mensagem: "Contato não encontrado." };
    nomeCliente = existente.nome;
    const { alteracoes, divergentes } = completarContato(existente, { endereco, cidade: null, uf: null });
    if (divergentes.length) avisos.push("contato_mantido");
    if (Object.keys(alteracoes).length) {
      const { data, error } = await supabase.from("contatos").update(alteracoes).eq("id", contatoId).select("id");
      if (error || !data?.length) avisos.push("contato");
    }
  } else {
    if (!d.contato_nome || d.contato_nome.length < 2) return { ok: false, mensagem: "Informe o nome do cliente." };
    if (!d.contato_telefone || !whatsappValido(d.contato_telefone)) {
      return { ok: false, mensagem: "WhatsApp inválido. Informe DDD e celular no formato (45) 99999-9999." };
    }
    const { data: contato, error } = await supabase
      .from("contatos")
      .insert({ empresa_id: atual.empresaId, tipo: d.contato_tipo, nome: d.contato_nome, telefone: d.contato_telefone, endereco })
      .select("id")
      .single();
    if (error || !contato) return { ok: false, mensagem: "Não foi possível salvar o contato." };
    contatoId = contatoCriado = contato.id;
  }

  // Etapa pré-selecionada (coluna do Kanban), se for do funil e estiver ativa; senão a etapa inicial do funil.
  let etapaId = d.etapa_id;
  if (etapaId) {
    const { data: etapa } = await supabase.from("etapas").select("id").eq("id", etapaId).eq("funil_id", d.funil_id).eq("ativa", true).maybeSingle();
    etapaId = etapa?.id ?? null;
  }
  if (!etapaId) {
    const { data: etapaInicial } = await supabase
      .from("etapas")
      .select("id")
      .eq("funil_id", d.funil_id)
      .eq("ativa", true)
      .order("inicial", { ascending: false })
      .order("ordem")
      .limit(1)
      .maybeSingle();
    if (!etapaInicial) return { ok: false, mensagem: "O funil não tem etapas ativas.", contatoId: contatoCriado };
    etapaId = etapaInicial.id;
  }

  const { data: negocio, error } = await supabase
    .from("negocios")
    .insert({
      empresa_id: atual.empresaId,
      tipo: "eletroposto",
      titulo: `Eletroposto — ${nomeCliente.trim()}`.slice(0, 120),
      funil_id: d.funil_id,
      etapa_id: etapaId,
      origem_id: d.origem_id,
      // Só admin e gestor escolhem o responsável; os demais ficam como responsáveis.
      responsavel_id: pode(atual.papel, ESCOLHER_RESPONSAVEL_NEGOCIO) ? d.responsavel_id : null,
      valor: valorDoNegocio(opcoes),
      contato_id: contatoId,
    })
    .select("id")
    .single();
  if (error || !negocio) {
    return { ok: false, mensagem: mensagemErro(error, "Não foi possível criar o negócio."), contatoId: contatoCriado };
  }

  const { error: erroEletroposto } = await supabase.from("negocios_eletroposto").insert({
    negocio_id: negocio.id,
    empresa_id: atual.empresaId,
    local_proprio: d.local_proprio,
    usina_fv: d.usina_fv,
    ...registroDasOpcoes(opcoes),
    criado_por: atual.membroId,
    atualizado_por: atual.membroId,
  });
  if (erroEletroposto) avisos.push("eletroposto");

  return { ok: true, negocioId: negocio.id, empresaId: atual.empresaId, avisos };
}

const esquemaEdicao = z.object({
  negocioId: z.string().uuid(),
  local_proprio: simNao("tem local próprio para a instalação"),
  usina_fv: simNao("tem usina fotovoltaica para fornecer a energia"),
});

/**
 * Salva local próprio, usina FV e as potências da proposta (cria o registro se a criação não o gravou). Potências ou
 * preços diferentes renovam a data da proposta; os mesmos mantêm a data. O link é criado na primeira gravação de
 * potências e depois não muda. O SDR salva só local próprio e usina FV, e só enquanto não há proposta (RLS).
 */
export async function salvarEletropostoComCliente(supabase: SupabaseServidor, atual: Atual, formData: FormData): Promise<NonNullable<ResultadoAcao>> {
  const dados = esquemaEdicao.safeParse(Object.fromEntries(formData));
  if (!dados.success) return { ok: false, mensagem: dados.error.issues[0].message };
  const d = dados.data;
  const escolheModelos = pode(atual.papel, PROPOSTA_E_CONTRATO);
  let opcoes: OpcaoEletroposto[] = [];
  if (escolheModelos) {
    const lidas = opcoesDoFormulario(formData);
    if (!lidas.ok) return { ok: false, mensagem: lidas.mensagem };
    opcoes = lidas.opcoes;
  }

  const [{ data: negocio }, { data: registro, error: erroLeitura }] = await Promise.all([
    supabase.from("negocios").select("id, empresa_id, tipo").eq("id", d.negocioId).maybeSingle(),
    supabase.from("negocios_eletroposto").select("modelos, precos").eq("negocio_id", d.negocioId).maybeSingle(),
  ]);
  if (!negocio || negocio.tipo !== "eletroposto") return { ok: false, mensagem: "Negócio de eletroposto não encontrado." };
  if (erroLeitura) return { ok: false, mensagem: "Não foi possível ler o eletroposto. Nada foi alterado." };

  if (!escolheModelos) {
    const base = { local_proprio: d.local_proprio, usina_fv: d.usina_fv, atualizado_por: atual.membroId };
    const { error } = registro
      ? await supabase.from("negocios_eletroposto").update(base).eq("negocio_id", d.negocioId)
      : await supabase
          .from("negocios_eletroposto")
          .insert({ negocio_id: d.negocioId, empresa_id: negocio.empresa_id, criado_por: atual.membroId, ...base, modelos: [], precos: {} });
    // Registro que o SDR não vê já existe: o vendedor escolheu os modelos e os dados ficaram com ele.
    if (error?.code === "23505") return { ok: false, mensagem: "O vendedor já gerou a proposta deste eletroposto; os dados agora ficam com ele." };
    if (error) return { ok: false, mensagem: mensagemErro(error, "Não foi possível salvar o eletroposto.") };
    return { ok: true, mensagem: "Salvo." };
  }

  const novas = registroDasOpcoes(opcoes);
  const mudouModelos = !registro || registro.modelos.join() !== novas.modelos.join() || !mesmosPrecos(registro.precos, novas.precos);
  const base = { local_proprio: d.local_proprio, usina_fv: d.usina_fv, atualizado_por: atual.membroId };
  const novosModelos = { ...novas, emitida_em: new Date().toISOString() };

  const { error } = registro
    ? await supabase
        .from("negocios_eletroposto")
        .update(mudouModelos ? { ...base, ...novosModelos } : base)
        .eq("negocio_id", d.negocioId)
    : await supabase
        .from("negocios_eletroposto")
        .insert({ negocio_id: d.negocioId, empresa_id: negocio.empresa_id, criado_por: atual.membroId, ...base, ...novosModelos });
  if (error) return { ok: false, mensagem: mensagemErro(error, "Não foi possível salvar o eletroposto.") };
  return { ok: true, mensagem: mudouModelos ? "Salvo. A proposta foi atualizada com as potências e os preços." : "Salvo." };
}
