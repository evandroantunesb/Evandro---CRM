-- Responder o perfil do lead conta como atividade na temperatura (pedido do Evandro em 15/12/2026).
--
-- Antes, só mudança de etapa, nota ou tarefa concluída contavam: um negócio parado havia 7 dias continuava Frio
-- ("sem atividade") mesmo depois de o vendedor responder as perguntas do perfil, porque essa regra vem antes da do
-- prazo de instalação. Responder o perfil quase sempre significa ter falado com o cliente.
--
--  * `negocios.perfil_respondido_em`: quando uma das respostas do perfil (prazo, decisor, participantes, forma de
--    pagamento, orçamento de outra empresa, observações) mudou pela última vez. Mantida só pelo gatilho: no INSERT
--    nasce nula (a mudança de etapa já marca o início) e no UPDATE só avança quando alguma resposta muda; um valor
--    mandado pelo cliente é ignorado. Sem preenchimento retroativo: não há registro de quando as respostas antigas
--    foram dadas.
--  * `regras_temperatura_negocios`: igual à da 20270102100000, com `perfil_respondido_em` entre as datas de
--    "dias sem atividade". Nenhuma outra regra muda; os avisos de leads e propostas parados continuam como estão.

alter table public.negocios add column perfil_respondido_em timestamptz;

comment on column public.negocios.perfil_respondido_em is
  'Última mudança nas respostas do perfil do lead; conta como atividade na temperatura. Mantida pelo gatilho negocios_tocar_perfil_respondido.';

create or replace function public.tocar_perfil_respondido()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.perfil_respondido_em := null;
  elsif (new.qualif_prazo_instalacao, new.qualif_e_decisor, new.qualif_participantes_decisao,
         new.qualif_forma_pagamento, new.qualif_orcamento_outra_empresa, new.qualif_observacoes)
        is distinct from
        (old.qualif_prazo_instalacao, old.qualif_e_decisor, old.qualif_participantes_decisao,
         old.qualif_forma_pagamento, old.qualif_orcamento_outra_empresa, old.qualif_observacoes) then
    new.perfil_respondido_em := now();
  else
    new.perfil_respondido_em := old.perfil_respondido_em;
  end if;
  return new;
end;
$$;
revoke all on function public.tocar_perfil_respondido() from public, anon, authenticated, service_role;

create trigger negocios_tocar_perfil_respondido before insert or update on public.negocios
  for each row execute function public.tocar_perfil_respondido();

create or replace function public.regras_temperatura_negocios(p_negocio_ids uuid[])
returns table (negocio_id uuid, regra_id uuid, ordem int, temperatura text, sinal text, parametros jsonb, atendida boolean, dias int)
language sql stable security definer set search_path = ''
as $$
  select n.id,
         rt.id,
         rt.ordem::int,
         rt.temperatura,
         rt.sinal,
         rt.parametros,
         coalesce(case rt.sinal
           when 'contrato_gerado' then s.contrato_gerado
           when 'etapa' then rt.parametros -> 'etapas' ? n.etapa_id::text
           when 'etapa_negociacao' then e.marca_negociacao
           when 'proposta_emitida' then s.dias_desde_proposta <= (rt.parametros ->> 'dias')::int
           when 'prazo_instalacao' then rt.parametros -> 'prazos' ? n.qualif_prazo_instalacao
             and (not (rt.parametros ->> 'exige_decisor')::boolean or coalesce(n.qualif_e_decisor, false))
           when 'decisor' then coalesce(n.qualif_e_decisor, false)
           when 'busca_financiamento' then coalesce(n.qualif_forma_pagamento = 'financiamento', false)
           when 'orcamento_outra_empresa' then coalesce(n.qualif_orcamento_outra_empresa, false)
           when 'somente_pesquisando' then n.qualif_prazo_instalacao = 'somente_pesquisando'
           when 'sem_atividade' then s.dias_sem_atividade >= (rt.parametros ->> 'dias')::int
           when 'tarefa_atrasada' then s.dias_tarefa_atrasada >= (rt.parametros ->> 'dias')::int
         end, false),
         case rt.sinal
           when 'sem_atividade' then s.dias_sem_atividade
           when 'proposta_emitida' then s.dias_desde_proposta
           when 'tarefa_atrasada' then s.dias_tarefa_atrasada
         end
  from public.negocios n
  join public.etapas e on e.id = n.etapa_id
  cross join lateral (
    select
      exists (select 1 from public.contratos c where c.negocio_id = n.id) as contrato_gerado,
      floor(extract(epoch from now() - greatest(
        n.etapa_desde,
        n.perfil_respondido_em,
        (select max(nt.created_at) from public.notas nt where nt.negocio_id = n.id),
        (select max(t.concluida_em) from public.tarefas t where t.negocio_id = n.id)
      )) / 86400)::int as dias_sem_atividade,
      floor(extract(epoch from now() - greatest(
        (select max(pe.emitida_em) from public.propostas_emissoes pe where pe.negocio_id = n.id),
        (select p.created_at from public.propostas p where p.negocio_id = n.id)
      )) / 86400)::int as dias_desde_proposta,
      floor(extract(epoch from now() - (
        select min(t.vence_em) from public.tarefas t where t.negocio_id = n.id and t.concluida_em is null
      )) / 86400)::int as dias_tarefa_atrasada
  ) s
  join public.regras_temperatura rt on rt.empresa_id = n.empresa_id and rt.ativa
  where n.id = any (p_negocio_ids)
    and n.status = 'aberto'
    and n.arquivado_em is null
    and public.pode_ver_negocio(n.id);
$$;
revoke all on function public.regras_temperatura_negocios(uuid[]) from public, anon, service_role;
grant execute on function public.regras_temperatura_negocios(uuid[]) to authenticated;

