-- Perfil do lead em 4 perguntas (decisões do Evandro, 04/12/2026).
--
-- O que faz:
--  * `negocios.qualif_forma_pagamento` (a_vista, financiamento, cartao, nao_sabe): a pergunta "como pretende pagar?".
--    Negócios que já diziam "busca financiamento" recebem 'financiamento' (preenchimento único, sem gerar evento,
--    atividade nem mexer em `updated_at`).
--  * `registrar_negocio`: dois gatilhos de pontos do SDR passam a olhar os campos novos, só daqui para frente (nenhum
--    evento antigo é refeito nem apagado):
--      - `deal.energy_bill_received`: valor da conta informado (ao criar o negócio ou de vazio/zero para positivo).
--        "Possui conta de energia" não gera mais. A fatura anexada gera o mesmo evento em `registrar_anexo`. Só com
--        usuário logado: criação ou anexo sem ator (service role, como a captura de leads) não gera o evento.
--      - `deal.qualified`: telefone do contato + prazo de instalação + decisor respondidos (o objetivo não conta mais).
--    Continuam "uma vez por negócio".
--  * `registrar_anexo`: anexo de categoria `fatura_gerador` gera `deal.energy_bill_received` (uma vez por negócio).
--  * `oportunidades_pendentes_equipe(empresa)`: a lista do Painel para o gestor aceitar ou devolver passa a trazer as
--    respostas das 4 perguntas (inclui `forma_pagamento`) e deixa de trazer as congeladas (possui conta, imóvel
--    próprio, busca financiamento, outro decisor). Mesmas permissões, `security definer` e `search_path` de antes.
--  * `regras_temperatura_negocios(ids)`: para cada negócio visível, uma linha por regra LIGADA da empresa, dizendo se
--    ela é atendida e, para sinais de tempo, há quantos dias (mesmo sem atender).
--  * `temperatura_negocios(ids)`: mesma assinatura e mesmo retorno de antes, reescrita sobre a função acima (a 1ª regra
--    atendida, pela ordem, define a temperatura). Única mudança de regra: `busca_financiamento` passa a ler a forma de
--    pagamento ('financiamento') em vez da pergunta antiga.
-- O que NÃO faz: não insere em `eventos` nem em `point_ledger`; não altera regra de pontuação nem temperatura salva.
-- Depende de: registrar_negocio (20261002160000), registrar_anexo (20260925000300), temperatura_negocios
-- (20261024100000), pode_ver_negocio.

set lock_timeout = '3s';

-- ---------------------------------------------------------------------------
-- Forma de pagamento
-- ---------------------------------------------------------------------------

alter table public.negocios
  add column qualif_forma_pagamento text
    constraint negocios_qualif_forma_pagamento_check check (qualif_forma_pagamento in ('a_vista', 'financiamento', 'cartao', 'nao_sabe'));

-- Preenchimento único a partir da pergunta antiga. Os gatilhos de usuário ficam desligados só aqui: assim não nasce
-- evento nem atividade, `updated_at` não muda e negócio arquivado (somente leitura) também é preenchido.
-- Guarda: `enable trigger user` religa TODOS os gatilhos de usuário; se algum estiver desligado à mão, a migration
-- o religaria sem querer. Aborta antes de mexer em qualquer coisa.
do $$
declare
  v_desligado text;
begin
  select string_agg(tgname, ', ' order by tgname) into v_desligado
  from pg_trigger
  where tgrelid = 'public.negocios'::regclass and not tgisinternal and tgenabled = 'D';
  if v_desligado is not null then
    raise exception 'Migration abortada: gatilho(s) de public.negocios desligado(s) à mão (%). Religue ou remova antes de aplicar, senão o preenchimento os religaria sem querer.', v_desligado;
  end if;
end;
$$;

alter table public.negocios disable trigger user;
update public.negocios set qualif_forma_pagamento = 'financiamento'
  where qualif_busca_financiamento and qualif_forma_pagamento is null;
