-- F-532 — Anunciante pode enviar vídeo de até 30 segundos (antes 20). Pedido do dono em 30/12/2026.
-- Muda só o número e o texto em duas funções de gatilho; o resto é a definição que estava no ar.
-- Gestor continua em 30 s, OWNER/ADMIN sem limite e o limite por conta (F-191) continua valendo primeiro.
-- Impacto no Player: nenhum (só confere o envio da mídia; a playlist não muda).
-- ROLLBACK: docs/engineering/evidence/F-532_limite_30s/rollback.sql

CREATE OR REPLACE FUNCTION public.trg_fn_media_limite_gestor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_perfil text; v_owner boolean; v_limite_conta integer;
BEGIN
  IF auth.uid() IS NULL OR coalesce(NEW.duration_ms, 0) <= 0 THEN RETURN NEW; END IF;
  SELECT upper(coalesce(p.nome, '')), coalesce(u.is_owner, false), u.limite_video_segundos
    INTO v_perfil, v_owner, v_limite_conta
    FROM public.usuarios u LEFT JOIN public.perfis p ON p.id = u.perfil_id WHERE u.id = auth.uid();
  IF v_owner THEN RETURN NEW; END IF;
  IF v_limite_conta IS NOT NULL THEN
    IF NEW.duration_ms > v_limite_conta * 1000 + 500 THEN
      RAISE EXCEPTION 'Esta conta pode enviar vídeos de até % segundos.', v_limite_conta USING ERRCODE = '22023';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.duration_ms <= 30500 THEN RETURN NEW; END IF;
  IF v_perfil IN ('ANUNCIANTE', 'CLIENTE') THEN
    RAISE EXCEPTION 'Anunciante pode enviar vídeos de até 30 segundos.' USING ERRCODE = '22023';
  ELSIF v_perfil = 'GESTOR' AND NEW.duration_ms > 30500 THEN
    RAISE EXCEPTION 'Gestor de mídia pode enviar vídeos de até 30 segundos.' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fn_cliente_assets_moderacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.tipo NOT IN ('imagem', 'video') THEN
      NEW.moderacao_status := 'NAO_SE_APLICA';
    ELSIF NEW.tipo = 'video' AND coalesce(NEW.duracao, 0) > 30.5 THEN
      NEW.moderacao_status := 'RECUSADA';
      NEW.moderacao_motivo := 'Vídeo com mais de 30 segundos.';
      NEW.moderacao_por := 'SISTEMA';
      NEW.moderacao_em := now();
    ELSE
      NEW.moderacao_status := 'PENDENTE';  -- quem envia nunca escolhe o resultado
      NEW.moderacao_motivo := NULL; NEW.moderacao_por := NULL; NEW.moderacao_em := NULL;
    END IF;
    NEW.moderacao_detalhes := NULL;
    RETURN NEW;
  END IF;
  -- UPDATE: resultado da análise só pelo analisador (service_role, sem auth.uid) ou OWNER/ADMIN
  IF (NEW.moderacao_status IS DISTINCT FROM OLD.moderacao_status OR NEW.moderacao_motivo IS DISTINCT FROM OLD.moderacao_motivo
      OR NEW.moderacao_por IS DISTINCT FROM OLD.moderacao_por OR NEW.object_url IS DISTINCT FROM OLD.object_url
      OR NEW.duracao IS DISTINCT FROM OLD.duracao OR NEW.tipo IS DISTINCT FROM OLD.tipo
      OR NEW.moderacao_detalhes IS DISTINCT FROM OLD.moderacao_detalhes)
     AND auth.uid() IS NOT NULL AND NOT public.fn_eh_owner_ou_admin() THEN
    RAISE EXCEPTION 'A análise da mídia só é feita pelo sistema.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;
