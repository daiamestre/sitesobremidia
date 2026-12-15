-- F-402 (8.7): teste de ponta a ponta do ciclo do anunciante, numa transação DESFEITA (nada fica gravado).
-- Passos: anunciante cria a campanha (DRAFT) com arte e tela -> envia para revisão (REVIEW) -> equipe aprova (APPROVED)
-- -> pagamento confirmado em contas_receber (ACTIVE + contrato CAMPANHA_ATIVA) -> anunciante tira tela no rascunho (pode) e com campanha ativa (bloqueado pela RLS).
-- Empresa de teste e2e; nunca a empresa do Maxsuel. Rodar: node scripts/ops/sql.mjs @scripts/ops/teste-portal-e2e.sql
do $$
declare
  v_emp uuid := '22345678-1234-1234-1234-123456789012';
  v_owner uuid := '12345678-1234-1234-1234-123456789012';
  v_anu uuid := gen_random_uuid();
  v_cli uuid := gen_random_uuid();
  v_ctr uuid := gen_random_uuid();
  v_camp uuid := gen_random_uuid();
  v_p1 uuid := 'fbf93983-a699-4feb-88ee-646cc49b211a';
  v_p2 uuid := 'eddf5f5c-7113-4d58-baab-8e9dd2256261';
  v_perfil uuid;
  v_st text; v_wf text; v_n int; v_r jsonb; v_t1 uuid; v_t2 uuid;
  v_log text[] := '{}';
begin
  select id into v_perfil from perfis where nome = 'ANUNCIANTE';
  insert into clientes (id, empresa_operadora_id, codigo_cliente) values (v_cli, v_emp, 990000 + (random()*9999)::int);
  insert into auth.users (id, email, aud, role, instance_id) values (v_anu, 'e2e-anunciante-' || left(v_anu::text, 8) || '@sobremidias.com.br', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');
  insert into usuarios (id, empresa_operadora_id, perfil_id, nome, email, cliente_id)
    values (v_anu, v_emp, v_perfil, 'Anunciante E2E', 'e2e-anunciante@sobremidias.com.br', v_cli)
    on conflict (id) do update set empresa_operadora_id = excluded.empresa_operadora_id, perfil_id = excluded.perfil_id, cliente_id = excluded.cliente_id;
  insert into contratos (id, empresa_operadora_id, cliente_id, tipo_contrato, numero_contrato, valor_mensal, forma_pagamento, data_inicio, data_fim, status_workflow)
    values (v_ctr, v_emp, v_cli, 'ANUNCIANTE', 'E2E-' || left(v_ctr::text, 8), 100, 'PIX', current_date, current_date + 30, 'AGUARDANDO_PAGAMENTO');

  -- 1) anunciante cria a campanha com arte e 2 telas
  perform set_config('request.jwt.claims', json_build_object('sub', v_anu, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into campanhas (id, empresa_operadora_id, contrato_id, cliente_id, titulo, duracao_segundos, status, data_inicio, data_fim, created_by)
    values (v_camp, v_emp, v_ctr, v_cli, 'Campanha E2E', 15, 'DRAFT', current_date, current_date + 30, v_anu);
  insert into campanha_midias (campanha_id, storage_path, file_name, content_type) values (v_camp, v_camp || '/arte.png', 'arte.png', 'image/png');
  insert into campanha_telas (campanha_id, ponto_id) values (v_camp, v_p1) returning id into v_t2;
  insert into campanha_telas (campanha_id, ponto_id) values (v_camp, v_p2) returning id into v_t1;
  select status into v_st from campanhas where id = v_camp;
  v_log := v_log || ('1 criar: ' || v_st);
  -- 1b) no rascunho o anunciante consegue tirar uma tela
  delete from campanha_telas where id = v_t1;
  select count(*) into v_n from campanha_telas where campanha_id = v_camp;
  v_log := v_log || ('1b tirar tela no rascunho: restam ' || v_n);

  -- 2) anunciante envia para revisão
  perform submit_campanha_to_review(v_camp, v_emp);
  select status into v_st from campanhas where id = v_camp;
  v_log := v_log || ('2 enviar: ' || v_st);
  execute 'reset role';
  select count(*) into v_n from notificacoes_central where entidade_relacionada_id = v_camp or (tipo_evento = 'CAMPANHA_ENVIADA_REVISAO' and created_at >= now());
  v_log := v_log || ('2b avisos equipe: ' || v_n);

  -- 3) dono/admin aprova
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  v_r := revisar_campanha(v_camp, true, null);
  execute 'reset role';
  select status into v_st from campanhas where id = v_camp;
  v_log := v_log || ('3 aprovar: ' || v_st || ' ' || v_r::text);

  -- 4) pagamento confirmado
  insert into contas_receber (empresa_operadora_id, cliente_id, contrato_id, valor, data_vencimento, codigo_operacional, public_identifier, status)
    values (v_emp, v_cli, v_ctr, 100, current_date, 'E2E-' || left(v_camp::text, 8), 'E2E-' || left(v_camp::text, 8), 'PENDENTE');
  update contas_receber set status = 'PAGO' where contrato_id = v_ctr;
  select status into v_st from campanhas where id = v_camp;
  select status_workflow into v_wf from contratos where id = v_ctr;
  v_log := v_log || ('4 pagar: ' || v_st || ' contrato=' || v_wf);

  -- 5) com a campanha ativa a regra (ctelas_delete_rascunho) bloqueia tirar tela: só a equipe mexe
  perform set_config('request.jwt.claims', json_build_object('sub', v_anu, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  delete from campanha_telas where id = v_t2;
  execute 'reset role';
  select count(*) into v_n from campanha_telas where campanha_id = v_camp;
  v_log := v_log || ('5 tirar tela com campanha ativa (deve bloquear): restam ' || v_n);

  raise exception 'RESULTADO %', array_to_string(v_log, ' | ');
end $$;
