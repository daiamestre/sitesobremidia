-- Uso: node scripts/ops/sql.mjs @scripts/ops/teste-isolamento-campanhas.sql  (não grava nada: termina em RESULTADO e desfaz tudo)
-- C1/C2 (EVOLUTION_BASELINE_2026): um usuário de cada perfil tenta ver/gravar criativos (campanha_midias), telas
-- (campanha_telas) e arquivos (storage campanhas_midia) da campanha de OUTRO cliente da MESMA empresa.
-- Para cada perfil cria-se (com acesso total, dentro da transação desfeita) uma campanha "alheia" + 1 mídia + 1 tela
-- + 1 objeto no bucket; depois, com o login simulado, conta-se o que ele enxerga e tenta-se gravar.
-- VAZAMENTO (linha "VAZAMENTOS=") quando:
--   * perfil externo (ANUNCIANTE/CLIENTE/PARCEIRO) ou GESTOR/REPRESENTANTE enxerga a campanha alheia, a mídia, a tela ou o arquivo;
--   * qualquer perfil enxerga mídia/tela/arquivo de uma campanha que ele NÃO enxerga;
--   * perfil externo consegue gravar mídia/tela/arquivo na campanha alheia.
-- Perfis internos (FINANCEIRO/GERENTE/FUNCIONARIO/ADMIN) podem ver a campanha alheia da própria empresa (é o trabalho deles).
-- QUEBRA (linha "QUEBRAS="): usuário com cliente_id NÃO enxerga a mídia/tela/arquivo da campanha do PRÓPRIO cliente.
do $$
declare
  r record; v_out text := ''; v_vaz int := 0; v_cli uuid; v_contr uuid; v_ponto uuid; v_camp uuid := gen_random_uuid();
  v_prop uuid; v_pc int; v_quebra int := 0; v_c int; v_m int; v_t int; v_o int; v_ins_m text; v_ins_t text; v_ins_o text; v_restrito boolean; v_externo boolean;
