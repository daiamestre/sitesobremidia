-- ============================================================
-- CONTENT ENGINE: News Engine + Sports Engine
-- Migration: 20261246_content_engine_news_sports.sql
-- Propósito: estrutura de banco para o News Engine e Sports Engine
--   integrados à Biblioteca existente. Nenhuma tabela existente
--   é alterada estruturalmente. Player, playlists, telas: sem impacto.
-- ============================================================

-- ============================================================
-- SEÇÃO 1: NEWS ENGINE
-- ============================================================

-- 1.1 Categorias de notícias
CREATE TABLE IF NOT EXISTS public.content_news_categories (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_operadora_id uuid NOT NULL REFERENCES public.empresa_operadora(id) ON DELETE CASCADE,
    nome text NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 1 AND 80),
    slug text NOT NULL,
    descricao text,
    ordem integer NOT NULL DEFAULT 0,
    ativo boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_content_news_categories_slug
    ON public.content_news_categories (empresa_operadora_id, slug);
CREATE INDEX IF NOT EXISTS ix_content_news_categories_tenant
    ON public.content_news_categories (empresa_operadora_id, ativo);

-- 1.2 Fontes de notícias por tenant
CREATE TABLE IF NOT EXISTS public.content_news_sources (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_operadora_id uuid NOT NULL REFERENCES public.empresa_operadora(id) ON DELETE CASCADE,
    category_id uuid REFERENCES public.content_news_categories(id) ON DELETE SET NULL,
    nome text NOT NULL,
    tipo text NOT NULL DEFAULT 'rss' CHECK (tipo IN ('rss', 'api')),
    url text NOT NULL,
    ativo boolean NOT NULL DEFAULT true,
    max_items integer NOT NULL DEFAULT 20,
    fetch_interval_minutes integer NOT NULL DEFAULT 60,
    -- Observabilidade
    last_fetch_at timestamptz,
    last_fetch_items integer,
    last_fetch_error text,
    -- Audit
    created_by uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_content_news_sources_tenant
    ON public.content_news_sources (empresa_operadora_id, ativo);
CREATE INDEX IF NOT EXISTS ix_content_news_sources_category
    ON public.content_news_sources (category_id);

-- 1.3 Itens de notícias (News Items)
CREATE TABLE IF NOT EXISTS public.content_news_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_operadora_id uuid NOT NULL REFERENCES public.empresa_operadora(id) ON DELETE CASCADE,
    source_id uuid REFERENCES public.content_news_sources(id) ON DELETE SET NULL,
    category_id uuid REFERENCES public.content_news_categories(id) ON DELETE SET NULL,
    -- Identificação única por feed
    external_guid text,
    content_hash text NOT NULL,  -- SHA-256 de title + source_url para deduplicação
    -- Conteúdo
    title text NOT NULL,
    summary text,
    image_url text,
    source_name text NOT NULL DEFAULT '',
    source_url text,
    article_url text,
    -- Rotação e expiração
    published_at timestamptz,
    expires_at timestamptz,
    last_displayed_at timestamptz,
    display_count integer NOT NULL DEFAULT 0,
    rotation_position integer NOT NULL DEFAULT 0,
    -- Estado
    status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXPIRED', 'ARCHIVED', 'INVALID')),
    is_active boolean NOT NULL DEFAULT true,
    -- Audit
    fetched_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_content_news_items_hash
    ON public.content_news_items (empresa_operadora_id, content_hash);
CREATE INDEX IF NOT EXISTS ix_content_news_items_tenant_status
    ON public.content_news_items (empresa_operadora_id, status, is_active, published_at DESC);
CREATE INDEX IF NOT EXISTS ix_content_news_items_category
    ON public.content_news_items (category_id, status, is_active);
CREATE INDEX IF NOT EXISTS ix_content_news_items_rotation
    ON public.content_news_items (empresa_operadora_id, status, is_active, last_displayed_at NULLS FIRST, rotation_position);
CREATE INDEX IF NOT EXISTS ix_content_news_items_expires
    ON public.content_news_items (expires_at) WHERE expires_at IS NOT NULL;

-- ============================================================
-- SEÇÃO 2: SPORTS ENGINE
-- ============================================================

-- 2.1 Campeonatos
CREATE TABLE IF NOT EXISTS public.content_sports_competitions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_operadora_id uuid NOT NULL REFERENCES public.empresa_operadora(id) ON DELETE CASCADE,
    -- Identificação
    external_id text,  -- ID na API esportiva (ex: api-football league_id)
    nome text NOT NULL,
    slug text NOT NULL,
    pais text,
    temporada text,  -- ex: "2025", "2024/25"
    logo_url text,
    -- Configuração
    ativo boolean NOT NULL DEFAULT true,
    source text NOT NULL DEFAULT 'api-football' CHECK (source IN ('api-football', 'manual', 'other')),
    -- Observabilidade
    last_sync_at timestamptz,
    last_sync_error text,
    fixtures_count integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_content_sports_competitions_slug
    ON public.content_sports_competitions (empresa_operadora_id, slug);
CREATE INDEX IF NOT EXISTS ix_content_sports_competitions_tenant
    ON public.content_sports_competitions (empresa_operadora_id, ativo);

-- 2.2 Partidas (Fixtures)
CREATE TABLE IF NOT EXISTS public.content_sports_fixtures (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_operadora_id uuid NOT NULL REFERENCES public.empresa_operadora(id) ON DELETE CASCADE,
    competition_id uuid NOT NULL REFERENCES public.content_sports_competitions(id) ON DELETE CASCADE,
    -- Identificação externa
    external_fixture_id text,
    -- Dados do jogo
    temporada text,
    rodada text,
    match_date date,
    kickoff_utc timestamptz,
    kickoff_brasilia timestamptz GENERATED ALWAYS AS (kickoff_utc AT TIME ZONE 'America/Sao_Paulo') STORED,
    -- Times
    home_team_id text,
    home_team_name text NOT NULL DEFAULT '',
    home_team_logo text,
    away_team_id text,
    away_team_name text NOT NULL DEFAULT '',
    away_team_logo text,
    -- Placar
    home_score integer,
    away_score integer,
    -- Status normalizado (nunca depende diretamente da API)
    status text NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN (
        'SCHEDULED', 'LIVE', 'HALFTIME', 'FINISHED', 'POSTPONED', 'CANCELLED', 'SUSPENDED', 'UNKNOWN'
    )),
    status_display text,  -- texto amigável para exibição
    -- Metadados
    venue text,
    source text NOT NULL DEFAULT 'api-football',
    raw_status text,  -- status original da API (para diagnóstico)
    -- Audit
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_content_sports_fixtures_external
    ON public.content_sports_fixtures (empresa_operadora_id, competition_id, external_fixture_id)
    WHERE external_fixture_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_content_sports_fixtures_competition
    ON public.content_sports_fixtures (competition_id, match_date DESC);
CREATE INDEX IF NOT EXISTS ix_content_sports_fixtures_tenant_status
    ON public.content_sports_fixtures (empresa_operadora_id, status, match_date DESC);
CREATE INDEX IF NOT EXISTS ix_content_sports_fixtures_date
    ON public.content_sports_fixtures (match_date, kickoff_utc, status);

-- ============================================================
-- SEÇÃO 3: RLS
-- ============================================================

ALTER TABLE public.content_news_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_news_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_news_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_sports_competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_sports_fixtures ENABLE ROW LEVEL SECURITY;

-- News Categories: leitura para todo o tenant; escrita apenas OWNER/ADM
DROP POLICY IF EXISTS cnc_select ON public.content_news_categories;
CREATE POLICY cnc_select ON public.content_news_categories FOR SELECT TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant());
DROP POLICY IF EXISTS cnc_admin_write ON public.content_news_categories;
CREATE POLICY cnc_admin_write ON public.content_news_categories FOR ALL TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin())
    WITH CHECK (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin());