alter table public.negocios enable trigger user;

-- ---------------------------------------------------------------------------
-- Gatilhos de pontos do SDR
-- ---------------------------------------------------------------------------

create or replace function public.registrar_negocio()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ator uuid := (select auth.uid());
  v_ator_perfil public.perfil_gamificacao;
  v_tipo text;
  v_sdr_user_id uuid;
  v_sdr_perfil public.perfil_gamificacao;
  v_responsavel_user_id uuid;
  v_responsavel_perfil public.perfil_gamificacao;
  v_marca_negociacao boolean;
  v_telefone text;
begin
  if tg_op = 'INSERT' then
    insert into public.historico_etapas (empresa_id, negocio_id, etapa_id, movido_por)
      values (new.empresa_id, new.id, new.etapa_id, v_ator);
    insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
      values (new.empresa_id, new.id, new.contato_id, 'negocio_criado', v_ator,
              jsonb_build_object('etapa_id', new.etapa_id, 'origem_id', new.origem_id, 'responsavel_id', new.responsavel_id, 'valor', new.valor));
    insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
      values (new.empresa_id, 'deal.created', v_ator, 'negocio', new.id,
              jsonb_build_object('origem_id', new.origem_id, 'responsavel_id', new.responsavel_id, 'valor', new.valor));

    select marca_negociacao into v_marca_negociacao from public.etapas where id = new.etapa_id;
    if v_marca_negociacao and new.responsavel_id is not null then
      select user_id into v_responsavel_user_id from public.empresa_membros where id = new.responsavel_id;
      if v_responsavel_user_id is not null then
        select perfil_gamificacao into v_responsavel_perfil from public.empresa_membros where id = new.responsavel_id;
        insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload, profile_at_event)
          values (new.empresa_id, 'deal.negotiation_started', v_responsavel_user_id, 'negocio', new.id, '{}'::jsonb, v_responsavel_perfil);
      end if;
    end if;

    -- Conta recebida já na criação (04/12/2026): valor da conta informado no cadastro do negócio. Só com usuário
    -- logado: criação sem ator (captura de lead pelo servidor) não gera o evento, para não gastar o "uma vez" sem
    -- ninguém para pontuar (o SDR pontua depois, ao informar o valor ou anexar a fatura).
    if v_ator is not null and coalesce(new.valor_conta_energia, 0) > 0 then
      insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
        values (new.empresa_id, 'deal.energy_bill_received', v_ator, 'negocio', new.id, '{}'::jsonb);
    end if;

    return null;
  end if;

  if new.etapa_id is distinct from old.etapa_id then
    update public.historico_etapas set saiu_em = now()
      where negocio_id = new.id and saiu_em is null;
    insert into public.historico_etapas (empresa_id, negocio_id, etapa_id, movido_por)
      values (new.empresa_id, new.id, new.etapa_id, v_ator);
    insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
      values (new.empresa_id, new.id, new.contato_id, 'etapa_alterada', v_ator,
              jsonb_build_object('de', old.etapa_id, 'para', new.etapa_id));
    insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
      values (new.empresa_id, 'deal.stage_changed', v_ator, 'negocio', new.id,
              jsonb_build_object('de', old.etapa_id, 'para', new.etapa_id, 'responsavel_id', new.responsavel_id));

    select marca_negociacao into v_marca_negociacao from public.etapas where id = new.etapa_id;
    if v_marca_negociacao and new.responsavel_id is not null and not exists (
      select 1 from public.eventos
      where empresa_id = new.empresa_id and tipo = 'deal.negotiation_started' and entidade_id = new.id
    ) then
      select user_id into v_responsavel_user_id from public.empresa_membros where id = new.responsavel_id;
      if v_responsavel_user_id is not null then
        select perfil_gamificacao into v_responsavel_perfil from public.empresa_membros where id = new.responsavel_id;
        insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload, profile_at_event)
          values (new.empresa_id, 'deal.negotiation_started', v_responsavel_user_id, 'negocio', new.id, '{}'::jsonb, v_responsavel_perfil);
      end if;
    end if;
  end if;

  if new.responsavel_id is distinct from old.responsavel_id then
    insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
      values (new.empresa_id, new.id, new.contato_id, 'responsavel_alterado', v_ator,
              jsonb_build_object('de', old.responsavel_id, 'para', new.responsavel_id));
    insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
      values (new.empresa_id, 'deal.owner_changed', v_ator, 'negocio', new.id,
              jsonb_build_object('de', old.responsavel_id, 'para', new.responsavel_id));
  end if;

  if new.origem_id is distinct from old.origem_id then
    insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
      values (new.empresa_id, new.id, new.contato_id, 'origem_alterada', v_ator,
              jsonb_build_object('de', old.origem_id, 'para', new.origem_id));
  end if;

  if new.valor is distinct from old.valor then
    insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
      values (new.empresa_id, new.id, new.contato_id, 'valor_alterado', v_ator,
              jsonb_build_object('de', old.valor, 'para', new.valor));
  end if;

  -- Conta recebida (04/12/2026): valor da conta informado (de vazio ou zero para positivo). A fatura anexada gera o
  -- mesmo evento em `registrar_anexo`. Uma vez por negócio; 'possui conta de energia' não gera mais. Só com usuário
  -- logado (sem ator, o evento não pontuaria ninguém e gastaria o "uma vez").
  if v_ator is not null and coalesce(new.valor_conta_energia, 0) > 0 and coalesce(old.valor_conta_energia, 0) <= 0
     and not exists (
       select 1 from public.eventos
       where empresa_id = new.empresa_id and tipo = 'deal.energy_bill_received' and entidade_id = new.id
     )
  then
    insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
      values (new.empresa_id, 'deal.energy_bill_received', v_ator, 'negocio', new.id, '{}'::jsonb);
  end if;

  -- Negócio qualificado (04/12/2026): telefone do contato + prazo de instalação + decisor respondidos. O objetivo
  -- deixou de contar. Uma vez por negócio.
  if (new.qualif_prazo_instalacao is distinct from old.qualif_prazo_instalacao
      or new.qualif_e_decisor is distinct from old.qualif_e_decisor)
     and not exists (
       select 1 from public.eventos
       where empresa_id = new.empresa_id and tipo = 'deal.qualified' and entidade_id = new.id
     )
  then
    select telefone into v_telefone from public.contatos where id = new.contato_id;
    if nullif(trim(v_telefone), '') is not null and new.qualif_prazo_instalacao is not null and new.qualif_e_decisor is not null then
      select perfil_gamificacao into v_ator_perfil from public.empresa_membros where empresa_id = new.empresa_id and user_id = v_ator;
      insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload, profile_at_event)
        values (new.empresa_id, 'deal.qualified', v_ator, 'negocio', new.id, '{}'::jsonb, v_ator_perfil);
    end if;
  end if;

  if new.status is distinct from old.status then
    v_tipo := case new.status when 'ganho' then 'negocio_ganho' when 'perdido' then 'negocio_perdido' else 'negocio_reaberto' end;
    insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
      values (new.empresa_id, new.id, new.contato_id, v_tipo, v_ator,
              jsonb_build_object('valor', new.valor));

    -- Beneficiário comercial de deal.won: o responsável pelo negócio no momento do ganho
    -- (nunca quem clicou) — mesmo empresa_membros.id já congelado em payload.responsavel_id,
    -- sem lookup separado que pudesse divergir. Só pra 'ganho': deal.lost/deal.reopened
    -- continuam sem beneficiario_id, como já era (fora do escopo deste pedido).
    v_responsavel_user_id := case when new.status = 'ganho'
      then (select user_id from public.empresa_membros where id = new.responsavel_id)
      else null end;
    select perfil_gamificacao into v_responsavel_perfil from public.empresa_membros where id = new.responsavel_id;
    insert into public.eventos (empresa_id, tipo, ator_id, beneficiario_id, entidade, entidade_id, payload, profile_at_event)
      values (new.empresa_id,
              case new.status when 'ganho' then 'deal.won' when 'perdido' then 'deal.lost' else 'deal.reopened' end,
              v_ator, v_responsavel_user_id, 'negocio', new.id,
              jsonb_build_object('valor', new.valor, 'responsavel_id', new.responsavel_id),
              v_responsavel_perfil);

    if old.status = 'ganho' then
      perform public.estornar_lancamentos_evento(new.id, array['deal.won', 'handoff.won']);
    end if;

    if new.status = 'ganho' then
      -- Mesma referência causal write-once da #110 (handoff_origem_id, nunca
      -- recalculada). A guarda "evento já existe" que havia aqui foi removida:
      -- quem impede pontuação duplicada enquanto o crédito está ativo é o
      -- motor (unica_por_negocio em aplicar_regras_gamificacao), que também é
      -- o único jeito de permitir uma reocorrência legítima depois do estorno
      -- em old.status = 'ganho' acima.
      select p.user_id, h.perfil_sdr_credito into v_sdr_user_id, v_sdr_perfil
        from public.handoffs h
        join public.empresa_membros p on p.id = h.de_membro_id
        where h.id = new.handoff_origem_id;
      if v_sdr_user_id is not null then
        -- profile_at_event vem do perfil gravado no aceite (decisão 1 do
        -- Evandro: bônus com atraso paga pelo perfil de origem, não pelo
        -- perfil atual do SDR).
        insert into public.eventos (empresa_id, tipo, ator_id, beneficiario_id, entidade, entidade_id, payload, profile_at_event)
          values (new.empresa_id, 'handoff.won', v_ator, v_sdr_user_id, 'negocio', new.id,
                  jsonb_build_object('valor', new.valor), v_sdr_perfil);
      end if;
    end if;
  end if;

  return null;
