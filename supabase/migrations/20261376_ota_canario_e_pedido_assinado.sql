-- 2.3 — Canário e volta automática do OTA do Player (aditiva).
--
-- • app_releases.rollout_percent (0..100) e app_releases.screen_ids (telas escolhidas): liberação gradual por versão.
--   NULL nos dois = 100% (como sempre foi). Só screen_ids = só as telas listadas.
-- • get_latest_app_release_v2(): o que o Player NOVO pergunta (devolve também rollout_percent e screen_ids; o Player
--   decide se a leva dele já chegou: faixa fixa pelo hash do aparelho; tela sem identidade fica FORA do canário).
-- • get_latest_app_release() (Player 5.7.10 e anteriores, que não entendem canário): passa a devolver só a última versão
--   estável LIBERADA PARA TODOS. Hoje nenhuma versão tem canário, então a resposta é idêntica à de antes.
-- • "Instalar atualização agora" assinado: fn_pedir_instalacao_agora(tela) grava o comando install_update com HMAC-SHA256
--   (segredo gerado DENTRO do banco, no Vault: 'ota_pedido_hmac'; nunca sai do servidor). O Player confere pela
--   fn_ota_pedido_assinado(tela); só pedido assinado e válido (10 min) passa por cima do canário.
--
-- Rollback: get_latest_app_release sem o filtro de liberação; DROP FUNCTION get_latest_app_release_v2(),
-- fn_pedir_instalacao_agora(uuid), fn_ota_pedido_assinado(uuid), fn_ota_assinatura(uuid,uuid,bigint);
-- ALTER TABLE app_releases DROP COLUMN rollout_percent, DROP COLUMN screen_ids.

ALTER TABLE public.app_releases ADD COLUMN IF NOT EXISTS rollout_percent integer;
ALTER TABLE public.app_releases ADD COLUMN IF NOT EXISTS screen_ids uuid[];
ALTER TABLE public.app_releases DROP CONSTRAINT IF EXISTS app_releases_rollout_percent_check;
ALTER TABLE public.app_releases ADD CONSTRAINT app_releases_rollout_percent_check
  CHECK (rollout_percent IS NULL OR rollout_percent BETWEEN 0 AND 100);
COMMENT ON COLUMN public.app_releases.rollout_percent IS '2.3 canário: % dos aparelhos que recebem (NULL = 100%, ou 0% quando há screen_ids)';
COMMENT ON COLUMN public.app_releases.screen_ids IS '2.3 canário: telas que sempre recebem esta versão';

-- Liberada para todos? (mesma regra do OtaCanario.elegivel no Player)
CREATE OR REPLACE FUNCTION public.fn_release_liberada_para_todos(p_percent integer, p_telas uuid[])
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $f$
  SELECT coalesce(p_percent, CASE WHEN coalesce(cardinality(p_telas), 0) > 0 THEN 0 ELSE 100 END) >= 100;
$f$;

-- Player 5.7.10 e anteriores: só versão estável liberada para todos (eles não sabem fazer canário).
CREATE OR REPLACE FUNCTION public.get_latest_app_release()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $f$
  SELECT to_jsonb(r)
    FROM (
      SELECT id, version_code, version_name, apk_url, release_notes, is_mandatory, sha256
        FROM public.app_releases
       WHERE canal = 'estavel'
         AND public.fn_release_liberada_para_todos(rollout_percent, screen_ids)
       ORDER BY version_code DESC
       LIMIT 1
    ) r;
$f$;

-- Player com canário: a última estável, com as regras da liberação gradual.
CREATE OR REPLACE FUNCTION public.get_latest_app_release_v2()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $f$
  SELECT to_jsonb(r)
    FROM (
      SELECT id, version_code, version_name, apk_url, release_notes, is_mandatory, sha256,
             rollout_percent, coalesce(screen_ids::text[], ARRAY[]::text[]) AS screen_ids
        FROM public.app_releases
       WHERE canal = 'estavel'
       ORDER BY version_code DESC
       LIMIT 1
    ) r;
$f$;
REVOKE ALL ON FUNCTION public.get_latest_app_release_v2() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_latest_app_release_v2() TO anon, authenticated, service_role;

-- Segredo do HMAC: gerado no próprio banco, guardado no Vault (ninguém vê o valor).
DO $f$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'ota_pedido_hmac') THEN
    PERFORM vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'ota_pedido_hmac',
      '2.3: HMAC dos pedidos "Instalar atualização agora" do Player');
  END IF;
END;
$f$;

-- Assinatura (uso interno; não exposta).
CREATE OR REPLACE FUNCTION public.fn_ota_assinatura(p_comando uuid, p_tela uuid, p_expira bigint)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $f$
  SELECT encode(extensions.hmac(
           convert_to(p_comando::text || '|' || p_tela::text || '|install_update|' || p_expira::text, 'UTF8'),
           convert_to((SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'ota_pedido_hmac' LIMIT 1), 'UTF8'),
           'sha256'), 'hex');
$f$;
REVOKE ALL ON FUNCTION public.fn_ota_assinatura(uuid, uuid, bigint) FROM PUBLIC, anon, authenticated;

-- Painel: "Instalar atualização agora" assinado (quem pode gerenciar a tela).
CREATE OR REPLACE FUNCTION public.fn_pedir_instalacao_agora(p_tela uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 VOLATILE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $f$
DECLARE
  v_id uuid := gen_random_uuid();
  v_expira bigint := extract(epoch FROM now() + interval '10 minutes')::bigint;
BEGIN
  IF NOT public.fn_pode_gerenciar_tela(p_tela) THEN
    RAISE EXCEPTION 'sem permissão para esta tela' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.remote_commands (id, screen_id, command, status, payload)
  VALUES (v_id, p_tela, 'install_update', 'pending',
          jsonb_build_object('expira_em', v_expira, 'assinatura', public.fn_ota_assinatura(v_id, p_tela, v_expira)));
  RETURN v_id;
END;
$f$;
REVOKE ALL ON FUNCTION public.fn_pedir_instalacao_agora(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_pedir_instalacao_agora(uuid) TO authenticated, service_role;

-- Player: há pedido "instalar agora" ASSINADO e dentro do prazo para esta tela? (só então ignora o canário)
CREATE OR REPLACE FUNCTION public.fn_ota_pedido_assinado(p_tela uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $f$
  SELECT public.fn_pode_gerenciar_tela(p_tela) AND EXISTS (
    SELECT 1
      FROM public.remote_commands c
     WHERE c.screen_id = p_tela
       AND c.command = 'install_update'
       AND c.created_at > now() - interval '15 minutes'
       AND (c.payload->>'expira_em') ~ '^[0-9]+$'
       AND (c.payload->>'expira_em')::bigint > extract(epoch FROM now())
       AND c.payload->>'assinatura' = public.fn_ota_assinatura(c.id, c.screen_id, (c.payload->>'expira_em')::bigint)
  );
$f$;
REVOKE ALL ON FUNCTION public.fn_ota_pedido_assinado(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_ota_pedido_assinado(uuid) TO authenticated, service_role;
