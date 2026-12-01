-- Forecast sem data inventada (decisão do Evandro de 01/12/2026). Origem: negócio com proposta enviada e contrato
-- preenchido que não aparecia no Forecast. Duas peças no banco:
--
-- 1. Emitir a proposta avança o negócio para a etapa de proposta: depois de gravar a emissão, o negócio aberto vai
--    para a primeira etapa ativa do mesmo funil, à frente da atual, com "proposta" no nome (sem fechar nem marcar
--    negociação). Não volta, não pula outra etapa de proposta e não sai de uma etapa de proposta. A mudança roda como
--    quem emitiu (RLS, histórico e evento `deal.stage_changed`, que não pontua, como a mudança feita à mão). Se a etapa
--    exigir um campo que o negócio ainda não tem, o negócio fica onde está e a proposta é emitida do mesmo jeito.
--
-- 2. Ciclo da proposta ao ganho: a mediana, em dias, do primeiro envio de proposta até o ganho, nos negócios ganhos
--    da empresa nos últimos 12 meses. Com menos de 5 negócios, nulo (o app usa 30 dias). O Forecast soma esse ciclo à
--    data do envio para estimar o fechamento de quem não tem data prevista. Só o número sai da função (security
--    definer, para valer igual para vendedor, gestor e admin); quem não é membro da empresa recebe nulo.

create or replace function public.avancar_etapa_ao_emitir_proposta()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_negocio record;
  v_atual record;
  v_destino uuid;
begin
  select n.id, n.funil_id, n.etapa_id, n.status into v_negocio from public.negocios n where n.id = new.negocio_id;
  if not found or v_negocio.status <> 'aberto' then
    return null;
  end if;

  select e.ordem, e.nome into v_atual from public.etapas e where e.id = v_negocio.etapa_id;
  if not found or v_atual.nome ilike '%proposta%' then
    return null;
  end if;

  select e.id into v_destino
  from public.etapas e
  where e.funil_id = v_negocio.funil_id
    and e.ativa
    and e.fecha_como is null
    and not e.marca_negociacao
    and e.nome ilike '%proposta%'
    and e.ordem > v_atual.ordem
  order by e.ordem
  limit 1;
  if v_destino is null then
    return null;
  end if;

  begin
    update public.negocios set etapa_id = v_destino where id = v_negocio.id;
  exception when check_violation then
    -- A etapa pede um campo que o negócio ainda não tem: fica onde está.
    null;
  end;
  return null;
end;
$$;

create trigger propostas_emissoes_avancar_etapa after insert on public.propostas_emissoes
  for each row execute function public.avancar_etapa_ao_emitir_proposta();

create or replace function public.ciclo_proposta_ganho_dias(p_empresa_id uuid)
returns integer
language sql stable security definer
set search_path = ''
as $$
  with ciclos as (
    select n.fechado_em::date - min(pe.emitida_em)::date as dias
    from public.negocios n
    join public.propostas_emissoes pe on pe.negocio_id = n.id and pe.empresa_id = n.empresa_id
    where n.empresa_id = p_empresa_id
      and n.status = 'ganho'
      and n.fechado_em >= now() - interval '12 months'
    group by n.id, n.fechado_em
    having min(pe.emitida_em) <= n.fechado_em
  )
  select case
    when public.meu_membro_id(p_empresa_id) is null or count(*) < 5 then null
    else greatest(1, round(percentile_cont(0.5) within group (order by dias)))::integer
  end
  from ciclos;
$$;

revoke all on function public.ciclo_proposta_ganho_dias(uuid) from public, anon;
grant execute on function public.ciclo_proposta_ganho_dias(uuid) to authenticated;
