import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * PROTEÃ‡ÃO DE REGRESSÃO â€” FLUXOS CRÍTICOS DO PORTAL DO ANUNCIANTE
 * (missão Â§5 senha automática Â· Â§7 primeiro acesso Â· Â§8-Â§12 reset autorizado
 *  Â§23-Â§26 playlists + R$19,99)
 *
 * Estes testes varrem migrations e edge functions e FALHAM se qualquer
 * elemento estrutural essencial desaparecer de futuras alterações.
 */

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase', 'migrations');
const FUNCTIONS_DIR = path.resolve(process.cwd(), 'supabase', 'functions');

/** Migração que só mexe em permissão (ex.: F-385, REVOKE em lote) cita nomes de função sem defini-los: não conta. */
const soPermissoes = (sql: string) => !/CREATE\s+(OR\s+REPLACE\s+)?(FUNCTION|TRIGGER|TABLE|POLICY|VIEW)/i.test(sql);

function lerUltimaMigrationContendo(termo: string): { arquivo: string; sql: string } | null {
  const arquivos = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  let ultima: { arquivo: string; sql: string } | null = null;
  for (const f of arquivos) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');
    if (sql.includes(termo) && !soPermissoes(sql)) ultima = { arquivo: f, sql };
  }
  return ultima;
}

/** Localiza a migration que DEFINE (CREATE OR REPLACE) um objeto — ignora menções em comentários de arquivos posteriores */
function lerMigrationDefinindo(createStatement: string): { arquivo: string; sql: string } | null {
  // Cobre os dois padroes do projeto: "CREATE OR REPLACE FUNCTION X" e o par
  // "DROP FUNCTION IF EXISTS X" + "CREATE FUNCTION X" (consolidacoes de
  // assinatura, ex.: 20261101), sempre escolhendo a definicao mais recente.
  const arquivos = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  let ultima: { arquivo: string; sql: string } | null = null;
  const isCreate = /^CREATE\b/.test(createStatement);
  const base = createStatement.replace(/^CREATE (?:OR REPLACE )?/, '');
  const variantes = isCreate
    ? ['CREATE OR REPLACE ' + base, 'CREATE ' + base]
    : [createStatement];
  for (const f of arquivos) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');
    if (variantes.some((v) => sql.includes(v))) ultima = { arquivo: f, sql };
  }
  return ultima;
}

describe('[REGRESSÃO] Provisionamento com senha automática + troca obrigatória', () => {
  it('usuarios.must_change_password existe na migration fundação', () => {
    const m = lerMigrationDefinindo('ADD COLUMN IF NOT EXISTS must_change_password');
    expect(m).not.toBeNull();
    expect(m!.sql).toContain('ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE');
  });

  it('RPC provisionar_usuario_corporativo nasce ACTIVE/APPROVED com troca obrigatória', () => {
    const m = lerMigrationDefinindo('CREATE OR REPLACE FUNCTION public.provisionar_usuario_corporativo');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    // Estado de vida liberado para login imediato
    expect(sql).toContain("'ACTIVE'");
    expect(sql).toContain("'APPROVED'");
    // Troca obrigatória imposta server-side
        expect(sql).toContain('must_change_password, version)');
    expect(sql).toContain('v_caller, v_caller, TRUE, 1)');
    // Solicitação nasce APROVADA (modelo de autorização do login preservado)
    expect(sql).toContain("'APPROVED', v_caller, NOW()");
  });

  it('ANUNCIANTE só provisiona equipe da PRÃ“PRIA empresa com perfis limitados', () => {
    const m = lerMigrationDefinindo('CREATE OR REPLACE FUNCTION public.provisionar_usuario_corporativo');
    const sql = m!.sql;
    expect(sql).toContain("v_perfil_nome NOT IN ('CLIENTE','ANUNCIANTE')");
    expect(sql).toContain('v_cliente_final := v_caller_cliente;');
  });

  it('edge provision-user gera senha no backend e NÃO usa convite/link quebrado', () => {
    const edge = readFileSync(
      path.join(FUNCTIONS_DIR, 'provision-user', 'index.ts'),
      'utf8',
    );
    // Senha gerada por CSPRNG no servidor
    expect(edge).toContain('crypto.getRandomValues');
    expect(edge).toContain('gerarSenhaInicial');
    // Identidade criada JÁ confirmada e COM senha
    expect(edge).toContain('email_confirm: true');
    expect(edge).toMatch(/password:\s*senhaInicial/);
    // Credencial entregue uma única vez na resposta
    expect(edge).toContain('senha_inicial: senhaInicial');
    // Fluxo antigo de convite removido (link /auth/callback inexistente)
    expect(edge).not.toContain('generateLink');
    expect(edge).not.toContain('/auth/callback');
  });

  it('frontend de provisionamento aponta para provision-user', () => {
    const svc = readFileSync(
      path.join(process.cwd(), 'src', 'services', 'corporateUsers.service.ts'),
      'utf8',
    );
    expect(svc).toContain('/functions/v1/provision-user');
  });
});

