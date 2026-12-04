-- ============================================================================
-- F-394 · Agente de segurança NATIVO da SOBRE MÍDIA
-- Roda dentro do próprio sistema (pg_cron + edge function agente-seguranca),
-- sem depender do Claude estar aberto nem de ferramenta externa.
--
-- O que faz:
--   * Semanal (dia/hora escolhidos pelo dono; padrão segunda 03:00 de Brasília):
--     verificação completa + relatório por e-mail/WhatsApp aos donos.
--   * Vigia (a cada 6 horas): mesma verificação; só avisa se aparecer
--     falha NOVA crítica ou alta (tentativa de invasão, dono sumiu, etc.).
--   * Manual: o dono aperta "Verificar agora" em /workspace/seguranca.
--   Banco: RLS, políticas abertas, SECURITY DEFINER sem caminho, pastas
--   públicas, 2FA de dono/admin, contas de dono + trava, dono/admin novo,
--   rajadas de login/troca de senha/cadastro por IP, acessos negados.
--   Site (na edge function): cabeçalhos de segurança e arquivos sensíveis.
--
-- Aditivo: 2 tabelas novas, funções novas, 2 agendas novas. Não altera
-- tabela, política, RLS, RBAC ou RPC existente. Só LÊ dados de segurança.
-- Nunca apaga, bloqueia ou rebaixa conta (só avisa o dono).
-- Impacto no Player: nenhum (não toca playlist, pareamento nem device token).
--
-- ROLLBACK:
--   SELECT cron.unschedule('agente-seguranca-semanal');
--   SELECT cron.unschedule('agente-seguranca-vigia');
--   DROP FUNCTION IF EXISTS public.fn_agente_seguranca_agendar(int,int,boolean);
--   DROP FUNCTION IF EXISTS public.fn_agente_seguranca_historico(int);
--   DROP FUNCTION IF EXISTS public.fn_agente_seguranca_rodar_agora();
--   DROP FUNCTION IF EXISTS public.fn_agente_seguranca_verificar(text);
--   DROP FUNCTION IF EXISTS public.fn_agente_seguranca_resumo(jsonb);
--   DROP FUNCTION IF EXISTS public.fn_agente_seguranca_achado(text,text,text,text,text,text);
--   DROP TABLE IF EXISTS public.seguranca_verificacoes;
--   DROP TABLE IF EXISTS public.seguranca_agente_config;
-- ============================================================================

-- 1) Configuração (uma linha só)
CREATE TABLE IF NOT EXISTS public.seguranca_agente_config (
  id            int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  dia_semana    int NOT NULL DEFAULT 1 CHECK (dia_semana BETWEEN 0 AND 6), -- 0=domingo
  hora_brt      int NOT NULL DEFAULT 3 CHECK (hora_brt BETWEEN 0 AND 23),
  ativo         boolean NOT NULL DEFAULT true,
  base_donos    int,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.seguranca_agente_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2) Histórico das verificações
CREATE TABLE IF NOT EXISTS public.seguranca_verificacoes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criado_em      timestamptz NOT NULL DEFAULT now(),
  modo           text NOT NULL CHECK (modo IN ('semanal','vigia','manual')),
  resumo         jsonb NOT NULL DEFAULT '{}'::jsonb,
  achados        jsonb NOT NULL DEFAULT '[]'::jsonb,
  site_conferido boolean NOT NULL DEFAULT false,
  alerta_enviado boolean NOT NULL DEFAULT false,
  alerta_detalhe text
);
CREATE INDEX IF NOT EXISTS seguranca_verificacoes_criado_idx ON public.seguranca_verificacoes (criado_em DESC);

ALTER TABLE public.seguranca_agente_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seguranca_verificacoes  ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.seguranca_agente_config FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.seguranca_verificacoes  FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.seguranca_agente_config TO service_role;
GRANT ALL ON public.seguranca_verificacoes  TO service_role;

