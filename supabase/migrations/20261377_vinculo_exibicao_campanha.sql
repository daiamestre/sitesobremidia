-- =====================================================================================================================
-- Foco 1 — Prova de exibição ligada à campanha/contrato NO SERVIDOR
--
-- MOTIVO: 0 de ~3.020 exibições das últimas 24 h em public.playback_logs tinham campanha_id/zona_id. O anunciante não
--   conseguia provar o que pagou. O Player comercial 5.7.10 não manda campanha (v1 nem v2 sem campanha), e não vamos
--   mudar o APK; então o vínculo é feito pelo banco, na hora do INSERT, a partir do que já está cadastrado.
--
-- O QUE É ADITIVO (nada existente muda de comportamento):
--   * função nova public.fn_resolver_vinculo_exibicao(...)  — só lê; devolve campanha/contrato/agendamento/zona.
--   * função nova public.fn_vincular_exibicao_trg() + trigger BEFORE INSERT tr_vincular_campanha_playback_log.
--       - roda DEPOIS de tr_normalize_playback_log (ordem alfabética: "n" < "v"), já com screen_id normalizado;
--       - só preenche colunas que vieram NULAS (o que o Player mandar sempre vence);
--       - EXCEPTION WHEN OTHERS -> RETURN NEW: nunca bloqueia nem atrasa o insert com erro.
--   * índices novos (IF NOT EXISTS) em tabelas pequenas para a busca ser barata + 2 índices parciais em playback_logs
--     para os relatórios por campanha/contrato.
--   * backfill dos últimos 30 dias em lotes diários (só UPDATE das colunas nulas).
--   NÃO altera get_player_playlist_for_screen, fn_player_registrar_exibicoes(_v2), RLS nem colunas.
--
-- CAMINHOS DE VÍNCULO (do mais explícito ao mais amplo; tela + mídia + momento da exibição):
--   1) agendamento: agendamento_telas(tela) + agendamentos.media_id = mídia, vigente no momento, não cancelado
--      -> agendamento_id, contrato_id.
--   2) anúncio do ponto (mesma regra do F-107 da playlist): screens.ponto_id = ponto_anuncios.ponto_id,
--      ponto_anuncios.media_id = mídia, (telas nulo ou contém a tela); prefere ATIVO -> campanha_id, cliente, zona_numero.
--   3) campanha do portal: campanha_telas(ponto da tela) + campanha_midias.storage_path = media.file_path, vigente.
--   4) contrato da campanha (campanhas.contrato_id); senão o contrato ÚNICO do cliente que cobre o ponto e está vigente.
--   5) campanha do contrato só quando o contrato tem UMA campanha vigente (sem chute).
--   6) zona: layout da tela; pelo zona_numero (do Player ou do anúncio) ou, sem número, a ÚNICA zona cuja playlist
--      tem a mídia.
--
-- IMPACTO NO PLAYER: nenhum. Resposta da playlist idêntica; o insert do Player continua aceito igual (a trigger nunca
--   lança erro). Custo: poucas buscas por PK/índice por linha.
--
-- ROLLBACK:
--   DROP TRIGGER IF EXISTS tr_vincular_campanha_playback_log ON public.playback_logs;
--   DROP FUNCTION IF EXISTS public.fn_vincular_exibicao_trg();
--   DROP FUNCTION IF EXISTS public.fn_resolver_vinculo_exibicao(text, text, timestamptz, integer, uuid);
--   DROP INDEX IF EXISTS public.idx_pbl_campanha_started, public.idx_pbl_contrato_started,
--     public.idx_agendamento_telas_screen, public.idx_agendamentos_media, public.idx_ponto_anuncios_ponto_media,
--     public.idx_campanha_telas_ponto, public.idx_campanha_midias_storage_path, public.idx_campanhas_contrato;
--   (as colunas preenchidas pelo backfill podem ficar; se quiser desfazer:
--    UPDATE public.playback_logs SET campanha_id = NULL, contrato_id = NULL ... WHERE started_at >= '<data>' — só se
--    nenhum Player novo tiver mandado esses campos.)
-- =====================================================================================================================

