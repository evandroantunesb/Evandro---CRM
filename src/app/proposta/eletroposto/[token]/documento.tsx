import type { ReactNode } from "react";
import {
  CATALOGO_ELETROPOSTO,
  MODELOS_ELETROPOSTO,
  PREMISSAS_ELETROPOSTO,
  cenarioMensal,
  margemPorKwh,
  paybackMeses,
  receitaEcossistemaMensal,
  type ModeloEletroposto,
} from "@/lib/eletroposto";

export type DadosPropostaEletroposto = {
  numero: string;
  /** ISO da data da proposta (a validade conta daqui). */
  emitidaEm: string;
  modelos: ModeloEletroposto[];
  /** Preços congelados no registro (nunca somados). */
  precos: Partial<Record<ModeloEletroposto, number>>;
  cliente: { nome: string; endereco: string | null; telefone: string | null };
  empresa: { nome: string };
  /** Foto de capa da empresa (link temporário); nula = a capa sai com um painel claro. */
  fotoCapaUrl: string | null;
  consultor: { nome: string | null; whatsapp: string | null };
};

const brl0 = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brl2 = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numero = (v: number) => v.toLocaleString("pt-BR");
const dataBr = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

const NOTA_ILUSTRATIVA =
  "Consumo, receita, resultado e retorno são cenários ilustrativos da apresentação IBS, não projeções personalizadas nem garantia de resultado. Sujeito à avaliação técnica, contratual e da concessionária.";

const ITENS_INCLUSOS: { item: string; inclui: Record<ModeloEletroposto, boolean> }[] = [
  { item: "Carregador instalado, software e pagamento", inclui: { basic: true, full: true, screen: true } },
  { item: "Assistência, peças e Pacote Fidelidade", inclui: { basic: true, full: true, screen: true } },
  { item: "Projeto, ART e trâmites na concessionária", inclui: { basic: false, full: true, screen: true } },
  { item: "Padrão de entrada de energia homologado", inclui: { basic: false, full: true, screen: true } },
  { item: "Comissionamento, ativação e treinamento de operação", inclui: { basic: true, full: true, screen: true } },
  { item: "Tela de mídia, com apoio da agência IBS", inclui: { basic: false, full: false, screen: true } },
  { item: "Energia compartilhada e comissão em usinas", inclui: { basic: false, full: false, screen: true } },
];

const FAIXAS_FIDELIDADE = ["Até 19.999 kWh", "De 20.000 a 49.999 kWh", "De 50.000 a 199.999 kWh", "A partir de 200.000 kWh"];

const ETAPAS = [
  { titulo: "Escolha do produto", desc: "Basic, Full ou Full Screen" },
  { titulo: "Avaliação do ponto", desc: "Carga e posicionamento" },
  { titulo: "Contrato", desc: "Investimento e Pacote Fidelidade" },
  { titulo: "Instalação e ativação", desc: "Publicação no aplicativo" },
];

