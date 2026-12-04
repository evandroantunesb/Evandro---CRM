/**
 * Gravação do negócio (parte pura): endereço do contato, complemento de contato existente,
 * avisos de gravação parcial e regressões de tela (campos sem envio, reset ao recusar,
 * categoria de anexos, etapa fora da edição). O ciclo com banco fica em negocios-gravacao-db.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  arquivosEscolhidos,
  LIMITE_ANEXO,
  nomeDoObjeto,
  nomeSeguro,
  objetoConfereComNome,
  prepararEnvioCriacao,
  problemaArquivo,
} from "@/lib/anexos-regras";
import { estadoSalvoDoKit } from "@/lib/kit-formulario";
import { AVISOS_CRIACAO, avisosDaUrl, completarContato, montarEndereco } from "@/lib/negocio-dados";
import { fichaInteira } from "./fonte-ficha";

const fonte = (...partes: string[]) => readFileSync(join(__dirname, "..", ...partes), "utf8");

describe("endereço do contato", () => {
  it("junta rua, número, complemento, bairro e CEP; cidade e UF ficam de fora", () => {
    expect(montarEndereco({ rua: "Rua A", numero: "10", complemento: "ap 2", bairro: "Centro", cep: "85800-000" })).toBe(
      "Rua A, 10, ap 2, Centro, CEP 85800-000",
    );
    expect(montarEndereco({ rua: " Rua A ", numero: "" })).toBe("Rua A");
    expect(montarEndereco({})).toBe("");
  });
});

describe("contato já cadastrado", () => {
  const salvo = { endereco: "Rua C, 30", cidade: "Toledo", uf: null };

  it("só preenche o que está vazio", () => {
    expect(completarContato(salvo, { endereco: null, cidade: null, uf: "PR" })).toEqual({ alteracoes: { uf: "PR" }, divergentes: [] });
  });

  it("nunca sobrescreve dado diferente: lista como divergente", () => {
    expect(completarContato(salvo, { endereco: "Rua D, 1", cidade: "Cascavel", uf: "PR" })).toEqual({
      alteracoes: { uf: "PR" },
      divergentes: ["endereco", "cidade"],
    });
  });

  it("mesmo dado com outra caixa ou espaços não é divergência", () => {
    expect(completarContato(salvo, { endereco: "rua c,   30", cidade: " TOLEDO ", uf: null })).toEqual({ alteracoes: {}, divergentes: [] });
  });
});

describe("avisos de gravação parcial", () => {
  it("lê só códigos conhecidos da URL", () => {
    expect(avisosDaUrl("kit,anexos,kit,<script>")).toEqual(["kit", "anexos"]);
    expect(avisosDaUrl(["calculo", "contato"])).toEqual(["calculo", "contato"]);
    expect(avisosDaUrl(undefined)).toEqual([]);
    expect(avisosDaUrl("constructor,__proto__")).toEqual([]);
  });

  it("todo aviso que o núcleo emite tem mensagem", () => {
    const nucleo = fonte("src", "lib", "negocios-gravacao.ts");
    for (const codigo of nucleo.matchAll(/avisos\.push\("(\w+)"\)/g)) expect(Object.keys(AVISOS_CRIACAO)).toContain(codigo[1]);
  });
});

describe("arquivos fora da Server Action", () => {
  const semEscolha = () => new File([], "", { type: "application/octet-stream" });

  it("ignora o arquivo vazio sem nome (nada escolhido), mas mantém o vazio escolhido pelo usuário", () => {
    const f = new FormData();
    f.append("anexo_geral", semEscolha());
    f.append("anexo_geral", new File([], "vazio.png"));
    f.append("anexo_geral", new File(["x"], "ok.png"));
    expect(arquivosEscolhidos(f, "anexo_geral").map((a) => a.name)).toEqual(["vazio.png", "ok.png"]);
  });

  it("nome legível de arquivo no Storage tira o prefixo uuid", () => {
    expect(nomeDoObjeto("0f8fad5b-d9cb-469f-a165-70867728950e-conta-luz.pdf")).toBe("conta-luz.pdf");
    expect(nomeDoObjeto("sem-prefixo.pdf")).toBe("sem-prefixo.pdf");
  });

  it("envio do navegador registra só depois de o arquivo chegar (linha do tempo fiel)", () => {
    const envio = fonte("src", "lib", "anexos-navegador.ts");
    expect(envio.indexOf(".upload(")).toBeGreaterThan(-1);
    expect(envio.indexOf(".upload(")).toBeLessThan(envio.indexOf("await registrar("));
    expect(fonte("src", "lib", "negocios-gravacao.ts")).not.toMatch(/from\("anexos"\)/);
  });

  it("objeto do Storage só confere com o nome que o gerou", () => {
    const objeto = nomeSeguro("Conta de Luz ção.pdf");
    expect(objetoConfereComNome(objeto, "Conta de Luz ção.pdf")).toBe(true);
    expect(objetoConfereComNome(objeto, "outra.pdf")).toBe(false);
    expect(objetoConfereComNome("sem-uuid-conta.pdf", "conta.pdf")).toBe(false);
    expect(objetoConfereComNome("0f8fad5b-d9cb-469f-a165-70867728950e-orfao.pdf", nomeDoObjeto("0f8fad5b-d9cb-469f-a165-70867728950e-orfao.pdf"))).toBe(true);
  });

  it("registrarAnexo confere o objeto no Storage e não apaga arquivo quando a gravação falha", () => {
    const acao = fonte("src", "lib", "acoes", "anexos.ts");
    const registrar = acao.slice(acao.indexOf("export async function registrarAnexo"), acao.indexOf("export async function apagarAnexo"));
    expect(registrar).toMatch(/localizarObjeto\(supabase, pasta, objeto\)[\s\S]*from\("anexos"\)\.insert/);
    expect(registrar).toContain("tamanho: real.tamanho");
    expect(registrar).not.toMatch(/criarClienteAdmin|\.remove\(/);
  });

  it("recusa vazio e acima de 20 MB", () => {
    expect(problemaArquivo({ nome: "a.png", tamanho: 0 })).toContain("vazio");
    expect(problemaArquivo({ nome: "a.png", tamanho: LIMITE_ANEXO + 1 })).toContain("20 MB");
    expect(problemaArquivo({ nome: "a.png", tamanho: LIMITE_ANEXO })).toBeNull();
  });

  it("o cadastro manda à ação só os dados dos arquivos, na ordem dos campos", () => {
    const f = new FormData();
    f.append("titulo", "Negócio");
    f.append("anexo_geral", new File(["foto"], "foto.png", { type: "image/png" }));
    f.append("anexo_cnh_contato", new File(["cnh"], "cnh.png", { type: "image/png" }));
    f.append("anexo_fatura_gerador", semEscolha());
    const { dados, arquivos, problema } = prepararEnvioCriacao(f);
    expect(problema).toBeNull();
    expect([...dados.values()].some((v) => v instanceof File)).toBe(false);
    expect(dados.get("titulo")).toBe("Negócio");
    expect(arquivos.map((a) => a.campo)).toEqual(["anexo_cnh_contato", "anexo_geral"]);
    expect(JSON.parse(String(dados.get("anexos")))).toEqual([
      { campo: "anexo_cnh_contato", nome: "cnh.png", tamanho: 3, tipoMime: "image/png" },
      { campo: "anexo_geral", nome: "foto.png", tamanho: 4, tipoMime: "image/png" },
    ]);
  });

  it("nenhum formulário do negócio manda arquivo para Server Action", () => {
    const formulario = fonte("src", "app", "(app)", "negocios", "novo", "formulario.tsx");
    const edicao = fonte("src", "app", "(app)", "negocios", "[id]", "edicao.tsx");
    expect(formulario).toContain("prepararEnvioCriacao(new FormData(evento.currentTarget))");
    expect(formulario).toContain("enviarArquivos(");
    expect(edicao).toContain('formulario.delete("anexo_fatura_energia")');
    expect(edicao).toContain("enviarArquivos(");
    expect(fonte("src", "lib", "negocios-gravacao.ts")).not.toMatch(/instanceof File|\.upload\(/);
  });
});

describe("regressões de tela", () => {
  const formulario = fonte("src", "app", "(app)", "negocios", "novo", "formulario.tsx");
  const edicao = fonte("src", "app", "(app)", "negocios", "[id]", "edicao.tsx");
  const nucleo = fonte("src", "lib", "negocios-gravacao.ts");

  it("cadastro manda cidade e UF ao servidor e não exibe campos que não são gravados", () => {
    expect(formulario).toContain('name="contato_cidade"');
    expect(formulario).toContain('name="contato_uf"');
    for (const rotulo of ["Orientação", "Inclinação", "Área disponível"]) expect(formulario).not.toContain(rotulo);
  });

  it("cadastro anexa só a conta de luz; fotos e documentos ficam para a ficha (anexo geral)", () => {
    expect(formulario).not.toContain("anexo_fatura_beneficiario");
    expect(formulario.match(/name="anexo_fatura_gerador"/g)).toHaveLength(1);
    expect(formulario).not.toContain('name="anexo_geral"');
    expect(fonte("src", "lib", "anexos-regras.ts")).toMatch(/campo: "anexo_geral", categoria: "geral"/);
  });

  it("formulários não limpam o que foi digitado quando o servidor recusa", () => {
    // O cadastro tem envio próprio (arquivos direto ao Storage), também sem reset.
    const cadastro = fonte("src", "app", "(app)", "negocios", "novo", "formulario.tsx");
    expect(cadastro).toContain("evento.preventDefault()");
    expect(cadastro).toContain("onSubmit={enviar}");
    expect(cadastro).not.toContain("action={");
    // "Dados do negócio" e o contato salvam sozinhos (01/12/2026): o envio nunca passa pelo reset do formulário.
    const salvarAoSair = fonte("src", "components", "salvar-ao-sair.tsx");
    expect(salvarAoSair).toContain("onSubmit: (e: FormEvent<HTMLFormElement>) => e.preventDefault()");
    expect(salvarAoSair).not.toContain("action");
    for (const partes of [
      ["src", "app", "(app)", "negocios", "[id]", "edicao.tsx"],
      ["src", "app", "(app)", "contatos", "[id]", "edicao.tsx"],
    ]) {
      const tela = fonte(...partes);
      expect(tela, partes.join("/")).toContain("useSalvarAoSair(");
      expect(tela, partes.join("/")).toContain("<form {...propsForm}");
    }
    // O perfil do lead grava por toque, uma resposta por vez (`salvarRespostaPerfil`), sem formulário: não há envio a resetar
    // e a volta em erro passa por `valorAposFalha` (que mantém o texto digitado). A asserção olha só o trecho do perfil,
    // porque o `EnviarParaVendas` do mesmo arquivo tem o próprio `<form action={...}>` (envio de handoff, não do perfil).
    const qualificacao = fonte("src", "app", "(app)", "negocios", "[id]", "qualificacao.tsx");
    const perfil = qualificacao.slice(qualificacao.indexOf("export function PerfilLead("));
    expect(perfil.length).toBeGreaterThan(0);
    expect(perfil).toContain("await salvarRespostaPerfil(");
    expect(perfil).toContain("valorAposFalha(");
    expect(perfil).not.toContain("action={");
    expect(perfil).not.toContain("<form");
    expect(perfil).not.toMatch(/.reset()|requestFormReset/);
    for (const partes of [
      ["src", "app", "(app)", "negocios", "[id]", "kit-personalizado.tsx"],
    ]) {
      const tela = fonte(...partes);
      expect(tela, partes.join("/")).toContain("useEnvioSemReset(acao)");
      expect(tela, partes.join("/")).toContain("onSubmit={enviar}");
    }
  });

  it("cadastro: Salvar nunca fica mudo (obrigatório escondido em outro passo, erro do servidor, contato não escolhido)", () => {
    // Sem a validação automática do navegador, que bloqueava o envio sem mensagem quando o campo
    // obrigatório estava num passo escondido; cada passo é conferido e o erro aparece no passo dele.
    expect(formulario).toContain("<form onSubmit={enviar} noValidate");
    const enviar = formulario.slice(formulario.indexOf("function enviar("), formulario.indexOf("function pesquisar("));
    expect(enviar.indexOf("for (const etapa of [1, 2, 3] as const)")).toBeLessThan(enviar.indexOf("prepararEnvioCriacao("));
    expect(enviar).toMatch(/try \{\s*r = await criarNegocio\(dados\);\s*\} catch/);
    expect(formulario).toContain('<Botao type="submit" disabled={pendente}');
    // A mensagem do passo aparece na barra de ações, junto do botão (no celular, fixa embaixo; em qualquer passo).
    const acoes = formulario.slice(formulario.indexOf("{/* Ações:"));
    expect(acoes).toContain("{erroEtapa ? <Mensagem");
  });

  it("cadastro: Avançar confere só os campos do passo atual; escolhas por botão são conferidas no passo delas", () => {
    const problema = formulario.slice(formulario.indexOf("function problemaDaEtapa("), formulario.indexOf("function mostrarProblema("));
    expect(problema).toContain("campoInvalido(etapa)");
    expect(formulario).toContain("etapasRef.current[etapa]");
    // Campos com `required`: nome, WhatsApp, cidade, UF e valor. Origem, tipo de cliente e ligação são botões e a
    // distribuidora é lista com busca: conferidos em `problemaDaEtapa`, com mensagem própria.
    expect(formulario.match(/\brequired\b/g)?.length).toBe(5);
    for (const mensagem of ["Escolha a origem do cliente.", "Escolha o tipo de cliente.", "Escolha ou digite a distribuidora.", "Escolha a ligação: ela muda o cálculo."]) {
      expect(problema).toContain(mensagem);
    }
  });

  it("cadastro: ligação nunca presumida (sem padrão escondido) e a prévia não fecha a conta sem ela", () => {
    expect(formulario).toContain("useState<TipoLigacao | null>(null)");
    expect(formulario).toMatch(/const completo = previa\?\.estado === "completa" && tipoLigacao \? previa : null;/);
  });

  it("cadastro: Voltar ao sugerido e Seguir sem kit mexem só no kit; cliente, consumo e valor digitado ficam", () => {
    const fonteLf = formulario.replace(/\r\n/g, "\n");
    const inicio = fonteLf.indexOf("function voltarAoSugerido(");
    expect(inicio).toBeGreaterThanOrEqual(0);
    const voltar = fonteLf.slice(inicio, fonteLf.indexOf("\n  }\n", inicio));
    expect(voltar).toContain("setKitTocado(false)");
    expect(voltar).toContain("setSemKit(false)");
    expect(voltar).not.toMatch(/setContato|setConsumoMedioKwh|setValorFaturaMedio|setCidade|setUf|setRua|setCep|setValor\(|setValorTocado/);
    expect(formulario).toContain("Voltar ao sugerido");
    expect(formulario).toContain("Seguir sem kit");
    expect(formulario).toContain("Trocar itens ou montar do zero");
  });

  it("cadastro: um botão só para seguir de passo; o valor sugerido diz de onde vem (tabela de preços)", () => {
    expect(formulario.match(/onClick=\{avancar\}/g)).toHaveLength(1);
    expect(formulario).toContain("Preço pronto pela tabela de preços da empresa. Você pode mudar.");
    expect(formulario).toContain("Sem preço da tabela para estes itens: digite o valor do negócio.");
  });

  it("etapa saiu do formulário de edição e da gravação", () => {
    expect(edicao).not.toContain("etapa_id");
    const esquemaEdicao = nucleo.slice(nucleo.indexOf("const esquemaEdicao"), nucleo.indexOf("export async function editarNegocioComCliente"));
    expect(esquemaEdicao).not.toContain("etapa_id");
    const editar = nucleo.slice(nucleo.indexOf("export async function editarNegocioComCliente"), nucleo.indexOf("const esquemaKit"));
    expect(editar).not.toMatch(/etapa_id|status:/);
  });

  it("ficha confere o Storage e avisa quando não conseguiu conferir", () => {
    const ficha = fichaInteira();
    expect(ficha).toContain("conferirArquivos(supabase, negocio.empresa_id, id, anexos ?? [])");
    expect(ficha).toContain("!conferencia.conferido");
    expect(ficha).toContain("<RegistrarArquivo");
  });

  it("ficha: Cancelar na edição do kit não grava nada e volta ao que está salvo", () => {
    // Normaliza o fim de linha do texto lido: o recorte usa "\n  }\n" e vale com checkout LF ou CRLF.
    const kit = fonte("src", "app", "(app)", "negocios", "[id]", "kit-personalizado.tsx").replace(/\r\n/g, "\n");
    const inicio = kit.indexOf("function cancelarEdicao(");
    const cancelar = kit.slice(inicio, kit.indexOf("\n  }\n", inicio));
    expect(cancelar).not.toMatch(/\bacao\(|\benviar\(|salvarKitPersonalizado/);
    // Volta ao estado gravado (mesma função usada ao abrir o cartão).
    expect(cancelar).toContain("const s = salvo();");
    for (const campo of ["setLinhas(s.linhas)", "setEstrutura(s.estrutura)", "setTipoLigacao(s.tipoLigacao)", "setTarifaKwh(s.tarifaKwh)", "setTarifaBase(s.tarifaBaseTributaria)"]) {
      expect(cancelar).toContain(campo);
    }
    expect(kit.replace(/\s+/g, " ")).toContain(
      "estadoSalvoDoKit({ componentesSalvos, calculo, estruturaTelhado, consumoMedioKwhPadrao, valorFaturaMedioPadrao, tarifaOficialRsKwh: tarifaOficialKwh, })",
    );
    // Cancelar sempre visível, inclusive na primeira montagem (sem condição em volta do botão).
    const botao = kit.indexOf('<Botao type="button" variante="secundario" onClick={cancelarEdicao}>');
    expect(botao).toBeGreaterThan(-1);
    expect(kit.slice(botao - 200, botao)).not.toMatch(/&&\s*\(\s*$/);
  });

  describe("estado salvo do kit (usado ao abrir e no Cancelar)", () => {
    const base = { estruturaTelhado: null, consumoMedioKwhPadrao: 450, valorFaturaMedioPadrao: 320 };

    it("primeira montagem (nada salvo): Cancelar limpa os itens e mantém os dados do negócio", () => {
      expect(estadoSalvoDoKit({ ...base, componentesSalvos: [], calculo: null })).toEqual({
        linhas: [],
        estrutura: "",
        tipoLigacao: "trifasico",
        consumoMedioKwh: "450",
        valorFaturaMedio: "320",
        tarifaKwh: "",
        tarifaBaseTributaria: "",
      });
    });

    it("kit salvo com cálculo: Cancelar restaura o gravado; consumo e conta vêm do negócio, nunca do cálculo legado", () => {
      const estado = estadoSalvoDoKit({
        componentesSalvos: [
          { tipo: "modulo", descricao: "Módulo 550 W", potenciaW: 550, quantidade: 10 },
          { tipo: "inversor", descricao: "Inversor 5 kW", potenciaW: 5000, quantidade: 1 },
        ],
        calculo: { tipoLigacao: "bifasico", consumoMedioKwh: 480.5, valorFaturaMedio: 300, tarifaKwh: 0.9512 },
        estruturaTelhado: "gancho",
        consumoMedioKwhPadrao: 450,
        valorFaturaMedioPadrao: 320,
      });
      expect(estado).toEqual({
        linhas: [
          { tipo: "modulo", descricao: "Módulo 550 W", potenciaW: "550", quantidade: "10", materialId: null, precoVendaManual: "" },
          { tipo: "inversor", descricao: "Inversor 5 kW", potenciaW: (5000).toLocaleString("pt-BR"), quantidade: "1", materialId: null, precoVendaManual: "" },
        ],
        estrutura: "gancho",
        tipoLigacao: "bifasico",
        consumoMedioKwh: "450",
        valorFaturaMedio: "320",
        // M2-a: a tarifa reabre com todas as casas gravadas (antes "0,95", e salvar de novo mudava o valor).
        tarifaKwh: "0,9512",
        // Linha legada não tem base declarada: abre vazia (precisa ser declarada).
        tarifaBaseTributaria: "",
      });
    });

    it("kit salvo sem cálculo: itens gravados, consumo e conta do negócio", () => {
      const estado = estadoSalvoDoKit({
        ...base,
        componentesSalvos: [{ tipo: "modulo", descricao: "Módulo 600 W", potenciaW: null, quantidade: 8 }],
        calculo: null,
      });
      expect(estado.linhas).toEqual([{ tipo: "modulo", descricao: "Módulo 600 W", potenciaW: "", quantidade: "8", materialId: null, precoVendaManual: "" }]);
      expect(estado).toMatchObject({ consumoMedioKwh: "450", valorFaturaMedio: "320", tarifaKwh: "" });
    });

    it("cálculo legado e negócio sem consumo nem conta: os campos abrem vazios (não herdam o cálculo)", () => {
      const estado = estadoSalvoDoKit({
        componentesSalvos: [{ tipo: "modulo", descricao: "Módulo 550 W", potenciaW: 550, quantidade: 10 }],
        calculo: { tipoLigacao: "trifasico", consumoMedioKwh: 700, valorFaturaMedio: 900, tarifaKwh: 0.95 },
        estruturaTelhado: null,
        consumoMedioKwhPadrao: null,
        valorFaturaMedioPadrao: null,
      });
      expect(estado).toMatchObject({ consumoMedioKwh: "", valorFaturaMedio: "" });
    });
    it("sem cálculo e com tarifa oficial vigente: abre com a T oficial (5 casas) e a base sem tributos, editável", () => {
      const estado = estadoSalvoDoKit({ ...base, componentesSalvos: [], calculo: null, tarifaOficialRsKwh: 0.76802 });
      expect(estado).toMatchObject({ tarifaKwh: "0,76802", tarifaBaseTributaria: "sem_tributos" });
    });

    it("cálculo com base declarada: reabre com a tarifa e a base gravadas (não com a oficial)", () => {
      const estado = estadoSalvoDoKit({
        ...base,
        componentesSalvos: [],
        calculo: { tipoLigacao: "bifasico", consumoMedioKwh: 450, valorFaturaMedio: null, tarifaKwh: 0.95, tarifaBaseTributaria: "com_tributos" },
        tarifaOficialRsKwh: 0.76802,
      });
      expect(estado).toMatchObject({ tarifaKwh: "0,95", tarifaBaseTributaria: "com_tributos" });
    });
  });

  it("ficha: remover kit salvo pede confirmação; com cálculo, a tela explica a recusa", () => {
    const kit = fonte("src", "app", "(app)", "negocios", "[id]", "kit-personalizado.tsx");
    // Remover o kit é explícito: tirar TODAS as linhas. Linha sem descrição não vira remoção (exige preencher ou remover).
    expect(kit).toContain("const removendoKitSalvo = componentesSalvos.length > 0 && linhas.length === 0;");
    expect(kit).toContain('name="confirmarRemocao"');
    expect(kit).toContain("disabled={pendente || (removendoKitSalvo && (!!calculo || !confirmaRemocao))}");
    expect(kit).toContain("{MENSAGEM_REMOCAO_COM_CALCULO}");
    expect(kit).toContain('"Remover kit salvo"');
  });

  it("kit reaberto traz consumo e conta atuais do negócio", () => {
    const kit = fonte("src", "app", "(app)", "negocios", "[id]", "kit-personalizado.tsx");
    // O estado inicial vem de `estadoSalvoDoKit`, que usa os valores do negócio (testado acima).
    expect(kit).toContain("useState(() => salvo().valorFaturaMedio)");
    const pagina = fichaInteira();
    expect(pagina).toContain("consumoMedioKwhPadrao={negocio.consumo_medio_kwh}");
    expect(pagina).toContain("valorFaturaMedioPadrao={negocio.valor_conta_energia}");
  });

  it("endereço do contato é editável e aparece na ficha", () => {
    expect(fonte("src", "app", "(app)", "contatos", "[id]", "edicao.tsx")).toContain('name="endereco"');
    expect(fichaInteira()).toContain("contato.endereco");
  });

  it("ações delegam ao núcleo testado com banco", () => {
    expect(fonte("src", "lib", "acoes", "negocios.ts")).toMatch(/criarNegocioComCliente[\s\S]*editarNegocioComCliente/);
    expect(fonte("src", "lib", "acoes", "calculadora.ts")).toContain("salvarKitComCliente(supabase, atual, formData)");
    expect(fonte("src", "lib", "acoes", "contatos.ts")).toContain("editarContatoComCliente(supabase, formData)");
  });
});