-- News Sources: leitura tenant; escrita OWNER/ADM
DROP POLICY IF EXISTS cns_select ON public.content_news_sources;
CREATE POLICY cns_select ON public.content_news_sources FOR SELECT TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant());
DROP POLICY IF EXISTS cns_admin_write ON public.content_news_sources;
CREATE POLICY cns_admin_write ON public.content_news_sources FOR ALL TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin())
    WITH CHECK (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin());

-- News Items: leitura para todo tenant (consumo); escrita apenas admin/service role
DROP POLICY IF EXISTS cni_select ON public.content_news_items;
CREATE POLICY cni_select ON public.content_news_items FOR SELECT TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant() AND is_active AND status = 'ACTIVE');
DROP POLICY IF EXISTS cni_admin_write ON public.content_news_items;
CREATE POLICY cni_admin_write ON public.content_news_items FOR ALL TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin())
    WITH CHECK (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin());

-- Sports Competitions: leitura tenant; escrita admin
DROP POLICY IF EXISTS csc_select ON public.content_sports_competitions;
CREATE POLICY csc_select ON public.content_sports_competitions FOR SELECT TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant());
DROP POLICY IF EXISTS csc_admin_write ON public.content_sports_competitions;
CREATE POLICY csc_admin_write ON public.content_sports_competitions FOR ALL TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin())
    WITH CHECK (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin());

-- Sports Fixtures: leitura tenant; escrita admin
DROP POLICY IF EXISTS csf_select ON public.content_sports_fixtures;
CREATE POLICY csf_select ON public.content_sports_fixtures FOR SELECT TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant());
DROP POLICY IF EXISTS csf_admin_write ON public.content_sports_fixtures;
CREATE POLICY csf_admin_write ON public.content_sports_fixtures FOR ALL TO authenticated
    USING (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin())
    WITH CHECK (empresa_operadora_id = public.fn_biblioteca_tenant() AND public.fn_biblioteca_admin());

-- ============================================================
-- SEÇÃO 4: RPCs de consumo (leitura — SECURITY INVOKER: RLS decide)
-- ============================================================

