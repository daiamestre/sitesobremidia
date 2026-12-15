-- =====================================================================================
-- F-386 — Revisão de campanha do anunciante (portal) — 2026-12-03
-- MOTIVO (provado em transação desfeita):
--   1) O anunciante fazia UPDATE campanhas SET status='APPROVED' na própria campanha e o banco
--      aceitava: pulava a revisão e, com contrato em dia, a campanha ia ao ar.
--   2) O anunciante podia inserir mídia/tela em campanha já APPROVED/ACTIVE (ia ao ar sem revisão).
--   3) Não havia como o operador aprovar/recusar (nenhuma campanha jamais saiu de DRAFT/REVIEW).
--   4) O link do e-mail de revisão apontava para plataforma.sobremidias.com.br (domínio inexistente).
--   5) submit_campanha_to_review lia clientes.nome_fantasia (coluna inexistente): o envio para revisão SEMPRE falhava. Nome agora vem de empresas.
-- ADITIVO:
--   - 3 colunas novas nulas em campanhas (motivo_revisao, revisado_em, revisado_por).
--   - 3 gatilhos novos que SÓ agem quando fn_perfil_cliente_externo() (anunciante/cliente/parceiro)
--     e em comando direto (pg_trigger_depth()=1): equipe interna, webhooks e gatilhos de quitação
--     continuam iguais.
--   - RPC nova revisar_campanha (só equipe interna do mesmo tenant).
--   - submit_campanha_to_review: só troca o domínio do link, a rota da notificação e permite
--     novo aviso quando a campanha é reenviada depois de recusada (aviso anterior resolvido).
-- IMPACTO NO PLAYER: nenhum (não toca get_player_playlist_for_screen nem playlists).
-- ROLLBACK:
--   DROP TRIGGER IF EXISTS trg_campanha_guarda_externo ON public.campanhas;
--   DROP TRIGGER IF EXISTS trg_campanha_midias_guarda_externo ON public.campanha_midias;
--   DROP TRIGGER IF EXISTS trg_campanha_telas_guarda_externo ON public.campanha_telas;
--   DROP FUNCTION IF EXISTS public.fn_campanha_guarda_externo();
--   DROP FUNCTION IF EXISTS public.fn_campanha_filho_guarda_externo();
--   DROP FUNCTION IF EXISTS public.revisar_campanha(uuid, boolean, text);
--   reaplicar docs/engineering/evidence/F-386_revisao_campanha/submit_campanha_to_review_ANTES.txt
--   (as colunas novas podem ficar; são nulas e ninguém antigo as lê)
-- =====================================================================================

ALTER TABLE public.campanhas
  ADD COLUMN IF NOT EXISTS motivo_revisao text,
  ADD COLUMN IF NOT EXISTS revisado_em timestamptz,
  ADD COLUMN IF NOT EXISTS revisado_por uuid;

-- a) Anunciante não aprova nem ativa a própria campanha
CREATE OR REPLACE FUNCTION public.fn_campanha_guarda_externo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $f$
BEGIN
  IF pg_trigger_depth() > 1 OR NOT public.fn_perfil_cliente_externo() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'DRAFT';
    NEW.motivo_revisao := NULL; NEW.revisado_em := NULL; NEW.revisado_por := NULL;
    RETURN NEW;
  END IF;
  IF NEW.motivo_revisao IS DISTINCT FROM OLD.motivo_revisao
     OR NEW.revisado_em IS DISTINCT FROM OLD.revisado_em
     OR NEW.revisado_por IS DISTINCT FROM OLD.revisado_por THEN
    RAISE EXCEPTION 'Somente a equipe Sobre Mídia registra a revisão da campanha.' USING ERRCODE = '42501';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT (
         (OLD.status = 'DRAFT'  AND NEW.status = 'REVIEW')
      OR (OLD.status = 'REVIEW' AND NEW.status = 'DRAFT')
      OR (OLD.status IN ('APPROVED','ACTIVE') AND NEW.status = 'PAUSED')
      OR (OLD.status = 'PAUSED' AND NEW.status = 'ACTIVE' AND OLD.revisado_em IS NOT NULL)
      OR (NEW.status = 'FINISHED')
    ) THEN
      RAISE EXCEPTION 'A campanha precisa ser aprovada pela equipe Sobre Mídia (status % -> % não permitido).', OLD.status, NEW.status
        USING ERRCODE = '42501';
    END IF;
  END IF;
  IF OLD.status IN ('REVIEW','APPROVED','ACTIVE','PAUSED') AND (
       NEW.data_inicio IS DISTINCT FROM OLD.data_inicio OR NEW.data_fim IS DISTINCT FROM OLD.data_fim
    OR NEW.contrato_id IS DISTINCT FROM OLD.contrato_id OR NEW.cliente_id IS DISTINCT FROM OLD.cliente_id
    OR NEW.duracao_segundos IS DISTINCT FROM OLD.duracao_segundos) THEN
    RAISE EXCEPTION 'Campanha em revisão ou aprovada não pode mudar datas, duração ou contrato. Peça à equipe Sobre Mídia.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $f$;