-- 3) Ajudantes
CREATE OR REPLACE FUNCTION public.fn_agente_seguranca_achado(
  p_id text, p_nivel text, p_area text, p_titulo text, p_detalhe text DEFAULT NULL, p_corrigir text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public','pg_temp' AS $$
  SELECT jsonb_build_object('id', p_id, 'nivel', p_nivel, 'area', p_area, 'titulo', p_titulo,
                            'detalhe', coalesce(p_detalhe, ''), 'corrigir', coalesce(p_corrigir, ''), 'novo', false);
$$;

CREATE OR REPLACE FUNCTION public.fn_agente_seguranca_resumo(p_achados jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public','pg_temp' AS $$
  SELECT jsonb_build_object(
    'total',   count(*),
    'ok',      count(*) FILTER (WHERE a->>'nivel' = 'ok'),
    'critico', count(*) FILTER (WHERE a->>'nivel' = 'critico'),
    'alto',    count(*) FILTER (WHERE a->>'nivel' = 'alto'),
    'medio',   count(*) FILTER (WHERE a->>'nivel' = 'medio'),
    'baixo',   count(*) FILTER (WHERE a->>'nivel' = 'baixo'),
    'novos',   count(*) FILTER (WHERE (a->>'novo')::boolean),
    'novos_graves', count(*) FILTER (WHERE (a->>'novo')::boolean AND a->>'nivel' IN ('critico','alto')))
  FROM jsonb_array_elements(coalesce(p_achados, '[]'::jsonb)) a;
$$;

-- 4) A verificação (banco). O site é conferido pela edge function em seguida.
CREATE OR REPLACE FUNCTION public.fn_agente_seguranca_verificar(p_modo text DEFAULT 'manual')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $fn$
DECLARE
  A   jsonb := '[]'::jsonb;
  t   text;
  n   int;
  n2  int;
  so  int;
  trava int;
  base int;
  ids_ant jsonb;
  v_id uuid;
  v_resumo jsonb;
  v_secret text;
BEGIN
  IF p_modo NOT IN ('semanal','vigia','manual') THEN
    RAISE EXCEPTION 'modo inválido: %', p_modo;
  END IF;

  -- Banco: tabelas sem RLS
  SELECT count(*), string_agg(c.relname, ', ' ORDER BY c.relname) INTO n, t
    FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
   WHERE ns.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity;
  A := A || CASE WHEN n > 0
    THEN fn_agente_seguranca_achado('tabela-sem-rls','critico','Banco', n || ' tabela(s) sem RLS', left(t, 600), 'Ligar RLS com política (migração segura).')
    ELSE fn_agente_seguranca_achado('rls','ok','Banco','RLS ligado em todas as tabelas') END;

  -- Banco: políticas que deixam qualquer um gravar
  SELECT count(*), string_agg(tablename || '.' || policyname || ' (' || cmd || ')', ', ') INTO n, t
    FROM pg_policies
   WHERE schemaname = 'public' AND cmd IN ('INSERT','UPDATE','DELETE','ALL')
     AND ('anon' = ANY(roles) OR 'public' = ANY(roles))
     AND (coalesce(qual,'') = 'true' OR coalesce(with_check,'') = 'true');
  A := A || CASE WHEN n > 0
    THEN fn_agente_seguranca_achado('politica-aberta','alto','Banco', n || ' política(s) deixam qualquer um gravar', left(t, 600), 'Restringir a authenticated + dono da linha (migração segura).')
    ELSE fn_agente_seguranca_achado('politicas','ok','Banco','Nenhuma política aberta para gravar sem login') END;

  -- Banco: SECURITY DEFINER sem caminho fixo
  SELECT count(*), string_agg(p.proname, ', ' ORDER BY p.proname) INTO n, t
    FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
   WHERE ns.nspname = 'public' AND p.prosecdef
     AND NOT EXISTS (SELECT 1 FROM unnest(coalesce(p.proconfig, '{}'::text[])) c WHERE c LIKE 'search_path=%');
  A := A || CASE WHEN n > 0
    THEN fn_agente_seguranca_achado('definer-sem-path','alto','Banco', n || ' função(ões) SECURITY DEFINER sem caminho fixo', left(t, 600), 'ALTER FUNCTION ... SET search_path (RPCs do Player só com migração segura).')
    ELSE fn_agente_seguranca_achado('definer','ok','Banco','Funções com permissão elevada têm caminho fixo') END;

  -- Arquivos: pastas públicas
  SELECT count(*), string_agg(id, ', ' ORDER BY id) INTO n, t FROM storage.buckets WHERE public;
  A := A || CASE WHEN n > 0
    THEN fn_agente_seguranca_achado('pasta-publica','alto','Arquivos', n || ' pasta(s) de arquivos públicas', t, 'Fechar e servir por link temporário (item 8.3). Mídia das telas precisa continuar abrindo no Player.')
    ELSE fn_agente_seguranca_achado('buckets','ok','Arquivos','Nenhuma pasta de arquivos pública') END;

  -- Contas: 2FA de dono/admin
  SELECT count(DISTINCT ur.user_id),
         count(DISTINCT ur.user_id) FILTER (WHERE EXISTS (
           SELECT 1 FROM auth.mfa_factors f WHERE f.user_id = ur.user_id AND f.status = 'verified'))
    INTO n, n2
    FROM (SELECT user_id FROM public.user_roles WHERE role::text IN ('owner','admin','super_admin')
          UNION SELECT id FROM public.usuarios WHERE owner_locked) ur;
  A := A || CASE WHEN n > n2
    THEN fn_agente_seguranca_achado('sem-2fa','alto','Contas', (n - n2) || ' de ' || n || ' contas de dono/admin sem 2FA', NULL, 'Ligar 2FA (item 8.11). Quem ativa é o dono.')
    ELSE fn_agente_seguranca_achado('2fa','ok','Contas','Todas as contas de dono/admin com 2FA') END;

  -- Contas: donos intactos + trava prevent_owner_deletion
  SELECT count(*) INTO n FROM public.usuarios WHERE owner_locked;
  SELECT count(*) INTO so FROM public.system_ownership;
  SELECT count(*) INTO trava FROM pg_proc WHERE proname = 'prevent_owner_deletion';
  SELECT base_donos INTO base FROM public.seguranca_agente_config WHERE id = 1;
  IF trava = 0 THEN
    A := A || fn_agente_seguranca_achado('trava-dono','critico','Contas','Trava prevent_owner_deletion sumiu', NULL, 'Restaurar a função e o gatilho imediatamente.');
  END IF;
  IF base IS NOT NULL AND n < base THEN
    A := A || fn_agente_seguranca_achado('dono-sumiu','critico','Contas', 'Contas de dono caíram de ' || base || ' para ' || n, NULL, 'Investigar audit_events/security_logs agora.');
  END IF;
  IF trava > 0 AND NOT (base IS NOT NULL AND n < base) THEN
    A := A || fn_agente_seguranca_achado('dono','ok','Contas', 'Contas de dono intactas (' || n || ', ' || so || ' no registro de posse) e trava ativa');
  END IF;
  IF base IS NULL OR n > base THEN
    UPDATE public.seguranca_agente_config SET base_donos = n, atualizado_em = now() WHERE id = 1;
  END IF;

  -- Contas: dono/admin novo nas últimas 24h
  SELECT count(*), string_agg(r || ': ' || q, ', ') INTO n, t FROM (
    SELECT role::text r, count(*) q FROM public.user_roles
     WHERE role::text IN ('owner','admin','super_admin') AND created_at > now() - interval '24 hours'
     GROUP BY 1) x;
  A := A || CASE WHEN n > 0
    THEN fn_agente_seguranca_achado('admin-novo','alto','Contas','Papel de dono/admin dado nas últimas 24h', t, 'Conferir se foi o dono.')
    ELSE fn_agente_seguranca_achado('papeis','ok','Contas','Nenhum dono/admin novo nas últimas 24h') END;

  -- Ataques: rajadas no login (últimas 24h)
  SELECT count(*), string_agg(regexp_replace(ip, '\.[0-9]+$', '.x') || ': ' || q, ', ') INTO n, t FROM (
    SELECT coalesce(nullif(ip_address, ''), '?') ip, count(*) q FROM auth.audit_log_entries
     WHERE created_at > now() - interval '24 hours'
     GROUP BY 1 HAVING count(*) >= 50) x WHERE ip <> '?';
  IF n > 0 THEN
    A := A || fn_agente_seguranca_achado('rajada-ip','alto','Ataques', n || ' endereço(s) com 50+ ações de login em 24h', left(t, 600), 'Conferir se é ataque; bloquear o IP e limitar chamadas (8.5).');
  END IF;
  SELECT count(*) FILTER (WHERE payload->>'action' ~* 'recovery|reset'),
         count(*) FILTER (WHERE payload->>'action' ~* 'signup')
    INTO n2, so FROM auth.audit_log_entries WHERE created_at > now() - interval '24 hours';
  IF n2 >= 20 THEN
    A := A || fn_agente_seguranca_achado('rajada-reset','medio','Ataques', n2 || ' pedidos de troca de senha em 24h', NULL, 'Pode ser ataque às contas: ver quais contas.');
  END IF;
  IF so >= 30 THEN
    A := A || fn_agente_seguranca_achado('rajada-cadastro','medio','Ataques', so || ' cadastros novos em 24h', NULL, 'Pode ser robô: ver se são reais.');
  END IF;
  IF n = 0 AND n2 < 20 AND so < 30 THEN
    A := A || fn_agente_seguranca_achado('ataques','ok','Ataques','Nenhuma rajada de login, troca de senha ou cadastro em 24h');
  END IF;

  -- Ataques: acessos negados no registro de segurança (24h)
  SELECT count(*), max(q), string_agg(ev || ': ' || q, ', ') INTO n, n2, t FROM (
    SELECT coalesce(event_type, '?') ev, count(*) q FROM public.security_logs
     WHERE created_at > now() - interval '24 hours'
       AND coalesce(event_type, '') ~* 'fail|denied|negad|block|invalid|unauthor|forbid|suspeit|attack'
     GROUP BY 1) x;
  A := A || CASE WHEN n > 0
    THEN fn_agente_seguranca_achado('eventos-suspeitos', CASE WHEN n2 >= 20 THEN 'alto' ELSE 'medio' END, 'Ataques','Eventos de acesso negado no registro de segurança (24h)', left(t, 600), 'Ver de onde vêm; se repetir, bloquear e limitar.')
    ELSE fn_agente_seguranca_achado('security-logs','ok','Ataques','Registro de segurança sem acesso negado em 24h') END;

  -- "novo" = não estava entre os problemas da verificação anterior
  SELECT coalesce(jsonb_agg(x->>'id'), '[]'::jsonb) INTO ids_ant
    FROM jsonb_array_elements(coalesce((SELECT achados FROM public.seguranca_verificacoes ORDER BY criado_em DESC LIMIT 1), '[]'::jsonb)) x
   WHERE x->>'nivel' <> 'ok';
  SELECT jsonb_agg(e || jsonb_build_object('novo', (e->>'nivel') <> 'ok' AND NOT (ids_ant ? (e->>'id')))) INTO A
    FROM jsonb_array_elements(A) e;

  v_resumo := fn_agente_seguranca_resumo(A);
  INSERT INTO public.seguranca_verificacoes (modo, resumo, achados)
  VALUES (p_modo, v_resumo, A) RETURNING id INTO v_id;

  -- Guarda 180 dias de histórico
  DELETE FROM public.seguranca_verificacoes WHERE criado_em < now() - interval '180 days';

  -- Chama a edge function: confere o site e avisa os donos
  SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'CONTENT_ENGINE_SECRET' LIMIT 1;
  IF v_secret IS NOT NULL THEN
    PERFORM net.http_post(
      url := 'https://bhwsybgsyvvhqtkdqozb.supabase.co/functions/v1/agente-seguranca',
      headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || v_secret),
      body := jsonb_build_object('verificacao_id', v_id, 'modo', p_modo),
      timeout_milliseconds := 30000);
  END IF;

  RETURN jsonb_build_object('id', v_id, 'modo', p_modo, 'resumo', v_resumo, 'achados', A);
