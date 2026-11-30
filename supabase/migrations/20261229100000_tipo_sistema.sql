-- Tipo de sistema do negócio (prévia aprovada pelo Evandro em 30/11/2026, canvas "Prévia: tipo de sistema").
--
-- 1) `negocios.tipo_sistema`: on-grid (string), híbrido, off-grid (bateria) ou BESS. Padrão on-grid em todo negócio,
--    inclusive os existentes (decisão de 30/11). O vendedor escolhe no kit (Conta e sistema). Híbrido e BESS usam a mesma
--    conta da calculadora, com aviso; no off-grid a proposta sai sem economia na conta de luz. A política de acesso de
--    `negocios` não muda.
-- 2) O retrato técnico da obra (`obra_snapshot_tecnico`, igual à de 20261029190000_dados_cliente_contrato.sql, salvo a
--    chave nova) leva o tipo no bloco `negocio`, para a Engenharia e a Operação verem o tipo sem ler o negócio.
-- 3) As obras que já existem recebem a mesma chave no retrato, com o tipo do negócio (on-grid): sem isso, a próxima
--    mudança em qualquer negócio com obra acusaria "dados da venda mudaram" (`marcar_venda_alterada_obra` compara o
--    retrato gravado com o remontado). Obras sem negócio ou sem o bloco `negocio` não mudam.

alter table public.negocios
  add column tipo_sistema text not null default 'ongrid'
    constraint negocios_tipo_sistema_ck check (tipo_sistema in ('ongrid', 'hibrido', 'offgrid', 'bess'));

comment on column public.negocios.tipo_sistema is
  'Tipo de sistema: ongrid (inversor string), hibrido (inversor híbrido com bateria), offgrid (bateria, sem rede) ou bess (armazenamento). Padrão ongrid.';

create or replace function public.obra_snapshot_tecnico(p_negocio_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'negocio', jsonb_build_object(
      'numero', n.numero,
      'titulo', n.titulo,
      'status', n.status,
      'unidade_consumidora', n.unidade_consumidora,
      'distribuidora', n.qualif_distribuidora,
      'tipo_telhado', n.tipo_telhado,
      'estrutura_telhado', n.estrutura_telhado,
      'padrao_cliente', n.padrao_cliente,
      'consumo_medio_kwh', n.consumo_medio_kwh,
      'tipo_sistema', n.tipo_sistema
    ),
    'contrato_status', (select c.status from public.contratos c where c.negocio_id = n.id),
    'cliente', jsonb_build_object(
      'nome', ct.nome,
      'tipo', ct.tipo,
      'documento', ct.documento,
      'rg', ct.rg,
      'data_nascimento', ct.data_nascimento,
      'inscricao_estadual', ct.inscricao_estadual,
      'telefone', ct.telefone,
      'telefone2', ct.telefone2,
      'email', ct.email,
      'endereco', ct.endereco,
      'cep', ct.cep,
      'logradouro', ct.logradouro,
      'numero', ct.numero,
      'bairro', ct.bairro,
      'complemento', ct.complemento,
      'cidade', ct.cidade,
      'uf', ct.uf
    ),
    'calculo', (
      select jsonb_build_object(
        'kit_nome', cs.kit_nome,
        'potencia_kwp', cs.kit_potencia_kwp,
        'tipo_ligacao', cs.tipo_ligacao,
        'consumo_medio_kwh', cs.consumo_medio_kwh,
        'disponibilidade_kwh', cs.disponibilidade_kwh,
        'produtividade_kwh_kwp_mes', cs.produtividade_kwh_kwp_mes,
        'geracao_estimada_kwh_mes', cs.geracao_estimada_kwh_mes
      )
      from public.calculos_solares cs where cs.negocio_id = n.id
    ),
    'kit', coalesce((
      select jsonb_agg(
        jsonb_build_object('tipo', k.tipo, 'descricao', k.descricao, 'potencia_w', k.potencia_w, 'quantidade', k.quantidade)
        order by k.ordem, k.tipo, k.descricao, k.potencia_w, k.quantidade
      )
      from public.kit_componentes k where k.negocio_id = n.id
    ), '[]'::jsonb)
  )
  from public.negocios n
  join public.contatos ct on ct.id = n.contato_id
  where n.id = p_negocio_id;
$$;
revoke all on function public.obra_snapshot_tecnico(uuid) from public, anon, authenticated, service_role;

update public.obras o
   set snapshot = jsonb_set(o.snapshot, '{negocio,tipo_sistema}', to_jsonb(n.tipo_sistema))
  from public.negocios n
 where n.id = o.negocio_id
   and jsonb_typeof(o.snapshot -> 'negocio') = 'object'
   and not (o.snapshot -> 'negocio' ? 'tipo_sistema');