describe('[REGRESSÃO] Recuperação de senha COM AUTORIZAÃ‡ÃO (Central)', () => {
  it('RPC solicitar_reset_senha é anti-enumeração e cria PASSWORD_RESET_REQUEST pendente', () => {
    const m = lerMigrationDefinindo('CREATE OR REPLACE FUNCTION public.solicitar_reset_senha');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    expect(sql).toContain("'PASSWORD_RESET_REQUEST'");
    expect(sql).toContain("'PENDENTE'");
    // Anti-enumeração: usuário inexistente retorna TRUE silenciosamente
    expect(sql).toMatch(/IF NOT FOUND THEN\s+RETURN TRUE/);
  });

  it('RPC decidir_reset_senha exige privilegiado e impede dupla decisão', () => {
    const m = lerMigrationDefinindo('CREATE OR REPLACE FUNCTION public.decidir_reset_senha');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    expect(sql).toContain('is_central_privileged()');
    expect(sql).toMatch(/status <> 'PENDENTE'/);
    // Auditoria das duas decisões sem segredos
    expect(sql).toContain('PASSWORD_RESET_AUTHORIZED');
    expect(sql).toContain('PASSWORD_RESET_REJECTED');
  });

  it('emissão única de credencial (credencial_emitida_em) na tabela solicitacoes', () => {
    const m = lerUltimaMigrationContendo('ADD COLUMN IF NOT EXISTS credencial_emitida_em');
    expect(m).not.toBeNull();
    expect(m!.sql).toContain('ADD COLUMN IF NOT EXISTS credencial_emitida_em TIMESTAMPTZ');
  });

  it('edge authorize-password-reset valida aprovação e emite senha temporária uma vez', () => {
    const edge = readFileSync(
      path.join(FUNCTIONS_DIR, 'authorize-password-reset', 'index.ts'),
      'utf8',
    );
    expect(edge).toContain("sol.status !== \"APROVADA\"");
    expect(edge).toContain('is("credencial_emitida_em", null)');
    expect(edge).toContain('senha_temporaria');
    expect(edge).toContain('must_change_password: true');
  });

  it('tela Esqueci minha senha chama solicitar_reset_senha (não redefine direto)', () => {
    const page = readFileSync(path.join(process.cwd(), 'src', 'pages', 'ForgotPassword.tsx'), 'utf8');
    expect(page).toContain("supabase.rpc('solicitar_reset_senha'");
    expect(page).not.toContain("functions.invoke('send-password-reset'");
  });

  it('Central decide via decidir_reset_senha + authorize-password-reset', () => {
    const central = readFileSync(
      path.join(process.cwd(), 'src', 'pages', 'Central', 'CentralDashboard.tsx'),
      'utf8',
    );
    expect(central).toContain("rpc('decidir_reset_senha'");
    expect(central).toContain('authorize-password-reset');
  });
});

