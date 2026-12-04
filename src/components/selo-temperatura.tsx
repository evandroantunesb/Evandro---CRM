import { ChevronRight, Flame, Snowflake, Thermometer } from "lucide-react";
import type { Ref } from "react";
import { FOCO } from "@/components/ui";
import { ROTULO_TEMPERATURA, type TemperaturaNegocio } from "@/lib/temperatura";

const ESTILO = {
  quente: { Icone: Flame, classe: "bg-dourado/15 text-dourado-texto" },
  morno: { Icone: Thermometer, classe: "bg-superficie-2 text-texto-2" },
  frio: { Icone: Snowflake, classe: "border border-linha text-texto-2" },
} as const;

/** Sobre a faixa escura do cabeçalho: vidro claro; o quente mantém o dourado. */
const ESTILO_FAIXA = { quente: "bg-dourado/22 text-[color-mix(in_srgb,var(--color-dourado)_55%,white)]", morno: "bg-white/12 text-offwhite", frio: "bg-white/12 text-offwhite" } as const;

/**
 * Selo de temperatura com o "porquê" (nome da regra que decidiu). Ícone + texto: não depende só de cor
 * (vermelho e verde ficam reservados a perda/erro e WhatsApp). Com `aoToque` vira botão que abre o quadro das
 * regras (ficha do negócio): contorno e seta indicam que dá para tocar, e `refBotao` deixa quem abre devolver o foco.
 */
export function SeloTemperatura({
  valor,
  detalhado = false,
  naFaixa = false,
  aoToque,
  refBotao,
}: {
  valor: TemperaturaNegocio;
  detalhado?: boolean;
  naFaixa?: boolean;
  aoToque?: () => void;
  refBotao?: Ref<HTMLButtonElement>;
}) {
  const { Icone } = ESTILO[valor.temperatura];
  const classe = naFaixa ? ESTILO_FAIXA[valor.temperatura] : ESTILO[valor.temperatura].classe;
  const rotulo = ROTULO_TEMPERATURA[valor.temperatura];
  const texto = detalhado ? `${rotulo} · ${valor.porque}` : rotulo;
  if (aoToque) {
    return (
      <button
        ref={refBotao}
        type="button"
        onClick={aoToque}
        aria-haspopup="dialog"
        aria-label={`${rotulo}: ${valor.porque}. Ver as regras da temperatura`}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-200 ease-raion hover:bg-white/20 md:min-h-8 ${naFaixa ? "border-offwhite/45" : "border-linha"} ${FOCO} ${classe}`}
      >
        <Icone size={12} aria-hidden />
        <span aria-hidden>{texto}</span>
        <ChevronRight size={12} aria-hidden />
      </button>
    );
  }
  return (
    <span
      title={detalhado ? undefined : valor.porque}
      aria-label={`${rotulo}: ${valor.porque}`}
      className={`inline-flex items-center gap-1 rounded-full py-0.5 text-xs font-medium ${naFaixa ? "px-2.5" : "px-2"} ${classe}`}
    >
      <Icone size={12} aria-hidden />
      <span aria-hidden>{texto}</span>
    </span>
  );
}
