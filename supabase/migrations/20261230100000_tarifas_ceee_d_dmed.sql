-- Tarifas oficiais da CEEE-D e da DMED (pedido do Evandro de 30/11/2026). As duas tiveram reajuste com vigência de
-- 22/11/2026, publicado na ANEEL depois da carga da B1 de todas (20261219100000, extraída em 23/11), e por isso ficaram
-- sem tarifa em todas as classes (também recusadas na 20261228100000, por não terem B1).
--
-- Só carga de dados: a tabela `tarifas_gd_aneel` não muda de estrutura nem de políticas, e nenhuma linha existente é
-- tocada. Uma linha por classe (B1 residencial, B2 rural geral e B3 demais classes), convencionais, sem tributos, com a
-- mesma regra das cargas anteriores: dados abertos da ANEEL, "Componentes Tarifárias 2026" (recurso
-- e8717aa8-2521-453f-bf16-fbb9a16eea39), Tarifa de Aplicação; TE e TUSD do detalhe "Não se aplica", TUSD_FioB do SCEE,
-- R$/MWh. Gerado por `node scripts/aneel/gerar-tarifas-distribuidoras.mjs <sql> <fonte> CEEE-D DMED` (regra em
-- scripts/aneel/tarifas-regra.mjs); linhas brutas, consulta e hash em .aurora/fontes/aneel-componentes-2026-ceee-d-dmed.json.
-- Nomes aceitos iguais nas três classes, sem repetir nome já carregado. Como nas outras distribuidoras, B2 e B3 têm os
-- mesmos valores da B1.

insert into public.tarifas_gd_aneel (
  distribuidora, nomes_aceitos, cnpj, ato, subgrupo, subclasse, modalidade, base_tributaria,
  te_rs_mwh, tusd_rs_mwh, tusd_fio_b_rs_mwh, vigencia_inicio, vigencia_fim,
  fonte_recurso_id, fonte_linhas, fonte_extraida_em, fonte_resposta_sha256, pendencias_fonte
) values
  ('CEEE-D', array['ceee-d', 'ceee d', 'ceee'], '08467115000100', 'REH 3.619/2026', 'B1', 'residencial', 'convencional', 'sem_tributos',
   388.98, 615.33, 254.999833508, date '2026-11-22', date '2027-11-21',
   'e8717aa8-2521-453f-bf16-fbb9a16eea39', '{"TE":[2604722,2605232],"TUSD":[2627745,2628090],"TUSD_FioB_SCEE":[2579557,2579761,2630814,2632414]}'::jsonb, timestamptz '2026-11-30T19:15:24.788Z', '5a6d37449cc3b2df3958f8c612d1e06eedece370de6319d2d6642755a4b86904',
   array['tabela4_nao_conferida']),
  ('DMED', array['dmed'], '23664303000104', 'REH 4.369/2026', 'B1', 'residencial', 'convencional', 'sem_tributos',
   220.12, 483.76, 224.87872303, date '2026-11-22', date '2027-11-21',
   'e8717aa8-2521-453f-bf16-fbb9a16eea39', '{"TE":[2631228,2631378],"TUSD":[2653478,2656953],"TUSD_FioB_SCEE":[2655784,2657604,2649602,2650186]}'::jsonb, timestamptz '2026-11-30T19:15:24.788Z', '5a6d37449cc3b2df3958f8c612d1e06eedece370de6319d2d6642755a4b86904',
   array['tabela4_nao_conferida']);

insert into public.tarifas_gd_aneel (
  distribuidora, nomes_aceitos, cnpj, ato, subgrupo, subclasse, modalidade, base_tributaria,
  te_rs_mwh, tusd_rs_mwh, tusd_fio_b_rs_mwh, vigencia_inicio, vigencia_fim,
  fonte_recurso_id, fonte_linhas, fonte_extraida_em, fonte_resposta_sha256, pendencias_fonte
) values
  ('CEEE-D', array['ceee-d', 'ceee d', 'ceee'], '08467115000100', 'REH 3.619/2026', 'B2', 'rural', 'convencional', 'sem_tributos',
   388.98, 615.33, 254.999833508, date '2026-11-22', date '2027-11-21',
   'e8717aa8-2521-453f-bf16-fbb9a16eea39', '{"TE":[2596374,2615549],"TUSD":[2601701,2603843],"TUSD_FioB_SCEE":[2628785,2629205,2602501,2603640]}'::jsonb, timestamptz '2026-11-30T19:15:24.788Z', '5a6d37449cc3b2df3958f8c612d1e06eedece370de6319d2d6642755a4b86904',
   array['tabela4_nao_conferida']),
  ('DMED', array['dmed'], '23664303000104', 'REH 4.369/2026', 'B2', 'rural', 'convencional', 'sem_tributos',
   220.12, 483.76, 224.87872303, date '2026-11-22', date '2027-11-21',
   'e8717aa8-2521-453f-bf16-fbb9a16eea39', '{"TE":[2649768,2650232],"TUSD":[2611510,2611750],"TUSD_FioB_SCEE":[2663689,2663773,2595179,2595808]}'::jsonb, timestamptz '2026-11-30T19:15:24.788Z', '5a6d37449cc3b2df3958f8c612d1e06eedece370de6319d2d6642755a4b86904',
   array['tabela4_nao_conferida']);

insert into public.tarifas_gd_aneel (
  distribuidora, nomes_aceitos, cnpj, ato, subgrupo, subclasse, modalidade, base_tributaria,
  te_rs_mwh, tusd_rs_mwh, tusd_fio_b_rs_mwh, vigencia_inicio, vigencia_fim,
  fonte_recurso_id, fonte_linhas, fonte_extraida_em, fonte_resposta_sha256, pendencias_fonte
) values
  ('CEEE-D', array['ceee-d', 'ceee d', 'ceee'], '08467115000100', 'REH 3.619/2026', 'B3', 'demais_classes', 'convencional', 'sem_tributos',
   388.98, 615.33, 254.999833508, date '2026-11-22', date '2027-11-21',
   'e8717aa8-2521-453f-bf16-fbb9a16eea39', '{"TE":[2610183,2610327],"TUSD":[2599695,2617368],"TUSD_FioB_SCEE":[2592702,2592940,2628765,2628810]}'::jsonb, timestamptz '2026-11-30T19:15:24.788Z', '5a6d37449cc3b2df3958f8c612d1e06eedece370de6319d2d6642755a4b86904',
   array['tabela4_nao_conferida']),
  ('DMED', array['dmed'], '23664303000104', 'REH 4.369/2026', 'B3', 'demais_classes', 'convencional', 'sem_tributos',
   220.12, 483.76, 224.87872303, date '2026-11-22', date '2027-11-21',
   'e8717aa8-2521-453f-bf16-fbb9a16eea39', '{"TE":[2585183,2585472],"TUSD":[2648402,2649242],"TUSD_FioB_SCEE":[2583729,2583831,2610396,2618236]}'::jsonb, timestamptz '2026-11-30T19:15:24.788Z', '5a6d37449cc3b2df3958f8c612d1e06eedece370de6319d2d6642755a4b86904',
   array['tabela4_nao_conferida']);
