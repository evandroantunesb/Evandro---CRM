"use client";

import { useState } from "react";
import { SituacaoSalvamento, useSalvarAoSair } from "@/components/salvar-ao-sair";
import { CartaoSetoresObra, CartaoTelasOpcionais } from "@/components/telas-empresa";
import { salvarTelasEmpresa } from "@/lib/acoes/telas-empresa";
import { TELAS_OPCIONAIS, type SetorDesligavel, type TelaOpcional } from "@/lib/telas-empresa";

/** Chaves das telas opcionais e dos setores da obra; cada chave salva sozinha (grava as duas listas inteiras de desligados). */
export function FormularioTelas({
  ligadasIniciais,
  setoresDesligadosIniciais,
  eletropostoLiberado,
}: {
  ligadasIniciais: TelaOpcional[];
  setoresDesligadosIniciais: SetorDesligavel[];
  eletropostoLiberado: boolean;
}) {
  const [ligadas, setLigadas] = useState<TelaOpcional[]>(ligadasIniciais);
  const [setoresDesligados, setSetoresDesligados] = useState<SetorDesligavel[]>(setoresDesligadosIniciais);
  const { props, salvarDepois, salvando, resultado } = useSalvarAoSair((dados) => salvarTelasEmpresa(null, dados));
  // Sem liberação do super-admin, o Eletroposto não entra na lista: a chave nem aparece.
  const desligadas = TELAS_OPCIONAIS.filter((t) => !ligadas.includes(t) && (t !== "eletroposto" || eletropostoLiberado));
  return (
    <form {...props} className="flex flex-col gap-4">
      <input type="hidden" name="desligadas" value={JSON.stringify(desligadas)} />
      <input type="hidden" name="setores_desligados" value={JSON.stringify(setoresDesligados)} />
      <div className="grid items-start gap-4 lg:grid-cols-[1.3fr_1fr]">
        <CartaoTelasOpcionais ligadas={ligadas} eletropostoLiberado={eletropostoLiberado} onChange={(v) => {
            setLigadas(v);
            salvarDepois("desligadas");
          }} />
        <CartaoSetoresObra desligados={setoresDesligados} obrasLigada={ligadas.includes("obras")} onChange={(v) => {
            setSetoresDesligados(v);
            salvarDepois("setores_desligados");
          }} />
      </div>
      <SituacaoSalvamento salvando={salvando} resultado={resultado} />
    </form>
  );
}
