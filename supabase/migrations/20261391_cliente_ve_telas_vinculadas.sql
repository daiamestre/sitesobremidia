-- F-393 · Cliente vê as telas vinculadas a ele (screens.cliente_id) — NÃO APLICADA, aguarda OK do dono
-- Motivo: Hotel Maxsuel (cliente a00bb678) tem 4 telas com cliente_id preenchido,
--   mas a RLS de cliente externo ignorava cliente_id; o cliente via 0 das 4.
-- Aditivo: só ACRESCENTA um OU na política restritiva; nada que era visto deixa de ser.
-- Player: não muda (política só do papel authenticated; get_player_playlist_for_screen intacta).
-- ROLLBACK: docs/engineering/evidence/F-393_maxsuel_cliente/policy_antes.sql
--   ALTER POLICY externo_so_o_permitido ON public.screens USING ((NOT ( SELECT fn_perfil_cliente_externo() AS fn_perfil_cliente_externo)) OR (tipo_tela = 'PARCEIRA'::text) OR (user_id = ( SELECT auth.uid() AS uid)) OR fn_tela_exibiu_midia_do_usuario(id));
--   DROP FUNCTION IF EXISTS public.fn_tela_e_do_meu_cliente(uuid);

CREATE OR REPLACE FUNCTION public.fn_tela_e_do_meu_cliente(p_cliente uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $f$
  SELECT p_cliente IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.usuarios u
     WHERE u.id = auth.uid() AND u.deleted_at IS NULL AND u.cliente_id = p_cliente);
$f$;
REVOKE ALL ON FUNCTION public.fn_tela_e_do_meu_cliente(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_tela_e_do_meu_cliente(uuid) TO authenticated;

ALTER POLICY externo_so_o_permitido ON public.screens
  USING (((NOT ( SELECT fn_perfil_cliente_externo() AS fn_perfil_cliente_externo)) OR (tipo_tela = 'PARCEIRA'::text) OR (user_id = ( SELECT auth.uid() AS uid)) OR fn_tela_exibiu_midia_do_usuario(id)) OR fn_tela_e_do_meu_cliente(cliente_id));
