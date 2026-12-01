"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type FocusEvent } from "react";
import { flushSync } from "react-dom";
import { Campo, Mensagem, Selecao } from "@/components/ui";
import { salvarDadosClienteContrato } from "@/lib/acoes/contatos";
import { camposObrigatoriosContrato, type CampoContrato } from "@/lib/dados-cliente-contrato";

export type DadosClienteFicha = {
  id: string;
  tipo: string;
  nome: string;
  documento: string | null;
  rg: string | null;
  data_nascimento: string | null;
  inscricao_estadual: string | null;
  email: string | null;
  telefone: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  complemento: string | null;
  cidade: string | null;
  uf: string | null;
};

const serializar = (f: HTMLFormElement) => JSON.stringify([...new FormData(f).entries()]);

/**
 * Dados do cliente que o contrato exige (regra em `@/lib/dados-cliente-contrato`; o banco trava o contrato também).
 * Salva parcial e sozinho (prévia aprovada em 01/12/2026): ao sair de um campo alterado, o formulário inteiro vai ao
 * servidor e o campo mostra "Salvo". Os obrigatórios para o contrato têm * e, vazios, a borda de erro. O CEP preenche
 * rua, bairro, cidade e UF quando encontrado, e salva de novo.
 */
export function DadosCliente({ negocioId, contato, pendencias }: { negocioId: string; contato: DadosClienteFicha; pendencias: string[] }) {
  const [resultado, acao, salvando] = useActionState(salvarDadosClienteContrato, null);
  const [, iniciar] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  // O que já foi enviado: sair de um campo sem mudar nada não salva de novo.
  const enviado = useRef<string | null>(null);
  const [campoSalvo, setCampoSalvo] = useState<string | null>(null);
  const [tipo, setTipo] = useState(contato.tipo === "pj" ? "pj" : "pf");
  const [cep, setCep] = useState(contato.cep ? contato.cep.replace(/(\d{5})(\d{3})/, "$1-$2") : "");
  const [logradouro, setLogradouro] = useState(contato.logradouro ?? "");
  const [bairro, setBairro] = useState(contato.bairro ?? "");
  const [cidade, setCidade] = useState(contato.cidade ?? "");
  const [uf, setUf] = useState(contato.uf ?? "");
  const [buscandoCep, setBuscandoCep] = useState(false);
  const pj = tipo === "pj";
  const obrigatorios = camposObrigatoriosContrato(pj);
  const marcas = (campo: CampoContrato) => {
    const item = obrigatorios.find((o) => o.campo === campo);
    return {
      obrigatorio: !!item,
      pendente: !!item && pendencias.includes(item.rotulo),
      situacao: campoSalvo === campo ? (salvando ? "Salvando..." : resultado?.ok ? "Salvo" : null) : null,
    };
  };

  // Ponto de partida: o formulário como veio do banco.
  useEffect(() => {
    if (form.current && enviado.current == null) enviado.current = serializar(form.current);
  }, []);

  // Recusado pelo servidor: o próximo "sair do campo" tenta de novo.
  useEffect(() => {
    if (resultado && !resultado.ok) enviado.current = null;
  }, [resultado]);

  function salvar(campo: string) {
    const f = form.current;
    if (!f) return;
    const atual = serializar(f);
    if (atual === enviado.current) return;
    enviado.current = atual;
    setCampoSalvo(campo);
    const dados = new FormData(f);
    iniciar(() => acao(dados));
  }

  async function buscarCep(valor: string) {
    const limpo = valor.replace(/\D/g, "");
    if (limpo.length !== 8) return;
    setBuscandoCep(true);
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
      const dados = await resp.json();
      if (!dados.erro) {
        // O endereço entra no formulário antes de salvar: o envio lê os campos da tela.
        flushSync(() => {
          setLogradouro(dados.logradouro ?? "");
          setBairro(dados.bairro ?? "");
          setCidade(dados.localidade ?? "");
          setUf(dados.uf ?? "");
        });
        salvar("cep");
      }
    } catch {
      // Preenchimento automático é só conveniência: sem CEP encontrado, o vendedor preenche à mão.
    } finally {
      setBuscandoCep(false);
    }
  }

  // Sair de qualquer campo (o blur do React sobe do campo até o formulário) salva o que mudou.
  const aoSair = (e: FocusEvent<HTMLFormElement>) => {
    const alvo: EventTarget = e.target;
    if ((alvo instanceof HTMLInputElement || alvo instanceof HTMLSelectElement) && alvo.name) salvar(alvo.name);
  };

  return (
    <form ref={form} onBlur={aoSair} onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-4">
      <input type="hidden" name="negocioId" value={negocioId} />
      <input type="hidden" name="contatoId" value={contato.id} />
      {pendencias.length > 0 ? (
        <p role="status" className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Falta para o contrato: {pendencias.join(", ")}.
        </p>
      ) : (
        <p role="status" className="text-xs text-zinc-500">
          Dados do cliente completos para o contrato.
        </p>
      )}
      <p className="text-xs text-texto-2">
        <span aria-hidden className="text-dourado-texto">
          *
        </span>{" "}
        obrigatório para o contrato. Cada campo salva sozinho ao sair dele.
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Selecao rotulo="Tipo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="pf">Pessoa física</option>
          <option value="pj">Pessoa jurídica</option>
        </Selecao>
        <Campo rotulo={pj ? "Razão social" : "Nome completo"} name="nome" defaultValue={contato.nome} minLength={2} {...marcas("nome")} />
        <Campo rotulo={pj ? "CNPJ" : "CPF"} name="documento" defaultValue={contato.documento ?? ""} inputMode="numeric" {...marcas("documento")} />
        {pj ? (
          <Campo rotulo="Inscrição estadual (opcional)" name="inscricao_estadual" defaultValue={contato.inscricao_estadual ?? ""} />
        ) : (
          <>
            <Campo rotulo="RG" name="rg" defaultValue={contato.rg ?? ""} {...marcas("rg")} />
            <Campo
              rotulo="Data de nascimento"
              name="data_nascimento"
              type="date"
              defaultValue={contato.data_nascimento ?? ""}
              {...marcas("data_nascimento")}
            />
          </>
        )}
        <Campo rotulo="E-mail" name="email" type="email" defaultValue={contato.email ?? ""} {...marcas("email")} />
        <Campo rotulo="Telefone" name="telefone" type="tel" defaultValue={contato.telefone ?? ""} {...marcas("telefone")} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Campo
          {...marcas("cep")}
          rotulo={buscandoCep ? "CEP (buscando...)" : "CEP"}
          name="cep"
          inputMode="numeric"
          value={cep}
          onChange={(e) => setCep(e.target.value)}
          onBlur={(e) => buscarCep(e.target.value)}
        />
        <div className="sm:col-span-2">
          <Campo rotulo="Rua" name="logradouro" value={logradouro} onChange={(e) => setLogradouro(e.target.value)} {...marcas("logradouro")} />
        </div>
        <Campo rotulo="Número" name="numero" defaultValue={contato.numero ?? ""} {...marcas("numero")} />
        <Campo rotulo="Complemento (opcional)" name="complemento" defaultValue={contato.complemento ?? ""} />
        <Campo rotulo="Bairro" name="bairro" value={bairro} onChange={(e) => setBairro(e.target.value)} {...marcas("bairro")} />
        <div className="sm:col-span-2">
          <Campo rotulo="Cidade" name="cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} {...marcas("cidade")} />
        </div>
        <Campo rotulo="UF" name="uf" maxLength={2} value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} />
      </div>

      <Mensagem resultado={resultado?.ok ? null : resultado} />
    </form>
  );
}
