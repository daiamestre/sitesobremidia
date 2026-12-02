-- Onda 2 / item 9: RPC v2 de prova de exibição, idempotente por event_id. A v1 (fn_player_registrar_exibicoes,
-- usada pelo Player 5.7.10 comercial) NÃO é alterada.
--
--   select public.fn_player_registrar_exibicoes_v2('[{...}, ...]'::jsonb)   →  {"aceitos": n, "duplicados": m}
--
-- Cada evento (até 200 por chamada):
--   event_id uuid (obrigatório, único), screen_id (uuid ou custom_id), media_id, playlist_id?, zona_id?, campanha_id?,
--   started_at, ended_at?, duracao_real_ms, resultado ('OK'|'FALHA'|'INTERROMPIDA'), hash?
-- Autenticação (o contrato não traz o aparelho): cabeçalho HTTP x-device-id (PostgREST → request.headers) ou, na falta,
--   o campo device_id do evento; a tela do evento precisa ter screens.bound_device_id = esse aparelho (igual à v1).
--   O Player novo PRECISA mandar o cabeçalho x-device-id.
-- Mesmas regras da v1: mídia precisa existir; started_at entre agora-7 dias e agora+5 min; zona só se for do layout
--   da tela (senão tela cheia); duration = duracao_real_ms/1000 limitado a 1..3600 (sem ms válido: ended_at-started_at).
--   resultado: OK→SUCCESS, FALHA→ERROR, INTERROMPIDA→SKIPPED. playlist/campanha inexistentes viram NULL.
-- Retorno: aceitos = linhas gravadas; duplicados = eventos válidos cujo event_id já existia (ou repetido no lote);
--   inválidos/sem acesso não entram em nenhum dos dois (campo "rejeitados" informativo).
--
-- Atenção ao aplicar: playback_logs tem ~95 mil linhas (~94 MB). O CREATE UNIQUE INDEX abaixo trava ESCRITAS na tabela
-- durante a varredura (segundos). Se preferir sem trava, rode antes, fora de transação:
--   CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS uq_playback_logs_event_id ON public.playback_logs (event_id) WHERE event_id IS NOT NULL;
--
-- ROLLBACK:
--   DROP FUNCTION IF EXISTS public.fn_player_registrar_exibicoes_v2(jsonb);
--   DROP INDEX IF EXISTS public.uq_playback_logs_event_id;
--   ALTER TABLE public.playback_logs DROP COLUMN IF EXISTS event_id, DROP COLUMN IF EXISTS campanha_id,
--     DROP COLUMN IF EXISTS duracao_real_ms, DROP COLUMN IF EXISTS hash;   -- (apaga esses dados dos eventos v2)

ALTER TABLE public.playback_logs
  ADD COLUMN IF NOT EXISTS event_id uuid,
  ADD COLUMN IF NOT EXISTS campanha_id uuid,
  ADD COLUMN IF NOT EXISTS duracao_real_ms integer,
  ADD COLUMN IF NOT EXISTS hash text;
