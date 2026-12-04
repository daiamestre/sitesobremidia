-- F-387 — Anunciante troca a arte de uma campanha recusada (rascunho) pelo portal.
-- Motivo: a recusa (F-386) devolve a campanha para DRAFT, mas campanha_midias não tinha política de DELETE:
--   o anunciante só conseguia ACRESCENTAR arte, e a arte recusada continuava indo para o operador.
-- Aditivo: só uma política PERMISSIVE de DELETE, limitada a campanha DRAFT da mesma empresa.
--   A RESTRICTIVE cmidias_so_campanha_visivel continua valendo (o cliente só vê a própria campanha).
-- Impacto no Player: nenhum (o Player não lê campanha_midias de campanha em rascunho).
-- ROLLBACK: DROP POLICY IF EXISTS cmidias_delete_rascunho ON public.campanha_midias;
DROP POLICY IF EXISTS cmidias_delete_rascunho ON public.campanha_midias;
CREATE POLICY cmidias_delete_rascunho ON public.campanha_midias
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.campanhas c
    WHERE c.id = campanha_midias.campanha_id
      AND c.status = 'DRAFT'
      AND c.deleted_at IS NULL
      AND c.empresa_operadora_id = public.get_user_empresa_operadora_id(auth.uid())
  ));
