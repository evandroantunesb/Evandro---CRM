"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Janela } from "@/components/janela";
import { SeloTemperatura } from "@/components/selo-temperatura";
import { classeBotao } from "@/components/ui";
import { ROTULO_TEMPERATURA, type RegraDoNegocio, type TemperaturaNegocio } from "@/lib/temperatura";

const EXPLICACAO = {
  quente: "Quente soma 10 pontos na chance do Forecast.",
  frio: "Frio tira 10 pontos da chance do Forecast.",
} as const;

function Regra({ regra }: { regra: RegraDoNegocio }) {
  const quente = regra.temperatura === "quente";
  return (
    <li className="flex items-start gap-2.5 rounded-xl bg-fundo px-3 py-2.5">
      {regra.atendida ? (
        <span
          aria-hidden
          className={`mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full ${quente ? "bg-dourado text-carvao" : "bg-texto-2 text-superficie"}`}
        >
          <Check size={12} strokeWidth={3} />
        </span>
      ) : (
        <span aria-hidden className="mt-0.5 h-5 w-5 flex-none rounded-full border-[1.5px] border-texto-2/60" />
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium text-texto">
          {regra.rotulo}
          <span className="sr-only">{regra.atendida ? " (atendida)" : " (não atendida)"}</span>
        </span>
        {regra.detalhe && <span className="text-[13px] text-texto-2">{regra.detalhe}</span>}
      </div>
    </li>
  );
}

function Grupo({ titulo, classeTitulo, regras }: { titulo: string; classeTitulo: string; regras: RegraDoNegocio[] }) {
  if (!regras.length) return null;
  return (
    <section className="flex flex-col gap-2">
      <h3 className={`text-xs font-semibold tracking-[0.06em] uppercase ${classeTitulo}`}>{titulo}</h3>
      <ul className="flex flex-col gap-2">
        {regras.map((r) => (
          <Regra key={r.regraId} regra={r} />
        ))}
      </ul>
    </section>
  );
}

/**
 * Quadro "Ficha · depois" do desenho aprovado: o que esquenta e o que esfria o negócio, cada regra da empresa com a
 * situação atual dele. Abre de baixo no celular e em janela no computador (`Janela`: Esc e toque fora fecham, o foco
 * fica preso dentro). Quem o monta decide quando mostrar: ele nasce aberto.
 */
export function QuadroTemperatura({
  temperatura,
  regras,
  linkPerfil,
  aoFechar,
}: {
  temperatura: TemperaturaNegocio;
  regras: RegraDoNegocio[];
  linkPerfil: string;
  aoFechar: () => void;
}) {
  const esquentam = regras.filter((r) => r.temperatura === "quente");
  const esfriam = regras.filter((r) => r.temperatura === "frio");
  return (
    <Janela aberta aoFechar={aoFechar} titulo={ROTULO_TEMPERATURA[temperatura.temperatura]}>
      {temperatura.temperatura === "morno" ? (
        <p className="-mt-2 text-sm leading-relaxed text-texto-2">Nenhum sinal desta lista apareceu ainda. Morno não muda a chance no Forecast.</p>
      ) : (
        <p className="-mt-2 text-sm leading-relaxed text-texto-2">
          {temperatura.porque}. {EXPLICACAO[temperatura.temperatura]}
        </p>
      )}
      {regras.length === 0 ? (
        <p className="rounded-xl bg-fundo px-3 py-3 text-sm text-texto-2">Nenhuma regra ligada nesta empresa.</p>
      ) : (
        <>
          <Grupo titulo="Esquenta · +10 pontos na chance" classeTitulo="text-dourado-texto" regras={esquentam} />
          <Grupo titulo="Esfria · −10 pontos na chance" classeTitulo="text-texto-2" regras={esfriam} />
        </>
      )}
      <Link href={linkPerfil} onClick={aoFechar} className={`${classeBotao("primario")} min-h-12 w-full text-[15px] md:min-h-11`}>
        Responder no perfil do lead
      </Link>
      <p className="text-center text-xs text-texto-2">Regras definidas pela empresa em Configurações › Temperatura</p>
    </Janela>
  );
}

/** Selo de temperatura da faixa da ficha: ao tocar, abre o quadro; ao fechar, o foco volta ao selo. */
export function SeloTemperaturaFicha({
  temperatura,
  regras,
  linkPerfil,
}: {
  temperatura: TemperaturaNegocio;
  regras: RegraDoNegocio[];
  linkPerfil: string;
}) {
  const [aberto, setAberto] = useState(false);
  const selo = useRef<HTMLButtonElement>(null);
  const jaAbriu = useRef(false);
  // O foco só volta depois que o quadro sai da tela: com ele ainda aberto (modal), o selo está inerte e não aceita foco.
  useEffect(() => {
    if (aberto) jaAbriu.current = true;
    else if (jaAbriu.current) selo.current?.focus();
  }, [aberto]);
  return (
    <>
      <SeloTemperatura valor={temperatura} detalhado naFaixa aoToque={() => setAberto(true)} refBotao={selo} />
      {aberto && <QuadroTemperatura temperatura={temperatura} regras={regras} linkPerfil={linkPerfil} aoFechar={() => setAberto(false)} />}
    </>
  );
}
