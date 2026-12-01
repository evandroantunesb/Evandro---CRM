"use client";

import { SituacaoSalvamento, useSalvarAoSair } from "@/components/salvar-ao-sair";
import { CLASSE_ENTRADA } from "@/components/ui";
import { ETAPAS_OBRA, ROTULO_ETAPA_CURTO, type ChavePrazoObra } from "@/lib/obras/cronograma";
import { salvarPrazosObra } from "./actions";

function Linha({
  chave,
  rotulo,
  ajuda,
  dias,
  editavel,
}: {
  chave: ChavePrazoObra;
  rotulo: string;
  ajuda?: string;
  dias: number | undefined;
  editavel: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 border-t border-zinc-100 pt-2 text-sm text-zinc-700 sm:flex-row sm:items-center sm:justify-between">
      <span>
        {rotulo}
        {ajuda && <span className="block text-xs text-zinc-500">{ajuda}</span>}
      </span>
      <span className="flex items-center gap-2">
        <input
          name={chave}
          type="number"
          min={1}
          max={365}
          required={editavel}
          disabled={!editavel}
          defaultValue={dias}
          aria-label={`${rotulo}: dias úteis`}
          className={`min-w-0 text-sm ${CLASSE_ENTRADA} w-28`}
        />
        <span className="text-xs text-zinc-500">dias úteis</span>
      </span>
    </label>
  );
}

/**
 * Dias úteis de cada etapa (em sequência, da chegada da obra) e da entrega contratada. Os que a pessoa não pode mudar
 * (outro setor) ficam só para consulta.
 */
export function FormularioPrazosObra({ prazos, editaveis }: { prazos: Partial<Record<ChavePrazoObra, number>>; editaveis: readonly ChavePrazoObra[] }) {
  const { props, salvando, resultado } = useSalvarAoSair((dados) => salvarPrazosObra(null, dados));
  const pode = (c: ChavePrazoObra) => editaveis.includes(c);
  return (
    <form {...props} className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-texto">Etapas</legend>
        <p className="text-xs text-zinc-500">Cada etapa começa quando a anterior termina. Uma etapa que atrasa empurra as seguintes.</p>
        {ETAPAS_OBRA.map((e) => (
          <Linha key={e} chave={e} rotulo={ROTULO_ETAPA_CURTO[e]} dias={prazos[e]} editavel={pode(e)} />
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-texto">Entrega ao cliente</legend>
        <Linha
          chave="entrega_contratada"
          rotulo="Entrega contratada"
          ajuda="Conta da chegada da obra. Vale para as obras novas; a data de cada obra se ajusta na própria obra."
          dias={prazos.entrega_contratada}
          editavel={pode("entrega_contratada")}
        />
      </fieldset>
      <SituacaoSalvamento salvando={salvando} resultado={resultado} />
    </form>
  );
}
