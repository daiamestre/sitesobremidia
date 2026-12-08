-- ============================================================================
-- F-403 · Atendimento automático por WhatsApp da SOBRE MÍDIA (pedido do dono, 08/12/2026)
-- Roda 24 h no Supabase (edge function whatsapp-webhook), sem PC ligado e sem Claude.
--
-- O que faz:
--   * Recebe as mensagens da Cloud API oficial da Meta e responde dentro da janela
--     grátis de 24 h (sem recontato, sem mensagem paga).
--   * Agente híbrido que aprende: roteiro com botões/lista -> memória de respostas
--     buscada por sentido (gte-small + pgvector) -> IA grátis só em pergunta nova.
--     Resposta da IA vira memória PENDENTE até o dono aprovar no painel
--     (/workspace/atendimento) ou, se ele ligar, aprovação automática.
--   * Memória sem dados pessoais; preços vão como {{chave}} lidos de wa_variaveis.
--   * Atendimento humano pelo OUTRO número da SOBRE MÍDIA (app comum): botão wa.me.
--
-- Aditivo: extensão vector, 5 tabelas novas (wa_*), funções novas. Não altera
-- tabela, política, RLS, RBAC ou RPC existente.
-- Visibilidade: ninguém lê as tabelas direto (RLS sem política). O webhook usa a
-- service role; o painel usa funções que exigem is_owner().
-- Impacto no Player: nenhum (não toca playlist, pareamento nem device token).
--
-- ROLLBACK:
--   DROP FUNCTION IF EXISTS public.wa_buscar_memoria(extensions.vector,double precision,int);
--   DROP FUNCTION IF EXISTS public.wa_painel_resumo();
--   DROP FUNCTION IF EXISTS public.wa_painel_conversa(uuid);
--   DROP FUNCTION IF EXISTS public.wa_painel_memoria(text);
--   DROP FUNCTION IF EXISTS public.wa_painel_memoria_decidir(uuid,text,text,text);
--   DROP FUNCTION IF EXISTS public.wa_painel_memoria_criar(text,text);
--   DROP FUNCTION IF EXISTS public.wa_painel_salvar_config(jsonb);
--   DROP FUNCTION IF EXISTS public.wa_painel_salvar_variavel(text,text,text);
--   DROP FUNCTION IF EXISTS public.wa_painel_apagar_variavel(text);
--   DROP FUNCTION IF EXISTS public.wa_painel_contato_etapa(uuid,text);
--   DROP TABLE IF EXISTS public.wa_mensagens;
--   DROP TABLE IF EXISTS public.wa_contatos;
--   DROP TABLE IF EXISTS public.wa_memoria;
--   DROP TABLE IF EXISTS public.wa_variaveis;
--   DROP TABLE IF EXISTS public.wa_config;
--   (a extensão vector pode ficar; não atrapalha nada)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- 1) Configuração (uma linha só)
CREATE TABLE IF NOT EXISTS public.wa_config (
  id                    int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ligado                boolean NOT NULL DEFAULT false,
  numero_humano         text,          -- segundo número da SOBRE MÍDIA (app comum), só dígitos com 55
  nome_humano           text NOT NULL DEFAULT 'nosso atendente',
  boas_vindas           text NOT NULL DEFAULT 'Olá! Aqui é o atendimento automático da SOBRE MÍDIA. Escolha uma opção abaixo ou escreva sua dúvida.',
  fora_do_menu          text NOT NULL DEFAULT 'Não encontrei essa resposta. Posso te passar para um atendente.',
  aprovacao_automatica  boolean NOT NULL DEFAULT false,
  usar_ia               boolean NOT NULL DEFAULT true,
  limiar                double precision NOT NULL DEFAULT 0.86 CHECK (limiar BETWEEN 0.5 AND 0.99),
  atualizado_em         timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.wa_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2) Variáveis (preços, cidade, site...). A memória guarda {{chave}}, nunca o valor.
CREATE TABLE IF NOT EXISTS public.wa_variaveis (
  chave          text PRIMARY KEY CHECK (chave ~ '^[a-z0-9_]{2,40}$'),
  valor          text NOT NULL DEFAULT '',
  descricao      text NOT NULL DEFAULT '',
  atualizado_em  timestamptz NOT NULL DEFAULT now()
);

