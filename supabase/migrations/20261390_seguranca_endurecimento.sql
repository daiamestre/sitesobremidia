-- F-388 / F-389 / F-390 — Endurecimento de segurança do banco (04/12/2026)
-- Motivo:
--   F-388: anon e authenticated tinham TRUNCATE/TRIGGER/REFERENCES em todas as tabelas públicas
--          (padrão antigo). TRUNCATE ignora RLS: se algum dia houver injeção de SQL numa função,
--          um visitante poderia apagar uma tabela inteira. O site e o Player nunca usam isso.
--   F-389: security_logs aceitava inserção de qualquer visitante sem limite (WITH CHECK true):
--          dava para encher o registro de segurança de lixo ou forjar o user_id de outra pessoa.
--   F-390: report_error (aberta ao Player sem login) gravava textos de qualquer tamanho em system_errors.
-- Aditivo / sem perda: só retira permissões que nada usa e põe limites de tamanho folgados
--   (o maior registro atual de security_logs tem 389 caracteres; o limite é 8000).
-- Impacto no Player: nenhum. Player 5.7.10 não usa TRUNCATE nem security_logs; report_error continua
--   devolvendo {"success":true} sempre, apenas corta texto acima de 4000/16000 caracteres.
-- ROLLBACK: docs/engineering/evidence/F-388_endurecimento_banco/ROLLBACK.sql

-- F-388
REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLES FROM anon, authenticated;

-- F-389
DROP POLICY IF EXISTS p_security_logs_insert ON public.security_logs;
CREATE POLICY p_security_logs_insert ON public.security_logs FOR INSERT TO anon, authenticated
WITH CHECK (
  (user_id IS NULL OR user_id = auth.uid())
  AND length(coalesce(event_type, '')) BETWEEN 1 AND 64
  AND length(coalesce(user_email, '')) <= 320
  AND length(coalesce(user_agent, '')) <= 1000
  AND ip_address IS NULL
  AND pg_column_size(coalesce(details, '{}'::jsonb)) <= 8000
  AND created_at BETWEEN now() - interval '1 day' AND now() + interval '1 day'
);

-- F-390
CREATE OR REPLACE FUNCTION public.report_error(p_screen_id text, p_error_type text, p_message text, p_stack_trace text, p_hardware_stats jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
    INSERT INTO public.system_errors (screen_id, error_type, message, stack_trace, hardware_stats)
    VALUES (left(p_screen_id, 100), left(p_error_type, 100), left(p_message, 4000), left(p_stack_trace, 16000),
            CASE WHEN pg_column_size(p_hardware_stats) > 8000 THEN '{}'::jsonb ELSE p_hardware_stats END);
    RETURN jsonb_build_object('success', true);
END;
$function$;
