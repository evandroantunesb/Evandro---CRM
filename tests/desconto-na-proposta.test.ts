/**
 * Pedido de desconto dentro das condições de pagamento (02/12/2026): o cartão "Desconto" saiu da aba Proposta.
 * O bloco não repete o preço sugerido nem o limite (já estão nas condições), mostra o último pedido e abre o pedido
 * ao gestor sozinho quando o próprio valor do negócio passa do permitido.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// As ações puxam o Supabase e o `env.ts`; aqui só importa a renderização.
vi.mock("@/lib/acoes/descontos", () => ({ solicitarDesconto: vi.fn(), decidirDesconto: vi.fn(), cancelarDesconto: vi.fn() }));
import { DescontoNegocio, type PedidoDesconto } from "@/app/(app)/negocios/[id]/desconto";
import { fonteFicha } from "./fonte-ficha";

const regras = { limiteDesconto: 3, descontoAprovado: 0, precoSugerido: 30000 };
const base = { negocioId: "n1", limite: 3, souAdmin: false, pedidos: [] as PedidoDesconto[], possoDecidir: false, podePedir: true, resumo: null, regras };
const html = (props: Partial<typeof base> & { valor: number | null }) => renderToStaticMarkup(createElement(DescontoNegocio, { ...base, ...props }));
const pedido = (status: PedidoDesconto["status"]): PedidoDesconto => ({
  id: "p1",
  percentual: 6.67,
  motivo: "Cliente fecha esta semana",
  status,
  solicitante: "Vendedora",
  meu: true,
  precoSugerido: 30000,
  decisor: null,
  decididoEm: null,
  motivoDecisao: null,
  criadoEm: "2026-12-02T10:00:00Z",
});

describe("DescontoNegocio nas condições de pagamento", () => {
  it("não repete o preço sugerido nem o limite e mantém o destino #desconto", () => {
    const h = html({ valor: 28000 });
    expect(h).toContain('id="desconto"');
    expect(h).not.toContain("Preço sugerido");
    expect(h).not.toContain("Você dá até");
    expect(h).not.toContain("Admin não tem limite");
  });

  it("valor do negócio acima do permitido: o pedido já vem aberto, com o % atual", () => {
    const h = html({ valor: 28000 });
    expect(h).toContain("Pedir aprovação do desconto");
    expect(h).toContain('value="6,67"');
  });

  it("dentro do permitido: só o link para pedir, sem formulário aberto", () => {
    const h = html({ valor: 29500 });
    expect(h).toContain("Pedir desconto ao gestor");
    expect(h).not.toContain("<form");
  });

  it("pedido pendente: situação, cancelar e o aviso de que a proposta espera a aprovação", () => {
    const h = html({ valor: 28000, pedidos: [pedido("pendente")] });
    expect(h).toContain("Aguardando aprovação");
    expect(h).toContain("Cancelar pedido de desconto");
    expect(h).toContain("a proposta e o contrato só saem depois dela");
  });

  it("admin sem pedido não vê nada (não tem limite e não pede)", () => {
    expect(html({ valor: 28000, souAdmin: true })).toBe("");
  });
});

describe("aba Proposta (fonte)", () => {
  it("o pedido vai para as condições de pagamento; o cartão próprio só sem as condições na tela", () => {
    const aba = fonteFicha("aba-proposta.tsx");
    expect(aba).toContain("pedidoDesconto={pedidoDesconto}");
    expect(aba).toContain('{pedidoDesconto && !condicoesNaTela && <Cartao titulo="Desconto">{pedidoDesconto}</Cartao>}');
    expect(aba.match(/<DescontoNegocio\b/g)).toHaveLength(1);
    expect(fonteFicha("condicoes-pagamento.tsx")).toMatch(/<\/Modalidade>\n\s+\{pedidoDesconto\}/);
  });

  it("o pedido não fica dentro do formulário de emissão (formulário dentro de formulário não envia o pedido)", () => {
    const emitir = fonteFicha("emitir-proposta.tsx");
    const condicoes = emitir.indexOf("<CondicoesPagamento");
    expect(condicoes).toBeGreaterThan(-1);
    // O único `<form` da emissão vem depois das condições; a validade e os campos ocultos se ligam a ele por `form=`.
    expect(emitir.match(/<form [a-z]/g)).toHaveLength(1);
    expect(emitir.indexOf("<form id=")).toBeGreaterThan(condicoes);
    expect(emitir).toContain("<form id={formulario} action={acao}");
    expect(emitir).toMatch(/form=\{formulario\}\s+name="validadeAte"/);
    expect(emitir).toContain("formulario={formulario}");
    const cp = fonteFicha("condicoes-pagamento.tsx");
    expect(cp).toContain('form={formulario} name="condicoes"');
    expect(cp).toContain('form={formulario} name="precoEsperado"');
  });
});
