-- 7.4 Relatório do portal: tempo no ar (segundos) e número de telas, PDF/e-mail usam o mesmo JSON.
-- A equipe interna vê o relatório de qualquer anunciante do seu tenant (fn_equipe_anunciante_insercoes).
-- Base ganha a coluna segundos no fim (chamadores leem colunas pelo nome: vitrine, KPIs e insercoes seguem iguais).
BEGIN;

DROP FUNCTION IF EXISTS public.fn_anunciante_exibicoes_base(uuid, date);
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
  ),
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
$function$;
REVOKE ALL ON FUNCTION public.fn_anunciante_exibicoes_base(uuid, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_anunciante_exibicoes_base(uuid, date) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_anunciante_insercoes_json(p_cliente uuid, p_dias integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_cliente uuid := p_cliente;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_dias integer := least(greatest(coalesce(p_dias, 30), 1), 365);
  v_res jsonb;
BEGIN
  IF v_cliente IS NULL THEN
    RETURN jsonb_build_object('status', 'SEM_PERMISSAO');
  END IF;

  WITH
  base AS (
    SELECT e.dia, e.screen_id, e.media_id, e.agendamento_id, e.qtd, e.ultima, e.segundos
      FROM public.fn_anunciante_exibicoes_base(v_cliente, v_hoje - (v_dias - 1)) e
  ),
  -- cada exibição já com o local: ponto parceiro (p:), tela própria do anunciante (s:) ou tela da rede sem ponto (s:)
  loc AS (
    SELECT b.dia, b.media_id, b.agendamento_id, b.qtd, b.ultima, b.screen_id, b.segundos,
           CASE WHEN s.id IS NULL THEN 's:' || b.screen_id
                WHEN s.cliente_id = v_cliente THEN 's:' || s.id
                WHEN s.ponto_id IS NOT NULL THEN 'p:' || s.ponto_id
                ELSE 's:' || s.id END AS chave,
           CASE WHEN s.cliente_id = v_cliente THEN 'PROPRIA'
                WHEN s.ponto_id IS NOT NULL THEN 'PARCEIRO'
                ELSE 'REDE' END AS tipo,
           CASE WHEN s.id IS NULL THEN 'Tela removida'
                WHEN s.cliente_id IS DISTINCT FROM v_cliente AND s.ponto_id IS NOT NULL
                     THEN coalesce(po.nome, nullif(s.location, ''), s.name, 'Tela')
                ELSE coalesce(nullif(s.location, ''), s.name, 'Tela') END AS nome,
           CASE WHEN s.cliente_id IS DISTINCT FROM v_cliente THEN coalesce(po.cidade, s.cidade) ELSE s.cidade END AS cidade,
           coalesce(m.name, 'Mídia') AS midia_nome
      FROM base b
      LEFT JOIN public.screens s ON s.id::text = b.screen_id
      LEFT JOIN public.pontos po ON po.id = s.ponto_id
      LEFT JOIN public.media m ON m.id::text = b.media_id
  ),
  por_dia AS (
    SELECT d.dia, d.q, d.seg,
           (SELECT jsonb_agg(jsonb_build_object('media_id', x.media_id, 'nome', x.nome, 'quantidade', x.q) ORDER BY x.q DESC, x.nome)
              FROM (SELECT l.media_id, l.midia_nome AS nome, sum(l.qtd)::bigint AS q FROM loc l WHERE l.dia = d.dia GROUP BY 1, 2) x) AS midias,
           (SELECT jsonb_agg(jsonb_build_object('chave', x.chave, 'nome', x.nome, 'tipo', x.tipo, 'cidade', x.cidade, 'quantidade', x.q) ORDER BY x.q DESC, x.nome)
              FROM (SELECT l.chave, l.nome, l.tipo, l.cidade, sum(l.qtd)::bigint AS q FROM loc l WHERE l.dia = d.dia GROUP BY 1, 2, 3, 4) x) AS locais
      FROM (SELECT l.dia, sum(l.qtd)::bigint AS q, sum(l.segundos)::bigint AS seg FROM loc l GROUP BY l.dia) d
  ),
  por_anuncio AS (
    SELECT l.media_id, l.midia_nome AS nome,
           sum(l.qtd)::bigint AS total,
           coalesce(sum(l.qtd) FILTER (WHERE l.dia = v_hoje), 0)::bigint AS hoje,
           coalesce(sum(l.qtd) FILTER (WHERE l.dia >= v_hoje - 6), 0)::bigint AS ultimos_7_dias,
           max(l.ultima) AS ultima,
           sum(l.segundos)::bigint AS segundos,
           count(DISTINCT l.screen_id)::int AS telas,
           (SELECT jsonb_agg(jsonb_build_object('chave', y.chave, 'nome', y.nome, 'tipo', y.tipo, 'quantidade', y.q) ORDER BY y.q DESC, y.nome)
              FROM (SELECT l2.chave, l2.nome, l2.tipo, sum(l2.qtd)::bigint AS q FROM loc l2 WHERE l2.media_id = l.media_id GROUP BY 1, 2, 3) y) AS locais
      FROM loc l
     GROUP BY l.media_id, l.midia_nome
  ),
  por_local AS (
    SELECT l.chave, l.tipo, max(l.nome) AS nome, max(l.cidade) AS cidade,
           sum(l.qtd)::bigint AS total,
           coalesce(sum(l.qtd) FILTER (WHERE l.dia = v_hoje), 0)::bigint AS hoje,
           coalesce(sum(l.qtd) FILTER (WHERE l.dia >= v_hoje - 6), 0)::bigint AS ultimos_7_dias,
           max(l.ultima) AS ultima,
           sum(l.segundos)::bigint AS segundos,
           count(DISTINCT l.screen_id)::int AS telas
      FROM loc l
     GROUP BY l.chave, l.tipo
  ),
  -- campanhas do portal (tabela campanhas): mídias das agendas do mesmo contrato
  camp_midias AS (
    SELECT DISTINCT c.id AS campanha_id, a.media_id::text AS media_id, a.id AS agendamento_id
      FROM public.campanhas c
      JOIN public.pedidos_insercao pi ON pi.contrato_id = c.contrato_id
      JOIN public.agendamentos a ON a.pedido_insercao_id = pi.id AND a.deleted_at IS NULL
     WHERE c.cliente_id = v_cliente
  ),
  camp_exib AS (
    SELECT k.campanha_id, l.dia, sum(l.qtd)::bigint AS q
      FROM (SELECT DISTINCT cm.campanha_id FROM camp_midias cm) k
      JOIN loc l ON EXISTS (
             SELECT 1 FROM camp_midias cm
              WHERE cm.campanha_id = k.campanha_id
                AND ((cm.media_id IS NOT NULL AND cm.media_id = l.media_id) OR cm.agendamento_id = l.agendamento_id))
     GROUP BY k.campanha_id, l.dia
  ),
  por_campanha AS (
    SELECT c.id, c.titulo, c.status,
           coalesce((SELECT sum(x.q) FROM camp_exib x WHERE x.campanha_id = c.id), 0)::bigint AS total,
           coalesce((SELECT jsonb_agg(jsonb_build_object('data', x.dia, 'quantidade', x.q) ORDER BY x.dia) FROM camp_exib x WHERE x.campanha_id = c.id), '[]'::jsonb) AS por_dia
      FROM public.campanhas c
     WHERE c.cliente_id = v_cliente
  )
  SELECT jsonb_build_object(
    'status', 'OK',
    'gerado_em', now(),
    'periodo_dias', v_dias,
    'total', (SELECT coalesce(sum(l.qtd), 0) FROM loc l),
    'hoje', (SELECT coalesce(sum(l.qtd), 0) FROM loc l WHERE l.dia = v_hoje),
    'ultimos_7_dias', (SELECT coalesce(sum(l.qtd), 0) FROM loc l WHERE l.dia >= v_hoje - 6),
    'ultima_exibicao', (SELECT max(l.ultima) FROM loc l),
    'segundos', (SELECT coalesce(sum(l.segundos), 0) FROM loc l),
    'telas', (SELECT count(DISTINCT l.screen_id) FROM loc l),
    'locais', (SELECT count(DISTINCT l.chave) FROM loc l),
    'por_dia', coalesce((SELECT jsonb_agg(jsonb_build_object('data', d.dia, 'quantidade', d.q, 'segundos', coalesce(d.seg, 0), 'midias', coalesce(d.midias, '[]'::jsonb), 'locais', coalesce(d.locais, '[]'::jsonb)) ORDER BY d.dia) FROM por_dia d), '[]'::jsonb),
    'por_anuncio', coalesce((SELECT jsonb_agg(jsonb_build_object('media_id', a.media_id, 'nome', a.nome, 'total', a.total, 'hoje', a.hoje, 'ultimos_7_dias', a.ultimos_7_dias, 'ultima', a.ultima, 'segundos', a.segundos, 'telas', a.telas, 'locais', coalesce(a.locais, '[]'::jsonb)) ORDER BY a.total DESC, a.nome) FROM por_anuncio a), '[]'::jsonb),
    'por_local', coalesce((SELECT jsonb_agg(jsonb_build_object('chave', p.chave, 'tipo', p.tipo, 'nome', p.nome, 'cidade', p.cidade, 'total', p.total, 'hoje', p.hoje, 'ultimos_7_dias', p.ultimos_7_dias, 'ultima', p.ultima, 'segundos', p.segundos, 'telas', p.telas) ORDER BY p.total DESC, p.nome) FROM por_local p), '[]'::jsonb),
    'por_campanha', coalesce((SELECT jsonb_agg(jsonb_build_object('id', c.id, 'titulo', c.titulo, 'status', c.status, 'total', c.total, 'por_dia', c.por_dia) ORDER BY c.total DESC, c.titulo) FROM por_campanha c), '[]'::jsonb)
  ) INTO v_res;

  RETURN v_res;
END;
$function$;
REVOKE ALL ON FUNCTION public.fn_anunciante_insercoes_json(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_anunciante_insercoes_json(uuid, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_portal_anunciante_insercoes(p_dias integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_cliente uuid := public.get_user_cliente_id();
BEGIN
  IF v_cliente IS NULL THEN
    RETURN jsonb_build_object('status', 'SEM_PERMISSAO');
  END IF;
  RETURN public.fn_anunciante_insercoes_json(v_cliente, p_dias);
END;
$function$;
REVOKE ALL ON FUNCTION public.fn_portal_anunciante_insercoes(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_anunciante_insercoes(integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.fn_equipe_anunciante_insercoes(p_cliente uuid, p_dias integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF p_cliente IS NULL OR NOT public.is_internal_role() THEN
    RETURN jsonb_build_object('status', 'SEM_PERMISSAO');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.clientes c
     WHERE c.id = p_cliente
       AND (public.get_user_role() = 'OWNER'
            OR c.empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid()))
  ) THEN
    RETURN jsonb_build_object('status', 'SEM_PERMISSAO');
  END IF;
  RETURN public.fn_anunciante_insercoes_json(p_cliente, p_dias);
END;
$function$;
REVOKE ALL ON FUNCTION public.fn_equipe_anunciante_insercoes(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_equipe_anunciante_insercoes(uuid, integer) TO authenticated, service_role;

COMMIT;
