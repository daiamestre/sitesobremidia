-- F-413 — Central de Atendimento (robô + atendente humano no mesmo histórico).
-- Aditivo:
--   * tabela nova wa_atendentes (usuários do site que podem atender; o dono cadastra por e-mail);
--   * tabela nova wa_eventos (linha do tempo: pediu atendente, assumiu, devolveu ao robô, encerrou);
--   * wa_contatos ganha colunas com padrão (atendente_id, assumido_em, pedido_humano_em, motivo_humano, resumo_humano,
--     prioridade, ultima_entrada_em, nao_lidas, nota); o CHECK de etapa passa a aceitar também 'coletando' e 'humano'
--     (todos os valores antigos continuam válidos);
--   * wa_mensagens ganha atendente_id (quem respondeu);
--   * RPCs wa_central_* (dono ou atendente ativo) e wa_painel_atendente* (só o dono).
-- Impacto no Player: nenhum (o Player não lê nada disto).
-- ROLLBACK:
--   drop function if exists public.wa_central_sou_atendente(), public.wa_central_lista(text, text),
--     public.wa_central_conversa(uuid), public.wa_central_assumir(uuid), public.wa_central_devolver(uuid),
--     public.wa_central_encerrar(uuid), public.wa_central_salvar(uuid, text, text), public.wa_painel_atendentes(),
--     public.wa_painel_atendente_salvar(text, text, boolean), public.wa_eh_atendente();
--   drop table if exists public.wa_eventos; drop table if exists public.wa_atendentes;
--   alter table public.wa_mensagens drop column if exists atendente_id;
--   alter table public.wa_contatos drop column if exists atendente_id, drop column if exists assumido_em,
--     drop column if exists pedido_humano_em, drop column if exists motivo_humano, drop column if exists resumo_humano,
--     drop column if exists prioridade, drop column if exists ultima_entrada_em, drop column if exists nao_lidas,
--     drop column if exists nota;
--   update public.wa_contatos set etapa='quer_humano' where etapa='humano';
--   update public.wa_contatos set etapa='conversando' where etapa='coletando';
--   alter table public.wa_contatos drop constraint wa_contatos_etapa_check, add constraint wa_contatos_etapa_check
--     check (etapa = any (array['novo','conversando','quer_humano','atendido','parou']));

BEGIN;

CREATE TABLE IF NOT EXISTS public.wa_atendentes (
  usuario_id uuid PRIMARY KEY REFERENCES public.usuarios(id) ON DELETE CASCADE,
  nome text NOT NULL CHECK (length(btrim(nome)) BETWEEN 2 AND 60),
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.wa_atendentes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_atendentes FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.wa_eventos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  contato_id uuid NOT NULL REFERENCES public.wa_contatos(id) ON DELETE CASCADE,
  atendente_id uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  tipo text NOT NULL CHECK (tipo IN ('pediu_humano','assumiu','devolveu','encerrou','nota')),
  texto text,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wa_eventos_contato_idx ON public.wa_eventos (contato_id, criado_em);
ALTER TABLE public.wa_eventos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_eventos FROM PUBLIC, anon, authenticated;

ALTER TABLE public.wa_contatos
  ADD COLUMN IF NOT EXISTS atendente_id uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assumido_em timestamptz,
  ADD COLUMN IF NOT EXISTS pedido_humano_em timestamptz,
  ADD COLUMN IF NOT EXISTS motivo_humano text,
  ADD COLUMN IF NOT EXISTS resumo_humano text,
  ADD COLUMN IF NOT EXISTS prioridade text NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS ultima_entrada_em timestamptz,
  ADD COLUMN IF NOT EXISTS nao_lidas integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS nota text;

ALTER TABLE public.wa_contatos DROP CONSTRAINT IF EXISTS wa_contatos_prioridade_check;
ALTER TABLE public.wa_contatos ADD CONSTRAINT wa_contatos_prioridade_check CHECK (prioridade IN ('normal','alta'));
ALTER TABLE public.wa_contatos DROP CONSTRAINT IF EXISTS wa_contatos_etapa_check;
ALTER TABLE public.wa_contatos ADD CONSTRAINT wa_contatos_etapa_check
  CHECK (etapa = ANY (ARRAY['novo','conversando','coletando','quer_humano','humano','atendido','parou']));

ALTER TABLE public.wa_mensagens ADD COLUMN IF NOT EXISTS atendente_id uuid REFERENCES public.usuarios(id) ON DELETE SET NULL;

UPDATE public.wa_contatos c SET ultima_entrada_em = m.ult
  FROM (SELECT contato_id, max(criado_em) ult FROM public.wa_mensagens WHERE direcao = 'entrada' GROUP BY contato_id) m
 WHERE m.contato_id = c.id AND c.ultima_entrada_em IS NULL;
UPDATE public.wa_contatos SET pedido_humano_em = ultima_mensagem_em WHERE etapa = 'quer_humano' AND pedido_humano_em IS NULL;

CREATE INDEX IF NOT EXISTS wa_contatos_etapa_idx ON public.wa_contatos (etapa, ultima_mensagem_em DESC);

-- Quem pode usar a Central: o dono ou um atendente ativo.
CREATE OR REPLACE FUNCTION public.wa_eh_atendente()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(public.is_owner(), false)
      OR EXISTS (SELECT 1 FROM public.wa_atendentes a WHERE a.usuario_id = auth.uid() AND a.ativo);
$$;

CREATE OR REPLACE FUNCTION public.wa_central_sou_atendente()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'atendente', public.wa_eh_atendente(),
    'dono', coalesce(public.is_owner(), false),
    'id', auth.uid(),
    'nome', coalesce((SELECT a.nome FROM public.wa_atendentes a WHERE a.usuario_id = auth.uid()),
                     (SELECT u.nome FROM public.usuarios u WHERE u.id = auth.uid()), 'Atendente'));