END;
$fn$;

REVOKE ALL ON FUNCTION public.fn_agente_seguranca_achado(text,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_agente_seguranca_resumo(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_agente_seguranca_verificar(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_agente_seguranca_achado(text,text,text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_agente_seguranca_resumo(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_agente_seguranca_verificar(text) TO service_role;

-- 5) Só o dono: verificar agora, ver histórico, escolher dia/hora
CREATE OR REPLACE FUNCTION public.fn_agente_seguranca_rodar_agora()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono pode rodar o agente de segurança.'; END IF;
  IF EXISTS (SELECT 1 FROM public.seguranca_verificacoes WHERE modo = 'manual' AND criado_em > now() - interval '1 minute') THEN
    RAISE EXCEPTION 'Já rodou há menos de 1 minuto. Aguarde.';
  END IF;
  RETURN public.fn_agente_seguranca_verificar('manual');
END $$;

CREATE OR REPLACE FUNCTION public.fn_agente_seguranca_historico(p_limite int DEFAULT 12)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  RETURN jsonb_build_object(
    'config', (SELECT to_jsonb(c) - 'id' FROM public.seguranca_agente_config c WHERE id = 1),
    'verificacoes', coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY v.criado_em DESC) FROM (
       SELECT * FROM public.seguranca_verificacoes ORDER BY criado_em DESC LIMIT least(greatest(coalesce(p_limite, 12), 1), 60)) v), '[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public.fn_agente_seguranca_agendar(p_dia int, p_hora int, p_ativo boolean DEFAULT true)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
DECLARE h_utc int; d_utc int; expr text;
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  IF p_dia NOT BETWEEN 0 AND 6 OR p_hora NOT BETWEEN 0 AND 23 THEN RAISE EXCEPTION 'Dia (0-6) ou hora (0-23) inválidos.'; END IF;
  UPDATE public.seguranca_agente_config SET dia_semana = p_dia, hora_brt = p_hora, ativo = coalesce(p_ativo, true), atualizado_em = now() WHERE id = 1;
  -- Brasília = UTC-3 (o pg_cron usa UTC)
  h_utc := (p_hora + 3) % 24;
  d_utc := CASE WHEN p_hora + 3 >= 24 THEN (p_dia + 1) % 7 ELSE p_dia END;
  expr := format('0 %s * * %s', h_utc, d_utc);
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'agente-seguranca-semanal') THEN
    PERFORM cron.unschedule('agente-seguranca-semanal');
  END IF;
  IF coalesce(p_ativo, true) THEN
    PERFORM cron.schedule('agente-seguranca-semanal', expr, $c$SELECT public.fn_agente_seguranca_verificar('semanal')$c$);
  END IF;
  RETURN jsonb_build_object('dia_semana', p_dia, 'hora_brt', p_hora, 'ativo', coalesce(p_ativo, true), 'cron_utc', expr);
END $$;

REVOKE ALL ON FUNCTION public.fn_agente_seguranca_rodar_agora() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_agente_seguranca_historico(int) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_agente_seguranca_agendar(int,int,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_agente_seguranca_rodar_agora() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_agente_seguranca_historico(int) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_agente_seguranca_agendar(int,int,boolean) TO authenticated, service_role;

-- 6) Agendas (UTC): semanal segunda 06:00 UTC = 03:00 Brasília; vigia a cada 6 horas
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'agente-seguranca-semanal') THEN PERFORM cron.unschedule('agente-seguranca-semanal'); END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'agente-seguranca-vigia') THEN PERFORM cron.unschedule('agente-seguranca-vigia'); END IF;
  PERFORM cron.schedule('agente-seguranca-semanal', '0 6 * * 1', $c$SELECT public.fn_agente_seguranca_verificar('semanal')$c$);
  PERFORM cron.schedule('agente-seguranca-vigia', '30 */6 * * *', $c$SELECT public.fn_agente_seguranca_verificar('vigia')$c$);
END $$;
