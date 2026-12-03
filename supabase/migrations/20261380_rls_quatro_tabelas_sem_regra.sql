-- 4 tabelas com RLS ligada e nenhuma regra: o site lia e voltava sempre vazio
-- (menu de admin, telas no NOC/BI, lançamentos no Financeiro Plus).
-- Abre só a LEITURA, por empresa e perfil. Escrita continua só pelo servidor.

-- user_roles: cada um lê só os próprios papéis
REVOKE ALL ON public.user_roles FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.user_roles FROM authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
DROP POLICY IF EXISTS user_roles_select_proprio ON public.user_roles;
CREATE POLICY user_roles_select_proprio ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- players: equipe interna lê os players da própria empresa
REVOKE ALL ON public.players FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.players FROM authenticated;
GRANT SELECT ON public.players TO authenticated;
DROP POLICY IF EXISTS players_select_equipe ON public.players;
CREATE POLICY players_select_equipe ON public.players
  FOR SELECT TO authenticated
  USING ((SELECT public.is_internal_role())
         AND empresa_operadora_id = (SELECT public.get_user_empresa_operadora_id(auth.uid())));

-- financeiro_lancamentos e conciliacoes: só perfis do financeiro, da própria empresa
REVOKE ALL ON public.financeiro_lancamentos FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.financeiro_lancamentos FROM authenticated;
GRANT SELECT ON public.financeiro_lancamentos TO authenticated;
DROP POLICY IF EXISTS fin_lanc_select_financeiro ON public.financeiro_lancamentos;
CREATE POLICY fin_lanc_select_financeiro ON public.financeiro_lancamentos
  FOR SELECT TO authenticated
  USING ((SELECT public.get_user_role()) IN ('OWNER','ADMIN','GESTOR','GERENTE','FINANCEIRO')
         AND empresa_operadora_id = (SELECT public.get_user_empresa_operadora_id(auth.uid())));

REVOKE ALL ON public.conciliacoes FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.conciliacoes FROM authenticated;
GRANT SELECT ON public.conciliacoes TO authenticated;
DROP POLICY IF EXISTS conciliacoes_select_financeiro ON public.conciliacoes;
CREATE POLICY conciliacoes_select_financeiro ON public.conciliacoes
  FOR SELECT TO authenticated
  USING ((SELECT public.get_user_role()) IN ('OWNER','ADMIN','GESTOR','GERENTE','FINANCEIRO')
         AND empresa_operadora_id = (SELECT public.get_user_empresa_operadora_id(auth.uid())));
