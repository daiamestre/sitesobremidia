-- F-383 — PIX sem duplicidade (Banco Inter)
--
-- O que muda:
--   1) fn_registrar_pagamento_inter ganha p_txid (opcional, chamadas antigas seguem funcionando):
--      • PIX pago pelo QR do próprio boleto (BolePix) vira a MESMA transação do boleto
--        ('BOLETO-<codigo>'): os dois avisos do Inter (PIX e boleto) caem num registro só.
--      • JA_REGISTRADO também quando o e2e já foi gravado (aviso repetido por outro caminho).
--      • Cobrança já quitada que recebe OUTRO pagamento de verdade (PIX + boleto, QR antigo, etc.)
--        deixava de existir em silêncio (JA_QUITADA). Agora fica rastro: auditoria
--        PAGAMENTO_EM_DUPLICIDADE + nota "devolver ao cliente" e status DUPLICIDADE.
--      • Retorna 'quitada' (true/false) para quem chamou.
--   2) Gatilho trg_s_arquiva_txid_pix: se um txid PIX (da cobrança ou do boleto) for trocado por
--      outro, o antigo vai para contas_receber_emissoes_antigas — um QR antigo pago nunca fica órfão.
--
-- Desfazer (rollback):
--   DROP TRIGGER IF EXISTS trg_s_arquiva_txid_pix ON public.contas_receber;
--   DROP FUNCTION IF EXISTS public.fn_cr_arquiva_txid_pix();
--   DROP FUNCTION IF EXISTS public.fn_registrar_pagamento_inter(uuid,numeric,timestamptz,text,text,text,text);
--   e recriar a versão de 20261290_pagamento_em_cobranca_cancelada.sql (6 parâmetros).

BEGIN;

-- 2) Arquiva txid PIX sobrescrito -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_cr_arquiva_txid_pix()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF OLD.inter_pix_txid IS NOT NULL AND NEW.inter_pix_txid IS NOT NULL
     AND NEW.inter_pix_txid IS DISTINCT FROM OLD.inter_pix_txid THEN
    INSERT INTO public.contas_receber_emissoes_antigas (conta_receber_id, tipo, identificador, valor, data_vencimento)
    VALUES (OLD.id, 'PIX', OLD.inter_pix_txid, OLD.valor, OLD.data_vencimento);
  END IF;
  -- txid PIX do boleto (BolePix): guardado como PIX para o aviso de pagamento achar a cobrança
  IF OLD.inter_txid IS NOT NULL AND NEW.inter_txid IS DISTINCT FROM OLD.inter_txid THEN
    INSERT INTO public.contas_receber_emissoes_antigas (conta_receber_id, tipo, identificador, valor, data_vencimento)
    VALUES (OLD.id, 'PIX', OLD.inter_txid, OLD.valor, OLD.data_vencimento);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.fn_cr_arquiva_txid_pix() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_s_arquiva_txid_pix ON public.contas_receber;
CREATE TRIGGER trg_s_arquiva_txid_pix
  BEFORE UPDATE OF inter_pix_txid, inter_txid ON public.contas_receber
  FOR EACH ROW EXECUTE FUNCTION public.fn_cr_arquiva_txid_pix();

-- 1) Baixa do Inter sem duplicar e sem sumir com pagamento -------------------------------------
DROP FUNCTION IF EXISTS public.fn_registrar_pagamento_inter(uuid, numeric, timestamptz, text, text, text);

