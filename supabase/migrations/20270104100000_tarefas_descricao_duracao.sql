-- Tarefas em calendário (15/12/2026): descrição e duração da tarefa, e o reagendamento na linha do tempo do negócio.
--
-- * `descricao`: texto livre opcional (até 2.000 caracteres), o "o que combinar, o que levar".
-- * `duracao_min`: quanto a tarefa ocupa na agenda, de 15 min a 2 h. Padrão 30, a duração que o evento do Google
--   Agenda sempre teve. O prazo (`vence_em`) continua sendo o início da tarefa; nada da gamificação muda.
-- * Reagendar (mudar `vence_em` de tarefa aberta de um negócio) vira atividade `tarefa_reagendada` no negócio, com a data
--   de antes e a nova. Gatilho próprio, sem redefinir `registrar_tarefa` (que emite os eventos da gamificação).

alter table public.tarefas
  add column descricao text check (char_length(descricao) <= 2000),
  add column duracao_min smallint not null default 30 check (duracao_min in (15, 30, 45, 60, 90, 120));

create or replace function public.registrar_reagendamento_tarefa()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.negocio_id is not null and new.concluida_em is null and new.vence_em is distinct from old.vence_em then
    insert into public.atividades (empresa_id, negocio_id, contato_id, tipo, ator_id, dados)
      select new.empresa_id, new.negocio_id, n.contato_id, 'tarefa_reagendada', (select auth.uid()),
             jsonb_build_object('tarefa_id', new.id, 'titulo', new.titulo, 'tipo', new.tipo, 'de', old.vence_em, 'para', new.vence_em)
        from public.negocios n where n.id = new.negocio_id;
  end if;
  return null;
end;
$$;
revoke all on function public.registrar_reagendamento_tarefa() from public, anon, authenticated, service_role;

create trigger tarefas_registrar_reagendamento after update of vence_em on public.tarefas
  for each row execute function public.registrar_reagendamento_tarefa();
