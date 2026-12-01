"use client";

import { SituacaoSalvamento, useSalvarAoSair } from "@/components/salvar-ao-sair";
import { Campo, Selecao } from "@/components/ui";
import { editarContato } from "@/lib/acoes/contatos";

export type ContatoEdicao = {
  id: string;
  tipo: string;
  nome: string;
  telefone: string | null;
  telefone2: string | null;
  email: string | null;
  documento: string | null;
  endereco: string | null;
  cidade: string | null;
  uf: string | null;
};

export function EdicaoContato({ contato }: { contato: ContatoEdicao }) {
  // Salva sozinho (01/12/2026): cada campo ao sair dele, lista ao mudar.
  const { props: propsForm, salvando, resultado } = useSalvarAoSair((dados) => editarContato(null, dados));
  return (
    <form {...propsForm} className="grid gap-3 md:grid-cols-2">
      <input type="hidden" name="contatoId" value={contato.id} />
      <Selecao rotulo="Tipo" name="tipo" defaultValue={contato.tipo}>
        <option value="pf">Pessoa física</option>
        <option value="pj">Empresa</option>
      </Selecao>
      <Campo rotulo="Nome / razão social" name="nome" defaultValue={contato.nome} required />
      <Campo rotulo="Telefone / WhatsApp" name="telefone" type="tel" required defaultValue={contato.telefone ?? ""} />
      <Campo rotulo="Telefone secundário" name="telefone2" type="tel" defaultValue={contato.telefone2 ?? ""} />
      <Campo rotulo="E-mail" name="email" type="email" defaultValue={contato.email ?? ""} />
      <Campo rotulo="CPF / CNPJ" name="documento" defaultValue={contato.documento ?? ""} />
      <div className="md:col-span-2">
        <Campo
          rotulo="Endereço"
          name="endereco"
          maxLength={300}
          placeholder="Rua, número, complemento, bairro, CEP"
          defaultValue={contato.endereco ?? ""}
        />
      </div>
      <Campo rotulo="Cidade" name="cidade" defaultValue={contato.cidade ?? ""} />
      <Campo rotulo="UF" name="uf" maxLength={2} defaultValue={contato.uf ?? ""} />
      <SituacaoSalvamento salvando={salvando} resultado={resultado} />
    </form>
  );
}
