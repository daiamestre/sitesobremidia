// Alerta de tela off-line por e-mail e WhatsApp (o1).
// Roda pelo cron "alerta-tela-offline" a cada 5 min (fn_disparar_check_offline, segredo no vault).
// Um aviso por queda: o alerta fica aberto em alertas_tela_offline até a tela voltar; aí é resolvido.
// Tela que já estava caída havia mais de 24 h na primeira vista é só registrada (sem e-mail em massa).
// Corpo { "simular": true } mostra o que seria enviado sem gravar nem enviar.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corpoResend } from "../_shared/emailMarca.ts";
import { enviarWhatsAppModelo, whatsappLigado } from "../_shared/whatsapp.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") || "cobranca@sobremidias.com.br";
const PAINEL_URL = (Deno.env.get("PORTAL_URL") || "https://sobremidias.com.br").replace(/\/portal.*$/, "") + "/dashboard/screens";
const MODELO_WHATSAPP = Deno.env.get("WHATSAPP_TEMPLATE_OFFLINE");
const LIMITE_SILENCIOSO_MIN = 24 * 60;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function tempo(min: number): string {
  if (min >= 60) return `${Math.floor(min / 60)}h ${min % 60}min`;
  return `${min} min`;
}

type Tela = { id: string; name: string; location: string | null; last_ping_at: string; user_id: string; minutos: number };

