-- ============================================================
-- CONTENT ENGINE: Seed Categorias News + Competições Esportivas Padrão
-- Migration: 20261247_content_engine_seed.sql
-- Cria categorias de notícias e competições esportivas PADRÃO.
-- As PASTAS da Biblioteca (biblioteca_pastas) são criadas pelo
-- Owner via interface ou via função helper abaixo — não faz
-- sentido criar pastas com empresa_operadora_id hardcoded no seed.
-- ============================================================

-- ============================================================
-- SEÇÃO 1: Função helper para seed de pastas por tenant
-- ============================================================
-- Permite que o Owner crie as pastas padrão da Biblioteca com um
-- único comando: SELECT content_seed_biblioteca_pastas_padrao();
-- Idempotente: ignora pastas que já existem.
CREATE OR REPLACE FUNCTION public.content_seed_biblioteca_pastas_padrao()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_tenant uuid := public.fn_biblioteca_exigir_admin();
    v_criadas text[] := '{}';
    v_ignoradas text[] := '{}';
    v_pastas text[][] := ARRAY[
        ARRAY['Datas Comemorativas', 'Conteúdos para datas especiais do calendário comercial brasileiro', '0'],
        ARRAY['Loterias', 'Resultados e próximos sorteios das loterias oficiais', '1'],
        ARRAY['Sorteios', 'Sorteios do dia, próximos sorteios e resultados', '2'],
        ARRAY['Apostas Esportivas', 'Conteúdo editorial sobre futebol, campeonatos e resultados', '3'],
        ARRAY['SOBREMÍDIA NEWS', 'Motor de notícias dinâmico: Brasil, Mundo, Esportes, Economia e mais', '4'],
        ARRAY['Esportes', 'Conteúdo esportivo dinâmico: resultados, jogos e campeonatos', '5'],
        ARRAY['Futebol', 'Futebol nacional e internacional: resultados e próximos jogos', '6'],
        ARRAY['Brasileirão', 'Campeonato Brasileiro Série A: resultados e jogos', '7'],
        ARRAY['Champions League', 'UEFA Champions League: resultados e jogos', '8'],
        ARRAY['La Liga', 'La Liga espanhola: resultados e jogos', '9'],
        ARRAY['Premier League', 'Premier League inglesa: resultados e jogos', '10']
    ];
    v_p text[];
    v_nome text;
    v_desc text;
    v_ordem integer;
BEGIN
    FOREACH v_p SLICE 1 IN ARRAY v_pastas LOOP
        v_nome := v_p[1]; v_desc := v_p[2]; v_ordem := v_p[3]::integer;
        IF EXISTS (
            SELECT 1 FROM public.biblioteca_pastas
            WHERE empresa_operadora_id = v_tenant
              AND lower(btrim(nome)) = lower(btrim(v_nome))
              AND deleted_at IS NULL
        ) THEN
            v_ignoradas := v_ignoradas || v_nome;
        ELSE
            INSERT INTO public.biblioteca_pastas (empresa_operadora_id, nome, descricao, ordem, created_by)
            VALUES (v_tenant, v_nome, v_desc, v_ordem, auth.uid());
            v_criadas := v_criadas || v_nome;
        END IF;
    END LOOP;
    RETURN jsonb_build_object('criadas', to_jsonb(v_criadas), 'ignoradas', to_jsonb(v_ignoradas));
END;
$$;

-- ============================================================
-- SEÇÃO 2: Seed de categorias do News Engine por tenant
-- ============================================================
CREATE OR REPLACE FUNCTION public.content_seed_news_categories()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_tenant uuid := public.fn_biblioteca_exigir_admin();
    v_criadas text[] := '{}';
    v_cats text[][] := ARRAY[
        ARRAY['Notícias do Brasil', 'brasil', '0'],
        ARRAY['Notícias do Mundo', 'mundo', '1'],
        ARRAY['Esportes', 'esportes', '2'],
        ARRAY['Futebol', 'futebol', '3'],
        ARRAY['Saúde', 'saude', '4'],
        ARRAY['Tecnologia', 'tecnologia', '5'],
        ARRAY['Economia', 'economia', '6'],
        ARRAY['Entretenimento', 'entretenimento', '7'],
        ARRAY['Curiosidades', 'curiosidades', '8'],
        ARRAY['Política', 'politica', '9']
    ];
    v_c text[];
BEGIN
    FOREACH v_c SLICE 1 IN ARRAY v_cats LOOP
        INSERT INTO public.content_news_categories (empresa_operadora_id, nome, slug, ordem)
        VALUES (v_tenant, v_c[1], v_c[2], v_c[3]::integer)
        ON CONFLICT (empresa_operadora_id, slug) DO NOTHING;
        v_criadas := v_criadas || v_c[1];
    END LOOP;
    RETURN jsonb_build_object('categorias', to_jsonb(v_criadas));
END;
$$;

-- ============================================================
-- SEÇÃO 3: Seed de competições esportivas por tenant
-- ============================================================
CREATE OR REPLACE FUNCTION public.content_seed_sports_competitions()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_tenant uuid := public.fn_biblioteca_exigir_admin();
    v_ano text := extract(year FROM now())::text;
    v_comps jsonb[] := ARRAY[
        '{"external_id":"71","nome":"Brasileirão","slug":"brasileirao","pais":"Brasil","source":"api-football"}'::jsonb,
        '{"external_id":"2","nome":"Champions League","slug":"champions-league","pais":"Europa","source":"api-football"}'::jsonb,
        '{"external_id":"140","nome":"La Liga","slug":"la-liga","pais":"Espanha","source":"api-football"}'::jsonb,
        '{"external_id":"39","nome":"Premier League","slug":"premier-league","pais":"Inglaterra","source":"api-football"}'::jsonb
    ];
    v_c jsonb;
BEGIN
    FOREACH v_c IN ARRAY v_comps LOOP
        INSERT INTO public.content_sports_competitions
            (empresa_operadora_id, external_id, nome, slug, pais, temporada, source)
        VALUES (
            v_tenant,
            v_c->>'external_id', v_c->>'nome', v_c->>'slug',
            v_c->>'pais', v_ano, v_c->>'source'
        )
        ON CONFLICT (empresa_operadora_id, slug) DO NOTHING;
    END LOOP;
    RETURN jsonb_build_object('competicoes_configuradas', array_length(v_comps, 1));
END;
$$;

COMMENT ON FUNCTION public.content_seed_biblioteca_pastas_padrao() IS
    'Cria as pastas padrão da Biblioteca para o tenant do usuário atual. Idempotente.';
COMMENT ON FUNCTION public.content_seed_news_categories() IS
    'Cria as categorias padrão do News Engine para o tenant. Idempotente.';
COMMENT ON FUNCTION public.content_seed_sports_competitions() IS
    'Cria as competições esportivas padrão (Brasileirão, Champions, La Liga, Premier League) para o tenant. Idempotente.';
