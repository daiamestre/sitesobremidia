-- Definição VIVA antes da F-393 (rollback)
ALTER POLICY externo_so_o_permitido ON public.screens USING ((NOT ( SELECT fn_perfil_cliente_externo() AS fn_perfil_cliente_externo)) OR (tipo_tela = 'PARCEIRA'::text) OR (user_id = ( SELECT auth.uid() AS uid)) OR fn_tela_exibiu_midia_do_usuario(id));
DROP FUNCTION IF EXISTS public.fn_tela_e_do_meu_cliente(uuid);
