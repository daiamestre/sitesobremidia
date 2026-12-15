-- F-418 — Mídia ligada ao cliente (relatórios de inserção chegam ao anunciante)
-- MOTIVO: os anúncios que tocam foram enviados pelas contas do dono (sem cliente_id),
--   então fn_anunciante_exibicoes_base não achava nenhuma exibição de nenhum cliente e
--   os relatórios semanal/mensal nunca saíram.
-- ADITIVO: coluna nova media.cliente_id (nula, sem padrão) + índice + 1 UNION a mais em
--   minhas_midias. Nada existente muda. O Player 5.7.10 não lê media.cliente_id.
-- ROLLBACK: aplicar docs/engineering/evidence/F-418_midia_do_cliente/rollback_fn_anunciante_exibicoes_base.sql
--   e depois: alter table public.media drop column if exists cliente_id;
alter table public.media add column if not exists cliente_id uuid references public.clientes(id) on delete set null;
create index if not exists idx_media_cliente_id on public.media(cliente_id) where cliente_id is not null;
CREATE OR REPLACE FUNCTION public.fn_anunciante_exibicoes_base(p_cliente uuid, p_desde date)
 RETURNS TABLE(dia date, screen_id text, media_id text, agendamento_id uuid, qtd bigint, ultima timestamp with time zone, segundos bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  WITH
  meus_contratos AS (
    SELECT k.id FROM public.contratos k WHERE k.cliente_id = p_cliente AND k.deleted_at IS NULL
  ),
  minhas_campanhas AS (
    SELECT a.id, a.media_id FROM public.agendamentos a WHERE a.cliente_id = p_cliente AND a.deleted_at IS NULL
  ),
  minhas_midias AS (
    SELECT a.media_id::text AS id FROM minhas_campanhas a WHERE a.media_id IS NOT NULL
    UNION
    SELECT m.id::text FROM public.media m
      JOIN public.usuarios u ON u.id = m.user_id
     WHERE u.cliente_id = p_cliente
    UNION
    SELECT i.biblioteca_media_id::text FROM public.cliente_playlist_itens i
      JOIN public.playlists_cliente p ON p.id = i.playlist_id
     WHERE p.cliente_id = p_cliente AND i.biblioteca_media_id IS NOT NULL
    UNION
    SELECT pa.media_id::text FROM public.ponto_anuncios pa WHERE pa.cliente_id = p_cliente AND pa.media_id IS NOT NULL
  
    UNION SELECT m2.id::text FROM public.media m2 WHERE m2.cliente_id = p_cliente),
  recentes AS (
    SELECT (pl.started_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
           pl.screen_id,
           coalesce(pl.media_id, '') AS media_id,
           pl.agendamento_id,
           count(*)::bigint AS qtd,
           max(pl.started_at) AS ultima,
           sum(coalesce(nullif(pl.duration, 0), pl.duracao_segundos, 0))::bigint AS segundos
      FROM public.playback_logs pl
     WHERE pl.started_at >= (p_desde::timestamp AT TIME ZONE 'America/Sao_Paulo')
       AND pl.screen_id IS NOT NULL
       AND (
         pl.media_id IN (SELECT id FROM minhas_midias)
         OR pl.agendamento_id IN (SELECT id FROM minhas_campanhas)
         OR pl.contrato_id IN (SELECT id FROM meus_contratos)
       )
     GROUP BY 1, 2, 3, 4
  ),
  antigas AS (
    -- o resumo só guarda o que a faxina já apagou de playback_logs => não conta em dobro
    SELECT ed.dia, ed.screen_id, ed.media_id, NULL::uuid AS agendamento_id, ed.exibicoes::bigint AS qtd, ed.ultima, coalesce(ed.segundos, 0)::bigint AS segundos
      FROM public.exibicoes_diarias ed
     WHERE ed.dia >= p_desde
       AND ed.media_id IN (SELECT id FROM minhas_midias)
  )
  SELECT r.dia, r.screen_id, r.media_id, r.agendamento_id, r.qtd, r.ultima, r.segundos FROM recentes r
  UNION ALL
  SELECT a.dia, a.screen_id, a.media_id, a.agendamento_id, a.qtd, a.ultima, a.segundos FROM antigas a;
$function$
;