end;
$$;

-- Anexo: além da atividade, a fatura da conta de energia (categoria `fatura_gerador`) conta como "conta recebida".
create or replace function public.registrar_anexo()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_linha public.anexos := case when tg_op = 'DELETE' then old else new end;
  v_contato uuid;
begin
  select contato_id into v_contato from public.negocios where id = v_linha.negocio_id;
  -- Negócio apagado em cascata: não há onde registrar.
  if not found then
    return null;
  end if;
  insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
    values (v_linha.empresa_id, v_linha.negocio_id, v_contato,
            case when tg_op = 'DELETE' then 'anexo_removido' else 'anexo_adicionado' end,
            (select auth.uid()), jsonb_build_object('nome', v_linha.nome));

  -- Conta recebida (04/12/2026): mesma regra do valor da conta, uma vez por negócio. O ator é quem anexou (usuário
  -- logado), como nos demais eventos; a empresa vem do negócio. Sem usuário logado (service role) não gera o evento.
  if tg_op = 'INSERT' and (select auth.uid()) is not null and new.categoria = 'fatura_gerador' and new.negocio_id is not null
     and not exists (
       select 1 from public.eventos
       where empresa_id = new.empresa_id and tipo = 'deal.energy_bill_received' and entidade_id = new.negocio_id
     )
  then
    insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
      values (new.empresa_id, 'deal.energy_bill_received', (select auth.uid()), 'negocio', new.negocio_id, '{}'::jsonb);
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Regras de temperatura avaliadas por negócio
-- ---------------------------------------------------------------------------