/** Lista em português: "a", "a e b", "a, b e c". */
function lista(itens: string[]) {
  return itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

function Folha({ dados, pagina, capa = false, children }: { dados: DadosPropostaEletroposto; pagina: number; capa?: boolean; children: ReactNode }) {
  return (
    <section className={`folha${capa ? " capa" : ""}`}>
      <div className="faixa" aria-hidden="true">
        <span />
        <span />
      </div>
      <header className="topo">
        <span className="empresa">{dados.empresa.nome}</span>
        <div className="meta">
          <strong>PROPOSTA COMERCIAL</strong>
          <span>
            Nº {dados.numero} · {dataBr(new Date(dados.emitidaEm))}
          </span>
        </div>
      </header>
      {children}
      <footer className="rodape">
        <span>{dados.empresa.nome}</span>
        <span>{String(pagina).padStart(2, "0")} / 03</span>
      </footer>
    </section>
  );
}

/**
 * As 3 folhas da proposta de eletroposto (prévia em fundo branco aprovada pelo Evandro em 30/11/2026), na mesma
 * estrutura das propostas solares: capa com a foto da empresa, o nome do cliente, os números e o resultado do mês; "O
 * que você recebe" (equipamento, garantia, o que cada modelo inclui, Pacote Fidelidade e etapas); "Seu investimento" por
 * último (valor à vista, financiamento, retorno e contato). Com um modelo, ele é o destaque; com vários, a proposta é
 * comparativa: preços lado a lado (nunca somados), retorno por modelo e só as colunas escolhidas na tabela.
 */
export function DocumentoEletroposto({ dados }: { dados: DadosPropostaEletroposto }) {
  const modelos = MODELOS_ELETROPOSTO.filter((m) => dados.modelos.includes(m));
  const comparativo = modelos.length > 1;
  const unico = comparativo ? null : modelos[0]!;
  const preco = (m: ModeloEletroposto) => dados.precos[m] ?? CATALOGO_ELETROPOSTO[m].preco;
  const nome = (m: ModeloEletroposto) => CATALOGO_ELETROPOSTO[m].nome;

  const p = PREMISSAS_ELETROPOSTO;
  const cenario = cenarioMensal();
  const retornos = modelos.map((m) => ({ modelo: m, meses: paybackMeses(m, preco(m)) }));
  const mesesValidos = retornos.map((r) => r.meses).filter((m): m is number => m != null);
  const textoRetorno = !mesesValidos.length
    ? "n/d"
    : Math.min(...mesesValidos) === Math.max(...mesesValidos)
      ? `~${mesesValidos[0]} meses`
      : `~${Math.min(...mesesValidos)} a ${Math.max(...mesesValidos)} meses`;
  const comEcossistema = modelos.includes("screen");
  const temBasic = modelos.includes("basic");
  const temFull = modelos.some((m) => m !== "basic");

  const emitida = new Date(dados.emitidaEm);
  const validade = new Date(emitida.getTime() + p.validadeDias * 86_400_000);
  const whatsappDigitos = dados.consultor.whatsapp?.replace(/\D/g, "") ?? "";

  // Retorno mês a mês do modelo único (no comparativo, só os cartões por modelo).
  const resultadoMes = unico ? cenario.resultado + receitaEcossistemaMensal(unico) : 0;
  const mesesGrafico = 24;
  const acumulado = unico ? Array.from({ length: mesesGrafico }, (_, i) => resultadoMes * (i + 1)) : [];
  const topoGrafico = unico ? Math.max(preco(unico), ...acumulado) * 1.12 : 1;

  return (
    <div className="palco">
      {/* ==================== FOLHA 1: CAPA ==================== */}
      <Folha dados={dados} pagina={1} capa>
        {dados.fotoCapaUrl ? (
          <div className="foto">
            {/* eslint-disable-next-line @next/next/no-img-element -- capa impressa em A4: sem otimização do next/image */}
            <img src={dados.fotoCapaUrl} alt="" />
          </div>
        ) : (
          <div className="foto vazia" aria-hidden="true" />
        )}
        <div className="preparado">
          <small>PREPARADO PARA</small>
          <h1>{dados.cliente.nome}</h1>
          {(dados.cliente.endereco || dados.cliente.telefone) && (
            <p>{[dados.cliente.endereco, dados.cliente.telefone ? `WhatsApp: ${dados.cliente.telefone}` : null].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        <div className="numeros">
          <div>
            <small>POTÊNCIA DO CARREGADOR</small>
            <strong>{p.potenciaKw}</strong>
            <em>kW · {p.pontosRecarga} pontos</em>
          </div>
          <div>
            <small>RECARGAS POR MÊS</small>
            <strong>{numero(cenario.recargas)}</strong>
            <em>no cenário realista</em>
          </div>
          <div>
            <small>ENERGIA VENDIDA</small>
            <strong>{numero(p.kwhMes)}</strong>
            <em>kWh/mês</em>
          </div>
        </div>
        <div className="corpo">
          <div>
            <div className="secao">
              <h3>O resultado aparece todo mês.</h3>
              <span>CENÁRIO ILUSTRATIVO</span>
            </div>
            <div className="resumo">
              <div className="destaque">
                <small>RESULTADO MENSAL ESTIMADO</small>
                <strong>{brl0(cenario.resultado)}</strong>
                <p>
                  <b className="dourado">{brl0(cenario.resultado * 12)}</b> em 12 meses
                </p>
              </div>
              <div className="comparacao">
                <div>
                  <div className="linha">
                    <span>Faturamento</span>
                    <b>{brl0(cenario.faturamento)}</b>
                  </div>
                  <div className="trilho">
                    <i style={{ width: "100%", background: "var(--escuro2)" }} />
                  </div>
                </div>
                <div>
                  <div className="linha">
                    <span>Energia e rede</span>
                    <b>{brl0(cenario.custo)}</b>
                  </div>
                  <div className="trilho">
                    <i style={{ width: `${Math.round((100 * cenario.custo) / cenario.faturamento)}%`, background: "var(--acento)" }} />
                  </div>
                </div>
                <p>
                  {lista(retornos.map((r) => `${nome(r.modelo)} se paga em cerca de ${r.meses == null ? "n/d" : `${r.meses} meses`}`))}
                </p>
              </div>
            </div>
          </div>
          <p className="nota">{NOTA_ILUSTRATIVA}</p>
        </div>
      </Folha>

      {/* ==================== FOLHA 2: O QUE VOCÊ RECEBE ==================== */}
      <Folha dados={dados} pagina={2}>
        <div className="corpo">
          <div className="titulo-folha">
            <p className="sobre">EQUIPAMENTO, ESCOPO E PACOTE FIDELIDADE</p>
            <h2>O que você recebe.</h2>
          </div>
          <div>
            <table className="tabela">
              <tbody>
                <tr>
                  <th scope="row">Potência e pontos</th>
                  <td>
                    <b>
                      {p.potenciaKw} kW · {p.pontosRecarga} pontos de recarga
                    </b>
                    <small>2 módulos de 40 kW, corrente contínua. Sem tela no IBS Basic e no IBS Full; com tela de mídia no IBS Full Screen.</small>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Alimentação</th>
                  <td>
                    <b>380/400 Vca trifásico</b> · saída de 200 a 1000 Vcc
                    <small>129 A por fase; corrente de saída de até 200 A; eficiência de 95% ou mais, fator de potência de 0,99.</small>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Robustez</th>
                  <td>
                    <b>IP54 e IK10</b> · uso interno e externo
                    <small>Opera de -25 °C a +50 °C, até 2000 m de altitude; 1500×700×430 mm, 166 kg.</small>
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="blocos" style={{ marginTop: 12 }}>
              <div>
                <b>Conforme contrato</b>
                <span>Garantia do carregador, com peças</span>
              </div>
              <div>
                <b>24/7</b>
                <span>Suporte remoto ao carregador e ao software</span>
              </div>
              <div>
                <b>Incluso</b>
                <span>Software de gestão e cobrança no aplicativo</span>
              </div>
            </div>
          </div>
          <div>
            <table className="inclui">
              <thead>
                <tr>
                  <th>O que {comparativo ? "cada modelo inclui" : `o ${nome(unico!)} inclui`}</th>
                  {modelos.map((m) => (
                    <th key={m}>
                      {nome(m)}
                      <small>{CATALOGO_ELETROPOSTO[m].tag}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ITENS_INCLUSOS.map((linha) => (
                  <tr key={linha.item}>
                    <td>{linha.item}</td>
                    {modelos.map((m) => (
                      <td key={m} className={linha.inclui[m] ? "sim" : "nao"}>
                        {linha.inclui[m] ? "✓ incluído" : "✕ não incluído"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faixa-clara">
              <b>Fora do escopo:</b> obras civis de grande porte (as obras ligadas à instalação do produto estão incluídas)
              {temBasic && ". No IBS Basic, projeto, trâmites com a concessionária e obras de rede e de padrão de entrada ficam por conta do cliente, quando necessários"}.
            </p>
          </div>
          <div>
            <div className="secao">
              <h3>Pacote Fidelidade: energia mais barata, margem maior.</h3>
            </div>
            <p>
              Exclusivo para quem compra carregadores IBS: quanto mais energia você contrata, maior o desconto na tarifa da concessionária e maior a
              sua margem em cada kWh vendido. O cenário desta proposta usa {p.descontoPct}% de desconto.
            </p>
            <div className="faixas">
              {p.faixasFidelidade.map((desconto, i) => (
                <div key={desconto} className={desconto === p.descontoPct ? "ativa" : undefined}>
                  <small>{FAIXAS_FIDELIDADE[i]}</small>
                  <b>{desconto}%</b>
                  <span>
                    Margem de <strong>{brl2(margemPorKwh(desconto))}</strong>/kWh
                  </span>
                </div>
              ))}
            </div>
            <p className="nota" style={{ marginTop: 8 }}>
              Pacotes de créditos feitos na compra do produto podem levar o desconto a até 50%. A margem por kWh varia conforme a concessionária e a
              localidade do ponto.
            </p>
          </div>
        </div>
      </Folha>

      {/* ==================== FOLHA 3: SEU INVESTIMENTO ==================== */}
      <Folha dados={dados} pagina={3}>
        <div className="corpo">
          <div className="titulo-folha">
            <p className="sobre">INVESTIMENTO E PRÓXIMOS PASSOS</p>
            <h2>Seu investimento.</h2>
          </div>
          <div>
            {unico ? (
              <div className="valor">
                <div>
                  <small>VALOR À VISTA · {nome(unico).toUpperCase()}, {CATALOGO_ELETROPOSTO[unico].tag.toUpperCase()}</small>
                  <strong>{brl0(preco(unico))}</strong>
                </div>
                <div className="lado">
                  PIX ou transferência
                  {temFull && (
                    <>
                      <br />
                      Prazo de até 60 dias
                    </>
                  )}
                  <br />
                  Válida até {dataBr(validade)}
                </div>
              </div>
            ) : (
              <div className="valor">
                <div>
                  <small>VALORES À VISTA · ESCOLHA UMA OPÇÃO</small>
                  <table className="comparativo">
                    <tbody>
                      {modelos.map((m) => (
                        <tr key={m}>
                          <td>
                            {nome(m)} · {CATALOGO_ELETROPOSTO[m].tag}
                          </td>
                          <td>{brl0(preco(m))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="lado">
                  PIX ou transferência
                  <br />
                  Válida até {dataBr(validade)}
                </div>
              </div>
            )}
            <div className="parcelas">
              <div>
                <b>Financiamento IBS</b>
                <small>BV, Santander e Sol Agora, numa consulta só</small>
                <strong>Em até 72x</strong>
              </div>
              <div>
                <b>Super Parcelamento no cartão</b>
                <small>Visa e Mastercard, sem contrato de financiamento</small>
                <strong>Em até 21x</strong>
              </div>
            </div>
            <p className="nota" style={{ marginTop: 8 }}>
              {comparativo ? "Os valores são alternativas individuais, não um pacote somado. " : ""}
              Taxas e prazos sujeitos à análise de crédito e às condições de cada instituição na data da contratação.
              {temFull && " Nos produtos Full, o prazo é contado após o pagamento; com caminho crítico na concessionária, pode chegar a 90 dias."}
            </p>
          </div>
          <div>
            <div className="secao">
              <h3>Seu retorno no cenário realista.</h3>
              <span>CENÁRIO ILUSTRATIVO</span>
            </div>
            <div className="cards">
              <div>
                <small>FATURAMENTO</small>
                <b>{brl0(cenario.faturamento)}</b>
                <span>por mês</span>
              </div>
              <div>
                <small>RESULTADO</small>
                <b>{brl0(cenario.resultado)}</b>
                <span>por mês, já sem energia e rede</span>
              </div>
              <div>
                <small>RETORNO</small>
                <b>{textoRetorno}</b>
                <span>{comparativo ? "conforme o modelo, à vista" : `${nome(unico!)}, à vista`}</span>
              </div>
            </div>
            {unico && (
              <>
                <div className="grafico" role="img" aria-label={`Resultado acumulado em ${mesesGrafico} meses, comparado ao investimento`}>
                  {acumulado.map((v, i) => (
                    <i key={i} className={v >= preco(unico) ? "pago" : undefined} style={{ height: `${(v / topoGrafico) * 100}%` }} />
                  ))}
                  <div className="investimento" style={{ bottom: `${(preco(unico) / topoGrafico) * 100}%` }}>
                    <span>Investimento: {brl0(preco(unico))}</span>
                  </div>
                </div>
                <div className="meses" aria-hidden="true">
                  {acumulado.map((_, i) => (
                    <span key={i}>{(i + 1) % 3 === 0 ? i + 1 : ""}</span>
                  ))}
                </div>
                <div className="legenda">
                  <span>
                    <i style={{ background: "var(--cinza-barra)" }} />
                    Ainda pagando o carregador
                  </span>
                  <span>
                    <i style={{ background: "var(--acento)" }} />
                    Já se pagou
                  </span>
                  <span>Meses de operação</span>
                </div>
              </>
            )}
            <p className="nota" style={{ marginTop: 8 }}>
              Venda ao motorista a {brl2(p.vendaKwh)} por kWh, tarifa de referência de {brl2(p.tarifaKwh)} por kWh e {p.descontoPct}% de desconto na
              energia; os resultados já descontam o custo da energia e o uso da rede.
              {comEcossistema && ` No IBS Full Screen, o retorno soma ${brl0(receitaEcossistemaMensal("screen"))} por mês de receitas estimadas da tela e do ecossistema IBS.`}{" "}
              O volume de recargas é um cenário de demanda e não constitui garantia de faturamento.
            </p>
          </div>
          <div>
            <div className="secao">
              <h3>Do contrato ao primeiro carregamento.</h3>
            </div>
            <div className="etapas">
              {ETAPAS.map((s, i) => (
                <div key={s.titulo}>
                  <i>{i + 1}</i>
                  <b>{s.titulo}</b>
                  <span>{s.desc}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="contato">
            <div>
              <h3>Vamos tirar o seu eletroposto do papel?</h3>
              <p>Do projeto à operação, a IBS está ao seu lado para construir o melhor modelo de negócio para o seu ponto.</p>
              <p className="quem">
                {dados.consultor.nome && <>{dados.consultor.nome} · </>}
                {whatsappDigitos.length >= 10 ? (
                  <>
                    WhatsApp{" "}
                    <a href={`https://wa.me/${whatsappDigitos.startsWith("55") ? whatsappDigitos : `55${whatsappDigitos}`}`}>{dados.consultor.whatsapp}</a> ·{" "}
                  </>
                ) : (
                  !dados.consultor.nome && <>Fale com o seu consultor IBS · </>
                )}
                ibs.eco.br
              </p>
            </div>
            <div className="validade">
              Proposta válida até
              <strong>{dataBr(validade)}</strong>
            </div>
          </div>
          <p className="nota">
            Documento comercial. As projeções de retorno são estimativas baseadas nas informações desta proposta e não constituem garantia de
            rentabilidade. Condições sujeitas à análise técnica do ponto e à aprovação da concessionária.
          </p>
        </div>
      </Folha>
    </div>
  );
}