-- Notícias ativas para exibição (rotação inteligente)
CREATE OR REPLACE FUNCTION public.content_get_news_items(
    p_category_slug text DEFAULT NULL,
    p_limite integer DEFAULT 20
)
RETURNS TABLE (
    id uuid, title text, summary text, image_url text,
    source_name text, source_url text, article_url text,
    published_at timestamptz, category_slug text, category_nome text
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp AS $$
    SELECT n.id, n.title, n.summary, n.image_url,
           n.source_name, n.source_url, n.article_url,
           n.published_at,
           c.slug, c.nome
    FROM public.content_news_items n
    LEFT JOIN public.content_news_categories c ON c.id = n.category_id
    WHERE n.is_active AND n.status = 'ACTIVE'
      AND (p_category_slug IS NULL OR c.slug = p_category_slug)
      AND (n.expires_at IS NULL OR n.expires_at > now())
    ORDER BY n.last_displayed_at NULLS FIRST, n.rotation_position, n.published_at DESC
    LIMIT LEAST(GREATEST(coalesce(p_limite, 20), 1), 100);
$$;

-- Fixtures por competição (resultados + próximos jogos)
CREATE OR REPLACE FUNCTION public.content_get_sports_fixtures(
    p_competition_slug text DEFAULT NULL,
    p_mode text DEFAULT 'RESULTS_AND_UPCOMING',  -- RESULTS_ONLY, UPCOMING_ONLY, RESULTS_AND_UPCOMING, TODAY
    p_max_results integer DEFAULT 5,
    p_max_upcoming integer DEFAULT 5
)
RETURNS TABLE (
    fixture_id uuid, competition_nome text, competition_slug text, competition_logo text,
    rodada text, match_date date, kickoff_brasilia timestamptz,
    home_team_name text, home_team_logo text, away_team_name text, away_team_logo text,
    home_score integer, away_score integer,
    status text, status_display text
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp AS $$
    SELECT f.id, comp.nome, comp.slug, comp.logo_url,
           f.rodada, f.match_date, f.kickoff_brasilia,
           f.home_team_name, f.home_team_logo, f.away_team_name, f.away_team_logo,
           f.home_score, f.away_score,
           f.status, f.status_display
    FROM public.content_sports_fixtures f
    JOIN public.content_sports_competitions comp ON comp.id = f.competition_id
    WHERE comp.ativo
      AND (p_competition_slug IS NULL OR comp.slug = p_competition_slug)
      AND (
          (p_mode IN ('RESULTS_ONLY', 'RESULTS_AND_UPCOMING') AND f.status = 'FINISHED')
          OR
          (p_mode IN ('UPCOMING_ONLY', 'RESULTS_AND_UPCOMING') AND f.status IN ('SCHEDULED', 'LIVE', 'HALFTIME'))
          OR
          (p_mode = 'TODAY' AND f.match_date = CURRENT_DATE AT TIME ZONE 'America/Sao_Paulo')
      )
    ORDER BY
        CASE WHEN f.status = 'FINISHED' THEN 1 ELSE 0 END,
        f.kickoff_brasilia DESC
    LIMIT LEAST((GREATEST(coalesce(p_max_results, 5), 0) + GREATEST(coalesce(p_max_upcoming, 5), 0)), 50);
$$;

-- Jogos de hoje (todos os campeonatos ativos)
CREATE OR REPLACE FUNCTION public.content_get_today_fixtures()
RETURNS TABLE (
    fixture_id uuid, competition_nome text, competition_slug text,
    kickoff_brasilia timestamptz, kickoff_hora text,
    home_team_name text, away_team_name text,
    home_score integer, away_score integer,
    status text, status_display text
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp AS $$
    SELECT f.id, comp.nome, comp.slug,
           f.kickoff_brasilia,
           to_char(f.kickoff_brasilia, 'HH24:MI'),
           f.home_team_name, f.away_team_name,
           f.home_score, f.away_score,
           f.status, f.status_display
    FROM public.content_sports_fixtures f
    JOIN public.content_sports_competitions comp ON comp.id = f.competition_id
    WHERE comp.ativo
      AND f.match_date = (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date
    ORDER BY f.kickoff_brasilia, comp.nome;
$$;

-- ============================================================
-- SEÇÃO 5: Expiração automática de notícias (30 dias padrão)
-- ============================================================
CREATE OR REPLACE FUNCTION public.fn_content_news_expirar()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_n integer;
BEGIN
    UPDATE public.content_news_items
    SET status = 'EXPIRED', updated_at = now()
    WHERE status = 'ACTIVE'
      AND (
          (expires_at IS NOT NULL AND expires_at < now())
          OR
          (expires_at IS NULL AND published_at IS NOT NULL AND published_at < now() - interval '30 days')
      );
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN v_n;
END;
$$;

-- ============================================================
-- SEÇÃO 6: Marcação de exibição (rotação)
-- ============================================================
CREATE OR REPLACE FUNCTION public.content_news_marcar_exibido(p_item_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
BEGIN
    UPDATE public.content_news_items
    SET last_displayed_at = now(),
        display_count = display_count + 1,
        rotation_position = display_count + 1,
        updated_at = now()
    WHERE id = p_item_id AND empresa_operadora_id = public.fn_biblioteca_tenant();
END;
$$;
