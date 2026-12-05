-- F-398 (8.6): o anunciante pode tirar uma tela da campanha enquanto ela é rascunho.
-- Motivo: campanha_telas só tinha INSERT/SELECT; sem regra de DELETE ninguém conseguia remover tela escolhida errada.
-- Aditivo: só cria UMA política nova de DELETE, igual à cmidias_delete_rascunho (já no ar), restrita a campanha
--   DRAFT, não apagada, da mesma empresa e do mesmo cliente. A restritiva ctelas_so_campanha_visivel continua valendo.
-- Impacto no Player: nenhum (o Player não apaga campanha_telas e a leitura não muda).
-- ROLLBACK: DROP POLICY IF EXISTS ctelas_delete_rascunho ON public.campanha_telas;

DROP POLICY IF EXISTS ctelas_delete_rascunho ON public.campanha_telas;
CREATE POLICY ctelas_delete_rascunho ON public.campanha_telas
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.campanhas c
     WHERE c.id = campanha_telas.campanha_id
       AND c.status::text = 'DRAFT'
       AND c.deleted_at IS NULL
       AND c.empresa_operadora_id = get_user_empresa_operadora_id(auth.uid())
       AND c.cliente_id = get_user_cliente_id()
  ));
