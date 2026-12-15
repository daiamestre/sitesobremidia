-- F-397 — Link do aviso de nova solicitação de acesso apontava para plataforma.sobremidias.com.br (domínio inexistente) — 2026-12-05
-- O ajuste app.public_url não existe no banco, então o COALESCE sempre caía no domínio morto.
-- ADITIVO: só troca o domínio padrão pelo site real (sitesobremidia.vercel.app). Resto da função idêntico ao que está no ar.
-- IMPACTO NO PLAYER: nenhum.
-- ROLLBACK: rodar de novo a definição anterior, guardada em docs/engineering/evidence/F-397_links_email/antes.sql
CREATE OR REPLACE FUNCTION public.notificar_owner_nova_solicitacao_acesso()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_tenant uuid := NEW.empresa_operadora_id;
  v_origem text := CASE WHEN NEW.origem = 'CRIACAO_CORPORATIVA' THEN 'Criação corporativa (OWNER/ADMIN)' ELSE 'Cadastro no site' END;
  v_perfil_nome text;
  v_central_id uuid;
  v_app_url text := COALESCE(current_setting('app.public_url', true), 'https://sitesobremidia.vercel.app');
  r RECORD;
BEGIN
  IF NEW.status IS DISTINCT FROM 'PENDING' THEN
    RETURN NEW;
  END IF;

  -- Tenant efetivo: explícito → tenant de quem criou → NULL (operador único)
  IF v_tenant IS NULL AND NEW.criado_por IS NOT NULL THEN
    SELECT u.empresa_operadora_id INTO v_tenant
      FROM public.usuarios u WHERE u.id = NEW.criado_por;
  END IF;

  SELECT p.nome INTO v_perfil_nome
    FROM public.perfis p WHERE p.id = NEW.perfil_solicitado_id;

  -- OWNERs destinatários: do tenant quando conhecido; senão todos os owners ativos
  FOR r IN
    SELECT u.id, u.email, u.empresa_operadora_id
      FROM public.usuarios u
     WHERE u.is_owner = true
       AND u.ativo = true
       AND (v_tenant IS NULL OR u.empresa_operadora_id = v_tenant)
  LOOP
    -- Mensagem IN_APP na Central de Comunicação (mensagens normais do sistema)
    -- empresa_operadora_id: SEMPRE um tenant real (FK) — o do OWNER destinatário
    INSERT INTO public.notificacoes_central
      (empresa_operadora_id, usuario_id, tipo_evento, canal, destinatario_contato,
       titulo, mensagem, prioridade, severidade, status_envio, lida, status_notificacao,
       rota_destino, entidade_relacionada_tipo, entidade_relacionada_id)
    VALUES
      (r.empresa_operadora_id,
       r.id, 'USER_ACCESS_REQUESTED', 'IN_APP', r.id::text,
       'Novo usuário aguardando autorização',
       'Nome: ' || NEW.nome_usuario
         || E'\nE-mail: ' || NEW.email_usuario
         || E'\nPerfil: ' || COALESCE(v_perfil_nome, NEW.tipo_acesso)
         || E'\nOrigem: ' || v_origem
         || E'\nStatus: PENDING — aguardando sua decisão (APROVAR/RECUSAR).',
       'IMPORTANTE', 'ALERTA', 'SENT', false, 'NAO_LIDA',
       '/workspace/central?solicitacao=' || NEW.id,
       'solicitacao_acesso', NEW.id)
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_central_id;

    -- E-mail ao OWNER exclusivamente via Communication Core (job → Resend)
    PERFORM public.enfileirar_job(
      COALESCE(r.empresa_operadora_id, v_tenant),
      'USER_ACCESS_REQUESTED',
      jsonb_build_object(
        'to', r.email,
        'template_key', 'user_access_request_admin',
        'vars', jsonb_build_object(
          'nome_usuario', NEW.nome_usuario,
          'email_usuario', NEW.email_usuario,
          'perfil_solicitado', COALESCE(v_perfil_nome, NEW.tipo_acesso),
          'origem', v_origem,
          'data_solicitacao', to_char(NEW.created_at, 'DD/MM/YYYY HH24:MI'),
          'central_link', v_app_url || '/workspace/central?solicitacao=' || NEW.id
        )
      ),
      'acesso-sol-' || NEW.id::text || '-owner-' || r.id::text,
      'ALTO'
    );
  END LOOP;

  IF v_central_id IS NOT NULL THEN
    UPDATE public.solicitacoes_acesso
       SET notificacao_central_id = v_central_id
     WHERE id = NEW.id AND notificacao_central_id IS DISTINCT FROM v_central_id;
  END IF;

  RETURN NEW;
END;
$function$
;