-- ---------------------------------------------------------------------------------------------------------- índices
CREATE INDEX IF NOT EXISTS idx_agendamento_telas_screen     ON public.agendamento_telas (screen_id);
CREATE INDEX IF NOT EXISTS idx_agendamentos_media           ON public.agendamentos (media_id) WHERE media_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ponto_anuncios_ponto_media   ON public.ponto_anuncios (ponto_id, media_id);
CREATE INDEX IF NOT EXISTS idx_campanha_telas_ponto         ON public.campanha_telas (ponto_id);
CREATE INDEX IF NOT EXISTS idx_campanha_midias_storage_path ON public.campanha_midias (storage_path);
CREATE INDEX IF NOT EXISTS idx_campanhas_contrato           ON public.campanhas (contrato_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_pbl_campanha_started ON public.playback_logs (campanha_id, started_at) WHERE campanha_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pbl_contrato_started ON public.playback_logs (contrato_id, started_at) WHERE contrato_id IS NOT NULL;

-- ------------------------------------------------------------------------------------------------- resolvedor (lê)
CREATE OR REPLACE FUNCTION public.fn_resolver_vinculo_exibicao(
    p_screen_id      text,
    p_media_id       text,
    p_quando         timestamptz,
    p_zona_numero    integer DEFAULT NULL,
    p_agendamento_id uuid    DEFAULT NULL
)
RETURNS TABLE (campanha_id uuid, contrato_id uuid, agendamento_id uuid, zona_id uuid, zona_numero integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
#variable_conflict use_variable
DECLARE
    v_uuid_re  constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
    v_tela     uuid;
    v_ponto    uuid;
    v_media    uuid;
    v_quando   timestamptz := coalesce(p_quando, now());
    v_dia      date;
    v_cliente  uuid;
    v_layout   uuid;
    v_n        integer;
    v_tmp      uuid;
BEGIN
    v_dia := (v_quando AT TIME ZONE 'America/Sao_Paulo')::date;
    zona_numero    := p_zona_numero;
    agendamento_id := p_agendamento_id;

    IF p_screen_id ~ v_uuid_re THEN
        SELECT s.id, s.ponto_id INTO v_tela, v_ponto FROM public.screens s WHERE s.id = p_screen_id::uuid;
    END IF;
    IF v_tela IS NULL THEN
        RETURN NEXT; RETURN;  -- tela desconhecida: nada a ligar
    END IF;
    IF p_media_id ~ v_uuid_re THEN
        v_media := p_media_id::uuid;
    END IF;

    -- 1) agendamento (tela + mídia + vigência)
    IF agendamento_id IS NULL AND v_media IS NOT NULL THEN
        SELECT a.id INTO agendamento_id
          FROM public.agendamento_telas t
          JOIN public.agendamentos a ON a.id = t.agendamento_id
         WHERE t.screen_id = v_tela
           AND a.media_id = v_media
           AND a.deleted_at IS NULL
           AND coalesce(upper(a.status), '') NOT IN ('CANCELADO', 'CANCELADA')
           AND (a.inicio IS NULL OR a.inicio <= v_quando)
           AND (a.fim IS NULL OR a.fim >= v_quando)
         ORDER BY a.prioridade DESC NULLS LAST, a.inicio DESC NULLS LAST
         LIMIT 1;
    END IF;
    IF agendamento_id IS NOT NULL THEN
        SELECT a.contrato_id, a.cliente_id INTO contrato_id, v_cliente
          FROM public.agendamentos a WHERE a.id = agendamento_id;
    END IF;

    -- 2) anúncio do ponto parceiro (mesma regra da playlist F-107)
    IF v_ponto IS NOT NULL AND v_media IS NOT NULL THEN
        SELECT pa.campanha_id, coalesce(v_cliente, pa.cliente_id), coalesce(zona_numero, pa.zona_numero)
          INTO campanha_id, v_cliente, zona_numero
          FROM public.ponto_anuncios pa
         WHERE pa.ponto_id = v_ponto
           AND pa.media_id = v_media
           AND (pa.telas IS NULL OR v_tela = ANY (pa.telas))
         ORDER BY (pa.status = 'ATIVO') DESC, (pa.campanha_id IS NOT NULL) DESC,
                  coalesce(pa.ativado_em, pa.created_at) DESC
         LIMIT 1;
    END IF;

    -- 3) campanha do portal: ponto da tela + arquivo da campanha
    IF campanha_id IS NULL AND v_ponto IS NOT NULL AND v_media IS NOT NULL THEN
        SELECT c.id INTO campanha_id
          FROM public.media m
          JOIN public.campanha_midias cm ON cm.storage_path = m.file_path
          JOIN public.campanha_telas ct ON ct.campanha_id = cm.campanha_id AND ct.ponto_id = v_ponto
          JOIN public.campanhas c ON c.id = cm.campanha_id
         WHERE m.id = v_media
           AND c.deleted_at IS NULL
           AND (c.data_inicio IS NULL OR c.data_inicio <= v_dia)
           AND (c.data_fim IS NULL OR c.data_fim >= v_dia)
         ORDER BY c.data_inicio DESC NULLS LAST
         LIMIT 1;
    END IF;

    -- 4) contrato: da campanha; senão o contrato ÚNICO do cliente que cobre o ponto e está vigente
    IF contrato_id IS NULL AND campanha_id IS NOT NULL THEN
        SELECT c.contrato_id, coalesce(v_cliente, c.cliente_id) INTO contrato_id, v_cliente
          FROM public.campanhas c WHERE c.id = campanha_id;
    END IF;
    IF contrato_id IS NULL AND v_cliente IS NOT NULL AND v_ponto IS NOT NULL THEN
        SELECT count(*), min(k.id::text)::uuid INTO v_n, v_tmp
          FROM public.contratos k
         WHERE k.cliente_id = v_cliente
           AND k.deleted_at IS NULL
           AND (k.data_inicio IS NULL OR k.data_inicio <= v_dia)
           AND (k.data_fim IS NULL OR k.data_fim >= v_dia)
           AND (k.ponto_id = v_ponto
                OR EXISTS (SELECT 1 FROM public.contrato_estabelecimentos ce
                            WHERE ce.contrato_id = k.id AND ce.ponto_id = v_ponto AND ce.ativo));
        IF v_n = 1 THEN contrato_id := v_tmp; END IF;
    END IF;

    -- 5) campanha do contrato só quando ele tem UMA campanha vigente
    IF campanha_id IS NULL AND contrato_id IS NOT NULL THEN
        SELECT count(*), min(c.id::text)::uuid INTO v_n, v_tmp
          FROM public.campanhas c
         WHERE c.contrato_id = contrato_id
           AND c.deleted_at IS NULL
           AND (c.data_inicio IS NULL OR c.data_inicio <= v_dia)
           AND (c.data_fim IS NULL OR c.data_fim >= v_dia);
        IF v_n = 1 THEN campanha_id := v_tmp; END IF;
    END IF;

    -- 6) zona do layout da tela
    SELECT l.id INTO v_layout FROM public.screen_layouts l WHERE l.screen_id = v_tela;
    IF v_layout IS NOT NULL THEN
        IF zona_numero IS NOT NULL THEN
            SELECT z.id INTO zona_id FROM public.layout_zones z WHERE z.layout_id = v_layout AND z.numero = zona_numero;
        ELSIF v_media IS NOT NULL THEN
            SELECT count(DISTINCT z.id), min(z.id::text)::uuid INTO v_n, v_tmp
              FROM public.layout_zones z
              JOIN public.playlist_items pi ON pi.playlist_id = z.playlist_id
             WHERE z.layout_id = v_layout AND pi.media_id = v_media;
            IF v_n = 1 THEN
                zona_id := v_tmp;
                SELECT z.numero INTO zona_numero FROM public.layout_zones z WHERE z.id = v_tmp;
            END IF;
        END IF;
    END IF;

    RETURN NEXT;
