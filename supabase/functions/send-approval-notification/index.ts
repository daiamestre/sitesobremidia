/**
 * SOBRE MÍDIA — send-approval-notification (v2)
 * ETAPA 9: Código morto substituído pela implementação compatível com handle-approval v2.
 *
 * PROBLEMA DA VERSÃO ANTIGA (v1 — DEAD CODE):
 *   - Gerava token JWT (djwt) mas handle-approval valida SHA-256 raw token
 *   - Links enviados: ?token=JWT&action=approve → handle-approval não validava
 *   - Incompatibilidade confirmada: função nunca funcionou em produção
 *
 * NOVA ARQUITETURA (v2):
 *   - Token gerado pelo cadastro (raw token armazenado como SHA-256 em solicitacoes_acesso)
 *   - send-approval-notification NÃO gera tokens → apenas envia e-mail com link baseado
 *     no token que JÁ EXISTE em solicitacoes_acesso.approval_token_raw (passado como parâmetro)
 *   - handle-approval valida: hash(rawToken) === approval_token_hash ✓
 *
 * FLUXO CORRETO:
 *   AuthContext signUp
 *     → cria registro em solicitacoes_acesso (status: PENDING)
 *     → gera rawToken = crypto.randomUUID()
 *     → armazena approval_token_hash = SHA-256(rawToken)
 *     → invoca send-approval-notification com { request_id, raw_token, ... }
 *     → send-approval-notification envia e-mail com link:
 *         /functions/v1/handle-approval?id={request_id}&token={raw_token}&action=approve
 */

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";


const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PUBLIC_APP_URL = Deno.env.get("PUBLIC_APP_URL") || "https://sobremidias.com.br";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ApprovalNotificationPayload {
  request_id: string;       // UUID da solicitacao_acesso
  raw_token: string;        // Token raw gerado no cadastro (SHA-256 salvo no banco)
  email_usuario: string;
}

/*
 * F-421 (segurança): a função é pública (o cadastro roda sem login), então NÃO confia
 * em nada do corpo além de request_id + raw_token + email_usuario.
 *   - admin_email, nome, tipo e empresa vêm do BANCO, nunca do pedido (antes qualquer um
 *     mandava e-mail da Sobre Mídia para qualquer endereço).
 *   - Exige: hash(raw_token) == approval_token_hash, status PENDING, não expirado,
 *     e-mail igual ao da solicitação e solicitação criada há no máximo 15 min.
 *   - Envia uma vez só (email_admin_enviado) e tem teto por e-mail e por hora.
 *   - Resposta é sempre genérica (não revela se a solicitação existe).
 */
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const JANELA_MS = 15 * 60 * 1000;
const TETO_POR_EMAIL_HORA = 3;
const TETO_GLOBAL_HORA = 40;