DROP TRIGGER IF EXISTS trg_campanha_guarda_externo ON public.campanhas;
CREATE TRIGGER trg_campanha_guarda_externo BEFORE INSERT OR UPDATE ON public.campanhas
  FOR EACH ROW EXECUTE FUNCTION public.fn_campanha_guarda_externo();

-- b) Mídia/tela nova só em rascunho
CREATE OR REPLACE FUNCTION public.fn_campanha_filho_guarda_externo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $f$
DECLARE v_status text;
BEGIN
  IF pg_trigger_depth() > 1 OR NOT public.fn_perfil_cliente_externo() THEN
    RETURN NEW;
  END IF;
  SELECT status INTO v_status FROM public.campanhas WHERE id = NEW.campanha_id;
  IF v_status IS DISTINCT FROM 'DRAFT' THEN
    RAISE EXCEPTION 'Só dá para trocar mídias e telas com a campanha em rascunho.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $f$;

DROP TRIGGER IF EXISTS trg_campanha_midias_guarda_externo ON public.campanha_midias;
CREATE TRIGGER trg_campanha_midias_guarda_externo BEFORE INSERT ON public.campanha_midias
  FOR EACH ROW EXECUTE FUNCTION public.fn_campanha_filho_guarda_externo();
DROP TRIGGER IF EXISTS trg_campanha_telas_guarda_externo ON public.campanha_telas;
CREATE TRIGGER trg_campanha_telas_guarda_externo BEFORE INSERT ON public.campanha_telas
  FOR EACH ROW EXECUTE FUNCTION public.fn_campanha_filho_guarda_externo();

