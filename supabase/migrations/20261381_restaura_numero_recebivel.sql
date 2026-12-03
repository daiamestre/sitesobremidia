-- Restaura fn_gerar_numero_recebivel_atomo: sumiu do banco, mas 3 funções vivas
-- (rpc_generate_monthly_billing, fn_criar_cobranca_jit_expansao, aprovar_expansao)
-- e o financeiro.service ainda a chamam. Mesmo formato da 0195 (REC-AAAA-000001),
-- com trava por empresa e checagem de tenant para quem chama pelo site.
CREATE OR REPLACE FUNCTION public.fn_gerar_numero_recebivel_atomo(p_empresa_operadora_id UUID)
RETURNS VARCHAR(40)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ano VARCHAR(4);
  v_proximo_num INT;
BEGIN
  IF p_empresa_operadora_id IS NULL THEN
    RAISE EXCEPTION 'empresa_operadora_id obrigatório';
  END IF;
  -- Pelo site, só a própria empresa; servidor/cron (sem usuário) passa direto.
  IF auth.uid() IS NOT NULL
     AND p_empresa_operadora_id IS DISTINCT FROM public.get_user_empresa_operadora_id(auth.uid()) THEN
    RAISE EXCEPTION 'empresa não corresponde ao usuário';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('receivable_code_' || p_empresa_operadora_id::text));
  v_ano := TO_CHAR(NOW(), 'YYYY');

  SELECT COALESCE(MAX(CAST(SUBSTRING(numero_documento FROM 'REC-[0-9]{4}-([0-9]{6})') AS INT)), 0) + 1
    INTO v_proximo_num
    FROM public.contas_receber
   WHERE empresa_operadora_id = p_empresa_operadora_id
     AND numero_documento LIKE 'REC-' || v_ano || '-%';

  RETURN 'REC-' || v_ano || '-' || LPAD(v_proximo_num::text, 6, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.fn_gerar_numero_recebivel_atomo(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_gerar_numero_recebivel_atomo(UUID) TO authenticated, service_role;