async function sha256Hex(texto: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const json = (status: number, body: object) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  const aceito = () => json(200, { ok: true });

  if (req.method !== "POST") return json(405, { ok: false });

  try {
    const payload = (await req.json().catch(() => ({}))) as Partial<ApprovalNotificationPayload>;
    const request_id = String(payload.request_id || "");
    const raw_token = String(payload.raw_token || "");
    const emailPedido = String(payload.email_usuario || "").trim().toLowerCase();

    if (!UUID.test(request_id) || raw_token.length < 16 || raw_token.length > 200 || !emailPedido) {
      return json(400, { ok: false, error: "Pedido inválido." });
    }

    const { data: sol } = await supabase
      .from("solicitacoes_acesso")
      .select("id, empresa_operadora_id, nome_usuario, email_usuario, tipo_acesso, status, approval_token_hash, approval_token_expires_at, email_admin_enviado, created_at, dados_cadastro")
      .eq("id", request_id)
      .maybeSingle();

    if (!sol || sol.status !== "PENDING" || sol.email_admin_enviado) return aceito();
    if (!sol.approval_token_hash || !iguais(await sha256Hex(raw_token), String(sol.approval_token_hash))) return aceito();
    if (!sol.approval_token_expires_at || new Date(sol.approval_token_expires_at).getTime() < Date.now()) return aceito();
    if (String(sol.email_usuario || "").trim().toLowerCase() !== emailPedido) return aceito();
    if (!sol.created_at || Date.now() - new Date(sol.created_at).getTime() > JANELA_MS) return aceito();

    // Tetos: por e-mail e global por hora (evita bombardeio de e-mails).
    const umaHora = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count: porEmail } = await supabase
      .from("solicitacoes_acesso").select("id", { count: "exact", head: true })
      .ilike("email_usuario", emailPedido).eq("email_admin_enviado", true).gte("email_admin_enviado_em", umaHora);
    const { count: global } = await supabase
      .from("solicitacoes_acesso").select("id", { count: "exact", head: true })
      .eq("email_admin_enviado", true).gte("email_admin_enviado_em", umaHora);
    if ((porEmail ?? 0) >= TETO_POR_EMAIL_HORA || (global ?? 0) >= TETO_GLOBAL_HORA) {
      console.warn("[send-approval-notification] teto de envios atingido");
      return aceito();
    }

    // Marca antes de enviar: um segundo pedido igual não manda de novo.
    const { data: marcado } = await supabase
      .from("solicitacoes_acesso")
      .update({ email_admin_enviado: true, email_admin_enviado_em: new Date().toISOString() })
      .eq("id", request_id).eq("email_admin_enviado", false)
      .select("id");
    if (!marcado || marcado.length === 0) return aceito();

    const empresa_operadora_id = sol.empresa_operadora_id as string | null;
    const nome_usuario = sol.nome_usuario;
    const email_usuario = sol.email_usuario;
    const tipo_acesso = sol.tipo_acesso;
    const empresa_nome = (sol.dados_cadastro as Record<string, unknown> | null)?.empresa_nome ?? null;

    // Links de aprovação compatíveis com handle-approval v2
    const functionBaseUrl = `${SUPABASE_URL}/functions/v1`;
    const approveLink = `${functionBaseUrl}/handle-approval?id=${request_id}&token=${encodeURIComponent(raw_token)}&action=approve`;
    const rejectLink  = `${functionBaseUrl}/handle-approval?id=${request_id}&token=${encodeURIComponent(raw_token)}&action=reject`;

    // E-mail do admin: só o dono da empresa da solicitação (do banco).
    let adminEmail: string | null = null;
    if (empresa_operadora_id) {
      const { data: owner } = await supabase
        .from("usuarios")
        .select("email")
        .eq("empresa_operadora_id", empresa_operadora_id)
        .eq("is_owner", true)
        .maybeSingle();
      adminEmail = owner?.email || null;
    }

    const results: Record<string, unknown> = {};

    // 1. Enviar e-mail ao admin com links de aprovação/rejeição
    if (adminEmail) {
      const { error: adminJobError } = await supabase.rpc('enfileirar_job', {
        p_empresa_operadora_id: empresa_operadora_id || '00000000-0000-0000-0000-000000000000',
        p_event_name: 'USER_APPROVAL_REQUEST_ADMIN',
        p_payload: {
          to: adminEmail,
          template_key: 'user_approval_request_admin',
          vars: {
            nome_usuario,
            email_usuario,
            tipo_acesso,
            empresa_nome,
            approveLink,
            rejectLink
          }
        }
      });
      
      if (adminJobError) {
        console.error("[send-approval-notification] Erro ao enfileirar job admin:", adminJobError);
        results.admin = { status: 500, error: adminJobError };
      } else {
        results.admin = { status: 200, message: "Job enfileirado" };
      }
    } else {
      console.warn("[send-approval-notification] Nenhum admin encontrado — e-mail ao admin não enviado.");
      results.admin = { skipped: true, reason: "admin_email não resolvido" };
    }

    // 2. Enviar e-mail de confirmação ao usuário (cadastro recebido)
    const { error: userJobError } = await supabase.rpc('enfileirar_job', {
      p_empresa_operadora_id: empresa_operadora_id || '00000000-0000-0000-0000-000000000000',
      p_event_name: 'USER_REGISTERED',
      p_payload: {
        to: email_usuario,
        template_key: 'user_registered',
        vars: {
          nome_usuario,
          tipo_acesso
        }
      }
    });
    
    if (userJobError) {
      console.error("[send-approval-notification] Erro ao enfileirar job user:", userJobError);
      results.user = { status: 500, error: userJobError };
    } else {
      results.user = { status: 200, message: "Job enfileirado" };
    }

    // 3. Registrar em auditoria_logs via service_role
    if (empresa_operadora_id) {
      await supabase.from("auditoria_logs").insert({
        empresa_operadora_id,
        usuario_email: email_usuario,
        usuario_role: tipo_acesso,
        entidade_tipo: "SOLICITACAO_ACESSO",
        entidade_id: request_id,
        acao: "APPROVAL_NOTIFICATION_SENT",
        status_novo: "PENDING",
        observacoes: `E-mail de notificação de aprovação enviado. Admin: ${adminEmail ? 'dono da empresa' : 'não encontrado'}. Request: ${request_id}`,
      });
    }

    console.log("[send-approval-notification]", JSON.stringify(results));
    return aceito();

  } catch (err: any) {
    console.error("[send-approval-notification] Erro:", err);
    return json(500, { ok: false });
  }
});