END;
$function$;

-- ---------------------------------------------------------------------------------------------- trigger (nunca bloqueia)
CREATE OR REPLACE FUNCTION public.fn_vincular_exibicao_trg()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    r record;
BEGIN
    IF NEW.campanha_id IS NOT NULL AND NEW.contrato_id IS NOT NULL AND NEW.zona_id IS NOT NULL THEN
        RETURN NEW;
    END IF;
    BEGIN
        SELECT * INTO r
          FROM public.fn_resolver_vinculo_exibicao(NEW.screen_id, NEW.media_id, NEW.started_at,
                                                   NEW.zona_numero, NEW.agendamento_id);
        -- Player já mandou a campanha: o contrato vem DELA (nunca de outra campanha achada pelo resolvedor)
        IF NEW.campanha_id IS NOT NULL AND NEW.contrato_id IS NULL THEN
            SELECT c.contrato_id INTO NEW.contrato_id FROM public.campanhas c WHERE c.id = NEW.campanha_id;
        END IF;
        IF NEW.campanha_id IS NULL OR NEW.campanha_id = r.campanha_id THEN
            NEW.contrato_id := coalesce(NEW.contrato_id, r.contrato_id);
        END IF;
        NEW.campanha_id    := coalesce(NEW.campanha_id, r.campanha_id);
        NEW.agendamento_id := coalesce(NEW.agendamento_id, r.agendamento_id);
        NEW.zona_id        := coalesce(NEW.zona_id, r.zona_id);
        NEW.zona_numero    := coalesce(NEW.zona_numero, r.zona_numero);
    EXCEPTION WHEN OTHERS THEN
        -- prova de exibição nunca se perde por causa do vínculo
        RAISE WARNING 'fn_vincular_exibicao_trg: % (%)', SQLERRM, SQLSTATE;
    END;
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS tr_vincular_campanha_playback_log ON public.playback_logs;
CREATE TRIGGER tr_vincular_campanha_playback_log
    BEFORE INSERT ON public.playback_logs
    FOR EACH ROW EXECUTE FUNCTION public.fn_vincular_exibicao_trg();

