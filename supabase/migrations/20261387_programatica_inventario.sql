-- Programática DOOH (2.14), parte 1 e 2: inventário disponível por ponto e deals diretos.
-- Nada aqui é lido pelo Player: tabela nova + 3 RPCs novas. Nenhuma tela atual muda.
-- Público estimado é só AGREGADO por ponto (LGPD): nenhum dado pessoal.

-- ---------- Deals diretos (venda direta de espaço, sem SSP) ----------
CREATE TABLE IF NOT EXISTS public.programatica_deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_operadora_id uuid NOT NULL,
  ponto_id uuid NOT NULL REFERENCES public.pontos(id) ON DELETE CASCADE,
  comprador text NOT NULL CHECK (length(trim(comprador)) > 0),
  contato text,
  data_inicio date NOT NULL,
  data_fim date NOT NULL,
  cotas integer NOT NULL DEFAULT 1 CHECK (cotas BETWEEN 1 AND 30),
  valor numeric(12,2) NOT NULL DEFAULT 0 CHECK (valor >= 0),
  status text NOT NULL DEFAULT 'PROPOSTO' CHECK (status IN ('PROPOSTO','ACEITO','RECUSADO','CANCELADO')),
  observacao text,
  criado_por uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (data_fim >= data_inicio)
);
CREATE INDEX IF NOT EXISTS programatica_deals_empresa_idx ON public.programatica_deals (empresa_operadora_id, status);
CREATE INDEX IF NOT EXISTS programatica_deals_ponto_idx ON public.programatica_deals (ponto_id, data_inicio, data_fim);

ALTER TABLE public.programatica_deals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS programatica_deals_select ON public.programatica_deals;
CREATE POLICY programatica_deals_select ON public.programatica_deals FOR SELECT TO authenticated
  USING (empresa_operadora_id = (SELECT public.get_user_empresa_operadora_id(auth.uid())) AND public.is_internal_role());
-- escrita só pelas RPCs abaixo (SECURITY DEFINER), que conferem empresa, papel e vaga
REVOKE INSERT, UPDATE, DELETE ON public.programatica_deals FROM anon, authenticated;