-- 3) Memória de respostas (aprende com a IA e com o dono)
CREATE TABLE IF NOT EXISTS public.wa_memoria (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gatilho      text UNIQUE,   -- id de botão/lista do roteiro (ex.: menu_anunciar); null = só por sentido
  pergunta     text NOT NULL CHECK (length(pergunta) BETWEEN 2 AND 500),
  resposta     text NOT NULL CHECK (length(resposta) BETWEEN 2 AND 1500),
  embedding    extensions.vector(384),  -- calculado pelo webhook (gte-small); null = calcular
  status       text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovada','recusada')),
  origem       text NOT NULL DEFAULT 'ia' CHECK (origem IN ('roteiro','ia','dono')),
  usos         int NOT NULL DEFAULT 0,
  criado_em    timestamptz NOT NULL DEFAULT now(),
  decidido_em  timestamptz
);
CREATE INDEX IF NOT EXISTS wa_memoria_status_idx ON public.wa_memoria (status);
CREATE INDEX IF NOT EXISTS wa_memoria_embedding_idx ON public.wa_memoria
  USING hnsw (embedding extensions.vector_cosine_ops);

-- 4) Contatos (leads)
CREATE TABLE IF NOT EXISTS public.wa_contatos (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telefone            text NOT NULL UNIQUE CHECK (telefone ~ '^[0-9]{10,15}$'),
  nome                text,
  etapa               text NOT NULL DEFAULT 'novo' CHECK (etapa IN ('novo','conversando','quer_humano','atendido','parou')),
  interesse           text,
  ultima_mensagem_em  timestamptz NOT NULL DEFAULT now(),
  criado_em           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wa_contatos_ultima_idx ON public.wa_contatos (ultima_mensagem_em DESC);

-- 5) Mensagens (wa_message_id único = ignora a mesma mensagem repetida pela Meta)
CREATE TABLE IF NOT EXISTS public.wa_mensagens (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contato_id     uuid NOT NULL REFERENCES public.wa_contatos(id) ON DELETE CASCADE,
  direcao        text NOT NULL CHECK (direcao IN ('entrada','saida')),
  tipo           text NOT NULL DEFAULT 'texto',
  texto          text NOT NULL DEFAULT '',
  origem         text NOT NULL DEFAULT 'cliente' CHECK (origem IN ('cliente','roteiro','memoria','ia','humano','sistema')),
  memoria_id     uuid REFERENCES public.wa_memoria(id) ON DELETE SET NULL,
  wa_message_id  text UNIQUE,
  envio_ok       boolean,
  envio_erro     text,
  criado_em      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wa_mensagens_contato_idx ON public.wa_mensagens (contato_id, criado_em);

-- RLS ligado e SEM política: só service role (webhook) e funções do dono.
ALTER TABLE public.wa_config    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_variaveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_memoria   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_contatos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_mensagens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_config, public.wa_variaveis, public.wa_memoria, public.wa_contatos, public.wa_mensagens FROM anon, authenticated;

-- 6) Busca por sentido (só o webhook chama)
CREATE OR REPLACE FUNCTION public.wa_buscar_memoria(p_embedding extensions.vector, p_limiar double precision DEFAULT 0.86, p_qtd int DEFAULT 3)
RETURNS TABLE (id uuid, pergunta text, resposta text, similaridade double precision)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public','extensions','pg_temp' AS $$
  SELECT m.id, m.pergunta, m.resposta, 1 - (m.embedding <=> p_embedding) AS similaridade
  FROM public.wa_memoria m
  WHERE m.status = 'aprovada' AND m.embedding IS NOT NULL
    AND 1 - (m.embedding <=> p_embedding) >= p_limiar
  ORDER BY m.embedding <=> p_embedding
  LIMIT least(greatest(coalesce(p_qtd, 3), 1), 10);