CREATE UNIQUE INDEX IF NOT EXISTS uq_playback_logs_event_id ON public.playback_logs (event_id) WHERE event_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.fn_player_registrar_exibicoes_v2(p_eventos jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_uuid_re   constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
  v_ts_re     constant text := '^\d{4}-\d{2}-\d{2}T';
  v_header    text;
  v_total     integer;
  v_validos   integer := 0;
  v_aceitos   integer := 0;
BEGIN
  IF jsonb_typeof(p_eventos) IS DISTINCT FROM 'array' THEN
    RETURN jsonb_build_object('aceitos', 0, 'duplicados', 0, 'status', 'INVALIDO');
  END IF;
  v_total := least(jsonb_array_length(p_eventos), 200);
  BEGIN
    v_header := nullif(btrim(current_setting('request.headers', true)::json->>'x-device-id'), '');
  EXCEPTION WHEN others THEN v_header := NULL;
  END;

  CREATE TEMP TABLE IF NOT EXISTS _exib_v2 (
    event_id uuid, screen_id uuid, empresa uuid, media_id text, playlist_id uuid, campanha_id uuid,
    zona_id uuid, zona_numero integer, inicio timestamptz, fim timestamptz, dur_ms integer, duracao integer,
    resultado text, hash text
  ) ON COMMIT DROP;
  TRUNCATE _exib_v2;

  INSERT INTO _exib_v2
  SELECT r.event_id, s.id, s.empresa_operadora_id, m.id::text, pl.id, ca.id, z.id, z.numero,
         r.inicio, r.fim, r.dur_ms,
         least(greatest(coalesce(round(r.dur_ms / 1000.0)::integer,
                                 round(extract(epoch FROM (r.fim - r.inicio)))::integer), 1), 3600),
         r.resultado, r.hash
    FROM (
      SELECT CASE WHEN e->>'event_id' ~ v_uuid_re THEN (e->>'event_id')::uuid END                 AS event_id,
             e->>'screen_id'                                                                       AS tela,
             coalesce(v_header, nullif(btrim(e->>'device_id'), ''))                                AS aparelho,
             e->>'media_id'                                                                        AS media,
             CASE WHEN e->>'playlist_id' ~ v_uuid_re THEN (e->>'playlist_id')::uuid END            AS playlist,
             CASE WHEN e->>'campanha_id' ~ v_uuid_re THEN (e->>'campanha_id')::uuid END            AS campanha,
             CASE WHEN e->>'zona_id' ~ v_uuid_re THEN (e->>'zona_id')::uuid END                    AS zona,
             CASE WHEN e->>'started_at' ~ v_ts_re THEN (e->>'started_at')::timestamptz END         AS inicio,
             CASE WHEN e->>'ended_at' ~ v_ts_re THEN (e->>'ended_at')::timestamptz END             AS fim,
             CASE WHEN e->>'duracao_real_ms' ~ '^\d{1,9}$' THEN (e->>'duracao_real_ms')::integer END AS dur_ms,
             CASE upper(e->>'resultado') WHEN 'OK' THEN 'SUCCESS' WHEN 'FALHA' THEN 'ERROR'
                                         WHEN 'INTERROMPIDA' THEN 'SKIPPED' END                    AS resultado,
             left(e->>'hash', 256)                                                                 AS hash
        FROM jsonb_array_elements(p_eventos) WITH ORDINALITY AS t(e, n)
       WHERE n <= 200 AND jsonb_typeof(e) = 'object'
    ) r
    -- a tela do evento tem de estar presa a este aparelho (mesma regra da v1)
    JOIN LATERAL (
      SELECT sc.id, sc.empresa_operadora_id FROM public.screens sc
       WHERE sc.id = CASE WHEN r.tela ~ v_uuid_re THEN r.tela::uuid END OR sc.custom_id = r.tela
       ORDER BY (sc.id::text = r.tela) DESC LIMIT 1
    ) s ON true
    JOIN public.screens sb ON sb.id = s.id
                          AND r.aparelho IS NOT NULL AND r.aparelho NOT IN ('UNKNOWN', 'UNKNOWN_DEVICE')
                          AND sb.bound_device_id = r.aparelho
    JOIN public.media m ON m.id::text = r.media
    LEFT JOIN public.playlists pl ON pl.id = r.playlist
    LEFT JOIN public.campanhas ca ON ca.id = r.campanha
    -- a zona só é aceita se for desta tela; senão o registro entra como tela cheia
    LEFT JOIN public.layout_zones z ON z.id = r.zona
          AND z.layout_id = (SELECT l.id FROM public.screen_layouts l WHERE l.screen_id = s.id)
   WHERE r.event_id IS NOT NULL AND r.resultado IS NOT NULL AND r.inicio IS NOT NULL
     AND (r.dur_ms IS NOT NULL OR (r.fim IS NOT NULL AND r.fim >= r.inicio))
     AND r.inicio <= now() + interval '5 minutes' AND r.inicio >= now() - interval '7 days';
  GET DIAGNOSTICS v_validos = ROW_COUNT;

  INSERT INTO public.playback_logs (event_id, screen_id, empresa_operadora_id, media_id, playlist_id, campanha_id,
                                    zona_id, zona_numero, started_at, ended_at, duration, duracao_segundos,
                                    duracao_real_ms, status, resultado, hash)
  SELECT DISTINCT ON (event_id)
         event_id, screen_id::text, empresa, media_id, playlist_id, campanha_id, zona_id, zona_numero, inicio, fim,
         duracao, duracao, dur_ms, 'completed', resultado, hash
    FROM _exib_v2
   ORDER BY event_id
  ON CONFLICT (event_id) WHERE event_id IS NOT NULL DO NOTHING;
  GET DIAGNOSTICS v_aceitos = ROW_COUNT;

  -- duplicados = eventos válidos que não entraram (event_id já gravado antes ou repetido no próprio lote)
  RETURN jsonb_build_object('aceitos', v_aceitos, 'duplicados', v_validos - v_aceitos,
                            'rejeitados', v_total - v_validos, 'status', 'SUCCESS');
END;
$fn$;
REVOKE ALL ON FUNCTION public.fn_player_registrar_exibicoes_v2(jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.fn_player_registrar_exibicoes_v2(jsonb) TO anon, authenticated, service_role;
