-- F-492: telas do assinante do Studio: ver, publicar, tirar mídia e excluir.
-- Motivo: o assinante (Studio + Telas) precisa pôr a arte na tela dele sem cobrança por mídia (já paga a tela).
-- Aditivo: só cria funções novas; nenhuma função, tabela ou política existente muda.
-- Impacto no Player: nenhum contrato muda; a playlist criada é uma playlist comum.
-- ROLLBACK: drop function public.studio_minhas_telas(), public.studio_publicar_na_minha_tela(uuid,uuid),
--   public.studio_tirar_da_tela(uuid,uuid), public.studio_excluir_tela(uuid), public.fn_tela_do_assinante(uuid,boolean);

create or replace function public.fn_tela_do_assinante(p_screen_id uuid, p_exige_em_dia boolean) returns public.screens
language plpgsql stable security definer set search_path = public, pg_temp as $f$
declare a public.studio_assinaturas; s public.screens;
begin
  select * into a from public.studio_assinaturas where id = public.fn_minha_assinatura();
  if not found then raise exception 'Assinatura não encontrada.'; end if;
  if p_exige_em_dia and a.status <> 'ATIVA' then raise exception 'Pague a mensalidade para usar as suas telas.'; end if;
  select * into s from public.screens where id = p_screen_id and cliente_id = a.cliente_id and user_id = auth.uid();
  if not found then raise exception 'Tela não encontrada na sua conta.'; end if;
  return s;
end $f$;

create or replace function public.studio_minhas_telas() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $f$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'nome', s.name, 'local', s.location, 'codigo', s.codigo_operacional, 'em_pe', s.orientation = 'portrait',
    'ligada', s.last_ping_at is not null and s.last_ping_at > now() - interval '5 minutes',
    'ja_conectou', s.last_ping_at is not null, 'bloqueada', coalesce(s.bloqueada_por_inadimplencia, false),
    'midias', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'nome', m.name, 'url', m.file_url, 'tipo', m.file_type, 'segundos', i.duration)
                                 order by i.position) from public.playlist_items i join public.media m on m.id = i.media_id
                         where i.playlist_id = s.playlist_id), '[]'::jsonb)) order by s.created_at), '[]'::jsonb)
    from public.screens s join public.studio_assinaturas a on a.id = public.fn_minha_assinatura()
   where s.cliente_id = a.cliente_id and s.user_id = auth.uid();
$f$;

create or replace function public.studio_publicar_na_minha_tela(p_asset_id uuid, p_screen_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $f$
declare s public.screens; x public.cliente_assets; v_pl uuid; v_media uuid; v_ja boolean;
begin
  s := public.fn_tela_do_assinante(p_screen_id, true);
  perform 1 from public.screens where id = s.id for update;
  select playlist_id into v_pl from public.screens where id = s.id;
  select * into x from public.cliente_assets where id = p_asset_id and cliente_id = s.cliente_id;
  if not found then raise exception 'Mídia não encontrada na sua conta.'; end if;
  if x.tipo not in ('imagem','video') then raise exception 'Só imagens e vídeos podem passar na tela.'; end if;
  if x.moderacao_status = 'RECUSADA' then raise exception 'Esta mídia não foi aprovada: %', coalesce(x.moderacao_motivo, 'fora das diretrizes de conteúdo.'); end if;

  if v_pl is null or not exists (select 1 from public.playlists where id = v_pl and user_id = auth.uid()) then
    insert into public.playlists (user_id, name, description, is_active, audio_enabled, resolution)
    values (auth.uid(), left('Tela – ' || s.name, 80), 'Criada pelo SOBRE MÍDIA Studio', true, true,
            case when s.orientation = 'portrait' then '9x16' else '16x9' end) returning id into v_pl;
    perform set_config('sobremidia.tela_assinante','on',true);
    update public.screens set playlist_id = v_pl where id = s.id;
    perform set_config('sobremidia.tela_assinante','',true);
  end if;

  select id into v_media from public.media where user_id = auth.uid() and file_path = 'portal/' || x.id::text limit 1;
  if v_media is null then
    insert into public.media (user_id, name, file_path, file_url, file_type, file_size, mime_type)
    values (auth.uid(), x.nome, 'portal/' || x.id::text, x.object_url, case when x.tipo = 'video' then 'video' else 'image' end,
            coalesce(x.tamanho,0), coalesce(x.mime_type,'application/octet-stream')) returning id into v_media;
  end if;
  v_ja := exists (select 1 from public.playlist_items where playlist_id = v_pl and media_id = v_media);
  if not v_ja then
    insert into public.playlist_items (playlist_id, media_id, position, duration)
    values (v_pl, v_media, coalesce((select max(position) from public.playlist_items where playlist_id = v_pl), 0) + 1,
            greatest(coalesce(x.duracao, case when x.tipo = 'video' then 15 else 10 end), 1)::int);
  end if;
  update public.playlists set updated_at = now(), last_modified = now() where id = v_pl;
  return jsonb_build_object('ok', true, 'ja_estava', v_ja, 'media_id', v_media, 'tela_id', s.id);
end $f$;

create or replace function public.studio_tirar_da_tela(p_screen_id uuid, p_item_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $f$
declare s public.screens;
begin
  s := public.fn_tela_do_assinante(p_screen_id, true);
  delete from public.playlist_items i using public.playlists p
   where i.id = p_item_id and i.playlist_id = s.playlist_id and p.id = i.playlist_id and p.user_id = auth.uid();
  if not found then raise exception 'Mídia não encontrada nesta tela.'; end if;
  update public.playlists set updated_at = now(), last_modified = now() where id = s.playlist_id;
end $f$;

create or replace function public.studio_excluir_tela(p_screen_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $f$
declare s public.screens;
begin
  s := public.fn_tela_do_assinante(p_screen_id, false);
  perform set_config('sobremidia.tela_assinante','on',true);
  delete from public.screens where id = s.id;
  perform set_config('sobremidia.tela_assinante','',true);
  insert into public.financeiro_auditoria (empresa_operadora_id, evento, usuario_id, detalhes)
  values (s.empresa_operadora_id, 'TELA_EXCLUIDA_ASSINANTE', auth.uid(), jsonb_build_object('tela_id', s.id, 'nome', s.name, 'cliente_id', s.cliente_id));
end $f$;

do $g$ declare r record; begin
  for r in select p.oid::regprocedure::text f, p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('fn_tela_do_assinante','studio_minhas_telas','studio_publicar_na_minha_tela','studio_tirar_da_tela','studio_excluir_tela') loop
    execute format('revoke all on function %s from public, anon, authenticated', r.f);
    execute format('grant execute on function %s to service_role', r.f);
    if r.n <> 'fn_tela_do_assinante' then execute format('grant execute on function %s to authenticated', r.f); end if;
  end loop;
end $g$;
