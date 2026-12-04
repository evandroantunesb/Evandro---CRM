"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Janela } from "@/components/janela";
import { SeloTemperatura } from "@/components/selo-temperatura";
import { classeBotao } from "@/components/ui";
import { AJUSTE_TEMPERATURA } from "@/lib/forecast";
import { ROTULO_TEMPERATURA, type RegraDoNegocio, type TemperaturaNegocio } from "@/lib/temperatura";
import { focarPergunta } from "@/app/(app)/negocios/[id]/qualificacao";
import { interceptarCliquePergunta, useNaAbaDoPerfil } from "@/app/(app)/negocios/[id]/resumo-lead";

// Os pontos vêm do ajuste que o Forecast realmente aplica: mudar lá muda aqui.
const PONTOS_QUENTE = Math.abs(AJUSTE_TEMPERATURA.quente);
const PONTOS_FRIO = Math.abs(AJUSTE_TEMPERATURA.frio);

const EXPLICACAO = {
  quente: `Quente soma ${PONTOS_QUENTE} pontos na chance do Forecast.`,
  frio: `Frio tira ${PONTOS_FRIO} pontos da chance do Forecast.`,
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
 * fica preso dentro). Quem o monta decide quando mostrar: ele nasce aberto. `regras` `null` = a consulta falhou.
 *
 * `aoFechar` recebe, quando o quadro fecha pelo botão "Responder no perfil do lead", o que fazer depois que ele sair da
 * tela (focar a pergunta; vazio se o link navega para outra aba): quem monta não devolve o foco ao selo nesse caso.
 */
export function QuadroTemperatura({
  temperatura,
  regras,
  linkPerfil,
  aoFechar,
}: {
  temperatura: TemperaturaNegocio;
  regras: RegraDoNegocio[] | null;
  linkPerfil: string;
  aoFechar: (depois?: () => void) => void;
}) {
  const naAbaDoPerfil = useNaAbaDoPerfil();
  const esquentam = (regras ?? []).filter((r) => r.temperatura === "quente");
  const esfriam = (regras ?? []).filter((r) => r.temperatura === "frio");
  const ancora = linkPerfil.split("#")[1] ?? "";
  return (
    <Janela aberta aoFechar={() => aoFechar()} titulo={ROTULO_TEMPERATURA[temperatura.temperatura]}>
      {temperatura.temperatura === "morno" ? (
        <p className="-mt-2 text-sm leading-relaxed text-texto-2">
          {regras?.length ? "Nenhum sinal desta lista apareceu ainda. " : ""}Morno não muda a chance no Forecast.
        </p>
      ) : (
        <p className="-mt-2 text-sm leading-relaxed text-texto-2">
          {temperatura.porque}. {EXPLICACAO[temperatura.temperatura]}
        </p>
      )}
      {regras === null ? (
        <p role="alert" className="rounded-xl bg-fundo px-3 py-3 text-sm text-texto-2">
          Não foi possível carregar as regras.
        </p>
      ) : regras.length === 0 ? (
        <p className="rounded-xl bg-fundo px-3 py-3 text-sm text-texto-2">Nenhuma regra ligada nesta empresa.</p>
      ) : (
        <>
          <Grupo titulo={`Esquenta · +${PONTOS_QUENTE} pontos na chance`} classeTitulo="text-dourado-texto" regras={esquentam} />
          <Grupo titulo={`Esfria · −${PONTOS_FRIO} pontos na chance`} classeTitulo="text-texto-2" regras={esfriam} />
        </>
      )}
      <Link
        href={linkPerfil}
        scroll={false}
        onClick={(e) => {
          // Já na aba do perfil só a âncora muda: o quadro fecha e, assim que sai da tela (não deixa a página inerte),
          // a pergunta recebe o foco. Em outra aba o link navega e o perfil foca a pergunta do endereço.
          const interceptou = ancora !== "" && interceptarCliquePergunta(e, ancora, naAbaDoPerfil);
          aoFechar(interceptou ? () => focarPergunta(ancora) : () => {});
        }}
        className={`${classeBotao("primario")} min-h-12 w-full text-[15px] md:min-h-11`}
      >
        Responder no perfil do lead
      </Link>
      <p className="text-center text-xs text-texto-2">Regras definidas pela empresa em Configurações › Temperatura</p>
    </Janela>
  );
}

/** Selo de temperatura da faixa da ficha: ao tocar, abre o quadro; ao fechar, o foco volta ao selo (menos pelo botão do perfil). */
export function SeloTemperaturaFicha({
  temperatura,
  regras,
  linkPerfil,
}: {
  temperatura: TemperaturaNegocio;
  regras: RegraDoNegocio[] | null;
  linkPerfil: string;
}) {
  const [aberto, setAberto] = useState(false);
  const selo = useRef<HTMLButtonElement>(null);
  const jaAbriu = useRef(false);
  // O que fazer com o foco quando o quadro sair da tela: sem nada combinado, volta ao selo; o botão do perfil combina o seu.
  const depois = useRef<(() => void) | null>(null);
  // O foco só volta depois que o quadro sai da tela: com ele ainda aberto (modal), o selo está inerte e não aceita foco.
  useEffect(() => {
    if (aberto) {
      jaAbriu.current = true;
      return;
    }
    if (!jaAbriu.current) return;
    const combinado = depois.current;
    depois.current = null;
    if (combinado) combinado();
    else selo.current?.focus();
  }, [aberto]);
  return (
    <>
      <SeloTemperatura valor={temperatura} detalhado naFaixa aoToque={() => setAberto(true)} refBotao={selo} />
      {aberto && (
        <QuadroTemperatura
          temperatura={temperatura}
          regras={regras}
          linkPerfil={linkPerfil}
          aoFechar={(combinado) => {
            depois.current = combinado ?? null;
            setAberto(false);
          }}
        />
      )}
    </>
  );
}
