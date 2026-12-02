-- Onda 2 / item 7: a 1ª quitação passa o contrato a CAMPANHA_ATIVA e as campanhas aprovadas dele a ACTIVE.
--
-- Antes: pagar uma conta (contas_receber → PAGA/PAGO/CONCILIADA) só reativava contrato SUSPENSO_FINANCEIRO
-- (trg_fn_regras_financeiras_operacionais) e o cliente; o contrato ficava parado em AGUARDANDO_PAGAMENTO e a campanha
-- aprovada não ia ao ar.
-- Agora (trigger novo, separado do antigo, que NÃO é alterado):
--   * conta com contrato que passa a PAGA/PAGO/CONCILIADA (UPDATE de outro status ou INSERT já paga):
--       contrato em AGUARDANDO_PAGAMENTO, PAGAMENTO_CONFIRMADO, EM_PRODUCAO, AGUARDANDO_APROVACAO ou CAMPANHA_APROVADA
--         → CAMPANHA_ATIVA (contrato em AGUARDANDO_ASSINATURA, PROSPECT, PROPOSTA_GERADA, FINALIZADA ou CANCELADO não muda);
--       campanhas APPROVED (não apagadas) desse contrato → ACTIVE;
--       e todas as campanhas APPROVED/ACTIVE do cliente são ressincronizadas (20261370): o que estava
--       AGUARDANDO_PAGAMENTO em ponto_anuncios vira ATIVO na hora, sem esperar o cron.
-- Depende de 20261370 (fn_campanha_sincronizar_anuncios).
--
-- ROLLBACK:
--   DROP TRIGGER IF EXISTS trg_quitacao_ativa_campanha ON public.contas_receber;
--   DROP FUNCTION IF EXISTS public.trg_fn_quitacao_ativa_campanha();

CREATE OR REPLACE FUNCTION public.trg_fn_quitacao_ativa_campanha()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_cliente uuid;
  r record;
BEGIN
  IF NEW.contrato_id IS NULL OR NEW.status NOT IN ('PAGA', 'PAGO', 'CONCILIADA') THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status IN ('PAGA', 'PAGO', 'CONCILIADA') THEN RETURN NULL; END IF;

  UPDATE public.contratos
     SET status_workflow = 'CAMPANHA_ATIVA', updated_at = now()
   WHERE id = NEW.contrato_id
     AND status_workflow IN ('AGUARDANDO_PAGAMENTO', 'PAGAMENTO_CONFIRMADO', 'EM_PRODUCAO', 'AGUARDANDO_APROVACAO', 'CAMPANHA_APROVADA');

  -- APPROVED → ACTIVE dispara trg_campanhas_sync_anuncios (20261370).
  UPDATE public.campanhas
     SET status = 'ACTIVE'
   WHERE contrato_id = NEW.contrato_id AND status = 'APPROVED' AND deleted_at IS NULL;

  v_cliente := coalesce(NEW.cliente_id, (SELECT cliente_id FROM public.contratos WHERE id = NEW.contrato_id));
  FOR r IN SELECT id FROM public.campanhas
            WHERE cliente_id = v_cliente AND status IN ('APPROVED', 'ACTIVE') AND deleted_at IS NULL LOOP
    PERFORM public.fn_campanha_sincronizar_anuncios(r.id);
  END LOOP;
  RETURN NULL;
END;
$fn$;
REVOKE ALL ON FUNCTION public.trg_fn_quitacao_ativa_campanha() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_quitacao_ativa_campanha ON public.contas_receber;
CREATE TRIGGER trg_quitacao_ativa_campanha
  AFTER INSERT OR UPDATE OF status ON public.contas_receber
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_quitacao_ativa_campanha();
