-- F-385 — Funções SECURITY DEFINER do schema public que qualquer visitante sem login (papel anon) podia executar.
-- Achado: 147 de 395 funções SECURITY DEFINER aceitavam EXECUTE do anon (quase todas pelo grant a PUBLIC que o
-- Postgres dá por padrão a toda função nova). Ficam abertas a anônimo só as que precisam (lista B abaixo).
--
-- O QUE MUDA (só permissão; nenhum corpo de função é alterado):
--   A) 110 assinaturas (109 nomes) perdem EXECUTE de PUBLIC e anon. authenticated e service_role continuam
--      (o painel logado e as Edge Functions que repassam o token do usuário seguem iguais).
--      Funções de gatilho (RETURNS trigger) entram na lista: o Postgres não confere EXECUTE quando o gatilho dispara,
--      então inserir/alterar linhas continua funcionando para qualquer papel.
--   B) Continuam executáveis por anon (37 assinaturas), de propósito:
--      • Player Android (comercial 5.7.10 e anteriores) e player web: get_player_playlist_for_screen (intocada),
--        get_player_layout_for_screen, get_player_radio_for_screen, get_authorized_screens_for_player,
--        player_unpair_screen, admin_unpair_screen, fn_player_registrar_exibicoes(_v2),
--        fn_player_registrar_desempenho_video, fn_player_report_telemetry, fn_device_bind, fn_device_attest,
--        get_latest_app_release(_v2), pulse_screen e report_error (aparelhos antigos).
--      • Pareamento da tela: fn_request_pairing_code, fn_check_pairing_status.
--      • Páginas públicas do site: fn_rede_presenca, fn_rede_publica (mapa da rede na página inicial),
--        rpc_get_public_billing (/cobranca), tabloide_portal (/ofertas/:slug), solicitar_reset_senha (esqueci a senha).
--      • Usadas em POLICIES aplicadas a anon/public, em DEFAULT de coluna ou dentro de gatilhos SECURITY INVOKER
--        (sem EXECUTE a consulta do anônimo daria erro em vez de vir vazia): can_access_midia, get_user_cliente_id,
--        get_user_representante_id, get_user_role, get_user_tenant_id, is_central_privileged, is_owner,
--        fn_eh_owner_ou_admin.
--   C) Privilégio padrão: função NOVA criada pelo postgres no schema public deixa de nascer aberta a anon/PUBLIC
--      (authenticated e service_role continuam recebendo pelo padrão do Supabase). O schema extensions mantém o
--      comportamento antigo (PUBLIC) para extensões futuras. Consequência: RPC nova que o Player ou página pública
--      chame sem login precisa de `GRANT EXECUTE ... TO anon` explícito (como já fazem 20261373 e 20261376).
--
-- Aditivo: nada é criado nem apagado; só permissões.
-- Impacto no Player: nenhum. Todas as RPCs do Player 5.7.10 (e anteriores desde 5.6.5) seguem com anon; as demais
-- funções que o Player chama já eram só authenticated antes desta migração.
--
-- ROLLBACK (devolve exatamente o acesso anterior):
--   DO $$ DECLARE f record; BEGIN
--     FOR f IN SELECT p.oid::regprocedure AS assinatura FROM pg_proc p
--              WHERE p.pronamespace = 'public'::regnamespace AND p.prosecdef AND p.proname = ANY (<lista A>)
--     LOOP EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO PUBLIC, anon', f.assinatura); END LOOP; END $$;
--   ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT EXECUTE ON FUNCTIONS TO PUBLIC;
--   ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon;
--   ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA extensions REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
--   (Lista anterior completa com os grants: docs/engineering/evidence/F-385_funcoes_definer_anon/antes_acl.sql)