describe('[REGRESSÃO] Regra comercial da mídia — grátis só na 1ª playlist, o resto pelo valor do anunciante (F-166)', () => {
  it('RPC adicionar_midia_playlist: 1ª playlist grátis, depois cortesia liberada, depois cobra o valor do anunciante', () => {
    const m = lerMigrationDefinindo('CREATE OR REPLACE FUNCTION public.adicionar_midia_playlist');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    expect(sql).toContain('v_cota.primeira_playlist_id = p_playlist_id');
    expect(sql).toContain('fn_valor_midia_cliente');
    // Item pago NÃO é inserido antes do pagamento
    expect(sql).toContain("'COBRANCA_VIDEO_GERADA'");
  });

  it('RPC confirmar_video_playlist_pago exige conta PAGA/PAGO do próprio anunciante, uma vez (sem bypass)', () => {
    const m = lerUltimaMigrationContendo('confirmar_video_playlist_pago');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    expect(sql).toContain("v_conta.status NOT IN ('PAGA', 'PAGO')");
    expect(sql).toContain('cliente_id = v_cliente');
    expect(sql).toContain('ux_cpi_cobranca');
  });

  it('playlists do anunciante têm RLS com isolamento por cliente_id', () => {
    // Localiza a migration de CRIAÃ‡ÃO da tabela (não a última que só a menciona)
    const arquivos = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
    let criacao: { arquivo: string; sql: string } | null = null;
    for (const f of arquivos) {
      const sql = readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');
      if (sql.includes('CREATE TABLE IF NOT EXISTS public.playlists_cliente')) {
        criacao = { arquivo: f, sql };
      }
    }
    expect(criacao).not.toBeNull();
    const sql = criacao!.sql;
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('get_user_cliente_id()');
    expect(sql).toContain('get_user_empresa_operadora_id(auth.uid())');
  });
});

describe('[REGRESSÃO] Portal do anunciante â€” experiência direta (missão Â§3/Â§16)', () => {
  it('useClienteModalidade EXPÃ•E hasActiveContract (bug crítico do loop-onboarding)', () => {
    const hook = readFileSync(
      path.join(process.cwd(), 'src', 'modules', 'crm', 'hooks', 'useClienteModalidade.ts'),
      'utf8',
    );
    expect(hook).toContain('hasActiveContract');
    expect(hook).toContain('CONTRATOS_ATIVOS_STATUS');
    // Identidade comercial vem de `empresas` (join), não de colunas inexistentes
    expect(hook).toContain('empresas(');
  });

  it('layout do portal NUNCA força onboarding para ANUNCIANTE', () => {
    const layout = readFileSync(
      path.join(process.cwd(), 'src', 'modules', 'crm', 'layout', 'CustomerPortalLayout.tsx'),
      'utf8',
    );
    const legadoSemModalidade = layout.includes('legadoSemModalidade');
    const hostSemContrato = layout.includes("hostSemContrato");
    expect(legadoSemModalidade).toBe(true);
    expect(hostSemContrato).toBe(true);
    // A condição de redirecionamento deve exigir legado OU host-sem-contrato
    expect(layout).toMatch(/\(legadoSemModalidade \|\| hostSemContrato\)/);
  });

  it('dashboard do anunciante usa KPIs de mídia SEM métricas financeiras', () => {
    const dash = readFileSync(
      path.join(process.cwd(), 'src', 'modules', 'crm', 'pages', 'CustomerPortalDashboard.tsx'),
      'utf8',
    );
    expect(dash).toContain('get_kpis_portal_anunciante');
    expect(dash).toContain('Meus Pontos');
    expect(dash).toContain('Pontos para Anunciar');
    // Sem widget de faturas no dashboard (faturas ficam em Contrato e Faturas)
    expect(dash).not.toContain('<CustomerInvoices');
  });

  it('guard global de troca obrigatória ativo em RequireApproval', () => {
    const guards = readFileSync(
      path.join(process.cwd(), 'src', 'components', 'auth', 'RouteGuards.tsx'),
      'utf8',
    );
    expect(guards).toContain('/auth/change-password');
    expect(guards).toContain('must_change_password');
  });

  it('AuthContext redireciona para /auth/change-password quando flag ativa', () => {
    const ctx = readFileSync(
      path.join(process.cwd(), 'src', 'contexts', 'AuthContext.tsx'),
      'utf8',
    );
    expect(ctx).toContain('must_change_password');
    expect(ctx).toContain("routeRedirect = '/auth/change-password'");
  });
});