-- Uma linha por regra ligada da empresa do negócio (negócios abertos, não arquivados e visíveis ao usuário). As
-- mesmas laterais e a mesma tabela de condições de `temperatura_negocios` (20261024100000), agora devolvidas como
-- `atendida` em vez de filtrar. `dias` vem preenchido para os sinais de tempo mesmo quando a regra não é atendida.
-- SECURITY DEFINER para todos verem a MESMA avaliação (o SDR não lê contratos nem emissões); devolve só o resultado
-- de cada regra, nunca dado do contrato ou da proposta.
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

-- Mesma assinatura e mesmo retorno de antes: a 1ª regra atendida, pela ordem, define a temperatura e o "porquê";
-- nenhuma = morno (sinal e dias nulos). Uma linha por negócio aberto pedido, mesmo sem regra ligada.
create or replace function public.temperatura_negocios(p_negocio_ids uuid[])
returns table (negocio_id uuid, temperatura text, sinal text, dias int)
language sql stable security definer set search_path = ''
as $$
  select n.id, coalesce(r.temperatura, 'morno'), r.sinal, r.dias
  from public.negocios n
  left join (
    select distinct on (x.negocio_id) x.negocio_id, x.temperatura, x.sinal, x.dias
    from public.regras_temperatura_negocios(p_negocio_ids) x
    where x.atendida
    order by x.negocio_id, x.ordem
  ) r on r.negocio_id = n.id
  where n.id = any (p_negocio_ids)
    and n.status = 'aberto'
    and n.arquivado_em is null
    and public.pode_ver_negocio(n.id);