-- ---------- Inventário disponível ----------
-- Cotas por ponto no período: cada campanha ACTIVE/APPROVED ligada ao ponto (campanha_telas) e com datas
-- sobrepostas ocupa 1 cota; cada deal ACEITO ocupa as cotas dele. p_cotas = cotas vendáveis por ponto
-- (padrão 8 = plano sistema, ciclo de 2:40 com 8 mídias de até 30 s).
CREATE OR REPLACE FUNCTION public.fn_programatica_inventario(p_inicio date DEFAULT current_date, p_fim date DEFAULT (current_date + 30), p_cotas integer DEFAULT 8)
RETURNS TABLE (
  ponto_id uuid, nome text, categoria text, cidade text, estado text,
  telas integer, telas_online integer, valor_anuncio numeric, publico_estimado_dia integer,
  campanhas integer, deals_aceitos integer, cotas_total integer, cotas_ocupadas integer, cotas_livres integer,
  ocupacao_pct numeric, publico_periodo bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_emp uuid := public.get_user_empresa_operadora_id(auth.uid());
  v_dias integer;
BEGIN
  IF v_emp IS NULL OR NOT public.is_internal_role() THEN
    RAISE EXCEPTION 'sem permissão' USING ERRCODE = '42501';
  END IF;
  IF p_fim < p_inicio OR p_fim - p_inicio > 366 THEN
    RAISE EXCEPTION 'período inválido (máx. 1 ano)' USING ERRCODE = '22023';
  END IF;
  p_cotas := greatest(1, least(coalesce(p_cotas, 8), 30));
  v_dias := p_fim - p_inicio + 1;

  RETURN QUERY
  WITH tel AS (
    SELECT s.ponto_id,
           count(*)::int AS telas,
           count(*) FILTER (WHERE s.last_ping_at > now() - interval '10 minutes')::int AS online
    FROM screens s
    WHERE s.empresa_operadora_id = v_emp AND coalesce(s.is_active, true)
    GROUP BY s.ponto_id
  ), camp AS (
    SELECT ct.ponto_id, count(DISTINCT c.id)::int AS n
    FROM campanha_telas ct
    JOIN campanhas c ON c.id = ct.campanha_id
    WHERE c.empresa_operadora_id = v_emp AND c.deleted_at IS NULL
      AND c.status IN ('ACTIVE','APPROVED')
      AND coalesce(c.data_inicio, '-infinity'::date) <= p_fim
      AND coalesce(c.data_fim, 'infinity'::date) >= p_inicio
    GROUP BY ct.ponto_id
  ), dl AS (
    SELECT d.ponto_id, count(*)::int AS n, sum(d.cotas)::int AS cotas
    FROM programatica_deals d
    WHERE d.empresa_operadora_id = v_emp AND d.status = 'ACEITO'
      AND d.data_inicio <= p_fim AND d.data_fim >= p_inicio
    GROUP BY d.ponto_id
  )
  SELECT p.id, p.nome::text, p.categoria::text, p.cidade::text, p.estado::text,
         coalesce(t.telas, 0), coalesce(t.online, 0),
         p.valor_anuncio::numeric, p.publico_estimado_dia::int,
         coalesce(c.n, 0), coalesce(d.n, 0),
         p_cotas,
         least(p_cotas, coalesce(c.n, 0) + coalesce(d.cotas, 0)),
         greatest(0, p_cotas - coalesce(c.n, 0) - coalesce(d.cotas, 0)),
         round(100.0 * least(p_cotas, coalesce(c.n, 0) + coalesce(d.cotas, 0)) / p_cotas, 1),
         (coalesce(p.publico_estimado_dia, 0)::bigint * v_dias)
  FROM pontos p
  LEFT JOIN tel t ON t.ponto_id = p.id
  LEFT JOIN camp c ON c.ponto_id = p.id
  LEFT JOIN dl d ON d.ponto_id = p.id
  WHERE p.empresa_operadora_id = v_emp AND p.deleted_at IS NULL AND coalesce(p.ativo, true)
  ORDER BY 14 DESC, p.nome;
END;
$$;

-- ---------- Propor deal (confere vaga) ----------
CREATE OR REPLACE FUNCTION public.fn_programatica_propor_deal(p_ponto_id uuid, p_comprador text, p_inicio date, p_fim date,
  p_cotas integer DEFAULT 1, p_valor numeric DEFAULT 0, p_contato text DEFAULT NULL, p_observacao text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_emp uuid := public.get_user_empresa_operadora_id(auth.uid());
  v_livres integer;
  v_id uuid;
BEGIN
  IF v_emp IS NULL OR NOT public.is_internal_role() THEN
    RAISE EXCEPTION 'sem permissão' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pontos WHERE id = p_ponto_id AND empresa_operadora_id = v_emp AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'ponto não encontrado' USING ERRCODE = 'P0002';
  END IF;
  IF coalesce(trim(p_comprador), '') = '' THEN
    RAISE EXCEPTION 'informe o comprador' USING ERRCODE = '22023';
  END IF;
  SELECT i.cotas_livres INTO v_livres FROM public.fn_programatica_inventario(p_inicio, p_fim) i WHERE i.ponto_id = p_ponto_id;
  IF coalesce(v_livres, 0) < greatest(coalesce(p_cotas, 1), 1) THEN
    RAISE EXCEPTION 'sem cotas livres no período (livres: %)', coalesce(v_livres, 0) USING ERRCODE = '23514';
  END IF;
  INSERT INTO programatica_deals (empresa_operadora_id, ponto_id, comprador, contato, data_inicio, data_fim, cotas, valor, observacao)
  VALUES (v_emp, p_ponto_id, trim(p_comprador), nullif(trim(coalesce(p_contato, '')), ''), p_inicio, p_fim,
          greatest(coalesce(p_cotas, 1), 1), greatest(coalesce(p_valor, 0), 0), nullif(trim(coalesce(p_observacao, '')), ''))
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- ---------- Mudar status do deal (aceitar confere a vaga de novo) ----------
CREATE OR REPLACE FUNCTION public.fn_programatica_status_deal(p_deal_id uuid, p_status text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_emp uuid := public.get_user_empresa_operadora_id(auth.uid());
  d programatica_deals%ROWTYPE;
  v_livres integer;
BEGIN
  IF v_emp IS NULL OR NOT public.is_internal_role() THEN
    RAISE EXCEPTION 'sem permissão' USING ERRCODE = '42501';
  END IF;
  IF p_status NOT IN ('ACEITO','RECUSADO','CANCELADO') THEN
    RAISE EXCEPTION 'status inválido' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO d FROM programatica_deals WHERE id = p_deal_id AND empresa_operadora_id = v_emp FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'deal não encontrado' USING ERRCODE = 'P0002'; END IF;
  IF d.status = p_status THEN RETURN d.status; END IF;
  IF d.status IN ('RECUSADO','CANCELADO') THEN
    RAISE EXCEPTION 'deal já encerrado' USING ERRCODE = '22023';
  END IF;
  IF p_status = 'ACEITO' THEN
    SELECT i.cotas_livres INTO v_livres FROM public.fn_programatica_inventario(d.data_inicio, d.data_fim) i WHERE i.ponto_id = d.ponto_id;
    IF coalesce(v_livres, 0) < d.cotas THEN
      RAISE EXCEPTION 'sem cotas livres para aceitar (livres: %)', coalesce(v_livres, 0) USING ERRCODE = '23514';
    END IF;
  END IF;
  UPDATE programatica_deals SET status = p_status, updated_at = now() WHERE id = p_deal_id;
  RETURN p_status;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_programatica_inventario(date, date, integer) FROM public, anon;
REVOKE ALL ON FUNCTION public.fn_programatica_propor_deal(uuid, text, date, date, integer, numeric, text, text) FROM public, anon;
REVOKE ALL ON FUNCTION public.fn_programatica_status_deal(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.fn_programatica_inventario(date, date, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_programatica_propor_deal(uuid, text, date, date, integer, numeric, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_programatica_status_deal(uuid, text) TO authenticated;
