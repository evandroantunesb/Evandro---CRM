import type { ReactNode } from "react";
import { ESCOPO_ELETROPOSTO, PREMISSAS_ELETROPOSTO, cenarioMensal, paybackMeses, rotuloOpcao, type OpcaoEletroposto } from "@/lib/eletroposto";

export type DadosPropostaEletroposto = {
  numero: string;
  /** ISO da data da proposta (a validade conta daqui). */
  emitidaEm: string;
  /** Potências da proposta, cada uma com o preço congelado (alternativas, nunca somadas), por potência crescente. */
  opcoes: OpcaoEletroposto[];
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
  "Consumo, receita, resultado e retorno são cenários ilustrativos, proporcionais à potência, não projeções personalizadas nem garantia de resultado. Sujeito à avaliação técnica, contratual e da concessionária.";

const ETAPAS = [
  { titulo: "Escolha da potência", desc: "Conforme o ponto e a demanda" },
  { titulo: "Avaliação do ponto", desc: "Carga e posicionamento" },
  { titulo: "Contrato", desc: "Investimento e prazos" },
  { titulo: "Instalação e ativação", desc: "Publicação no aplicativo" },
];

/** "a" ou "a a b" (do menor ao maior), com a unidade. */
function faixa(valores: number[], formatar: (v: number) => string): string {
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  return min === max ? formatar(min) : `${formatar(min)} a ${formatar(max)}`;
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
 * As 3 folhas da proposta de eletroposto, por potência (prévias aprovadas pelo Evandro em 30/11/2026), na mesma
 * estrutura das propostas solares: capa com a foto da empresa, o nome do cliente, os números e o resultado do mês; "O
 * que você recebe" (equipamento, escopo chave na mão, garantia e etapas); "Seu investimento" por último (valor à vista
 * de cada potência, financiamento, retorno e contato). Com uma potência, ela é o destaque; com várias, a proposta é
 * comparativa: preços lado a lado (nunca somados) e os números em faixa, da menor à maior potência.
 */
export function DocumentoEletroposto({ dados }: { dados: DadosPropostaEletroposto }) {
  const opcoes = dados.opcoes;
  const comparativo = opcoes.length > 1;
  const unica = comparativo ? null : opcoes[0]!;
  const p = PREMISSAS_ELETROPOSTO;
  const cenarios = opcoes.map((o) => ({ opcao: o, ...cenarioMensal(o.potenciaKw), retorno: paybackMeses(o) }));
  const retornos = cenarios.map((c) => c.retorno).filter((m): m is number => m != null);
  const textoRetorno = retornos.length ? `~${faixa(retornos, numero)} meses` : "n/d";
  const so80 = opcoes.every((o) => o.potenciaKw === 80);

  const emitida = new Date(dados.emitidaEm);
  const validade = new Date(emitida.getTime() + p.validadeDias * 86_400_000);
  const whatsappDigitos = dados.consultor.whatsapp?.replace(/\D/g, "") ?? "";

  // Retorno mês a mês da potência única (no comparativo, só os cartões em faixa).
  const mesesGrafico = 24;
  const resultadoUnica = unica ? cenarioMensal(unica.potenciaKw).resultado : 0;
  const acumulado = unica ? Array.from({ length: mesesGrafico }, (_, i) => resultadoUnica * (i + 1)) : [];
  const topoGrafico = unica ? Math.max(unica.preco, ...acumulado) * 1.12 : 1;

  return (
    <div className={`palco${comparativo ? " faixas-de-valores" : ""}`}>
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
            <small>{comparativo ? "POTÊNCIAS NA PROPOSTA" : "POTÊNCIA DO CARREGADOR"}</small>
            <strong>{faixa(opcoes.map((o) => o.potenciaKw), numero)}</strong>
            <em>kW · {p.pontosRecarga} pontos</em>
          </div>
          <div>
            <small>RECARGAS POR MÊS</small>
            <strong>{faixa(cenarios.map((c) => c.recargas), numero)}</strong>
            <em>no cenário realista</em>
          </div>
          <div>
            <small>ENERGIA VENDIDA</small>
            <strong>{faixa(cenarios.map((c) => c.kwhMes), numero)}</strong>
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
                <strong>{faixa(cenarios.map((c) => c.resultado), brl0)}</strong>
                <p>
                  <b className="dourado">{faixa(cenarios.map((c) => c.resultado * 12), brl0)}</b> em 12 meses
                </p>
              </div>
              <div className="comparacao">
                <div>
                  <div className="linha">
                    <span>Faturamento</span>
                    <b>{faixa(cenarios.map((c) => c.faturamento), brl0)}</b>
                  </div>
                  <div className="trilho">
                    <i style={{ width: "100%", background: "var(--escuro2)" }} />
                  </div>
                </div>
                <div>
                  <div className="linha">
                    <span>Energia e rede</span>
                    <b>{faixa(cenarios.map((c) => c.custo), brl0)}</b>
                  </div>
                  <div className="trilho">
                    <i style={{ width: `${Math.round((100 * cenarios[0]!.custo) / cenarios[0]!.faturamento)}%`, background: "var(--acento)" }} />
                  </div>
                </div>
                <p>
                  Se paga em cerca de <b>{textoRetorno.replace("~", "")}</b>
                  {comparativo ? ", conforme a potência" : ""}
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
            <p className="sobre">EQUIPAMENTO, ESCOPO E GARANTIA</p>
            <h2>O que você recebe.</h2>
          </div>
          <div>
            <table className="tabela">
              <tbody>
                <tr>
                  <th scope="row">{comparativo ? "Potências e pontos" : "Potência e pontos"}</th>
                  <td>
                    <b>
                      {opcoes.map((o) => `${numero(o.potenciaKw)} kW`).join(" ou ")} · {p.pontosRecarga} pontos de recarga
                    </b>
                    <small>Carregador de recarga rápida em corrente contínua, para uso interno e externo.</small>
                  </td>
                </tr>
                {so80 ? (
                  <>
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
                  </>
                ) : (
                  <tr>
                    <th scope="row">Ficha técnica</th>
                    <td>
                      <b>Conforme a potência escolhida</b>
                      <small>Alimentação, dimensões e proteções de cada equipamento são confirmadas na avaliação técnica do ponto.</small>
                    </td>
                  </tr>
                )}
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
            <div className="secao">
              <h3>Chave na mão: o que está incluso.</h3>
            </div>
            <table className="inclui">
              <tbody>
                {ESCOPO_ELETROPOSTO.map((item) => (
                  <tr key={item}>
                    <td>{item}</td>
                    <td className="sim">✓ incluído</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faixa-clara">
              <b>Fora do escopo:</b> obras civis de grande porte (as obras ligadas à instalação do carregador estão incluídas).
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
            <div className="valor">
              {unica ? (
                <div>
                  <small>VALOR À VISTA · {rotuloOpcao(unica).toUpperCase()}, CHAVE NA MÃO</small>
                  <strong>{brl0(unica.preco)}</strong>
                </div>
              ) : (
                <div>
                  <small>VALORES À VISTA · CHAVE NA MÃO · ESCOLHA UMA OPÇÃO</small>
                  <table className="comparativo">
                    <tbody>
                      {opcoes.map((o) => (
                        <tr key={o.potenciaKw}>
                          <td>
                            {rotuloOpcao(o)} · {p.pontosRecarga} pontos
                          </td>
                          <td>{brl0(o.preco)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="lado">
                PIX ou transferência
                <br />
                Prazo de até 60 dias
                <br />
                Válida até {dataBr(validade)}
              </div>
            </div>
            <div className="parcelas">
              <div>
                <b>Financiamento</b>
                <small>Plataformas parceiras, numa consulta só</small>
                <strong>Em até 72x</strong>
              </div>
              <div>
                <b>Parcelamento no cartão</b>
                <small>Pelo limite do cartão, sem contrato de financiamento</small>
                <strong>Em até 21x</strong>
              </div>
            </div>
            <p className="nota" style={{ marginTop: 8 }}>
              {comparativo ? "Os valores são alternativas individuais, não um pacote somado. " : ""}
              Taxas e prazos sujeitos à análise de crédito e às condições de cada instituição na data da contratação. O prazo é contado após o
              pagamento; com caminho crítico na concessionária, pode chegar a 90 dias.
            </p>
          </div>
          <div>
            <div className="secao">
              <h3>Seu retorno no cenário realista.</h3>
              <span>PROPORCIONAL À POTÊNCIA</span>
            </div>
            <div className="cards">
              <div>
                <small>ENERGIA VENDIDA</small>
                <b>{faixa(cenarios.map((c) => c.kwhMes), numero)} kWh</b>
                <span>por mês</span>
              </div>
              <div>
                <small>RESULTADO</small>
                <b>{faixa(cenarios.map((c) => c.resultado), brl0)}</b>
                <span>por mês, já sem energia e rede</span>
              </div>
              <div>
                <small>RETORNO</small>
                <b>{textoRetorno}</b>
                <span>{comparativo ? "conforme a potência, à vista" : "à vista"}</span>
              </div>
            </div>
            {unica && (
              <>
                <div className="grafico" role="img" aria-label={`Resultado acumulado em ${mesesGrafico} meses, comparado ao investimento`}>
                  {acumulado.map((v, i) => (
                    <i key={i} className={v >= unica.preco ? "pago" : undefined} style={{ height: `${(v / topoGrafico) * 100}%` }} />
                  ))}
                  <div className="investimento" style={{ bottom: `${(unica.preco / topoGrafico) * 100}%` }}>
                    <span>Investimento: {brl0(unica.preco)}</span>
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
              Cenário de {numero(p.kwhMesReferencia)} kWh por mês no carregador de {p.potenciaReferenciaKw} kW, proporcional à potência, com venda ao
              motorista a {brl2(p.vendaKwh)} por kWh e tarifa de referência de {brl2(p.tarifaKwh)} por kWh, sem desconto na energia; os resultados já
              descontam o custo da energia e o uso da rede. O volume de recargas é um cenário de demanda e não constitui garantia de faturamento.
            </p>
          </div>
          <div>
            <div className="secao">
              <h3>Vamos tirar o seu eletroposto do papel?</h3>
            </div>
            <div className="contato">
              <div>
                <p>Do projeto à operação, estamos ao seu lado para construir o melhor modelo de negócio para o seu ponto.</p>
                <p className="quem">
                  {dados.consultor.nome && (
                    <>
                      {dados.consultor.nome}
                      {whatsappDigitos.length >= 10 ? " · " : ""}
                    </>
                  )}
                  {whatsappDigitos.length >= 10 ? (
                    <>
                      WhatsApp{" "}
                      <a href={`https://wa.me/${whatsappDigitos.startsWith("55") ? whatsappDigitos : `55${whatsappDigitos}`}`}>{dados.consultor.whatsapp}</a>
                    </>
                  ) : (
                    !dados.consultor.nome && <>Fale com o seu consultor</>
                  )}
                </p>
              </div>
              <div className="validade">
                Proposta válida até
                <strong>{dataBr(validade)}</strong>
              </div>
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
