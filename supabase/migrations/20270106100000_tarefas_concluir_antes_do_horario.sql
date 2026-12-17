-- Concluir tarefa antes do horário previsto (pedido do Evandro, 17/12/2026): o horário de uma tarefa é previsão, não
-- trava. Reunião e visita deixam de recusar o resultado "realizada" ou "no_show" antes de `vence_em`; o resto de
-- `preparar_tarefa()` (20261001210000_tarefas_resultado) fica igual.
--
-- A trava não protegia a pontuação de `reuniao.realizada`/`visita.realizada`: bastava reagendar para agora e concluir.
-- O que limita esses pontos continua sendo o teto da regra (`limite_periodo` + `limite_quantidade`), e o "no prazo"
-- do `task.completed` continua comparando com `vence_em_original` (20270105100000_tarefas_prazo_original).

create or replace function public.preparar_tarefa()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_eu uuid := public.meu_membro_id(new.empresa_id);
  v_concluindo_agora boolean;
begin
  if tg_op = 'INSERT' then
    new.criado_por := v_eu;
    new.responsavel_id := coalesce(new.responsavel_id, v_eu);
    new.concluida_por := case when new.concluida_em is null then null else v_eu end;
    v_concluindo_agora := new.concluida_em is not null;
  else
    new.empresa_id := old.empresa_id;
    new.criado_por := old.criado_por;
    if new.concluida_em is distinct from old.concluida_em then
      new.concluida_por := case when new.concluida_em is null then null else v_eu end;
    else
      new.concluida_por := old.concluida_por;
    end if;
    v_concluindo_agora := new.concluida_em is not null and old.concluida_em is null;
  end if;

  -- Reabrir (ou nunca ter concluído) sempre limpa o resultado — só faz sentido junto da conclusão.
  if new.concluida_em is null then
    new.resultado := null;
  end if;

  if v_concluindo_agora then
    if new.tipo in ('ligacao', 'whatsapp') then
      if new.resultado is null or new.resultado not in ('contato_realizado', 'sem_resposta', 'numero_invalido', 'retornar_depois', 'sem_interesse') then
        raise exception 'Informe o resultado do contato para concluir.' using errcode = 'check_violation', hint = 'mensagem_usuario';
      end if;
    elsif new.tipo in ('reuniao', 'visita') then
      if new.resultado is null or new.resultado not in ('realizada', 'no_show', 'cancelada') then
        raise exception 'Informe o resultado para concluir.' using errcode = 'check_violation', hint = 'mensagem_usuario';
      end if;
    end if;
  end if;

  if new.negocio_id is not null and not exists (
    select 1 from public.negocios where id = new.negocio_id and empresa_id = new.empresa_id
  ) then
    raise exception 'Negócio de outra empresa' using errcode = 'check_violation';
  end if;
  if new.responsavel_id is not null and not exists (
    select 1 from public.empresa_membros where id = new.responsavel_id and empresa_id = new.empresa_id and ativo
  ) then
    raise exception 'Responsável precisa ser um usuário ativo da empresa' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
