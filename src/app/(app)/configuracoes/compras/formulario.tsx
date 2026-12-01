"use client";

import { SituacaoSalvamento, useSalvarAoSair } from "@/components/salvar-ao-sair";
import { Selecao } from "@/components/ui";
import { definirAtendimentoCompras } from "@/lib/acoes/compras";

export function FormularioAtendimentoCompras({ atual }: { atual: string }) {
  const { props, salvando, resultado } = useSalvarAoSair((dados) => definirAtendimentoCompras(null, dados));
  return (
    <form {...props} className="flex flex-col gap-3">
      <div className="flex-1">
        <Selecao rotulo="Sem ninguém em Compras, quem atende" name="setor" defaultValue={atual}>
          <option value="administrativo">Administrativo</option>
          <option value="operacional">Operacional</option>
          <option value="nenhum">Só admin e gestor</option>
        </Selecao>
      </div>
      <SituacaoSalvamento salvando={salvando} resultado={resultado} />
    </form>
  );
}