describe('[REGRESSÃO] FASE 17 â€” Playlist â†’ Player â†’ Exibição', () => {
  it('screens.ponto_id existe e playlist_publicacoes registrada na migration da Fase 17', () => {
    const m = lerUltimaMigrationContendo('fase17_playlist_player') || lerMigrationDefinindo('CREATE TABLE IF NOT EXISTS public.playlist_publicacoes');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS ponto_id UUID REFERENCES public.pontos(id)');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.playlist_publicacoes');
    // Publicação idempotente via espelho canônico existente
    expect(sql).toContain('public.publicar_playlist_cliente(p_playlist_id)');
  });

  it('regra de não-invasão: tela ocupada por outra playlist é preservada', () => {
    const m = lerUltimaMigrationContendo('publicar_playlist_no_ponto');
    const sql = m!.sql;
    // Só assume tela livre (NULL) ou já desta playlist â€” nunca rouba conteúdo do Gestor
    expect(sql).toMatch(/playlist_id IS NULL OR\s+(v_screen\.)?playlist_id = v_canal/);
  });

  it('despublicação limpa screens apenas quando apontam para o canal próprio', () => {
    const m = lerUltimaMigrationContendo('despublicar_playlist_do_ponto');
    const sql = m!.sql;
    expect(sql).toMatch(/tela_atual = v_rec\.playlist_player_id/);
  });

  it('nenhum token administrativo (sbp_) exposto em código frontend', () => {
    const raizSrc = path.join(process.cwd(), 'src');
    let vazou = false;
    const walk = (dir: string) => {
      // O diretório de testes contém este próprio marcador â€” código de RUNTIME é o que importa
      if (path.basename(dir) === 'tests') return;
      for (const f of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, f.name);
        if (f.isDirectory()) { walk(full); continue; }
        if (!/\.(ts|tsx|js|jsx|json|html)$/.test(f.name)) continue;
        try {
          if (readFileSync(full, 'utf8').includes('sbp_')) { vazou = true; }
        } catch { /* ignore */ }
      }
    };
    walk(raizSrc);
    expect(vazou, 'token de Management API encontrado no código do frontend').toBe(false);
  });
});

describe('[REGRESSÃO] Provisionamento automático pelo REPRESENTANTE', () => {
  it('RPC aceita REPRESENTANTE restrito à própria carteira e perfis CLIENTE/ANUNCIANTE', () => {
    const m = lerMigrationDefinindo('CREATE OR REPLACE FUNCTION public.provisionar_usuario_corporativo');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    expect(sql).toContain("v_caller_perfil = 'REPRESENTANTE'");
    expect(sql).toContain("v_perfil_nome NOT IN ('CLIENTE','ANUNCIANTE')");
    expect(sql).toContain('JOIN public.representantes r ON r.id = c.representante_id');
    expect(sql).toContain('r.usuario_id = v_caller');
    expect(sql).toContain('fora da sua carteira');
  });

  it('trigger anti-forgery sanciona REPRESENTANTE com validação de carteira', () => {
    const m = lerUltimaMigrationContendo('prevent_usuario_insert_forgery');
    expect(m).not.toBeNull();
    const sql = m!.sql;
    expect(sql).toMatch(/ELSIF v_caller_perfil = 'REPRESENTANTE'/);
    expect(sql).toMatch(/fora da carteira do representante/);
    expect(sql).toContain('app.sobremidia.provisioning');
  });

  it('wizard comercial dispara provisionamento automático após salvar cliente', () => {
    const wiz = readFileSync(
      path.join(process.cwd(), 'src', 'modules', 'crm', 'components', 'forms', 'IntelligentCommercialWizard.tsx'),
      'utf8',
    );
    expect(wiz).toContain('corporateUsersService.provisionarUsuarioDireto');
    expect(wiz).toContain("eq('nome', 'ANUNCIANTE')");
    expect(wiz).toContain('EMAIL_JA_CADASTRADO');
    expect(wiz).toContain('Central de Acessos');
  });
});
