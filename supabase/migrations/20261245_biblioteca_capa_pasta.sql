-- ============================================================
-- BIBLIOTECA DE MÍDIAS: Capa Administrável de Pasta
-- Migration: 20261245_biblioteca_capa_pasta.sql
-- ============================================================

-- 1. Campo de capa dedicado
ALTER TABLE public.biblioteca_pastas ADD COLUMN IF NOT EXISTS capa_url text;

-- 2. Atualizar RPC de listagem para priorizar capa_url dedicada
CREATE OR REPLACE FUNCTION public.biblioteca_listar_pastas()
RETURNS TABLE (id uuid, nome text, descricao text, ordem integer, total bigint, videos bigint, imagens bigint, capa_url text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp AS $$
    SELECT p.id, p.nome, p.descricao, p.ordem,
           count(i.id),
           count(i.id) FILTER (WHERE m.file_type = 'video'),
           count(i.id) FILTER (WHERE m.file_type = 'image'),
           coalesce(
               p.capa_url,
               (array_agg(coalesce(m.thumbnail_url, CASE WHEN m.file_type = 'image' THEN m.file_url END) ORDER BY i.ordem, i.created_at)
                FILTER (WHERE m.thumbnail_url IS NOT NULL OR m.file_type = 'image'))[1]
           )
    FROM public.biblioteca_pastas p
    LEFT JOIN public.biblioteca_itens i ON i.pasta_id = p.id AND i.deleted_at IS NULL
    LEFT JOIN public.media m ON m.id = i.media_id
    WHERE p.deleted_at IS NULL
    GROUP BY p.id
    ORDER BY p.ordem, lower(p.nome);
$$;

-- 3. RPC para definir/remover capa (somente OWNER/ADM do tenant)
CREATE OR REPLACE FUNCTION public.biblioteca_definir_capa(p_pasta_id uuid, p_capa_url text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_tenant uuid := public.fn_biblioteca_exigir_admin();
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.biblioteca_pastas WHERE id = p_pasta_id AND empresa_operadora_id = v_tenant AND deleted_at IS NULL) THEN
        RAISE EXCEPTION 'pasta_nao_encontrada' USING ERRCODE = 'P0002';
    END IF;
    IF p_capa_url IS NOT NULL AND p_capa_url != '' THEN
        IF p_capa_url !~ '^https?://' THEN
            RAISE EXCEPTION 'capa_url_invalida' USING ERRCODE = '22023';
        END IF;
    END IF;
    UPDATE public.biblioteca_pastas
    SET capa_url = CASE WHEN p_capa_url = '' OR p_capa_url IS NULL THEN NULL ELSE p_capa_url END,
        updated_at = now()
    WHERE id = p_pasta_id;
END;
$$;

COMMENT ON COLUMN public.biblioteca_pastas.capa_url IS 'URL da capa dedicada da pasta. NULL = usa thumbnail da primeira mídia como fallback.';