function htmlAlerta(nome: string, telas: Tela[]): string {
  const linhas = telas.map((t) =>
    `<tr><td style="padding:8px;border-bottom:1px solid #eee">${esc(t.name)}</td><td style="padding:8px;border-bottom:1px solid #eee">${esc(t.location || "Não definido")}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${tempo(t.minutos)}</td></tr>`
  ).join("");
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222">
<h2 style="margin:0 0 8px">${telas.length === 1 ? "Uma tela ficou off-line" : `${telas.length} telas ficaram off-line`}</h2>
<p style="margin:0 0 16px;color:#555">Olá, ${esc(nome || "tudo bem")}. ${telas.length === 1 ? "Esta tela parou" : "Estas telas pararam"} de dar sinal:</p>
<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th style="text-align:left;padding:8px">Tela</th><th style="text-align:left;padding:8px">Local</th><th style="text-align:right;padding:8px">Sem sinal há</th></tr>${linhas}</table>
<p style="margin:16px 0;color:#555">Confira se o aparelho está ligado e com internet. Você recebe um novo aviso só se a tela voltar e cair de novo.</p>
<p style="margin:24px 0"><a href="${PAINEL_URL}" style="background:#4A3FE4;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Ver minhas telas</a></p>
<p style="font-size:12px;color:#888">SOBRE MÍDIA · desligue estes avisos em Configurações.</p></div>`;
}

async function enviarEmail(to: string, subject: string, html: string): Promise<{ ok: boolean; erro?: string }> {
  if (!RESEND_API_KEY) return { ok: false, erro: "RESEND_API_KEY ausente" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, ...corpoResend(html) }),
    });
    if (res.ok) return { ok: true };
    return { ok: false, erro: `${res.status}: ${(await res.text()).slice(0, 200)}` };
  } catch (e) {
    return { ok: false, erro: String(e) };
  }
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Só o cron (ou a equipe com o segredo) chama: lê todas as telas e manda avisos.
  const segredos = [Deno.env.get("CRON_SECRET"), Deno.env.get("CONTENT_ENGINE_SECRET")].filter((s): s is string => !!s);
  const enviado = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!segredos.length) return json(500, { error: "segredo do cron não configurado" });
  if (!enviado || !segredos.includes(enviado)) return json(401, { error: "Acesso negado." });

  let body: { simular?: boolean } = {};
  try { body = await req.json(); } catch { /* vazio */ }
  const simular = body.simular === true;

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: telas, error: e1 } = await sb.from("screens")
      .select("id, name, location, last_ping_at, user_id")
      .eq("is_active", true).not("last_ping_at", "is", null);
    if (e1) throw e1;
    if (!telas?.length) return json(200, { message: "nenhuma tela com sinal registrado", notified: 0 });

    const userIds = [...new Set(telas.map((t) => t.user_id).filter(Boolean))];
    const [{ data: perfis, error: e2 }, { data: usuarios, error: e3 }, { data: abertos, error: e4 }] = await Promise.all([
      sb.from("profiles").select("user_id, email, full_name, offline_notification_enabled, offline_notification_threshold, alerta_whatsapp").in("user_id", userIds),
      sb.from("usuarios").select("id, telefone").in("id", userIds),
      sb.from("alertas_tela_offline").select("id, screen_id").is("resolvido_em", null),
    ]);
    if (e2) throw e2;
    if (e3) throw e3;
    if (e4) throw e4;

    const perfil = new Map((perfis || []).map((p: any) => [p.user_id, p]));
    const telefone = new Map((usuarios || []).map((u: any) => [u.id, u.telefone]));
    const aberto = new Map((abertos || []).map((a: any) => [a.screen_id, a.id]));

    const agora = Date.now();
    const voltaram: number[] = [];
    const silenciosas: Tela[] = [];
    const porUsuario = new Map<string, Tela[]>();

    for (const t of telas as any[]) {
      const p: any = perfil.get(t.user_id);
      const limiteMin = Math.max(1, Number(p?.offline_notification_threshold ?? 5));
      const minutos = Math.round((agora - new Date(t.last_ping_at).getTime()) / 60000);
      const offline = minutos >= limiteMin;

      if (!offline) {
        if (aberto.has(t.id)) voltaram.push(aberto.get(t.id));
        continue;
      }
      if (aberto.has(t.id)) continue; // já avisado nesta queda
      if (p && p.offline_notification_enabled === false) continue;
      const tela: Tela = { ...t, minutos };
      if (minutos > LIMITE_SILENCIOSO_MIN || !p?.email) { silenciosas.push(tela); continue; }
      if (!porUsuario.has(t.user_id)) porUsuario.set(t.user_id, []);
      porUsuario.get(t.user_id)!.push(tela);
    }

    const resumo = {
      simulado: simular,
      telas: telas.length,
      voltaram: voltaram.length,
      registradas_sem_aviso: silenciosas.length,
      usuarios_avisados: 0,
      emails: 0,
      whatsapp: 0,
      whatsapp_ligado: whatsappLigado(MODELO_WHATSAPP),
      erros: [] as string[],
      previa: simular ? [...porUsuario.entries()].map(([u, ts]) => ({ usuario: u, telas: ts.map((t) => `${t.name} (${tempo(t.minutos)})`) })) : undefined,
    };
    if (simular) { resumo.usuarios_avisados = porUsuario.size; return json(200, resumo); }

    if (voltaram.length) {
      const { error } = await sb.from("alertas_tela_offline").update({ resolvido_em: new Date().toISOString() }).in("id", voltaram);
      if (error) resumo.erros.push(`resolver: ${error.message}`);
    }

    // Grava o alerta ANTES de enviar: o índice único (1 aberto por tela) barra envio duplicado se dois crons cruzarem.
    const registrar = async (t: Tela, canais: string): Promise<number | null> => {
      const { data, error } = await sb.from("alertas_tela_offline")
        .insert({ screen_id: t.id, user_id: t.user_id, caiu_em: t.last_ping_at, minutos_offline: t.minutos, canais })
        .select("id").single();
      if (error) {
        if ((error as any).code !== "23505") resumo.erros.push(`${t.id}: ${error.message}`);
        return null;
      }
      return (data as any).id;
    };

    for (const t of silenciosas) await registrar(t, "silencioso");

    for (const [userId, lista] of porUsuario) {
      const ids: number[] = [];
      const confirmadas: Tela[] = [];
      for (const t of lista) {
        const id = await registrar(t, "pendente");
        if (id) { ids.push(id); confirmadas.push(t); }
      }
      if (!confirmadas.length) continue;

      const p: any = perfil.get(userId);
      const assunto = confirmadas.length === 1 ? `Tela off-line: ${confirmadas[0].name}` : `${confirmadas.length} telas off-line`;
      const canais: string[] = [];
      const erros: string[] = [];

      const em = await enviarEmail(p.email, `${assunto} — SOBRE MÍDIA`, htmlAlerta(p.full_name, confirmadas));
      if (em.ok) { canais.push("email"); resumo.emails++; } else erros.push(`email: ${em.erro}`);

      const fone = p.alerta_whatsapp || telefone.get(userId);
      if (whatsappLigado(MODELO_WHATSAPP) && fone) {
        const nomes = confirmadas.slice(0, 5).map((t) => t.name).join(", ") + (confirmadas.length > 5 ? ` e mais ${confirmadas.length - 5}` : "");
        const wa = await enviarWhatsAppModelo(fone, MODELO_WHATSAPP, [p.full_name || "cliente", String(confirmadas.length), nomes]);
        if (wa.ok) { canais.push("whatsapp"); resumo.whatsapp++; } else erros.push(`whatsapp: ${wa.motivo}`);
      }

      if (canais.length) resumo.usuarios_avisados++;
      if (erros.length) resumo.erros.push(`${userId}: ${erros.join(" | ")}`);
      await sb.from("alertas_tela_offline")
        .update({ canais: canais.join(",") || "falhou", erro: erros.join(" | ") || null })
        .in("id", ids);
    }

    return json(200, resumo);
  } catch (error: any) {
    console.error("check-offline-screens:", error);
    return json(500, { error: error?.message || String(error) });
  }
});
