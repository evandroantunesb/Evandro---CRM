"use client";

import { Clock3, Mail, MapPin, MessageCircle, Phone, Users, type LucideIcon } from "lucide-react";
import { ROTULO_TIPO_TAREFA, TIPOS_TAREFA, type TipoTarefa } from "@/lib/tipos";

/** Ícone de cada tipo de tarefa. Dourado em todos, verde só no WhatsApp (identidade visual). */
export const ICONE_TIPO_TAREFA: Record<TipoTarefa, LucideIcon> = {
  ligacao: Phone,
  whatsapp: MessageCircle,
  visita: MapPin,
  reuniao: Users,
  email: Mail,
  outro: Clock3,
};

export function corDoTipo(tipo: TipoTarefa) {
  return tipo === "whatsapp" ? "text-energia" : "text-dourado-texto";
}

/**
 * Escolha do tipo em botões com ícone (6 em linha; 3 por linha no celular). Com `name`, vai junto num formulário;
 * com `aoEscolher`, cada toque já avisa (a janela Tarefa salva na hora).
 */
export function EscolhaTipoTarefa({
  valor,
  aoEscolher,
  name,
  desabilitado = false,
}: {
  valor: TipoTarefa;
  aoEscolher: (tipo: TipoTarefa) => void;
  name?: string;
  desabilitado?: boolean;
}) {
  return (
    <div role="group" aria-label="Tipo da tarefa" className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
      {name && <input type="hidden" name={name} value={valor} />}
      {TIPOS_TAREFA.map((t) => {
        const Icone = ICONE_TIPO_TAREFA[t];
        const ativo = t === valor;
        return (
          <button
            key={t}
            type="button"
            aria-pressed={ativo}
            disabled={desabilitado}
            onClick={() => !ativo && aoEscolher(t)}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-2 text-xs font-medium transition-colors duration-200 ease-raion focus-visible:ring-2 focus-visible:ring-dourado/60 focus-visible:outline-none disabled:opacity-60 ${
              ativo ? "border-carvao bg-carvao text-offwhite" : "border-linha bg-superficie text-zinc-700 hover:bg-superficie-2"
            }`}
          >
            <Icone size={20} aria-hidden className={ativo ? "text-dourado" : corDoTipo(t)} />
            {ROTULO_TIPO_TAREFA[t]}
          </button>
        );
      })}
    </div>
  );
}
