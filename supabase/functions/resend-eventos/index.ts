// Vigia de e-mail recusado (F-406). A Resend chama esta função (webhook) quando um e-mail nosso
// volta (bounce), é marcado como spam (complaint), falha ou é suprimido.
// Motivo: o domínio está com DMARC p=reject e SPF fechado; se algum e-mail LEGÍTIMO for recusado
// por isso, o dono precisa saber na hora. Tudo fica gravado em auditoria_logs (entidade_tipo EMAIL_RECUSADO)
// e os donos recebem um aviso (no máximo 1 por hora; recusa por DMARC/SPF/DKIM avisa sempre).
// Segurança: só aceita chamadas assinadas pela Resend (Svix) com o segredo RESEND_WEBHOOK_SECRET.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corpoResend } from "../_shared/emailMarca.ts";

const SEGREDO = Deno.env.get("RESEND_WEBHOOK_SECRET") || "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") || "SOBRE MÍDIA <avisos@sobremidias.com.br>";
const TIPOS = new Set(["email.bounced", "email.complained", "email.failed", "email.suppressed"]);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function b64(bytes: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
}

/** Confere a assinatura Svix: HMAC-SHA256 de "id.timestamp.corpo" com o segredo whsec_ (base64). */
export async function assinaturaValida(segredo: string, id: string, ts: string, corpo: string, assinaturas: string, agora = Date.now()): Promise<boolean> {
  if (!segredo || !id || !ts || !assinaturas) return false;
  const t = Number(ts);
  if (!Number.isFinite(t) || Math.abs(agora / 1000 - t) > 300) return false;
  const chave = Uint8Array.from(atob(segredo.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const k = await crypto.subtle.importKey("raw", chave, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const esperado = b64(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${id}.${ts}.${corpo}`)));
  return assinaturas.split(" ").some((p) => {
    const sig = p.split(",")[1] || "";
    if (sig.length !== esperado.length) return false;
    let d = 0;
    for (let i = 0; i < sig.length; i++) d |= sig.charCodeAt(i) ^ esperado.charCodeAt(i);
    return d === 0;
  });
}

/** Recusa ligada à autenticação do domínio (o que o DMARC p=reject pode causar). */
export function pareceRecusaDeAutenticacao(texto: string): boolean {
  return /dmarc|spf|dkim|unauthenticated|not authenticated|authentication|5\.7\.(1|23|25|26|27)\b/i.test(texto);
}

function mascarar(email: string): string {
  const [u, d] = String(email || "").split("@");
  if (!d) return "(sem destinatário)";
  return `${u.slice(0, 2)}***@${d}`;
}

const ROTULO: Record<string, string> = {
  "email.bounced": "voltou (recusado pelo servidor)",
  "email.complained": "marcado como spam pelo destinatário",
  "email.failed": "falhou ao sair",
  "email.suppressed": "bloqueado (endereço já tinha recusado antes)",
};

serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return json(405, { error: "método não aceito" });
  const corpo = await req.text();
  const ok = await assinaturaValida(SEGREDO, req.headers.get("svix-id") || "", req.headers.get("svix-timestamp") || "",
    corpo, req.headers.get("svix-signature") || "");
  if (!ok) return json(401, { error: "assinatura inválida" });

  let ev: { type?: string; created_at?: string; data?: Record<string, unknown> } = {};
  try { ev = JSON.parse(corpo); } catch { return json(400, { error: "corpo inválido" }); }
  const tipo = String(ev.type || "");
  if (!TIPOS.has(tipo)) return json(200, { ignorado: tipo });

  const d = (ev.data || {}) as Record<string, any>;
  const para = Array.isArray(d.to) ? String(d.to[0] || "") : String(d.to || "");
  const motivo = [d.bounce?.type, d.bounce?.subType, d.bounce?.message, d.failed?.reason, d.suppressed?.message]
    .filter(Boolean).join(" · ").slice(0, 600);
  const autenticacao = pareceRecusaDeAutenticacao(motivo);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Avisa no máximo 1 vez por hora (evita enxurrada e laço se o próprio aviso voltar); DMARC/SPF/DKIM avisa sempre.
  const umaHora = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await sb.from("auditoria_logs").select("id", { count: "exact", head: true })
    .eq("entidade_tipo", "EMAIL_RECUSADO").eq("status_novo", "ALERTADO").gte("data_hora", umaHora);
  const alertar = autenticacao || !count;

  let avisos = 0;
  if (alertar && RESEND_API_KEY) {
    const { data: donos } = await sb.from("usuarios").select("email").eq("owner_locked", true).is("deleted_at", null);
    const assunto = autenticacao
      ? "ALERTA: e-mail nosso recusado por DMARC/SPF/DKIM"
      : `Aviso: e-mail nosso ${ROTULO[tipo] || tipo}`;
    const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222">
<h2 style="margin:0 0 8px">${esc(assunto)}</h2>
<p><b>O que houve:</b> ${esc(ROTULO[tipo] || tipo)}</p>
<p><b>Assunto do e-mail:</b> ${esc(d.subject || "-")}<br><b>Para:</b> ${esc(mascarar(para))}<br><b>Remetente:</b> ${esc(d.from || "-")}</p>
<p><b>Motivo informado:</b> ${esc(motivo || "não informado")}</p>
${autenticacao ? `<p style="color:#b00020"><b>Isso pode ser o bloqueio DMARC recusando um e-mail legítimo.</b> Confira se o remetente está saindo pela Resend com o domínio sobremidias.com.br.</p>` : ""}
<p style="font-size:12px;color:#888">SOBRE MÍDIA · vigia de e-mail recusado. Avisos comuns saem no máximo 1 por hora; todos ficam gravados no histórico.</p></div>`;
    for (const r of (donos || []) as { email: string | null }[]) {
      if (!r.email || /^e2e-/i.test(r.email) || r.email.toLowerCase() === para.toLowerCase()) continue;
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: EMAIL_FROM, to: [r.email], subject: assunto, ...corpoResend(html) }),
      }).catch(() => null);
      if (res?.ok) avisos++;
    }
  }

  const { error } = await sb.from("auditoria_logs").insert({
    usuario_email: para || null,
    entidade_tipo: "EMAIL_RECUSADO",
    // entidade_id é uuid e acao tem lista fechada (CHECK): o tipo do evento vai em status_anterior.
    entidade_id: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(d.email_id ?? ""))
      ? String(d.email_id) : crypto.randomUUID(),
    acao: "STATUS_CHANGE",
    status_anterior: tipo.replace("email.", "").toUpperCase(),
    status_novo: avisos ? "ALERTADO" : "REGISTRADO",
    valor_novo: { tipo, assunto: d.subject ?? null, remetente: d.from ?? null, motivo, autenticacao, criado_em: ev.created_at ?? null },
    observacoes: autenticacao ? "possível recusa por DMARC/SPF/DKIM" : null,
  });
  if (error) return json(500, { error: error.message.slice(0, 200) });
  return json(200, { ok: true, alertado: avisos });
});