-- só o banco usa (trigger/backfill); ninguém de fora chama
REVOKE ALL ON FUNCTION public.fn_resolver_vinculo_exibicao(text, text, timestamptz, integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_vincular_exibicao_trg() FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------------------- backfill 30 dias, um lote por dia
DO $backfill$
DECLARE
    v_dia   date;
    v_total integer := 0;
    v_lote  integer;
BEGIN
    FOR v_dia IN SELECT generate_series((now() - interval '30 days')::date, now()::date, interval '1 day')::date LOOP
        UPDATE public.playback_logs pl
           SET campanha_id    = coalesce(pl.campanha_id, x.campanha_id),
               contrato_id    = coalesce(pl.contrato_id,
                                         (SELECT c.contrato_id FROM public.campanhas c WHERE c.id = pl.campanha_id),
                                         CASE WHEN pl.campanha_id IS NULL OR pl.campanha_id = x.campanha_id
                                              THEN x.contrato_id END),
               agendamento_id = coalesce(pl.agendamento_id, x.agendamento_id),
               zona_id        = coalesce(pl.zona_id, x.zona_id),
               zona_numero    = coalesce(pl.zona_numero, x.zona_numero)
          FROM (
                SELECT p.id, r.*
                  FROM public.playback_logs p
                  CROSS JOIN LATERAL public.fn_resolver_vinculo_exibicao(p.screen_id, p.media_id, p.started_at,
                                                                         p.zona_numero, p.agendamento_id) r
                 WHERE p.started_at >= v_dia::timestamptz
                   AND p.started_at <  (v_dia + 1)::timestamptz
                   AND (p.campanha_id IS NULL OR p.contrato_id IS NULL OR p.zona_id IS NULL)
               ) x
         WHERE pl.id = x.id
           AND ((pl.campanha_id IS NULL AND x.campanha_id IS NOT NULL)
             OR (pl.contrato_id IS NULL AND x.contrato_id IS NOT NULL)
             OR (pl.agendamento_id IS NULL AND x.agendamento_id IS NOT NULL)
             OR (pl.zona_id IS NULL AND x.zona_id IS NOT NULL));
        GET DIAGNOSTICS v_lote = ROW_COUNT;
        v_total := v_total + v_lote;
    END LOOP;
    RAISE NOTICE 'backfill vinculo exibicao: % linhas ligadas', v_total;
END
$backfill$;