CREATE OR REPLACE FUNCTION public.fn_registrar_pagamento_inter(
  p_conta uuid, p_valor_recebido numeric, p_data timestamptz, p_transacao text, p_meio text,
  p_e2e text DEFAULT NULL, p_txid text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  c public.contas_receber%ROWTYPE;
  v_saldo numeric(14,2);
  v_aplicado numeric(14,2);
  v_excedente numeric(14,2);
  v_pag uuid;
  v_nota text;
  v_tx text := p_transacao;
  v_meio text := upper(coalesce(p_meio, ''));
  v_boleto_pix boolean := false;
BEGIN
  IF p_conta IS NULL OR p_transacao IS NULL OR coalesce(p_valor_recebido, 0) <= 0 THEN
    RETURN jsonb_build_object('status', 'INVALIDO');
  END IF;
  SELECT * INTO c FROM public.contas_receber WHERE id = p_conta FOR UPDATE;
  IF c.id IS NULL THEN RETURN jsonb_build_object('status', 'NAO_ENCONTRADA'); END IF;

  -- PIX pago pelo QR do próprio boleto: é o pagamento do boleto (o Inter avisa pelos dois lados)
  IF v_meio = 'PIX' AND p_txid IS NOT NULL AND p_txid = c.inter_txid AND c.inter_codigo_solicitacao IS NOT NULL THEN
    v_boleto_pix := true;
    v_tx := 'BOLETO-' || c.inter_codigo_solicitacao;
    v_meio := 'BOLETO';
  END IF;

  IF upper(coalesce(c.status, '')) IN ('CANCELADA', 'CANCELADO') THEN
    -- F-124: deixa rastro do dinheiro recebido (só na primeira vez que esta transação aparece)
    IF NOT EXISTS (SELECT 1 FROM public.financeiro_auditoria a
                    WHERE a.evento = 'PAGAMENTO_EM_COBRANCA_CANCELADA'
                      AND a.detalhes->>'transacao' IN (v_tx, p_transacao, coalesce(p_e2e, v_tx))) THEN
      INSERT INTO public.financeiro_auditoria (empresa_operadora_id, evento, usuario_id, detalhes)
      VALUES (c.empresa_operadora_id, 'PAGAMENTO_EM_COBRANCA_CANCELADA', NULL,
              jsonb_build_object('conta_receber_id', c.id, 'codigo', c.codigo_operacional, 'cliente_id', c.cliente_id,
                                 'valor_recebido', p_valor_recebido, 'meio', v_meio, 'transacao', v_tx,
                                 'e2e', p_e2e, 'data', coalesce(p_data, now())));
      v_nota := 'ATENÇÃO: pagamento recebido pelo Banco Inter (' || v_meio || ') DEPOIS do cancelamento: R$ '
                || to_char(p_valor_recebido, 'FM999G999G990D00') || ' em '
                || to_char(coalesce(p_data, now()) AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI')
                || '. Devolver o valor ao cliente ou reabrir a cobrança.';
      UPDATE public.contas_receber
         SET notes = CASE WHEN coalesce(notes, '') = '' THEN v_nota ELSE notes || E'\n' || v_nota END
       WHERE id = c.id;
    END IF;
    RETURN jsonb_build_object('status', 'CANCELADA');
  END IF;

  -- mesmo pagamento já gravado (pela transação, pelo e2e ou pela forma original do aviso)
  IF EXISTS (SELECT 1 FROM public.pagamentos
              WHERE transacao_id_externo IN (v_tx, p_transacao)
                 OR (p_e2e IS NOT NULL AND transacao_id_externo = p_e2e)) THEN
    RETURN jsonb_build_object('status', 'JA_REGISTRADO', 'quitada', coalesce(c.saldo, 0) <= 0);
  END IF;

  v_saldo := greatest(coalesce(c.saldo, c.valor - coalesce(c.valor_pago, 0)), 0);

  IF v_saldo <= 0 AND EXISTS (SELECT 1 FROM public.pagamentos WHERE conta_receber_id = c.id) THEN
    -- Aviso do boleto depois de um PIX que só pode ter vindo do QR do próprio boleto
    -- (cobrança sem PIX avulso, nem atual nem aposentado): é o mesmo pagamento.
    IF v_meio = 'BOLETO' AND NOT v_boleto_pix
       AND c.inter_pix_txid IS NULL
       AND NOT EXISTS (SELECT 1 FROM public.contas_receber_emissoes_antigas e
                        WHERE e.conta_receber_id = c.id AND e.tipo = 'PIX' AND e.identificador IS DISTINCT FROM c.inter_txid)
       AND EXISTS (SELECT 1 FROM public.pagamentos pg
                    WHERE pg.conta_receber_id = c.id AND upper(pg.meio_pagamento) = 'PIX'
                      AND pg.valor_pago = least(p_valor_recebido, pg.valor_pago)
                      AND pg.data_liquidacao > coalesce(p_data, now()) - interval '5 days') THEN
      RETURN jsonb_build_object('status', 'JA_QUITADA', 'quitada', true);
    END IF;

    -- Pagamento de verdade em cobrança já paga: registra para devolver (uma vez por transação)
    IF NOT EXISTS (SELECT 1 FROM public.financeiro_auditoria a
                    WHERE a.evento = 'PAGAMENTO_EM_DUPLICIDADE' AND a.detalhes->>'transacao' = v_tx) THEN
      INSERT INTO public.financeiro_auditoria (empresa_operadora_id, evento, usuario_id, detalhes)
      VALUES (c.empresa_operadora_id, 'PAGAMENTO_EM_DUPLICIDADE', NULL,
              jsonb_build_object('conta_receber_id', c.id, 'codigo', c.codigo_operacional, 'cliente_id', c.cliente_id,
                                 'valor_recebido', p_valor_recebido, 'meio', v_meio, 'transacao', v_tx,
                                 'e2e', p_e2e, 'txid', p_txid, 'data', coalesce(p_data, now())));
      v_nota := 'ATENÇÃO: pagamento em DUPLICIDADE pelo Banco Inter (' || v_meio || '): R$ '
                || to_char(p_valor_recebido, 'FM999G999G990D00') || ' em '
                || to_char(coalesce(p_data, now()) AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI')
                || ' — a cobrança já estava paga. Conferir no extrato do Inter e devolver ao cliente.';
      UPDATE public.contas_receber
         SET notes = CASE WHEN coalesce(notes, '') = '' THEN v_nota ELSE notes || E'\n' || v_nota END
       WHERE id = c.id;
    END IF;
    RETURN jsonb_build_object('status', 'DUPLICIDADE', 'quitada', true);
  END IF;

  v_aplicado := least(p_valor_recebido, v_saldo);
  v_excedente := p_valor_recebido - v_aplicado;

  IF v_aplicado > 0 THEN
    INSERT INTO public.pagamentos (empresa_operadora_id, conta_receber_id, contrato_id, meio_pagamento, valor_pago, data_liquidacao, transacao_id_externo)
    VALUES (c.empresa_operadora_id, c.id, c.contrato_id, v_meio, v_aplicado, coalesce(p_data, now()), v_tx)
    RETURNING id INTO v_pag;
  END IF;

  v_nota := 'Recebido pelo Banco Inter (' || v_meio || CASE WHEN v_boleto_pix THEN ' via PIX do boleto' ELSE '' END
            || '): R$ ' || to_char(p_valor_recebido, 'FM999G999G990D00')
            || ' em ' || to_char(coalesce(p_data, now()) AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI');
  IF v_excedente > 0 THEN
    v_nota := v_nota || ' — excedente de R$ ' || to_char(v_excedente, 'FM999G999G990D00') || ' sobre o saldo (devolver ao cliente)';
  END IF;

  UPDATE public.contas_receber
     SET notes = CASE WHEN coalesce(notes, '') = '' THEN v_nota ELSE notes || E'\n' || v_nota END,
         inter_pix_status = CASE WHEN v_meio = 'PIX' THEN 'CONCLUIDA' ELSE inter_pix_status END,
         inter_pix_valor_recebido = CASE WHEN v_meio = 'PIX' THEN coalesce(inter_pix_valor_recebido, 0) + p_valor_recebido ELSE inter_pix_valor_recebido END,
         inter_pix_horario = CASE WHEN v_meio = 'PIX' THEN coalesce(p_data, now()) ELSE inter_pix_horario END,
         inter_pix_e2e_id = CASE WHEN v_meio = 'PIX' THEN coalesce(p_e2e, inter_pix_e2e_id) ELSE inter_pix_e2e_id END,
         inter_status = CASE WHEN v_meio = 'BOLETO' THEN 'RECEBIDO' ELSE inter_status END
   WHERE id = c.id;

  RETURN jsonb_build_object('status', 'OK', 'pagamento_id', v_pag, 'aplicado', v_aplicado, 'excedente', v_excedente,
                            'quitada', (v_saldo - v_aplicado) <= 0, 'meio', v_meio, 'transacao', v_tx);
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_registrar_pagamento_inter(uuid, numeric, timestamptz, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_registrar_pagamento_inter(uuid, numeric, timestamptz, text, text, text, text) TO service_role;

COMMIT;
