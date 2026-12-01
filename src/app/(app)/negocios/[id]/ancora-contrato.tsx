"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Âncoras que eram da aba "Proposta e contrato" e desde 01/12/2026 ficam na aba Contrato. */
const ANCORAS_DO_CONTRATO = new Set(["#contrato", "#pagamento", "#documentos-cliente", "#procuracao"]);

/**
 * Links antigos (avisos já gravados, como o de documento recusado, e favoritos) apontam para `?aba=proposta#…`. A
 * âncora não chega ao servidor, então a aba Proposta confere aqui e leva à aba Contrato, na mesma âncora.
 */
export function AncoraContrato({ negocioId }: { negocioId: string }) {
  const router = useRouter();
  useEffect(() => {
    const ancora = window.location.hash;
    if (ANCORAS_DO_CONTRATO.has(ancora)) router.replace(`/negocios/${negocioId}?aba=contrato${ancora}`);
  }, [negocioId, router]);
  return null;
}
