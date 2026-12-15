-- Prazo original da tarefa (pedido do Evandro em 15/12/2026, depois da tela Tarefas em calendário, #494).
--
-- Reagendar ficou a um toque. Sem isto, reagendar para frente uma tarefa atrasada fazia a conclusão contar como
-- "no prazo", porque `no_prazo` do `task.completed` comparava com o prazo atual. Agora:
-- * `tarefas.vence_em_original`: o prazo com que a tarefa nasceu. Só o gatilho escreve: no cadastro copia `vence_em`
--   (um valor mandado direto é ignorado) e depois nunca muda, nem por `service_role`.
-- * `registrar_tarefa`: `no_prazo` (evento da gamificação) e `atrasada` (atividade "Tarefa concluída com atraso")
--   comparam a conclusão com o prazo original. O resto da função é idêntico a 20261002150000.
-- * Tarefas que já existem recebem o prazo atual como original: não há registro de reagendamentos anteriores (a
--   atividade `tarefa_reagendada` só existe desde 20270104100000). Eventos já emitidos não mudam.
-- * Continua com o prazo atual: a regra de só marcar visita ou reunião como realizada depois do horário (é o horário
--   marcado de fato), a situação na tela (atrasada, hoje) e o Google Agenda.

alter table public.tarefas add column vence_em_original timestamptz;
-- Preenchimento sem disparar os gatilhos de tarefas: o de negócio arquivado recusaria a linha, `updated_at` mudaria e
-- nada aqui é ação de usuário. Desligar e religar acontece na mesma transação da migration.
alter table public.tarefas disable trigger user;
update public.tarefas set vence_em_original = vence_em;
alter table public.tarefas enable trigger user;
-- O default só torna a coluna opcional no insert (tipos gerados); o gatilho abaixo sempre a sobrescreve.
alter table public.tarefas alter column vence_em_original set not null, alter column vence_em_original set default now();

create or replace function public.guardar_prazo_original_tarefa()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.vence_em_original := new.vence_em;
  else
    new.vence_em_original := old.vence_em_original;
  end if;
  return new;
end;
$$;
revoke all on function public.guardar_prazo_original_tarefa() from public, anon, authenticated, service_role;

create trigger tarefas_guardar_prazo_original before insert or update on public.tarefas
  for each row execute function public.guardar_prazo_original_tarefa();

create or replace function public.registrar_tarefa()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ator uuid := (select auth.uid());
  v_contato uuid;
  v_membro_id uuid;
  v_evento_completed_id bigint;
  v_evento_realizada_id bigint;
  v_beneficiario_completed uuid;
  v_beneficiario_realizada uuid;
  v_tipo_realizada text;
begin
  if new.negocio_id is not null then
    select contato_id into v_contato from public.negocios where id = new.negocio_id;
  end if;
  if tg_op = 'INSERT' then
    if new.negocio_id is not null then
      insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
        values (new.empresa_id, new.negocio_id, v_contato, 'tarefa_criada', v_ator,
                jsonb_build_object('tarefa_id', new.id, 'titulo', new.titulo, 'tipo', new.tipo, 'vence_em', new.vence_em,
                                   'responsavel_id', new.responsavel_id));
    end if;
    insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
      values (new.empresa_id, 'task.created', v_ator, 'tarefa', new.id,
              jsonb_build_object('negocio_id', new.negocio_id, 'tipo', new.tipo, 'responsavel_id', new.responsavel_id));
  elsif new.concluida_em is not null and old.concluida_em is null then
    if new.negocio_id is not null then
      insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
        values (new.empresa_id, new.negocio_id, v_contato, 'tarefa_concluida', v_ator,
                jsonb_build_object('tarefa_id', new.id, 'titulo', new.titulo, 'tipo', new.tipo,
                                   'atrasada', new.concluida_em > new.vence_em_original, 'resultado', new.resultado));
    end if;
    insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
      values (new.empresa_id, 'task.completed', v_ator, 'tarefa', new.id,
              jsonb_build_object('negocio_id', new.negocio_id, 'tipo', new.tipo, 'responsavel_id', new.responsavel_id,
                                 'no_prazo', new.concluida_em <= new.vence_em_original, 'resultado', new.resultado));

    if new.tipo in ('reuniao', 'visita') and new.resultado = 'realizada' then
      insert into public.eventos (empresa_id, tipo, ator_id, entidade, entidade_id, payload)
        values (new.empresa_id, new.tipo::text || '.realizada', v_ator, 'tarefa', new.id,
                jsonb_build_object('negocio_id', new.negocio_id, 'responsavel_id', new.responsavel_id));
    end if;
  elsif new.concluida_em is null and old.concluida_em is not null then
    if new.negocio_id is not null then
      insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
        values (new.empresa_id, new.negocio_id, v_contato, 'tarefa_reaberta', v_ator,
                jsonb_build_object('tarefa_id', new.id, 'titulo', new.titulo, 'tipo', new.tipo));
    end if;

    -- Reverte o task.completed ativo: o mais recente desta tarefa que ainda não tem uma
    -- reversão apontando pra ele (não "o mais recente" por si só — ver comentário acima).
    select e.id, e.ator_id into v_evento_completed_id, v_beneficiario_completed
      from public.eventos e
      where e.entidade = 'tarefa' and e.entidade_id = new.id and e.tipo = 'task.completed'
        and not exists (
          select 1 from public.eventos r
          where r.entidade = 'tarefa' and r.entidade_id = new.id and r.tipo = 'task.completed_revertido'
            and (r.payload->>'evento_original_id')::bigint = e.id
        )
      order by e.created_at desc limit 1;

    if v_evento_completed_id is not null then
      v_membro_id := public.meu_membro_id(new.empresa_id);
      insert into public.eventos (empresa_id, tipo, ator_id, beneficiario_id, entidade, entidade_id, payload)
        values (new.empresa_id, 'task.completed_revertido', v_ator, v_beneficiario_completed, 'tarefa', new.id,
                jsonb_build_object('negocio_id', new.negocio_id, 'evento_original_id', v_evento_completed_id));
      perform public.estornar_lancamentos_do_evento(v_evento_completed_id, v_membro_id);
    end if;

    -- Só reverte reuniao.realizada/visita.realizada se a conclusão desfeita realmente
    -- tinha resultado = 'realizada' (old.resultado, que preparar_tarefa() já limpou em
    -- new.resultado antes deste trigger AFTER rodar). Uma reunião concluída como
    -- no_show/cancelada nunca teve esse evento — nada a reverter.
    if old.tipo in ('reuniao', 'visita') and old.resultado = 'realizada' then
      v_tipo_realizada := old.tipo::text || '.realizada';
      select e.id, e.ator_id into v_evento_realizada_id, v_beneficiario_realizada
        from public.eventos e
        where e.entidade = 'tarefa' and e.entidade_id = new.id and e.tipo = v_tipo_realizada
          and not exists (
            select 1 from public.eventos r
            where r.entidade = 'tarefa' and r.entidade_id = new.id and r.tipo = v_tipo_realizada || '_revertida'
              and (r.payload->>'evento_original_id')::bigint = e.id
          )
        order by e.created_at desc limit 1;

      if v_evento_realizada_id is not null then
        v_membro_id := coalesce(v_membro_id, public.meu_membro_id(new.empresa_id));
        insert into public.eventos (empresa_id, tipo, ator_id, beneficiario_id, entidade, entidade_id, payload)
          values (new.empresa_id, v_tipo_realizada || '_revertida', v_ator, v_beneficiario_realizada, 'tarefa', new.id,
                  jsonb_build_object('negocio_id', new.negocio_id, 'evento_original_id', v_evento_realizada_id));
        perform public.estornar_lancamentos_do_evento(v_evento_realizada_id, v_membro_id);
      end if;
    end if;
  end if;
  return null;
end;
$$;
