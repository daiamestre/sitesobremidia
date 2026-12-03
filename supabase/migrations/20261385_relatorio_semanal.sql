-- r3: resumo semanal (e-mail e WhatsApp) para anunciante, representante e dono/adm.
-- Um envio por destino e semana: chave 'cliente:<id>', 'rep:<id>' ou 'empresa:<id>'.
CREATE TABLE IF NOT EXISTS public.relatorio_semanal_envios (
  chave text NOT NULL,
  semana date NOT NULL,                -- segunda-feira da semana do envio
  tipo text NOT NULL,                  -- anunciante | representante | dono_adm
  destinatarios int NOT NULL DEFAULT 0,
  total_exibicoes bigint,
  canais text,
  ok boolean,
  erro text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (chave, semana)
);

ALTER TABLE public.relatorio_semanal_envios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.relatorio_semanal_envios FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.relatorio_semanal_envios TO service_role;

CREATE OR REPLACE FUNCTION public.fn_disparar_relatorio_semanal()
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
    RAISE WARNING 'relatorio semanal: BILLING_WORKER_SECRET ausente';
    RETURN NULL;
  END IF;
  SELECT net.http_post(
    url := 'https://bhwsybgsyvvhqtkdqozb.supabase.co/functions/v1/billing-worker',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := '{"action":"relatorio_semanal"}'::jsonb,
    timeout_milliseconds := 300000
  ) INTO v_req;
  RETURN v_req;
END;
$fn$;

REVOKE ALL ON FUNCTION public.fn_disparar_relatorio_semanal() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_disparar_relatorio_semanal() TO service_role;

-- Toda segunda, 09:00 de Brasília (12:00 UTC).
DO $do$
BEGIN
  PERFORM cron.unschedule('relatorio-semanal')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'relatorio-semanal');
  PERFORM cron.schedule('relatorio-semanal', '0 12 * * 1', 'SELECT public.fn_disparar_relatorio_semanal();');
END;
$do$;
