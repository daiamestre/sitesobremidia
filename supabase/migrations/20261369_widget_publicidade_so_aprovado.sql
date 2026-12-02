-- Decisão do dono (02/12/2026): o Widget de Publicidade mostra SÓ anúncios APROVADOS.
-- Partiu da definição VIVA de public.fn_widget_campanha_dados(uuid) (igual a 20261243:15-59).
-- Como era: "vigente" já exigia status APPROVED/ACTIVE + período + não apagada, e fn_widget_pode_exibir (usada por
--   fn_player_itens_da_playlist) já barrava o widget não vigente. MAS a lista "criativos" (URLs) saía para QUALQUER
--   status (DRAFT/REVIEW/PAUSED/FINISHED/apagada) dentro do config resolvido — se algum caminho ignorasse "vigente",
--   o criativo não aprovado aparecia na tela.
-- O que muda: "criativos" só vem preenchido quando a campanha está aprovada e no período (mesma regra de "vigente").
--   Fora disso vem [] e o widget mostra o estado "Anuncie aqui" / é barrado pelo fn_widget_pode_exibir, como hoje.
--   APPROVED e ACTIVE contam como aprovados (ACTIVE = aprovada e já no ar/paga; tirar ACTIVE derrubaria campanha paga).
--   Mesma regra do painel: STATUS_CAMPANHA_NO_AR = ['APPROVED','ACTIVE'] em src/lib/campanhaWidget.ts.
-- Formato do JSON igual (id, titulo, status, data_inicio, data_fim, vigente, criativos): Player e painel não mudam.
-- Simulação (02/12/2026, transação desfeita): ver relatório do AGENTE A.
--
-- ROLLBACK: recriar a função com o corpo de 20261243:15-49 (criativos sem o filtro "AND d.vigente").

CREATE OR REPLACE FUNCTION public.fn_widget_campanha_dados(p_campanha_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
    SELECT jsonb_build_object(
        'id', d.id,
        'titulo', d.titulo,
        'status', d.status,
        'data_inicio', d.data_inicio,
        'data_fim', d.data_fim,
        'vigente', d.vigente,
        'criativos', CASE WHEN d.vigente THEN COALESCE((
            SELECT jsonb_agg(x.url ORDER BY x.created_at, x.url)
            FROM (
                SELECT m.created_at,
                       'https://bhwsybgsyvvhqtkdqozb.supabase.co/storage/v1/object/public/campanhas_midia/' || m.storage_path AS url
                FROM public.campanha_midias m
                WHERE m.campanha_id = d.id
                  AND (m.content_type ILIKE 'image/%'
                       OR (m.content_type IS NULL AND m.storage_path ~* '\.(png|jpe?g|webp|gif)$'))
                ORDER BY m.created_at
                LIMIT 6
            ) x
        ), '[]'::jsonb) ELSE '[]'::jsonb END
    )
    FROM (
        SELECT c.id, c.titulo, c.status, c.data_inicio, c.data_fim,
               (c.status IN ('APPROVED', 'ACTIVE') AND c.deleted_at IS NULL
                AND (now() AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN c.data_inicio AND c.data_fim) AS vigente
        FROM public.campanhas c
        WHERE c.id = p_campanha_id
    ) d;
$function$;

REVOKE ALL ON FUNCTION public.fn_widget_campanha_dados(uuid) FROM PUBLIC, anon, authenticated;