$$;
REVOKE ALL ON FUNCTION public.wa_buscar_memoria(extensions.vector,double precision,int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wa_buscar_memoria(extensions.vector,double precision,int) TO service_role;

-- 7) Painel do dono
CREATE OR REPLACE FUNCTION public.wa_painel_resumo()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  RETURN jsonb_build_object(
    'config', (SELECT to_jsonb(c) - 'id' FROM public.wa_config c WHERE id = 1),
    'variaveis', coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY v.chave) FROM public.wa_variaveis v), '[]'::jsonb),
    'pendentes', (SELECT count(*) FROM public.wa_memoria WHERE status = 'pendente'),
    'contatos', coalesce((SELECT jsonb_agg(x ORDER BY x->>'ultima_mensagem_em' DESC) FROM (
       SELECT to_jsonb(c) || jsonb_build_object(
         'ultima', (SELECT left(m.texto, 120) FROM public.wa_mensagens m WHERE m.contato_id = c.id ORDER BY m.criado_em DESC LIMIT 1),
         'total', (SELECT count(*) FROM public.wa_mensagens m WHERE m.contato_id = c.id)) AS x
       FROM public.wa_contatos c ORDER BY c.ultima_mensagem_em DESC LIMIT 200) s), '[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_conversa(p_contato uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  RETURN coalesce((SELECT jsonb_agg(to_jsonb(m) - 'wa_message_id' ORDER BY m.criado_em) FROM (
    SELECT * FROM public.wa_mensagens WHERE contato_id = p_contato ORDER BY criado_em DESC LIMIT 300) m), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_memoria(p_status text DEFAULT 'pendente')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  RETURN coalesce((SELECT jsonb_agg(to_jsonb(m) ORDER BY m.criado_em DESC) FROM (
    SELECT id, gatilho, pergunta, resposta, status, origem, usos, criado_em, decidido_em, (embedding IS NOT NULL) AS indexada
    FROM public.wa_memoria WHERE p_status IS NULL OR status = p_status ORDER BY criado_em DESC LIMIT 500) m), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_memoria_decidir(p_id uuid, p_status text, p_resposta text DEFAULT NULL, p_pergunta text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
DECLARE r public.wa_memoria;
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  IF p_status NOT IN ('pendente','aprovada','recusada') THEN RAISE EXCEPTION 'Status inválido.'; END IF;
  UPDATE public.wa_memoria SET
    status = p_status,
    resposta = coalesce(nullif(btrim(p_resposta), ''), resposta),
    pergunta = coalesce(nullif(btrim(p_pergunta), ''), pergunta),
    -- pergunta mudou: recalcular o sentido
    embedding = CASE WHEN nullif(btrim(p_pergunta), '') IS NOT NULL AND btrim(p_pergunta) <> pergunta THEN NULL ELSE embedding END,
    decidido_em = now()
  WHERE id = p_id RETURNING * INTO r;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Resposta não encontrada.'; END IF;
  RETURN jsonb_build_object('id', r.id, 'status', r.status);
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_memoria_criar(p_pergunta text, p_resposta text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  INSERT INTO public.wa_memoria (pergunta, resposta, status, origem, decidido_em)
  VALUES (btrim(p_pergunta), btrim(p_resposta), 'aprovada', 'dono', now()) RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id);
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_salvar_config(p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
DECLARE v_num text;
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  v_num := nullif(regexp_replace(coalesce(p->>'numero_humano', ''), '[^0-9]', '', 'g'), '');
  IF v_num IS NOT NULL AND length(v_num) IN (10, 11) THEN v_num := '55' || v_num; END IF;
  IF v_num IS NOT NULL AND v_num !~ '^55[0-9]{10,11}$' THEN RAISE EXCEPTION 'Número do atendente inválido (use DDD + número).'; END IF;
  UPDATE public.wa_config SET
    ligado = coalesce((p->>'ligado')::boolean, ligado),
    numero_humano = CASE WHEN p ? 'numero_humano' THEN v_num ELSE numero_humano END,
    nome_humano = coalesce(nullif(btrim(p->>'nome_humano'), ''), nome_humano),
    boas_vindas = coalesce(nullif(btrim(p->>'boas_vindas'), ''), boas_vindas),
    fora_do_menu = coalesce(nullif(btrim(p->>'fora_do_menu'), ''), fora_do_menu),
    aprovacao_automatica = coalesce((p->>'aprovacao_automatica')::boolean, aprovacao_automatica),
    usar_ia = coalesce((p->>'usar_ia')::boolean, usar_ia),
    limiar = coalesce((p->>'limiar')::double precision, limiar),
    atualizado_em = now()
  WHERE id = 1;
  RETURN (SELECT to_jsonb(c) - 'id' FROM public.wa_config c WHERE id = 1);
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_salvar_variavel(p_chave text, p_valor text, p_descricao text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  INSERT INTO public.wa_variaveis (chave, valor, descricao) VALUES (lower(btrim(p_chave)), coalesce(btrim(p_valor), ''), coalesce(btrim(p_descricao), ''))
  ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor,
    descricao = CASE WHEN p_descricao IS NULL THEN public.wa_variaveis.descricao ELSE excluded.descricao END, atualizado_em = now();
  RETURN jsonb_build_object('chave', lower(btrim(p_chave)));
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_apagar_variavel(p_chave text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  DELETE FROM public.wa_variaveis WHERE chave = p_chave;
END $$;

CREATE OR REPLACE FUNCTION public.wa_painel_contato_etapa(p_contato uuid, p_etapa text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $$
BEGIN
  IF NOT coalesce(public.is_owner(), false) THEN RAISE EXCEPTION 'Só o dono.'; END IF;
  UPDATE public.wa_contatos SET etapa = p_etapa WHERE id = p_contato;
END $$;

DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'wa_painel_resumo()', 'wa_painel_conversa(uuid)', 'wa_painel_memoria(text)',
    'wa_painel_memoria_decidir(uuid,text,text,text)', 'wa_painel_memoria_criar(text,text)',
    'wa_painel_salvar_config(jsonb)', 'wa_painel_salvar_variavel(text,text,text)',
    'wa_painel_apagar_variavel(text)', 'wa_painel_contato_etapa(uuid,text)']
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
END $$;

-- 8) Base inicial da SOBRE MÍDIA. Valores vazios: o dono preenche no painel.
--    Variável vazia na resposta vira "o atendente confirma" (nunca inventa preço).
INSERT INTO public.wa_variaveis (chave, valor, descricao) VALUES
  ('preco_anuncio_tela_mes', '', 'Preço do anúncio por tela, por mês (ex.: R$ 149,90)'),
  ('preco_plano_gestor_tela', '', 'Preço para ter a própria tela no sistema, por tela (ex.: R$ 22,99)'),
  ('cidades_atendidas', '', 'Cidades onde há telas (ex.: Arapiraca e região)'),
  ('horario_atendente', 'de segunda a sexta, das 8h às 18h', 'Horário do atendimento humano'),
  ('site', '', 'Endereço do site para o cliente ver')
ON CONFLICT (chave) DO NOTHING;

INSERT INTO public.wa_memoria (gatilho, pergunta, resposta, status, origem, decidido_em) VALUES
  ('menu_anunciar', 'Como funciona para anunciar nas telas?',
   'Seu anúncio aparece nas telas da SOBRE MÍDIA em comércios de grande movimento, várias vezes por hora. Você escolhe as telas e o período; a gente pode criar a arte ou o vídeo. Valor: {{preco_anuncio_tela_mes}} por tela, por mês.',
   'aprovada', 'roteiro', now()),
  ('menu_telas_proprias', 'Quero ter minhas próprias telas no meu comércio',
   'Você usa uma TV ou monitor no seu comércio e controla tudo pelo painel da SOBRE MÍDIA: vídeos, ofertas, avisos e conteúdo automático (notícias, loterias, futebol). Valor: {{preco_plano_gestor_tela}} por tela.',
   'aprovada', 'roteiro', now()),
  ('menu_precos', 'Quais são os preços e planos?',
   'Anúncio nas nossas telas: {{preco_anuncio_tela_mes}} por tela, por mês. Ter a própria tela no sistema: {{preco_plano_gestor_tela}} por tela. Para um orçamento sob medida, fale com o atendente.',
   'aprovada', 'roteiro', now()),
  ('menu_onde', 'Onde ficam as telas?',
   'Temos telas em {{cidades_atendidas}}. O atendente envia a lista com os locais e o movimento de cada um.',
   'aprovada', 'roteiro', now()),
  ('menu_cliente', 'Já sou cliente e preciso de ajuda',
   'Para suporte de cliente (troca de arte, tela, cobrança), o atendente resolve com você. Toque em "Falar com atendente".',
   'aprovada', 'roteiro', now())
ON CONFLICT (gatilho) DO NOTHING;
