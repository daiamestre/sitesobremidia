-- Uso: node scripts/ops/sql.mjs @scripts/ops/teste-vinculo-exibicao.sql  (não grava nada: termina em RESULTADO e desfaz tudo)
-- Migração 20261377 (tr_vincular_campanha_playback_log): a prova de exibição ganha campanha/contrato/zona no servidor,
-- também para o Player 5.7.10. Cria os cadastros dentro da transação desfeita e confere:
--   c1 anúncio do ponto com campanha -> campanha + contrato;  c2 campanha mandada pelo Player não é trocada;
--   c3 agendamento_id informado -> contrato;  c4 zona_numero -> zona_id;  c5 lixo (widget/tela inexistente) -> insert passa.
-- Saída: "FALHAS=0" é o esperado.
do $t$
declare
  v_tela  uuid;
  v_pa    uuid;
  v_ponto uuid;
  v_media uuid;
  v_camp  uuid;
  v_contr uuid;
  v_ag    uuid;
  v_ag_contr uuid;
  v_layout uuid; v_zona uuid;
  r record;
  falhas text[] := '{}';
begin
  -- reaproveita um anúncio de ponto existente (só dentro da transação desfeita) e liga a uma campanha com contrato
  select c.id, c.contrato_id into v_camp, v_contr from public.campanhas c where c.contrato_id is not null and c.deleted_at is null limit 1;
  select a.id, a.contrato_id into v_ag, v_ag_contr from public.agendamentos a where a.contrato_id is not null limit 1;
  select pa.id, pa.ponto_id, pa.media_id, s.id into v_pa, v_ponto, v_media, v_tela
    from public.ponto_anuncios pa join public.screens s on s.ponto_id = pa.ponto_id
   where pa.media_id is not null limit 1;
  if v_tela is null or v_camp is null then
    raise exception 'RESULTADO sem dados de base (anúncio de ponto com tela / campanha com contrato)';
  end if;
  update public.campanhas set data_inicio = current_date - 1, data_fim = current_date + 365 where id = v_camp;
  update public.ponto_anuncios set status = 'ATIVO', campanha_id = v_camp, telas = array[v_tela] where id = v_pa;
  update public.ponto_anuncios set status = 'PAUSADO' where ponto_id = v_ponto and media_id = v_media and id <> v_pa;

  insert into public.playback_logs (screen_id, media_id, started_at, duration, status)
       values (v_tela::text, v_media::text, now(), 10, 'completed') returning campanha_id, contrato_id into r;
  if r.campanha_id is distinct from v_camp or r.contrato_id is distinct from v_contr then
    falhas := falhas || format('c1 %s', row_to_json(r));
  end if;

  insert into public.playback_logs (screen_id, media_id, started_at, duration, status, campanha_id)
       values (v_tela::text, v_media::text, now(), 10, 'completed', v_camp) returning campanha_id into r;
  if r.campanha_id is distinct from v_camp then falhas := falhas || 'c2'; end if;

  if v_ag is not null then
    insert into public.playback_logs (screen_id, media_id, started_at, duration, status, agendamento_id)
         values (v_tela::text, 'widget-teste', now(), 10, 'completed', v_ag) returning contrato_id into r;
    if r.contrato_id is distinct from v_ag_contr then falhas := falhas || format('c3 %s', row_to_json(r)); end if;
  end if;

  delete from public.screen_layouts where screen_id = v_tela;
  insert into public.screen_layouts (screen_id, largura_px, altura_px) values (v_tela, 1920, 1080) returning id into v_layout;
  insert into public.layout_zones (layout_id, numero, x, y, largura, altura) values (v_layout, 2, 0, 0, 960, 1080) returning id into v_zona;
  insert into public.playback_logs (screen_id, media_id, started_at, duration, status, zona_numero)
       values (v_tela::text, v_media::text, now(), 10, 'completed', 2) returning zona_id into r;
  if r.zona_id is distinct from v_zona then falhas := falhas || format('c4 %s', row_to_json(r)); end if;

  insert into public.playback_logs (screen_id, media_id, started_at, duration, status)
       values ('tela-que-nao-existe', 'widget-xyz', now(), 10, 'completed') returning campanha_id into r;
  if r.campanha_id is not null then falhas := falhas || 'c5'; end if;

  raise exception 'RESULTADO FALHAS=% %', coalesce(array_length(falhas, 1), 0), array_to_string(falhas, ' | ');
end
$t$;
