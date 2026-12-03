-- 7.4: e-mail mensal do relatório de exibições ao anunciante.
-- Controle próprio (não usa public.jobs, que dispara outros robôs).
CREATE TABLE IF NOT EXISTS public.relatorio_mensal_envios (
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  mes text NOT NULL CHECK (mes ~ '^\d{4}-\d{2}$'),
  destinatarios int NOT NULL DEFAULT 0,
  total_exibicoes bigint,
  ok boolean,
  erro text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cliente_id, mes)
);

ALTER TABLE public.relatorio_mensal_envios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.relatorio_mensal_envios FROM PUBLIC, anon;
GRANT SELECT ON public.relatorio_mensal_envios TO authenticated;
GRANT ALL ON public.relatorio_mensal_envios TO service_role;

DROP POLICY IF EXISTS relatorio_mensal_envios_equipe_le ON public.relatorio_mensal_envios;
CREATE POLICY relatorio_mensal_envios_equipe_le ON public.relatorio_mensal_envios
  FOR SELECT TO authenticated
  USING (
    public.is_internal_role()
    AND EXISTS (
      SELECT 1 FROM public.clientes c
      WHERE c.id = relatorio_mensal_envios.cliente_id
        AND c.empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid())
    )
  );

-- Disparo pelo cron: lê o segredo do worker no vault (padrão 20261018).
CREATE OR REPLACE FUNCTION public.fn_disparar_relatorio_mensal()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_secret text;
  v_req bigint;
BEGIN
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'BILLING_WORKER_SECRET' LIMIT 1;
  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING 'relatorio mensal: BILLING_WORKER_SECRET ausente';
    RETURN NULL;
  END IF;
  SELECT net.http_post(
    url := 'https://bhwsybgsyvvhqtkdqozb.supabase.co/functions/v1/billing-worker',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := '{"action":"relatorio_mensal"}'::jsonb,
    timeout_milliseconds := 120000
  ) INTO v_req;
  RETURN v_req;
END;
$fn$;

REVOKE ALL ON FUNCTION public.fn_disparar_relatorio_mensal() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_disparar_relatorio_mensal() TO service_role;

-- Dia 1 de cada mês, 09:00 de Brasília (12:00 UTC).
DO $do$
BEGIN
  PERFORM cron.unschedule('relatorio-mensal-anunciantes')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'relatorio-mensal-anunciantes');
  PERFORM cron.schedule('relatorio-mensal-anunciantes', '0 12 1 * *', 'SELECT public.fn_disparar_relatorio_mensal();');
END;
$do$;