$$;
revoke all on function public.temperatura_negocios(uuid[]) from public, anon, service_role;
grant execute on function public.temperatura_negocios(uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Lista de repasse do Painel (gestor/admin): as 4 perguntas
-- ---------------------------------------------------------------------------

-- Mesma regra de acesso de 20261009110000 (admin ou gestor com `pode_responder_handoff`) e mesma lista restrita:
-- nada de texto livre ("quem participa da decisão", observações), telefone, e-mail, valor ou documento. O retorno
-- muda (colunas congeladas saem, `forma_pagamento` entra), então a função é recriada.
drop function public.oportunidades_pendentes_equipe(uuid);
create function public.oportunidades_pendentes_equipe(p_empresa_id uuid)
returns table (
  handoff_id uuid,
  negocio_id uuid,
  negocio_numero integer,
  contato_nome text,
  contato_cidade text,
  contato_uf text,
  telefone_informado boolean,
  sdr_nome text,
  destinatario_nome text,
  enviado_em timestamptz,
  status_qualificacao text,
  tipo_cliente text,
  prazo_instalacao text,
  e_decisor boolean,
  forma_pagamento text,
  orcamento_outra_empresa boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    h.id,
    n.id,
    n.numero,
    c.nome,
    c.cidade,
    c.uf,
    nullif(c.telefone, '') is not null,
    ps.nome,
    pd.nome,
    h.created_at,
    h.status_qualificacao,
    h.qualificacao_snapshot ->> 'tipo_cliente',
    h.qualificacao_snapshot ->> 'prazo_instalacao',
    (h.qualificacao_snapshot ->> 'e_decisor')::boolean,
    h.qualificacao_snapshot ->> 'forma_pagamento',
    (h.qualificacao_snapshot ->> 'orcamento_outra_empresa')::boolean
  from public.handoffs h
  join public.negocios n on n.id = h.negocio_id and n.empresa_id = h.empresa_id
  join public.contatos c on c.id = h.contato_id and c.empresa_id = h.empresa_id
  join public.empresa_membros md on md.id = h.para_membro_id
  left join public.perfis pd on pd.id = md.user_id
  left join public.empresa_membros ms on ms.id = h.de_membro_id
  left join public.perfis ps on ps.id = ms.user_id
  where h.empresa_id = p_empresa_id
    and h.status = 'pendente'
    and public.tem_papel(p_empresa_id, '{admin,gestor}')
    and public.pode_responder_handoff(h.id)
  order by h.created_at;
$$;

revoke all on function public.oportunidades_pendentes_equipe(uuid) from public, anon, authenticated, service_role;
grant execute on function public.oportunidades_pendentes_equipe(uuid) to authenticated;
