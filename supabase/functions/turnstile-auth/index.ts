import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

// ======================================================================
// SOBRE MÍDIA — turnstile-auth (captcha Cloudflare Turnstile, F-402)
//
// acao "verificar": confere o token do widget antes do login do site.
// acao "cadastrar": confere o token e só então cria a conta no Supabase
//   Auth pelo servidor (mesmo /signup público: manda o e-mail de
//   confirmação e grava full_name/company_name como antes).
//
// O captcha NÃO foi ligado no Supabase Auth de propósito: o Player
// 5.7.10 entra por senha (grant_type=password) e as TVs parariam.
// Segredo: TURNSTILE_SECRET_KEY (secret da função, nunca no site).
// ======================================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const HOSTS_PERMITIDOS = ["sobremidias.com.br", "www.sobremidias.com.br", "sitesobremidia.vercel.app"];

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });

async function conferirToken(token: unknown, acao: string, ip: string | null): Promise<string | null> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) return "Verificação de segurança indisponível. Tente de novo em instantes.";
  if (typeof token !== "string" || token.length < 10 || token.length > 2048) {
    return "Confirme a verificação de segurança e tente de novo.";
  }
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const res = await r.json();
    if (!res?.success) return "Verificação de segurança falhou. Recarregue a página e tente de novo.";
    if (res.action && res.action !== acao) return "Verificação de segurança inválida para esta tela.";
    if (res.hostname && !HOSTS_PERMITIDOS.includes(res.hostname)) return "Verificação de segurança de outro site.";
    return null;
  } catch {
    return "Não foi possível confirmar a verificação de segurança. Tente de novo.";
  }
}

function redirectSeguro(valor: unknown): string | undefined {
  if (typeof valor !== "string") return undefined;
  try {
    const u = new URL(valor);
    return u.protocol === "https:" && HOSTS_PERMITIDOS.includes(u.hostname) ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Pedido inválido" }, 400);
  }

  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const acao = body.acao;

  if (acao === "verificar") {
    const erro = await conferirToken(body.token, "login", ip);
    return erro ? json({ ok: false, error: erro }, 403) : json({ ok: true });
  }

  if (acao === "cadastrar") {
    const erro = await conferirToken(body.token, "cadastro", ip);
    if (erro) return json({ ok: false, error: erro }, 403);

    const { email, password, fullName, companyName } = body as Record<string, string>;
    if (typeof email !== "string" || typeof password !== "string" || !email.includes("@") || password.length < 6) {
      return json({ ok: false, error: "E-mail ou senha inválidos." }, 400);
    }

    // F-491: conta do plano Studio (assinatura mensal). Os dados são conferidos ANTES de criar o login.
    const doStudio = body.produto === "STUDIO";
    const telefone = String(body.telefone ?? "").replace(/[^0-9]/g, "");
    if (doStudio && (String(fullName ?? "").trim().length < 3 || telefone.length < 10 || telefone.length > 13)) {
      return json({ ok: false, error: "Informe o seu nome e um WhatsApp com DDD." }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const redirect = redirectSeguro(body.redirectTo);
    const url = `${supabaseUrl}/auth/v1/signup${redirect ? `?redirect_to=${encodeURIComponent(redirect)}` : ""}`;

    const r = await fetch(url, {
      method: "POST",
      headers: { apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        data: { full_name: String(fullName ?? ""), company_name: String(companyName ?? "") },
      }),
    });
    const res = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = res?.msg || res?.error_description || res?.message || "Não foi possível criar a conta.";
      return json({ ok: false, error: msg }, r.status);
    }
    // /signup devolve o usuário direto (confirmação por e-mail ligada) ou dentro de { user }
    const user = res?.user ?? (res?.id ? res : null);

    if (doStudio) {
      // e-mail que já tem conta: o Supabase devolve um usuário de fachada, sem identidades
      if (!user?.id || (Array.isArray(user.identities) && user.identities.length === 0)) {
        return json({ ok: false, error: "Este e-mail já tem conta. Entre com a sua senha." }, 409);
      }
      const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const p = await fetch(`${supabaseUrl}/rest/v1/rpc/studio_provisionar_cliente`, {
        method: "POST",
        headers: { apikey: servico, Authorization: `Bearer ${servico}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          p_auth_user: user.id,
          p_nome: String(fullName).trim(),
          p_email: email.trim().toLowerCase(),
          p_telefone: telefone,
          p_empresa: String(companyName ?? "").trim(),
        }),
      });
      const pr = await p.json().catch(() => null);
      if (!p.ok || !pr?.ok) {
        console.error("studio_provisionar_cliente", p.status, pr?.erro ?? pr?.message);
        return json({ ok: false, error: pr?.erro ?? "Não foi possível abrir a assinatura agora. Tente de novo." }, 400);
      }
    }
    return json({ ok: true, user: user ? { id: user.id, email: user.email } : null });
  }

  return json({ error: "Ação desconhecida" }, 400);
};

serve(handler);
