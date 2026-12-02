-- C5 (EVOLUTION_BASELINE_2026): campanha aprovada chega ao Player pelo caminho que já existe (ponto_anuncios).
--
-- Antes: aprovar campanha (status APPROVED/ACTIVE) não gerava nada que o Player lesse; os criativos de campanha_midias
-- e as telas de campanha_telas só apareciam no widget de Publicidade.
-- Agora: para cada criativo (imagem/vídeo) × cada ponto da campanha existe UMA linha em ponto_anuncios
-- (origem CONTRATO, valor 0, telas NULL = todas as telas do ponto, campanha_id preenchido). O Player já lê
-- ponto_anuncios em fn_player_itens_da_playlist (status ATIVO) — nada muda no Player nem em get_player_playlist_for_screen.
--
-- Regra do status (decisão: campanha só vai ao ar com contrato em dia, igual a anunciar_no_ponto/CONTRATO):
--   campanha no ar (APPROVED/ACTIVE, não apagada, hoje de Brasília dentro do período) e fn_contrato_em_dia(cliente) → ATIVO
--   no ar sem pagamento em dia                                                                                     → AGUARDANDO_PAGAMENTO
--   fora do período, DRAFT/REVIEW/PAUSED/FINISHED ou apagada                                                       → PAUSADO (só linhas que já existem)
--   ponto ou criativo retirado da campanha                                                                         → PAUSADO
--   RECUSADO (moderação) nunca é sobrescrito.
-- Campanha que nunca foi aprovada não cria linha nenhuma.
--
-- Cada criativo ganha um espelho em cliente_assets (tag 'campanha_midia:<id>'; o trigger de moderação deixa PENDENTE —
-- a aprovação humana da campanha é a revisão; se a análise automática recusar depois, trg_fn_midia_analisada marca
-- RECUSADO e sai do ar) e em media (file_path 'campanha/<id>', URL pública do bucket campanhas_midia).
--
-- Disparo: triggers em campanhas (status, período, deleted_at), campanha_telas e campanha_midias + cron diário
-- 'campanhas-periodo-sync' (06:35 UTC) para começo/fim de período e para voltar a ATIVO após quitação.
--
-- ROLLBACK:
--   SELECT cron.unschedule('campanhas-periodo-sync');
--   DROP TRIGGER IF EXISTS trg_campanhas_sync_anuncios ON public.campanhas;
--   DROP TRIGGER IF EXISTS trg_campanha_telas_sync_anuncios ON public.campanha_telas;
--   DROP TRIGGER IF EXISTS trg_campanha_midias_sync_anuncios ON public.campanha_midias;
--   DROP FUNCTION IF EXISTS public.trg_fn_campanha_sync_anuncios();
--   DROP FUNCTION IF EXISTS public.fn_campanhas_sincronizar_periodo();
--   UPDATE public.ponto_anuncios SET status = 'PAUSADO' WHERE campanha_id IS NOT NULL;  -- tira do ar o que foi gerado
--   DROP FUNCTION IF EXISTS public.fn_campanha_sincronizar_anuncios(uuid);
--   (a coluna ponto_anuncios.campanha_id pode ficar; para remover: ALTER TABLE public.ponto_anuncios DROP COLUMN campanha_id;)

