"use client";

import { SituacaoSalvamento, useSalvarAoSair } from "@/components/salvar-ao-sair";
import { Campo } from "@/components/ui";
import { formatarNumeroBr } from "@/lib/formatacao";
import { salvarDeducoesObra } from "./actions";

/** Impostos e comissões, em % da venda; aparecem somados como "Impostos e comissões" no lucro da obra. */
export function FormularioDeducoes({ impostos, comissoes }: { impostos: number; comissoes: number }) {
  const { props, salvando, resultado } = useSalvarAoSair((dados) => salvarDeducoesObra(null, dados));
  return (
    <form {...props} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Impostos (% da venda)" name="impostos_percentual" inputMode="decimal" defaultValue={formatarNumeroBr(impostos)} placeholder="0" />
        <Campo rotulo="Comissões (% da venda)" name="comissoes_percentual" inputMode="decimal" defaultValue={formatarNumeroBr(comissoes)} placeholder="0" />
      </div>
      <SituacaoSalvamento salvando={salvando} resultado={resultado} />
    </form>
  );
}
