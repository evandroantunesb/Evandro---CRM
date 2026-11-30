-- Consumo estimado pela tarifa oficial com tributos (decisão do Evandro em 30/11/2026).
--
-- Até aqui, o consumo estimado só existia com a tarifa efetiva da conta que o produziu (conta ÷ tarifa efetiva), e a
-- regra `negocios_estimativa_completa` exigia as duas juntas. Agora, quando o vendedor informa só o valor da conta,
-- o consumo é estimado pela tarifa oficial da distribuidora com os tributos da empresa, descontada a iluminação
-- pública: (conta − iluminação) ÷ tarifa oficial com tributos (`tarifaPadraoDaConta` em src/lib/consumo-estimado.ts).
-- Essa tarifa não é da conta do cliente e não é gravada em `tarifa_efetiva_kwh`, que continua sendo só a digitada.
--
--   consumo_estimado_kwh com tarifa_efetiva_kwh     = estimado pela tarifa da conta (como antes)
--   consumo_estimado_kwh sem tarifa_efetiva_kwh     = estimado pela tarifa oficial com tributos (novo)
--   tarifa_efetiva_kwh sem consumo_estimado_kwh     = continua proibido
--
-- Só afrouxa a regra: nenhuma linha existente muda, nenhuma política de acesso muda.

alter table public.negocios
  drop constraint negocios_estimativa_completa;

-- A tarifa da conta só existe com a estimativa que ela produziu. NOT VALID + VALIDATE: a checagem das linhas
-- existentes não segura a tabela com o bloqueio forte do ALTER.
alter table public.negocios
  add constraint negocios_tarifa_efetiva_com_estimativa
    check (tarifa_efetiva_kwh is null or consumo_estimado_kwh is not null) not valid;

alter table public.negocios
  validate constraint negocios_tarifa_efetiva_com_estimativa;

comment on column public.negocios.consumo_estimado_kwh is
  'Consumo mensal ESTIMADO. Com tarifa_efetiva_kwh: valor da conta / tarifa efetiva. Sem ela: (valor da conta - iluminação pública) / tarifa oficial com tributos da empresa. Nulo = sem estimativa. Exclusivo com consumo_medio_kwh (kWh informado).';