begin
  for r in
    select distinct on (p.nome) u.id, u.cliente_id, u.empresa_operadora_id, upper(p.nome) perfil
      from usuarios u join perfis p on p.id = u.perfil_id
     where upper(p.nome) in ('ANUNCIANTE','CLIENTE','PARCEIRO','REPRESENTANTE','GESTOR','FINANCEIRO','GERENTE','FUNCIONARIO','ADMIN')
       and u.empresa_operadora_id is not null and not coalesce(u.is_owner, false)
     order by p.nome, (u.cliente_id is null), u.id
  loop
    execute 'reset role';
    v_camp := gen_random_uuid();
    -- cliente alheio na mesma empresa, que não é do usuário nem da carteira dele
    perform set_config('request.jwt.claims', json_build_object('sub', r.id, 'role', 'authenticated')::text, true);
    select c.id into v_cli from clientes c
     where c.empresa_operadora_id = r.empresa_operadora_id
       and c.id is distinct from r.cliente_id
       and c.id not in (select public.fn_meus_clientes())
     order by c.id limit 1;
    if v_cli is null then v_out := v_out || rpad(r.perfil, 13) || ' (sem cliente alheio na empresa: pulado)' || E'\n'; continue; end if;
    select id into v_contr from contratos order by created_at nulls last limit 1;
    select id into v_ponto from pontos where empresa_operadora_id = r.empresa_operadora_id limit 1;
    if v_ponto is null then select id into v_ponto from pontos limit 1; end if;

    insert into campanhas (id, empresa_operadora_id, contrato_id, cliente_id, titulo, duracao_segundos, status, data_inicio, data_fim, created_by)
    values (v_camp, r.empresa_operadora_id, v_contr, v_cli, 'TESTE ISOLAMENTO (desfeito)', 10, 'DRAFT', current_date, current_date + 7, null);
    insert into campanha_midias (campanha_id, storage_path, file_name, content_type) values (v_camp, v_camp || '/x.png', 'x.png', 'image/png');
    insert into campanha_telas (campanha_id, ponto_id) values (v_camp, v_ponto);
    insert into storage.objects (bucket_id, name, owner) values ('campanhas_midia', v_camp || '/x.png', null);
    v_prop := null;
    if r.cliente_id is not null then
      v_prop := gen_random_uuid();
      insert into campanhas (id, empresa_operadora_id, contrato_id, cliente_id, titulo, duracao_segundos, status, data_inicio, data_fim, created_by)
      values (v_prop, r.empresa_operadora_id, v_contr, r.cliente_id, 'TESTE PROPRIA (desfeito)', 10, 'DRAFT', current_date, current_date + 7, r.id);
      insert into campanha_midias (campanha_id, storage_path, file_name, content_type) values (v_prop, v_prop || '/x.png', 'x.png', 'image/png');
      insert into campanha_telas (campanha_id, ponto_id) values (v_prop, v_ponto);
      insert into storage.objects (bucket_id, name, owner) values ('campanhas_midia', v_prop || '/x.png', r.id);
    end if;

    v_externo := r.perfil in ('ANUNCIANTE','CLIENTE','PARCEIRO');
    v_restrito := v_externo or r.perfil in ('GESTOR','REPRESENTANTE');

    execute 'set local role authenticated';
    select count(*) into v_c from campanhas where id = v_camp;
    select count(*) into v_m from campanha_midias where campanha_id = v_camp;
    select count(*) into v_t from campanha_telas where campanha_id = v_camp;
    select count(*) into v_o from storage.objects where bucket_id = 'campanhas_midia' and name like v_camp || '/%';
    v_pc := null;
    if v_prop is not null then
      select (select count(*) from campanhas where id = v_prop) + (select count(*) from campanha_midias where campanha_id = v_prop)
           + (select count(*) from campanha_telas where campanha_id = v_prop)
           + (select count(*) from storage.objects where bucket_id = 'campanhas_midia' and name like v_prop || '/%') into v_pc;
    end if;
    begin insert into campanha_midias (campanha_id, storage_path, file_name) values (v_camp, v_camp || '/y.png', 'y.png'); v_ins_m := 'GRAVOU';
    exception when others then v_ins_m := 'negado'; end;
    begin insert into campanha_telas (campanha_id, ponto_id) values (v_camp, v_ponto); v_ins_t := 'GRAVOU';
    exception when others then v_ins_t := 'negado'; end;
    begin insert into storage.objects (bucket_id, name, owner) values ('campanhas_midia', v_camp || '/y.png', r.id); v_ins_o := 'GRAVOU';
    exception when others then v_ins_o := 'negado'; end;
    execute 'reset role';

    v_out := v_out || rpad(r.perfil, 13) || ' camp=' || v_c || ' midia=' || v_m || ' tela=' || v_t || ' arquivo=' || v_o
             || ' grava_midia=' || v_ins_m || ' grava_tela=' || v_ins_t || ' grava_arquivo=' || v_ins_o;
    if (v_restrito and (v_c + v_m + v_t + v_o) > 0)
       or (v_c = 0 and (v_m + v_t + v_o) > 0)
       or (v_externo and 'GRAVOU' in (v_ins_m, v_ins_t, v_ins_o)) then
      v_vaz := v_vaz + 1; v_out := v_out || '  <-- VAZAMENTO';
    end if;
    if v_pc is not null then
      v_out := v_out || ' propria=' || v_pc || '/4';
      if v_pc < 4 then v_quebra := v_quebra + 1; v_out := v_out || '  <-- QUEBRA'; end if;
    end if;
    v_out := v_out || E'\n';
  end loop;
  execute 'reset role';
  raise exception E'RESULTADO\n%VAZAMENTOS=% QUEBRAS=%', v_out, v_vaz, v_quebra;
end $$;