-- c) Operador aprova ou recusa
CREATE OR REPLACE FUNCTION public.revisar_campanha(p_campanha_id uuid, p_aprovar boolean, p_motivo text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $f$
DECLARE c public.campanhas%ROWTYPE; v_motivo text := nullif(btrim(coalesce(p_motivo,'')), '');
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_internal_role() OR public.fn_perfil_cliente_externo() THEN
    RAISE EXCEPTION 'Sem permissão para revisar campanhas.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO c FROM public.campanhas WHERE id = p_campanha_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Campanha não encontrada.'; END IF;
  IF c.empresa_operadora_id IS DISTINCT FROM public.get_user_empresa_operadora_id(auth.uid())
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Campanha de outra empresa.' USING ERRCODE = '42501';
  END IF;
  IF c.status <> 'REVIEW' THEN
    RAISE EXCEPTION 'Só campanhas em revisão podem ser aprovadas ou recusadas (status atual: %).', c.status;
  END IF;
  IF NOT p_aprovar AND v_motivo IS NULL THEN
    RAISE EXCEPTION 'Informe o motivo da recusa para o anunciante.';
  END IF;

  UPDATE public.campanhas
     SET status = CASE WHEN p_aprovar THEN 'APPROVED' ELSE 'DRAFT' END,
         motivo_revisao = v_motivo,
         revisado_em = now(), revisado_por = auth.uid(), updated_at = now(), updated_by = auth.uid()
   WHERE id = p_campanha_id;

  UPDATE public.notificacoes_central
     SET resolvida_em = now(), status_notificacao = 'RESOLVIDA'
   WHERE tipo_evento = 'CAMPANHA_ENVIADA_REVISAO' AND entidade_relacionada_id = p_campanha_id AND resolvida_em IS NULL;

  INSERT INTO public.notificacoes_central
    (empresa_operadora_id, usuario_id, tipo_evento, canal, titulo, mensagem,
     prioridade, severidade, rota_destino, entidade_relacionada_tipo, entidade_relacionada_id)
  SELECT c.empresa_operadora_id, u.id,
         CASE WHEN p_aprovar THEN 'CAMPANHA_APROVADA' ELSE 'CAMPANHA_RECUSADA' END,
         'IN_APP',
         CASE WHEN p_aprovar THEN 'Campanha aprovada' ELSE 'Campanha precisa de ajuste' END,
         CASE WHEN p_aprovar
              THEN 'Sua campanha "' || c.titulo || '" foi aprovada e entra no ar nas datas escolhidas (com o contrato em dia).'
              ELSE 'Sua campanha "' || c.titulo || '" voltou para rascunho. Motivo: ' || v_motivo END,
         CASE WHEN p_aprovar THEN 'SUCESSO' ELSE 'ATENCAO' END,
         CASE WHEN p_aprovar THEN 'INFO' ELSE 'AVISO' END,
         '/portal/campanhas', 'campanha', p_campanha_id
    FROM public.usuarios u
   WHERE u.cliente_id = c.cliente_id AND coalesce(u.ativo, true);

  RETURN jsonb_build_object('ok', true, 'status', CASE WHEN p_aprovar THEN 'APPROVED' ELSE 'DRAFT' END);
END $f$;

REVOKE ALL ON FUNCTION public.revisar_campanha(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revisar_campanha(uuid, boolean, text) TO authenticated;

-- d) submit_campanha_to_review: definição viva com 4 trocas (domínio, rota, reaviso, nome do cliente via empresas)
CREATE OR REPLACE FUNCTION public.submit_campanha_to_review(p_campanha_id uuid, p_tenant_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_campanha RECORD;
    v_cliente_nome TEXT;
BEGIN
    SELECT status, titulo, empresa_operadora_id, cliente_id
      INTO v_campanha
    FROM public.campanhas
    WHERE id = p_campanha_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Campanha não encontrada.';
    END IF;

    -- Tenant informado deve bater com o registro (anti-manipulação)
    IF p_tenant_id IS NOT NULL AND p_tenant_id <> v_campanha.empresa_operadora_id THEN
        RAISE EXCEPTION 'Tenant divergente da campanha.' USING ERRCODE = '42501';
    END IF;

    -- Autorização: papel interno OU dono da campanha (cliente vinculado)
    IF NOT public.is_internal_role()
       AND (public.get_user_cliente_id() IS NULL OR public.get_user_cliente_id() <> v_campanha.cliente_id) THEN
        RAISE EXCEPTION 'Sem permissão para submeter esta campanha.' USING ERRCODE = '42501';
    END IF;

    IF v_campanha.status != 'DRAFT' THEN
        RAISE EXCEPTION 'Apenas campanhas em DRAFT podem ser submetidas para revisão.';
    END IF;

    SELECT COALESCE(e.nome_fantasia, e.razao_social) INTO v_cliente_nome
    FROM public.empresas e
    WHERE e.cliente_id = v_campanha.cliente_id ORDER BY e.created_at NULLS LAST LIMIT 1;

    UPDATE public.campanhas
    SET status = 'REVIEW',
        updated_at = NOW()
    WHERE id = p_campanha_id;

    -- Notificação operacional na Central (missão §40) — Owner/Admin/Gestor
    INSERT INTO public.notificacoes_central
        (empresa_operadora_id, usuario_id, tipo_evento, canal, titulo, mensagem,
         prioridade, severidade, rota_destino, entidade_relacionada_tipo, entidade_relacionada_id)
    SELECT v_campanha.empresa_operadora_id,
           u.id,
           'CAMPANHA_ENVIADA_REVISAO',
           'IN_APP',
           'Campanha aguardando revisão',
           'A campanha "' || v_campanha.titulo || '" (' || COALESCE(v_cliente_nome,'cliente') ||
           ') foi enviada para revisão.',
           'IMPORTANTE', 'INFO',
           '/workspace/campanhas/revisao/' || p_campanha_id,
           'campanha', p_campanha_id
    FROM public.usuarios u
    JOIN public.perfis pf ON pf.id = u.perfil_id
    WHERE u.empresa_operadora_id = v_campanha.empresa_operadora_id
      AND u.ativo
      AND pf.nome IN ('OWNER','ADMIN','GESTOR')
      AND NOT EXISTS (
            SELECT 1 FROM public.notificacoes_central nc
            WHERE nc.tipo_evento = 'CAMPANHA_ENVIADA_REVISAO'
              AND nc.entidade_relacionada_id = p_campanha_id
              AND nc.usuario_id = u.id
              AND nc.resolvida_em IS NULL
      );

    -- Communication Core — assinatura CORRETA (uuid,text,jsonb[,idem]) + idempotência.
    -- A versão anterior passava canal 'EMAIL' como payload e FALHAVA EM RUNTIME.
    PERFORM public.enfileirar_job(
        v_campanha.empresa_operadora_id,
        'campanha_enviada_revisao',
        jsonb_build_object(
            'campanha_id', p_campanha_id,
            'titulo', v_campanha.titulo,
            'anunciante', v_cliente_nome,
            'action_url', 'https://sitesobremidia.vercel.app/workspace/campanhas/revisao/' || p_campanha_id
        ),
        'campanha_review_' || p_campanha_id::text
    );

    RETURN TRUE;
END;
$function$;