ALTER TABLE public.ponto_anuncios
  ADD COLUMN IF NOT EXISTS campanha_id uuid REFERENCES public.campanhas(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_ponto_anuncios_campanha ON public.ponto_anuncios (campanha_id) WHERE campanha_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.fn_campanha_sincronizar_anuncios(p_campanha uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  c        record;
  m        record;
  t        record;
  v_hoje   date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_no_ar  boolean;
  v_status text;
  v_user   uuid;
  v_tipo   text;
  v_url    text;
  v_asset  uuid;
  v_media  uuid;
  v_ids    uuid[] := '{}';
  v_n      int := 0;
BEGIN
  SELECT * INTO c FROM public.campanhas WHERE id = p_campanha;
  IF NOT FOUND THEN RETURN 0; END IF;

  v_no_ar := c.deleted_at IS NULL AND c.status IN ('APPROVED', 'ACTIVE')
             AND (c.data_inicio IS NULL OR c.data_inicio <= v_hoje)
             AND (c.data_fim IS NULL OR c.data_fim >= v_hoje);
  v_status := CASE WHEN NOT v_no_ar THEN 'PAUSADO'
                   WHEN public.fn_contrato_em_dia(c.cliente_id) THEN 'ATIVO'
                   ELSE 'AGUARDANDO_PAGAMENTO' END;

  IF v_no_ar THEN
    v_user := coalesce(c.created_by, c.updated_by, auth.uid(),
                       (SELECT u.id FROM public.usuarios u
                         WHERE u.empresa_operadora_id = c.empresa_operadora_id AND coalesce(u.is_owner, false)
                         ORDER BY u.id LIMIT 1));

    FOR m IN SELECT * FROM public.campanha_midias WHERE campanha_id = c.id ORDER BY created_at, id LOOP
      v_tipo := CASE WHEN m.content_type ILIKE 'image/%' OR m.storage_path ~* '\.(png|jpe?g|webp|gif)$' THEN 'imagem'
                     WHEN m.content_type ILIKE 'video/%' OR m.storage_path ~* '\.(mp4|webm|mov|m4v)$' THEN 'video'
                     ELSE NULL END;
      CONTINUE WHEN v_tipo IS NULL OR v_user IS NULL;
      v_url := 'https://bhwsybgsyvvhqtkdqozb.supabase.co/storage/v1/object/public/campanhas_midia/' || m.storage_path;

      SELECT id INTO v_asset FROM public.cliente_assets
       WHERE cliente_id = c.cliente_id AND tags @> ARRAY['campanha_midia:' || m.id] LIMIT 1;
      IF v_asset IS NULL THEN
        INSERT INTO public.cliente_assets (empresa_operadora_id, cliente_id, nome, tipo, mime_type, object_url, tamanho, tags)
        VALUES (c.empresa_operadora_id, c.cliente_id, coalesce(m.file_name, 'Criativo da campanha'), v_tipo, m.content_type,
                v_url, m.size_bytes, ARRAY['campanha', 'campanha_midia:' || m.id])
        RETURNING id INTO v_asset;
      END IF;

      SELECT id INTO v_media FROM public.media WHERE file_path = 'campanha/' || m.id LIMIT 1;
      IF v_media IS NULL THEN
        INSERT INTO public.media (user_id, name, file_path, file_url, file_type, file_size, mime_type)
        VALUES (v_user, coalesce(m.file_name, 'Criativo da campanha'), 'campanha/' || m.id, v_url,
                CASE v_tipo WHEN 'video' THEN 'video' ELSE 'image' END, coalesce(m.size_bytes, 0),
                coalesce(m.content_type, CASE v_tipo WHEN 'video' THEN 'video/mp4' ELSE 'image/png' END))
        RETURNING id INTO v_media;
      END IF;

      FOR t IN SELECT DISTINCT ct.ponto_id FROM public.campanha_telas ct
                JOIN public.pontos p ON p.id = ct.ponto_id
               WHERE ct.campanha_id = c.id LOOP
        INSERT INTO public.ponto_anuncios AS pa
               (empresa_operadora_id, ponto_id, cliente_id, asset_id, media_id, status, created_by, telas,
                valor_mensal, origem, campanha_id, ativado_em, motivo)
        VALUES (c.empresa_operadora_id, t.ponto_id, c.cliente_id, v_asset, v_media, v_status, c.created_by, NULL,
                0, 'CONTRATO', c.id, CASE WHEN v_status = 'ATIVO' THEN now() END, 'Campanha: ' || coalesce(c.titulo, ''))
        ON CONFLICT (ponto_id, asset_id) DO UPDATE
           SET status      = CASE WHEN pa.status = 'RECUSADO' THEN pa.status ELSE EXCLUDED.status END,
               media_id    = EXCLUDED.media_id,
               campanha_id = EXCLUDED.campanha_id,
               ativado_em  = CASE WHEN pa.status <> 'ATIVO' AND EXCLUDED.status = 'ATIVO' THEN now() ELSE pa.ativado_em END,
               updated_at  = now()
         WHERE pa.status IS DISTINCT FROM (CASE WHEN pa.status = 'RECUSADO' THEN pa.status ELSE EXCLUDED.status END)
            OR pa.campanha_id IS DISTINCT FROM EXCLUDED.campanha_id;
        v_n := v_n + 1;
        v_ids := v_ids || (SELECT pa2.id FROM public.ponto_anuncios pa2 WHERE pa2.ponto_id = t.ponto_id AND pa2.asset_id = v_asset);
      END LOOP;
      v_asset := NULL; v_media := NULL;
    END LOOP;
  END IF;

  -- Tudo da campanha que não foi (re)confirmado agora sai do ar (campanha fora do ar, ponto ou criativo retirado).
  UPDATE public.ponto_anuncios
     SET status = 'PAUSADO', updated_at = now()
   WHERE campanha_id = c.id
     AND status NOT IN ('PAUSADO', 'RECUSADO')
     AND NOT (id = ANY (v_ids));

  RETURN v_n;
END;
$fn$;
REVOKE ALL ON FUNCTION public.fn_campanha_sincronizar_anuncios(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_fn_campanha_sync_anuncios()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
BEGIN
  IF TG_TABLE_NAME = 'campanhas' THEN
    PERFORM public.fn_campanha_sincronizar_anuncios(NEW.id);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.fn_campanha_sincronizar_anuncios(OLD.campanha_id);
  ELSE
    PERFORM public.fn_campanha_sincronizar_anuncios(NEW.campanha_id);
  END IF;
  RETURN NULL;
END;
$fn$;
REVOKE ALL ON FUNCTION public.trg_fn_campanha_sync_anuncios() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_campanhas_sync_anuncios ON public.campanhas;
CREATE TRIGGER trg_campanhas_sync_anuncios
  AFTER INSERT OR UPDATE OF status, deleted_at, data_inicio, data_fim ON public.campanhas
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_campanha_sync_anuncios();

DROP TRIGGER IF EXISTS trg_campanha_telas_sync_anuncios ON public.campanha_telas;
CREATE TRIGGER trg_campanha_telas_sync_anuncios
  AFTER INSERT OR DELETE ON public.campanha_telas
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_campanha_sync_anuncios();

DROP TRIGGER IF EXISTS trg_campanha_midias_sync_anuncios ON public.campanha_midias;
CREATE TRIGGER trg_campanha_midias_sync_anuncios
  AFTER INSERT OR DELETE ON public.campanha_midias
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_campanha_sync_anuncios();

-- Diário: início/fim de período e retorno a ATIVO depois de quitar (a suspensão por atraso continua com
-- fn_renovar_anuncios_ponto às 06:25 UTC; este roda depois, às 06:35, e usa a mesma regra fn_contrato_em_dia).
CREATE OR REPLACE FUNCTION public.fn_campanhas_sincronizar_periodo()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE r record; v int := 0;
BEGIN
  FOR r IN SELECT DISTINCT c.id FROM public.campanhas c
            WHERE c.status IN ('APPROVED', 'ACTIVE') AND c.deleted_at IS NULL
               OR EXISTS (SELECT 1 FROM public.ponto_anuncios pa WHERE pa.campanha_id = c.id AND pa.status NOT IN ('PAUSADO', 'RECUSADO'))
  LOOP
    v := v + public.fn_campanha_sincronizar_anuncios(r.id);
  END LOOP;
  RETURN v;
END;
$fn$;
REVOKE ALL ON FUNCTION public.fn_campanhas_sincronizar_periodo() FROM public, anon, authenticated;

SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'campanhas-periodo-sync';
SELECT cron.schedule('campanhas-periodo-sync', '35 6 * * *', 'SELECT public.fn_campanhas_sincronizar_periodo();');