-- A) Sai o acesso anônimo.
DO $$
DECLARE f record; n int := 0;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS assinatura FROM pg_proc p
            WHERE p.pronamespace = 'public'::regnamespace AND p.prosecdef AND p.proname = ANY (ARRAY[
              'adicionar_midia_playlist', 'aprovar_expansao', 'atualizar_preco_produto',
              'atualizar_usuario_corporativo', 'auditar_alteracao_usuario', 'calcular_preco_onboarding',
              'can_access_client_data', 'can_read_contrato', 'check_meu_perfil_update',
              'concluir_troca_senha_obrigatoria', 'confirmar_video_playlist_pago',
              'content_seed_biblioteca_pastas_padrao', 'criar_contrato_onboarding', 'criar_playlist_cliente',
              'criar_ponto_parceiro_prospeccao', 'criar_usuario_corporativo', 'decidir_reset_senha',
              'desbloquear_cliente', 'despublicar_playlist_do_ponto', 'enforce_admin_permission',
              'fn_assinar_contrato', 'fn_cadastrar_cliente_com_contrato', 'fn_cadastrar_ponto_parceiro_com_contrato',
              'fn_campanhas_touch_playlists', 'fn_can_access_data', 'fn_can_login', 'fn_criar_cobranca_jit_expansao',
              'fn_criar_nova_versao_contrato_template', 'fn_definir_contrato_template_padrao', 'fn_device_revoke',
              'fn_excluir_contrato_atomo', 'fn_excluir_contrato_template', 'fn_get_user_security_context',
              'fn_guard_approval_concurrency', 'fn_ofertas_touch_playlists', 'fn_player_can_access_screen_text',
              'fn_pontos_stamp_tenant', 'fn_r2_validate_object_scope', 'fn_registrar_visualizacao_assinatura',
              'fn_set_codigo_publico', 'fn_toggle_contrato_template_ativo',
              'fn_trg_proteger_contrato_template_aplicado', 'fn_widgets_touch_playlists', 'gerenciar_autonomia',
              'get_central_acessos_dashboard', 'get_current_user_tenant_ids', 'get_kpis_portal_anunciante',
              'get_kpis_prospeccao_representante', 'get_my_admin_permissions', 'get_solicitacao_aprovacao',
              'get_tenant_id', 'get_user_empresa_operadora_id', 'handle_conversa_mensagem_insert', 'handle_new_user',
              'handle_notificacao_audit', 'handle_solicitacao_acesso_update', 'handle_solicitacao_central_update',
              'handle_updated_at', 'has_role', 'is_active_user', 'is_conversa_participante', 'is_internal_role',
              'is_owner_or_admin', 'listar_equipe_cliente', 'listar_estabelecimentos_disponiveis',
              'listar_pontos_contratados', 'listar_pontos_para_anunciar', 'listar_repasses_parceiro',
              'listar_usuarios_central', 'normalize_playback_log', 'notificar_owner_nova_solicitacao_acesso',
              'pode_gerenciar_representantes', 'prevent_self_escalation', 'prevent_usuario_insert_forgery',
              'provisionar_usuario_corporativo', 'publicar_playlist_cliente', 'publicar_playlist_no_ponto',
              'rejeitar_expansao', 'release_screen_device', 'selecionar_pontos_prospeccao',
              'solicitacao_decisao_autor', 'solicitar_expansao', 'solicitar_novo_ponto', 'submit_campanha_to_review',
              'suporte_eh_atendente', 'tg_fatura_quitada_resolve_avisos', 'tg_fluxo_comissao', 'tg_fluxo_conta',
              'trg_audita_conta_criada', 'trg_codigo_operacional_conta', 'trg_codigo_operacional_tela',
              'trg_concilia_pagamento', 'trg_concilia_pagamento_com_repasse', 'trg_contas_receber_public_identifier',
              'trg_contas_receber_saldo', 'trg_dispatch_communication_job', 'trg_fn_anuncio_pago',
              'trg_fn_jobs_aviso_cliente', 'trg_fn_media_limite_gestor', 'trg_fn_midia_analisada',
              'trg_fn_reavaliar_bloqueio_pagamento', 'trg_fn_regras_financeiras_operacionais',
              'trg_fn_remote_commands_launcher_so_admin', 'trg_fn_screens_aplica_na_hora',
              'trg_fn_screens_empresa_padrao', 'trg_fn_screens_gestor_paga', 'trg_seed_regras_cobranca',
              'trg_valida_integridade_pagamento', 'vincular_pontos_playlist'            ])
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', f.assinatura);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f.assinatura);
    n := n + 1;
  END LOOP;
  RAISE NOTICE 'F-385: % funções fecharam para anon', n;
END $$;

-- C) Funções novas não nascem abertas a anônimo.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA extensions GRANT EXECUTE ON FUNCTIONS TO PUBLIC;

-- Trava: as funções públicas de propósito (lista B) têm de continuar executáveis por anon.
DO $$
DECLARE faltando text;
BEGIN
  SELECT string_agg(p.oid::regprocedure::text, ', ') INTO faltando FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace AND p.proname = ANY (ARRAY[
              'get_player_playlist_for_screen', 'get_player_layout_for_screen', 'get_player_radio_for_screen',
              'get_authorized_screens_for_player', 'player_unpair_screen', 'admin_unpair_screen',
              'fn_player_registrar_exibicoes', 'fn_player_registrar_exibicoes_v2',
              'fn_player_registrar_desempenho_video', 'fn_player_report_telemetry', 'fn_device_bind',
              'fn_device_attest', 'get_latest_app_release', 'get_latest_app_release_v2', 'pulse_screen',
              'report_error', 'fn_request_pairing_code', 'fn_check_pairing_status', 'fn_rede_presenca',
              'fn_rede_publica', 'rpc_get_public_billing', 'tabloide_portal', 'solicitar_reset_senha',
              'can_access_midia', 'get_user_cliente_id', 'get_user_representante_id', 'get_user_role',
              'get_user_tenant_id', 'is_central_privileged', 'is_owner', 'fn_eh_owner_ou_admin'     ]) AND NOT has_function_privilege('anon', p.oid, 'EXECUTE');
  IF faltando IS NOT NULL THEN
    RAISE EXCEPTION 'F-385: função pública perdeu o acesso anônimo: %', faltando;
  END IF;
END $$;
