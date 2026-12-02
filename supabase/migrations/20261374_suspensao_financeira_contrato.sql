-- F-383: SUSPENSO_FINANCEIRO de verdade (decisão do dono: "se não pagou a tela fica inativa; quando pagar volta").
-- Antes: a trigger tentava gravar SUSPENSO_FINANCEIRO, mas o CHECK recusava (23514) e a suspensão nunca acontecia.
-- Agora: fatura com 4+ dias de atraso (mesma régua das telas, fn_cliente_inadimplente_desde) suspende o contrato,
-- o que tira do ar as telas do ponto (get_player_playlist_for_screen já filtra) e os anúncios do cliente.
-- Pagou (sem outra fatura atrasada) -> volta a CAMPANHA_ATIVA e tudo volta a tocar. Verificação também de hora em hora.

ALTER TABLE public.contratos DROP CONSTRAINT IF EXISTS contratos_status_workflow_check;
ALTER TABLE public.contratos ADD CONSTRAINT contratos_status_workflow_check CHECK (
  (status_workflow)::text = ANY (ARRAY[
    'PROSPECT', 'PROPOSTA_GERADA', 'AGUARDANDO_ASSINATURA', 'AGUARDANDO_PAGAMENTO', 'PAGAMENTO_CONFIRMADO',
    'EM_PRODUCAO', 'AGUARDANDO_APROVACAO', 'CAMPANHA_APROVADA', 'CAMPANHA_ATIVA', 'CAMPANHA_FINALIZADA',
    'CANCELADO', 'SUSPENSO_FINANCEIRO'
  ]::text[])
);

CREATE OR REPLACE FUNCTION public.fn_contrato_em_atraso(p_contrato uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.contas_receber cr
     WHERE cr.contrato_id = p_contrato
       AND upper(coalesce(cr.status, '')) NOT IN ('PAGA', 'PAGO', 'CONCILIADA', 'CANCELADA', 'CANCELADO')
       AND coalesce(cr.saldo, cr.valor - coalesce(cr.valor_pago, 0)) > 0
       AND cr.data_vencimento + 4 <= (now() AT TIME ZONE 'America/Sao_Paulo')::date);
$$;

CREATE OR REPLACE FUNCTION public.fn_reavaliar_suspensao_contrato(p_contrato uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_st     text;
  v_cli    uuid;
  v_tenant uuid;
  v_novo   text;
  r        record;
BEGIN
  IF p_contrato IS NULL THEN RETURN NULL; END IF;
  SELECT status_workflow, cliente_id, empresa_operadora_id INTO v_st, v_cli, v_tenant
    FROM public.contratos WHERE id = p_contrato;
  IF NOT FOUND THEN RETURN NULL; END IF;

  IF v_st IN ('CAMPANHA_ATIVA', 'EM_PRODUCAO') AND public.fn_contrato_em_atraso(p_contrato) THEN
    v_novo := 'SUSPENSO_FINANCEIRO';
  ELSIF v_st = 'SUSPENSO_FINANCEIRO' AND NOT public.fn_contrato_em_atraso(p_contrato) THEN
    v_novo := 'CAMPANHA_ATIVA';
  ELSE
    RETURN v_st;
  END IF;

  UPDATE public.contratos SET status_workflow = v_novo, updated_at = now() WHERE id = p_contrato;

  INSERT INTO public.financeiro_auditoria (empresa_operadora_id, evento, usuario_id, detalhes)
  VALUES (v_tenant,
          CASE WHEN v_novo = 'SUSPENSO_FINANCEIRO' THEN 'CONTRATO_SUSPENSO_FINANCEIRO' ELSE 'CONTRATO_REATIVADO_PAGAMENTO' END,
          NULL, jsonb_build_object('contrato_id', p_contrato, 'de', v_st, 'para', v_novo));

  -- Anúncios do cliente seguem o contrato (fn_contrato_em_dia decide ATIVO x AGUARDANDO_PAGAMENTO) e as telas dele também.
  IF v_cli IS NOT NULL THEN
    FOR r IN SELECT id FROM public.campanhas
              WHERE cliente_id = v_cli AND status IN ('APPROVED', 'ACTIVE') AND deleted_at IS NULL LOOP
      PERFORM public.fn_campanha_sincronizar_anuncios(r.id);
    END LOOP;
    PERFORM public.fn_reavaliar_bloqueio_cliente(v_cli);
  END IF;
  RETURN v_novo;
END;
$$;

CREATE OR REPLACE FUNCTION public.fn_aplicar_suspensao_contratos()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE r record; v text; v_s int := 0; v_r int := 0;
BEGIN
  FOR r IN SELECT id, status_workflow FROM public.contratos
            WHERE status_workflow IN ('CAMPANHA_ATIVA', 'EM_PRODUCAO', 'SUSPENSO_FINANCEIRO') LOOP
    v := public.fn_reavaliar_suspensao_contrato(r.id);
    IF v = 'SUSPENSO_FINANCEIRO' AND r.status_workflow <> 'SUSPENSO_FINANCEIRO' THEN v_s := v_s + 1; END IF;
    IF v = 'CAMPANHA_ATIVA' AND r.status_workflow = 'SUSPENSO_FINANCEIRO' THEN v_r := v_r + 1; END IF;
  END LOOP;
  RETURN jsonb_build_object('suspensos', v_s, 'reativados', v_r);
END;
$$;

-- Trigger: o contrato agora passa pela mesma regra (antes reativava mesmo com outra fatura atrasada e suspendia com 5 dias).
CREATE OR REPLACE FUNCTION public.trg_fn_regras_financeiras_operacionais()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  -- Regra 1: pagamento confirmado promove o anunciante para ACTIVE
  IF NEW.status IN ('PAGO', 'PAGA', 'CONCILIADA') AND OLD.status NOT IN ('PAGO', 'PAGA', 'CONCILIADA') THEN
    IF NEW.cliente_id IS NOT NULL THEN
      UPDATE public.clientes
      SET status = 'ACTIVE',
          bloqueio_financeiro = FALSE,
          bloqueio_motivo = NULL,
          bloqueado_em = NULL,
          updated_at = NOW()
      WHERE id = NEW.cliente_id
        AND empresa_operadora_id = NEW.empresa_operadora_id
        AND deleted_at IS NULL
        AND status <> 'ACTIVE';
    ELSIF NEW.contrato_id IS NOT NULL THEN
      UPDATE public.clientes c
      SET status = 'ACTIVE',
          bloqueio_financeiro = FALSE,
          bloqueio_motivo = NULL,
          bloqueado_em = NULL,
          updated_at = NOW()
      FROM public.contratos ct
      WHERE ct.id = NEW.contrato_id
        AND c.id = ct.cliente_id
        AND c.empresa_operadora_id = NEW.empresa_operadora_id
        AND c.deleted_at IS NULL
        AND c.status <> 'ACTIVE';
    END IF;
  END IF;

  -- Regra 2: suspende (4+ dias de atraso) ou reativa (sem atraso) o contrato
  IF NEW.contrato_id IS NOT NULL THEN
    PERFORM public.fn_reavaliar_suspensao_contrato(NEW.contrato_id);
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_contrato_em_atraso(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_reavaliar_suspensao_contrato(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_aplicar_suspensao_contratos() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  PERFORM cron.unschedule('suspensao-financeira-contratos')
    WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'suspensao-financeira-contratos');
  PERFORM cron.schedule('suspensao-financeira-contratos', '12 * * * *', 'SELECT public.fn_aplicar_suspensao_contratos();');
END $$;

-- Aplica já nos contratos com fatura atrasada
SELECT public.fn_aplicar_suspensao_contratos();
