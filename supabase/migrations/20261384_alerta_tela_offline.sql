-- o1: alerta de tela off-line por e-mail e WhatsApp.
-- Antes: check-offline-screens exigia CRON_SECRET (inexistente) e não tinha cron nem controle de repetição.
-- Agora: 1 aviso por queda de tela (fica aberto até a tela voltar), cron a cada 5 min.

CREATE TABLE IF NOT EXISTS public.alertas_tela_offline (
  id bigserial PRIMARY KEY,
  screen_id uuid NOT NULL REFERENCES public.screens(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  caiu_em timestamptz,                 -- último sinal da tela antes de cair
  alertado_em timestamptz NOT NULL DEFAULT now(),
  resolvido_em timestamptz,            -- quando a tela voltou
  minutos_offline int,
  canais text NOT NULL DEFAULT '',     -- 'email', 'email,whatsapp' ou 'silencioso' (já estava caída havia mais de 24 h)
  erro text
);

-- Só um alerta aberto por tela: é isso que impede o e-mail repetido a cada 5 minutos.
CREATE UNIQUE INDEX IF NOT EXISTS alertas_tela_offline_aberto_uk
  ON public.alertas_tela_offline (screen_id) WHERE resolvido_em IS NULL;
CREATE INDEX IF NOT EXISTS alertas_tela_offline_user_idx ON public.alertas_tela_offline (user_id, alertado_em DESC);

ALTER TABLE public.alertas_tela_offline ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.alertas_tela_offline FROM PUBLIC, anon;
GRANT SELECT ON public.alertas_tela_offline TO authenticated;
GRANT ALL ON public.alertas_tela_offline TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.alertas_tela_offline_id_seq TO service_role;

DROP POLICY IF EXISTS alertas_tela_offline_dono_le ON public.alertas_tela_offline;
CREATE POLICY alertas_tela_offline_dono_le ON public.alertas_tela_offline
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Número de WhatsApp para avisos (vazio = usa o telefone do cadastro em usuarios.telefone).
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS alerta_whatsapp text;

-- Disparo pelo cron: segredo do motor de conteúdo no vault (mesmo padrão do relatório mensal).
CREATE OR REPLACE FUNCTION public.fn_disparar_check_offline()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $fn$
DECLARE
  v_secret text;
  v_req bigint;
BEGIN
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'CONTENT_ENGINE_SECRET' LIMIT 1;
  IF v_secret IS NULL OR length(v_secret) = 0 THEN
    RAISE WARNING 'check offline: CONTENT_ENGINE_SECRET ausente';
    RETURN NULL;
  END IF;
  SELECT net.http_post(
    url := 'https://bhwsybgsyvvhqtkdqozb.supabase.co/functions/v1/check-offline-screens',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) INTO v_req;
  RETURN v_req;
END;
$fn$;

REVOKE ALL ON FUNCTION public.fn_disparar_check_offline() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_disparar_check_offline() TO service_role;

DO $do$
BEGIN
  PERFORM cron.unschedule('alerta-tela-offline')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'alerta-tela-offline');
  PERFORM cron.schedule('alerta-tela-offline', '*/5 * * * *', 'SELECT public.fn_disparar_check_offline();');
END;
$do$;
