-- Calculadora: iluminação pública e folga do kit (pedidos do Evandro nos testes de 27/11/2026, itens 2 e 3; prévia
-- aprovada em https://claude.ai/artifact/D3fTrLeSxAtuEaTige4ajk).
--
-- Só acrescenta; nenhuma linha de cálculo existente é reescrita (as antigas seguem sem iluminação até recalcular).
--  1) `negocios.iluminacao_publica_mensal`: iluminação pública da fatura do cliente (R$/mês). Todo negócio começa com
--     R$ 20,00 de média; o vendedor ajusta pelo valor da fatura ou zera. Entra igual nas duas contas (sem e com solar),
--     fixa nos 25 anos: a economia e o retorno não mudam.
--  2) `parametros_calculadora.folga_dimensionamento`: folga do kit sugerido sobre o consumo (fração; padrão 15%).
--     O admin muda na tela de parâmetros; o vendedor continua livre para pôr mais ou menos módulos.
--  3) `calculos_solares.iluminacao_publica`: a iluminação que o cálculo v2 somou às contas (nula = nenhuma, como os
--     cálculos anteriores a esta migration).

set lock_timeout = '3s';

alter table public.negocios
  add column iluminacao_publica_mensal numeric(8, 2) not null default 20
    check (iluminacao_publica_mensal >= 0 and iluminacao_publica_mensal <= 10000);

comment on column public.negocios.iluminacao_publica_mensal is
  'Iluminação pública da fatura (R$/mês), somada igual às contas sem e com solar. Padrão R$ 20,00 de média.';

alter table public.parametros_calculadora
  add column folga_dimensionamento numeric(4, 3) not null default 0.15
    check (folga_dimensionamento >= 0 and folga_dimensionamento <= 1);

comment on column public.parametros_calculadora.folga_dimensionamento is
  'Folga do kit sugerido sobre o consumo médio (fração; 0,15 = 15%).';

alter table public.calculos_solares
  add column iluminacao_publica numeric(8, 2)
    check (iluminacao_publica is null or (iluminacao_publica >= 0 and iluminacao_publica <= 10000));

comment on column public.calculos_solares.iluminacao_publica is
  'Método v2: iluminação pública (R$/mês) somada às duas contas; nula = nenhuma (cálculos anteriores).';

reset lock_timeout;
