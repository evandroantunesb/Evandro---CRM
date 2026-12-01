-- Eletroposto por potência (decisão do Evandro de 30/11/2026): sai a escolha de modelos (Basic, Full, Full Screen) e
-- a proposta passa a ter de uma a três potências de carregador, cada uma com o preço à vista informado pelo vendedor
-- (o de 80 kW vem sugerido no formulário), sempre com escopo chave na mão.
--
-- Só muda a regra da coluna `negocios_eletroposto.modelos`: cada elemento passa a ser a potência em kW, como texto
-- ("80"), de 1 a 999, sem repetir. Os modelos antigos (`basic`, `full`, `screen`) continuam aceitos, porque as
-- propostas já geradas os guardam: o app lê cada um como carregador de 80 kW, com o preço que congelou. Nenhuma linha
-- é alterada.
--
-- Continuam iguais: `precos` (um preço positivo por elemento, `precos_eletroposto_validos`), o limite de 0 a 3, o
-- token do link, as políticas do SDR (que dependem só de `cardinality(modelos)`) e a pontuação.

create or replace function public.opcoes_eletroposto_validas(p_modelos text[])
returns boolean
language sql immutable set search_path = ''
as $$
  select cardinality(p_modelos) between 0 and 3
    and not exists (
      select 1 from unnest(p_modelos) m
      where not (m in ('basic', 'full', 'screen') or m ~ '^[1-9][0-9]{0,2}$')
    )
    and (select count(distinct m) from unnest(p_modelos) m) = cardinality(p_modelos);
$$;
-- Privilégios padrão (#276): nasce sem EXECUTE para anon; quem grava (authenticated) precisa dela no check.

alter table public.negocios_eletroposto drop constraint negocios_eletroposto_modelos_check;
alter table public.negocios_eletroposto add constraint negocios_eletroposto_modelos_check
  check (public.opcoes_eletroposto_validas(modelos));

comment on column public.negocios_eletroposto.modelos is
  'Opções da proposta: potência do carregador em kW, como texto ("80"); de 0 a 3, sem repetir. basic/full/screen: propostas anteriores a 30/11/2026, lidas como 80 kW.';
