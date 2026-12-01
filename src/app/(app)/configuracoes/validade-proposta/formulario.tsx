"use client";

import { SituacaoSalvamento, useSalvarAoSair } from "@/components/salvar-ao-sair";
import { Campo } from "@/components/ui";
import { salvarValidadeProposta } from "./actions";

export function FormularioValidade({ validadeDias }: { validadeDias: number }) {
  const { props, salvando, resultado } = useSalvarAoSair((dados) => salvarValidadeProposta(null, dados));
  return (
    <form {...props} className="flex flex-col gap-3">
      <Campo
        rotulo="Validade padrão da proposta (dias)"
        name="validadeDias"
        type="number"
        inputMode="numeric"
        min={1}
        max={180}
        step={1}
        required
        defaultValue={validadeDias}
      />
      <SituacaoSalvamento salvando={salvando} resultado={resultado} />
    </form>
  );
}