$$;

-- Lista com contadores. Filtros: fila | meus | atendimento | robo | encerrados | todos.
CREATE OR REPLACE FUNCTION public.wa_central_lista(p_filtro text DEFAULT 'fila', p_busca text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_eu uuid := auth.uid();
  v_busca text := nullif(btrim(coalesce(p_busca, '')), '');
  v_itens jsonb;
  v_cont jsonb;
BEGIN
  IF NOT public.wa_eh_atendente() THEN RAISE EXCEPTION 'Sem acesso à Central de Atendimento.'; END IF;

  SELECT jsonb_build_object(
    'fila', count(*) FILTER (WHERE etapa = 'quer_humano'),
    'meus', count(*) FILTER (WHERE etapa = 'humano' AND atendente_id = v_eu),
    'atendimento', count(*) FILTER (WHERE etapa = 'humano'),
    'robo', count(*) FILTER (WHERE etapa IN ('novo','conversando','coletando')),
    'encerrados', count(*) FILTER (WHERE etapa IN ('atendido','parou')),
    'todos', count(*))
  INTO v_cont FROM public.wa_contatos;

  SELECT coalesce(jsonb_agg(x ORDER BY x.ordem1, x.ordem2 DESC), '[]'::jsonb) INTO v_itens FROM (
    SELECT c.id, c.nome, c.telefone, c.canal, c.etapa, c.interesse, c.prioridade, c.motivo_humano, c.nao_lidas,
           c.ultima_mensagem_em, c.ultima_entrada_em, c.pedido_humano_em, c.atendente_id,
           (SELECT a.nome FROM public.wa_atendentes a WHERE a.usuario_id = c.atendente_id) AS atendente_nome,
           (SELECT left(m.texto, 120) FROM public.wa_mensagens m WHERE m.contato_id = c.id ORDER BY m.criado_em DESC LIMIT 1) AS ultimo_texto,
           (SELECT m.origem FROM public.wa_mensagens m WHERE m.contato_id = c.id ORDER BY m.criado_em DESC LIMIT 1) AS ultima_origem,
           CASE WHEN p_filtro = 'fila' THEN (CASE WHEN c.prioridade = 'alta' THEN 0 ELSE 1 END) ELSE 0 END AS ordem1,
           CASE WHEN p_filtro = 'fila' THEN -extract(epoch FROM coalesce(c.pedido_humano_em, c.ultima_mensagem_em))
                ELSE extract(epoch FROM c.ultima_mensagem_em) END AS ordem2
      FROM public.wa_contatos c
     WHERE (CASE coalesce(p_filtro, 'fila')
              WHEN 'fila' THEN c.etapa = 'quer_humano'
              WHEN 'meus' THEN c.etapa = 'humano' AND c.atendente_id = v_eu
              WHEN 'atendimento' THEN c.etapa = 'humano'
              WHEN 'robo' THEN c.etapa IN ('novo','conversando','coletando')
              WHEN 'encerrados' THEN c.etapa IN ('atendido','parou')
              ELSE true END)
       AND (v_busca IS NULL OR c.nome ILIKE '%' || v_busca || '%' OR c.telefone LIKE '%' || regexp_replace(v_busca, '[^0-9]', '', 'g') || '%'
            AND regexp_replace(v_busca, '[^0-9]', '', 'g') <> '')
     ORDER BY c.ultima_mensagem_em DESC NULLS LAST
     LIMIT 200
  ) x;

  RETURN jsonb_build_object('contadores', v_cont, 'itens', v_itens);
END $$;

-- Conversa completa (mensagens do cliente, do robô e do atendente + linha do tempo). Abrir zera as não lidas
-- quando a conversa é do próprio atendente ou ainda não tem dono.
CREATE OR REPLACE FUNCTION public.wa_central_conversa(p_contato uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_eu uuid := auth.uid();
  v_c public.wa_contatos;
BEGIN
  IF NOT public.wa_eh_atendente() THEN RAISE EXCEPTION 'Sem acesso à Central de Atendimento.'; END IF;
  SELECT * INTO v_c FROM public.wa_contatos WHERE id = p_contato;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contato não encontrado.'; END IF;
  IF v_c.atendente_id IS NULL OR v_c.atendente_id = v_eu THEN
    UPDATE public.wa_contatos SET nao_lidas = 0 WHERE id = p_contato AND nao_lidas <> 0;
  END IF;

  RETURN jsonb_build_object(
    'contato', to_jsonb(v_c) || jsonb_build_object(
       'atendente_nome', (SELECT a.nome FROM public.wa_atendentes a WHERE a.usuario_id = v_c.atendente_id),
       'janela_aberta', coalesce(v_c.ultima_entrada_em > now() - interval '24 hours', false),
       'janela_fecha_em', v_c.ultima_entrada_em + interval '24 hours',
       'total_mensagens', (SELECT count(*) FROM public.wa_mensagens m WHERE m.contato_id = p_contato)),
    'mensagens', coalesce((SELECT jsonb_agg(z ORDER BY z.criado_em) FROM (
        SELECT m.id::text AS id, m.direcao, m.tipo, m.texto, m.origem, m.envio_ok, m.envio_erro, m.criado_em,
               (SELECT a.nome FROM public.wa_atendentes a WHERE a.usuario_id = m.atendente_id) AS atendente_nome
          FROM public.wa_mensagens m WHERE m.contato_id = p_contato
         ORDER BY m.criado_em DESC LIMIT 500) z), '[]'::jsonb),
    'eventos', coalesce((SELECT jsonb_agg(e ORDER BY e.criado_em) FROM (
        SELECT ev.id, ev.tipo, ev.texto, ev.criado_em,
               (SELECT a.nome FROM public.wa_atendentes a WHERE a.usuario_id = ev.atendente_id) AS atendente_nome
          FROM public.wa_eventos ev WHERE ev.contato_id = p_contato
         ORDER BY ev.criado_em DESC LIMIT 200) e), '[]'::jsonb));
END $$;

-- Assumir: o robô se cala para este contato.
CREATE OR REPLACE FUNCTION public.wa_central_assumir(p_contato uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_eu uuid := auth.uid();
  v_c public.wa_contatos;
  v_outro text;
BEGIN
  IF NOT public.wa_eh_atendente() THEN RAISE EXCEPTION 'Sem acesso à Central de Atendimento.'; END IF;
  SELECT * INTO v_c FROM public.wa_contatos WHERE id = p_contato FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contato não encontrado.'; END IF;
  IF v_c.etapa = 'humano' AND v_c.atendente_id IS NOT NULL AND v_c.atendente_id <> v_eu THEN
    SELECT a.nome INTO v_outro FROM public.wa_atendentes a WHERE a.usuario_id = v_c.atendente_id AND a.ativo;
    IF v_outro IS NOT NULL AND NOT coalesce(public.is_owner(), false) THEN
      RAISE EXCEPTION 'Este cliente já está com %.', v_outro;
    END IF;
  END IF;
  IF v_c.etapa = 'humano' AND v_c.atendente_id = v_eu THEN
    RETURN jsonb_build_object('ok', true, 'ja_era_meu', true);
  END IF;
  UPDATE public.wa_contatos SET etapa = 'humano', atendente_id = v_eu, assumido_em = now(), nao_lidas = 0 WHERE id = p_contato;
  INSERT INTO public.wa_eventos (contato_id, atendente_id, tipo) VALUES (p_contato, v_eu, 'assumiu');
  RETURN jsonb_build_object('ok', true);
END $$;

-- Devolver ao robô.
CREATE OR REPLACE FUNCTION public.wa_central_devolver(p_contato uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.wa_eh_atendente() THEN RAISE EXCEPTION 'Sem acesso à Central de Atendimento.'; END IF;
  UPDATE public.wa_contatos SET etapa = 'conversando', atendente_id = NULL, motivo_humano = NULL, prioridade = 'normal'
   WHERE id = p_contato;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contato não encontrado.'; END IF;
  INSERT INTO public.wa_eventos (contato_id, atendente_id, tipo) VALUES (p_contato, auth.uid(), 'devolveu');
  RETURN jsonb_build_object('ok', true);
END $$;

-- Encerrar: se o cliente escrever de novo, o robô volta a atender.
CREATE OR REPLACE FUNCTION public.wa_central_encerrar(p_contato uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.wa_eh_atendente() THEN RAISE EXCEPTION 'Sem acesso à Central de Atendimento.'; END IF;
  UPDATE public.wa_contatos SET etapa = 'atendido', atendente_id = NULL, nao_lidas = 0, prioridade = 'normal'
   WHERE id = p_contato;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contato não encontrado.'; END IF;
  INSERT INTO public.wa_eventos (contato_id, atendente_id, tipo) VALUES (p_contato, auth.uid(), 'encerrou');
  RETURN jsonb_build_object('ok', true);
END $$;

-- Nota interna e prioridade (o cliente nunca vê).
CREATE OR REPLACE FUNCTION public.wa_central_salvar(p_contato uuid, p_nota text, p_prioridade text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.wa_eh_atendente() THEN RAISE EXCEPTION 'Sem acesso à Central de Atendimento.'; END IF;
  IF p_prioridade IS NOT NULL AND p_prioridade NOT IN ('normal','alta') THEN RAISE EXCEPTION 'Prioridade inválida.'; END IF;
  UPDATE public.wa_contatos SET nota = CASE WHEN p_nota IS NULL THEN nota ELSE nullif(left(btrim(p_nota), 2000), '') END,
                                prioridade = coalesce(p_prioridade, prioridade)
   WHERE id = p_contato;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contato não encontrado.'; END IF;
  RETURN jsonb_build_object('ok', true);
END $$;

-- Dono: lista e cadastro de atendentes (por e-mail de um usuário que já existe no site).
CREATE OR REPLACE FUNCTION public.wa_painel_atendentes()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('usuario_id', a.usuario_id, 'nome', a.nome, 'ativo', a.ativo,
            'email', u.email, 'criado_em', a.criado_em,
            'em_atendimento', (SELECT count(*) FROM public.wa_contatos c WHERE c.atendente_id = a.usuario_id AND c.etapa = 'humano'))
          ORDER BY a.ativo DESC, a.nome)
     FROM public.wa_atendentes a JOIN public.usuarios u ON u.id = a.usuario_id), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_atendente_salvar(p_email text, p_nome text, p_ativo boolean DEFAULT true)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  SELECT u.id INTO v_id FROM public.usuarios u WHERE lower(u.email) = lower(btrim(p_email)) LIMIT 1;
  IF v_id IS NULL THEN RAISE EXCEPTION 'Nenhum usuário do site com este e-mail. Crie o acesso na Central de Acessos primeiro.'; END IF;
  INSERT INTO public.wa_atendentes (usuario_id, nome, ativo)
  VALUES (v_id, btrim(p_nome), coalesce(p_ativo, true))
  ON CONFLICT (usuario_id) DO UPDATE SET nome = EXCLUDED.nome, ativo = EXCLUDED.ativo;
  IF NOT coalesce(p_ativo, true) THEN
    UPDATE public.wa_contatos SET etapa = 'quer_humano', atendente_id = NULL WHERE atendente_id = v_id AND etapa = 'humano';
  END IF;
  RETURN jsonb_build_object('ok', true, 'usuario_id', v_id);
END $$;

DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.wa_eh_atendente()', 'public.wa_central_sou_atendente()', 'public.wa_central_lista(text, text)',
    'public.wa_central_conversa(uuid)', 'public.wa_central_assumir(uuid)', 'public.wa_central_devolver(uuid)',
    'public.wa_central_encerrar(uuid)', 'public.wa_central_salvar(uuid, text, text)', 'public.wa_painel_atendentes()',
    'public.wa_painel_atendente_salvar(text, text, boolean)']
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f);
  END LOOP;
END $$;

COMMIT;
