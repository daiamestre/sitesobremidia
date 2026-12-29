/**
 * SOBRE MÍDIA — Billing Worker (Edge Function)
 * Consome a fila public.jobs (tipo_job LIKE 'COLECTION%'), reconcilia o estado
 * financeiro REAL, resolve o contato financeiro do cliente, renderiza template
 * de comunicacao_templates e envia via Resend. Registra tentativa/retry via RPC.
 *
 * AUTENTICAÇÃO (dual):
 *   - Authorization: Bearer <BILLING_WORKER_SECRET>            (cron / dispatch pg_net)
 *   - Authorization: Bearer <JWT de usuario do mesmo tenant>   (botão "Processar régua")
 *
 * Body: { job_id } para um job específico ou { action: "process_queue", limit?: number }
 */

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { corpoResend } from "../_shared/emailMarca.ts";
import { enviarWhatsAppModelo, whatsappLigado } from "../_shared/whatsapp.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BILLING_WORKER_SECRET = Deno.env.get("BILLING_WORKER_SECRET");
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const EMAIL_FROM = Deno.env.get("BILLING_EMAIL_FROM") || "cobranca@sobremidias.com.br";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function json(status: number, body: object): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

interface JobRow {
  id: string;
  empresa_operadora_id: string;
  tipo_job: string;
  payload: Record<string, any>;
  tentativas: number;
  max_tentativas: number;
}

async function autenticar(req: Request): Promise<{ ok: boolean; userId?: string }> {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return { ok: false };
  if (BILLING_WORKER_SECRET && token === BILLING_WORKER_SECRET) return { ok: true };

  // JWT de usuário: valida assinatura e pertencimento ao tenant no processamento
  const { data, error } = await admin.auth.getUser(token);
  if (!error && data?.user) return { ok: true, userId: data.user.id };
  return { ok: false };
}

async function usuarioPertenceAoTenant(userId: string, tenantId: string): Promise<boolean> {
  const { data, error } = await admin.rpc("get_user_empresa_operadora_id" as any, { p_user_id: userId });
  if (error || !data) {
    const { data: d2 } = await admin.rpc("get_user_empresa_operadora_id" as any, { user_id: userId });
    return d2 === tenantId;
  }
  return data === tenantId;
}

async function reconciliada(contaReceberId: string): Promise<{ paga: boolean; motivo?: string }> {
  const { data: conta } = await admin
    .from("contas_receber")
    .select("status, valor, saldo")
    .eq("id", contaReceberId)
    .maybeSingle();
  if (!conta) return { paga: true, motivo: "conta_nao_encontrada" };
  if (["PAGA", "PAGO", "CONCILIADA", "CANCELADA", "CANCELADO"].includes(conta.status)) {
    return { paga: true, motivo: `status_${conta.status}` };
  }
  const saldo = Number(conta.saldo ?? conta.valor ?? 0);
  if (saldo <= 0) return { paga: true, motivo: "saldo_zero" };
  return { paga: false };
}

// Contato financeiro: cargo financeiro > principal > e-mail da empresa
async function resolverDestinatarios(clienteId: string | null, tenantId: string): Promise<string[]> {
  const destinos: string[] = [];
  if (clienteId) {
    const { data: fin } = await admin
      .from("contatos")
      .select("email, cargo, is_principal, empresas!inner(cliente_id)")
      .eq("empresas.cliente_id", clienteId)
      .or("cargo.ilike.%financ%,cargo.ilike.%fatur%,cargo.ilike.%contab%,cargo.ilike.%pagamento%,is_principal.eq.true")
      .limit(5);
    for (const c of fin || []) if (c.email && !destinos.includes(c.email)) destinos.push(c.email);
  }
  if (destinos.length === 0) {
    const { data: emp } = await admin
      .from("empresas")
      .select("id")
      .eq("cliente_id", clienteId || "")
      .limit(1)
      .maybeSingle();
    if (emp) {
      const { data: principal } = await admin
        .from("contatos")
        .select("email")
        .eq("empresa_id", emp.id)
        .order("is_principal", { ascending: false })
        .limit(1);
      for (const c of principal || []) if (c.email && !destinos.includes(c.email)) destinos.push(c.email);
    }
  }
  // F-493: assinante do Studio não tem ficha de contato: vale o e-mail do login dele.
  if (destinos.length === 0 && clienteId) {
    const { data: us } = await admin.from("usuarios").select("email").eq("cliente_id", clienteId).eq("ativo", true).is("deleted_at", null).limit(3);
    for (const u of us || []) if (u.email && !destinos.includes(u.email)) destinos.push(u.email);
  }
  if (destinos.length === 0 && tenantId) {
    const { data: tenantRow } = await admin
      .from("empresa_operadora")
      .select("email")
      .eq("id", tenantId)
      .maybeSingle();
    if (tenantRow?.email) destinos.push(tenantRow.email);
  }
  return destinos.slice(0, 5);
}

// F-493: mensalidade do Studio/telas leva o botão de pagar e sai também no WhatsApp.
// WhatsApp iniciado pela empresa exige modelo aprovado na Meta: nome no segredo WHATSAPP_TEMPLATE_COBRANCA.
const MODELO_WA_COBRANCA = Deno.env.get("WHATSAPP_TEMPLATE_COBRANCA");
const LINK_MENSALIDADE = "https://sobremidias.com.br/studio/assinatura";
const BOTAO_MENSALIDADE = `<p style="margin:22px 0"><a href="${LINK_MENSALIDADE}" style="background:#4A3FE4;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Pagar agora com PIX</a></p>`;

async function ehMensalidade(contaReceberId?: string): Promise<boolean> {
  if (!contaReceberId) return false;
  const { data } = await admin.from("studio_faturas").select("id").eq("conta_receber_id", contaReceberId).limit(1).maybeSingle();
  return !!data;
}

async function avisarCobrancaNoWhatsApp(clienteId: string | null, vars: Record<string, string>): Promise<string> {
  if (!clienteId || !whatsappLigado(MODELO_WA_COBRANCA)) return "desligado";
  const { data: us } = await admin.from("usuarios").select("id, telefone").eq("cliente_id", clienteId).eq("ativo", true).is("deleted_at", null).limit(3);
  const ids = (us || []).map((u: any) => u.id);
  const { data: ps } = ids.length ? await admin.from("profiles").select("user_id, alerta_whatsapp").in("user_id", ids) : { data: [] as any[] };
  const zap = new Map((ps || []).map((p: any) => [p.user_id, p.alerta_whatsapp]));
  const fones = [...new Set((us || []).map((u: any) => zap.get(u.id) || u.telefone).filter(Boolean))] as string[];
  if (!fones.length) return "sem telefone";
  const saidas: string[] = [];
  for (const f of fones) {
    const w = await enviarWhatsAppModelo(f, MODELO_WA_COBRANCA, [vars.cliente_nome, vars.valor, vars.vencimento, LINK_MENSALIDADE]);
    saidas.push(w.ok ? "ok" : `falhou: ${w.motivo}`);
  }
  return saidas.join(" | ");
}

function escapar(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]!));
}

function renderizar(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => escapar(vars[k] ?? ""));
}

async function carregarTemplate(eventName: string): Promise<{ assunto: string; corpo: string } | null> {
  const { data: cat } = await admin
    .from("comunicacao_eventos_catalogo")
    .select("template_key_padrao")
    .eq("event_name", eventName)
    .maybeSingle();
  let key = cat?.template_key_padrao;
  if (!key) {
    if (eventName.startsWith("COLECTION_REMINDER")) key = "collection_reminder";
    else if (eventName.startsWith("COLECTION_OVERDUE")) key = "collection_overdue";
    else key = "collection_overdue";
  }
  const { data: tpl } = await admin
    .from("comunicacao_templates")
    .select("assunto, corpo")
    .eq("template_key", key!)
    .eq("canal", "email")
    .eq("status", "ACTIVE")
    .order("versao", { ascending: false })
    .limit(1)
    .maybeSingle();
  return tpl ? { assunto: tpl.assunto, corpo: tpl.corpo } : null;
}

async function enviarEmail(to: string[], subject: string, html: string): Promise<{ ok: boolean; erro?: string }> {
  if (!RESEND_API_KEY) return { ok: false, erro: "RESEND_API_KEY ausente" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to, subject, ...corpoResend(html) }),
    });
    const bodyText = await res.text();
    if (!res.ok) return { ok: false, erro: `${res.status}: ${bodyText.slice(0, 200)}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: String(e) };
  }
}

async function avancarSituacao(contaReceberId: string, tenantId: string, eventoSituacao?: string, evento?: string) {
  const mapa: Record<string, string> = {
    LEMBRETE: "EM_COBRANCA",
    VENCIMENTO: "EM_COBRANCA",
    CONTATO_1: "CONTATO_1",
    CONTATO_2: "CONTATO_2",
    CONTATO_3_INADIMPLENCIA: "CONTATO_3",
  };
  const nova = eventoSituacao ? mapa[eventoSituacao] : undefined;
  if (nova) {
    const ordem = ["NENHUMA", "EM_COBRANCA", "CONTATO_1", "CONTATO_2", "CONTATO_3", "INADIMPLENTE", "BLOQUEADO"];
    const { data: atual } = await admin.from("contas_receber").select("situacao_cobranca").eq("id", contaReceberId).maybeSingle();
    if (atual && ordem.indexOf(nova) > ordem.indexOf(atual.situacao_cobranca)) {
      await admin.from("contas_receber").update({ situacao_cobranca: nova }).eq("id", contaReceberId);
    }
  }
  await admin.from("financeiro_auditoria").insert({
    empresa_operadora_id: tenantId,
    evento: "COBRANCA_ENVIADA",
    detalhes: { conta_receber_id: contaReceberId, evento_enviado: evento ?? null, canal: "email" },
  });
}

async function processarJob(jobId: string): Promise<object> {
  const { data: job, error: jobErr } = await admin.from("jobs").select("*").eq("id", jobId).maybeSingle();
  if (jobErr || !job) return { ok: false, erro: "job nao encontrado" };
  const j = job as unknown as JobRow;

  const { error: claimErr } = await admin
    .from("jobs")
    .update({ status: "PROCESSING" })
    .eq("id", j.id)
    .eq("status", "PENDING");
  if (claimErr) return { ok: false, erro: claimErr.message };

  try {
    const payload = j.payload || {};
    const contaReceberId: string | undefined = payload.conta_receber_id;

    if (j.tipo_job === "COLECTION_PAID" && contaReceberId) {
      // Confirmação de pagamento — sempre enviável
    } else if (contaReceberId) {
      const rec = await reconciliada(contaReceberId);
      if (rec.paga) {
        await admin.rpc("registrar_tentativa_job" as any, { p_job_id: j.id, p_ok: true, p_erro: null });
        await admin.from("jobs").update({ status: "CANCELLED", processed_at: new Date().toISOString(), erro_ultimo: `reconciliado:${rec.motivo}` }).eq("id", j.id);
        return { ok: true, skipped: true, motivo: rec.motivo };
      }
    }

    const clienteNome: string = payload.cliente_nome || "Cliente";
    const tenantId: string = j.empresa_operadora_id;
    const { data: tenant } = await admin.from("empresa_operadora").select("nome, nome_fantasia").eq("id", tenantId).maybeSingle();
    const empresaNome: string = tenant?.nome_fantasia || tenant?.nome || "SOBRE MÍDIA";

    const vars: Record<string, string> = {
      cliente_nome: clienteNome,
      empresa_nome: empresaNome,
      numero_documento: payload.numero_documento || "",
      valor: payload.valor != null ? Number(payload.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "",
      vencimento: payload.vencimento ? new Date(String(payload.vencimento) + "T00:00:00").toLocaleDateString("pt-BR") : "",
      dias_para_vencimento: String(payload.dias_para_vencimento ?? ""),
      dias_em_atraso: String(payload.dias_em_atraso ?? ""),
    };

    const tpl = await carregarTemplate(j.tipo_job);
    const destinos = await resolverDestinatarios(payload.cliente_id ?? null, tenantId);

    if (destinos.length === 0) {
      await admin.rpc("registrar_tentativa_job" as any, { p_job_id: j.id, p_ok: false, p_erro: "sem_contato_financeiro_configurado" });
      await admin.from("financeiro_auditoria").insert({
        empresa_operadora_id: tenantId,
        evento: "COBRANCA_FALHA_ENVIO",
        detalhes: { conta_receber_id: contaReceberId ?? null, motivo: "sem_contato_financeiro_configurado", fallback_registrado: true },
      });
      return { ok: false, erro: "sem destinatario" };
    }

    const mensalidade = await ehMensalidade(contaReceberId);
    if (mensalidade && !vars.numero_documento) vars.numero_documento = "Mensalidade";
    const html = renderizar(tpl?.corpo || "<p>{{cliente_nome}}, fatura {{numero_documento}} de {{valor}}.</p>", vars) + (mensalidade ? BOTAO_MENSALIDADE : "");
    const subject = renderizar(tpl?.assunto || "Fatura {{numero_documento}}", vars);

    const resultado = await enviarEmail(destinos, subject, html);
    // Uma vez por aviso: nas novas tentativas do e-mail o WhatsApp não repete.
    const whatsapp = mensalidade && (resultado.ok || !Number(j.tentativas)) ? await avisarCobrancaNoWhatsApp(payload.cliente_id ?? null, vars) : undefined;

    if (resultado.ok) {
      await admin.rpc("registrar_tentativa_job" as any, { p_job_id: j.id, p_ok: true, p_erro: null });
      await avancarSituacao(contaReceberId || "", tenantId, payload.evento_situacao, j.tipo_job);
      return { ok: true, enviado_para: destinos, whatsapp };
    }

    await admin.rpc("registrar_tentativa_job" as any, { p_job_id: j.id, p_ok: false, p_erro: resultado.erro });
    return { ok: false, erro: resultado.erro };
  } catch (e) {
    await admin.rpc("registrar_tentativa_job" as any, { p_job_id: j.id, p_ok: false, p_erro: String(e).slice(0, 400) });
    return { ok: false, erro: String(e) };
  }
}

// ── Relatório mensal de exibições (7.4) ──────────────────────────────────────
// Só pelo segredo (cron). Um e-mail por anunciante/mês (idempotência no jobs).
const PORTAL_URL = (Deno.env.get("PORTAL_URL") || "https://sobremidias.com.br") + "/portal/insercoes";
const RELATORIO_FROM = Deno.env.get("EMAIL_FROM") || EMAIL_FROM;

function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

function tempoNoAr(seg: number): string {
  const s = Math.max(0, Math.round(Number(seg) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${s % 60}s`;
  return `${s}s`;
}

function htmlRelatorio(d: any, mesRef: string, periodo = "Últimos 30 dias", rodape = "você recebe este e-mail uma vez por mês por ser anunciante."): string {
  const top = (d.por_anuncio || []).slice(0, 5)
    .map((a: any) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee">${esc(a.nome)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${Number(a.total).toLocaleString("pt-BR")}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${tempoNoAr(a.segundos)}</td></tr>`)
    .join("");
  const card = (rotulo: string, valor: string) => `<td style="padding:12px;background:#f5f7fb;border-radius:8px;text-align:center"><div style="font-size:22px;font-weight:700;color:#111">${valor}</div><div style="font-size:12px;color:#555">${rotulo}</div></td>`;
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222">
<h2 style="margin:0 0 4px">Seu relatório de exibições</h2>
<p style="margin:0 0 16px;color:#555">${esc(periodo)} (até ${esc(mesRef)})</p>
<table style="width:100%;border-spacing:8px"><tr>${card("exibições", Number(d.total).toLocaleString("pt-BR"))}${card("tempo no ar", tempoNoAr(d.segundos))}${card("telas", String(d.telas))}${card("locais", String(d.locais))}</tr></table>
${top ? `<h3 style="margin:20px 0 8px">Anúncios que mais passaram</h3><table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th style="text-align:left;padding:6px 8px">Anúncio</th><th style="text-align:right;padding:6px 8px">Exibições</th><th style="text-align:right;padding:6px 8px">Tempo</th></tr>${top}</table>` : ""}
<p style="margin:24px 0"><a href="${PORTAL_URL}" style="background:#4A3FE4;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Ver relatório completo e baixar PDF</a></p>
<p style="font-size:12px;color:#888">SOBRE MÍDIA · ${esc(rodape)}</p></div>`;
}

async function enviarRelatoriosMensais(simular: boolean): Promise<object> {
  const mes = new Date().toISOString().substring(0, 7);
  const { data: usuarios, error } = await admin.from("usuarios")
    .select("email, cliente_id").not("cliente_id", "is", null).eq("ativo", true).is("deleted_at", null);
  if (error) return { ok: false, erro: error.message };
  const porCliente = new Map<string, Set<string>>();
  for (const u of usuarios || []) {
    const email = String((u as any).email || "").trim().toLowerCase();
    if (!email.includes("@")) continue;
    const c = String((u as any).cliente_id);
    if (!porCliente.has(c)) porCliente.set(c, new Set());
    porCliente.get(c)!.add(email);
  }
  const resumo = { clientes: porCliente.size, sem_exibicao: 0, ja_enviado: 0, enviados: 0, falhas: 0, simulado: simular, erros: [] as string[] };
  for (const [clienteId, emails] of porCliente) {
    const { data: d, error: e1 } = await admin.rpc("fn_anunciante_insercoes_json" as any, { p_cliente: clienteId, p_dias: 30 });
    if (e1 || !d || (d as any).status !== "OK") { resumo.falhas++; resumo.erros.push(`${clienteId}: ${e1?.message || "sem dados"}`); continue; }
    if (!Number((d as any).total)) { resumo.sem_exibicao++; continue; }
    if (simular) { resumo.enviados++; continue; }
    const { data: marcado, error: e2 } = await admin.from("relatorio_mensal_envios")
      .upsert({ cliente_id: clienteId, mes, destinatarios: emails.size }, { onConflict: "cliente_id,mes", ignoreDuplicates: true })
      .select("cliente_id");
    if (e2) { resumo.falhas++; resumo.erros.push(`${clienteId}: ${e2.message}`); continue; }
    if (!marcado || marcado.length === 0) { resumo.ja_enviado++; continue; }
    const env = await enviarEmailDe(RELATORIO_FROM, [...emails], "Seu relatório mensal de exibições — SOBRE MÍDIA", htmlRelatorio(d, new Date().toLocaleDateString("pt-BR")));
    await admin.from("relatorio_mensal_envios").update({ ok: env.ok, erro: env.erro ?? null, total_exibicoes: Number((d as any).total) }).eq("cliente_id", clienteId).eq("mes", mes);
    if (env.ok) resumo.enviados++; else { resumo.falhas++; resumo.erros.push(`${clienteId}: ${env.erro}`); }
  }
  return { ok: true, ...resumo };
}

// ── Relatório semanal (r3) ───────────────────────────────────────────────────
// Toda segunda às 09:00 (Brasília), por e-mail e WhatsApp, para:
//   anunciante (o próprio cliente), representante (soma dos clientes dele) e dono/adm (soma da empresa).
// Um envio por destino e semana (relatorio_semanal_envios). WhatsApp só sai com WHATSAPP_TEMPLATE_RELATORIO
// aprovado na Meta: {{1}} nome, {{2}} exibições, {{3}} tempo no ar, {{4}} link.
const MODELO_WA_RELATORIO = Deno.env.get("WHATSAPP_TEMPLATE_RELATORIO");
const SITE_URL = (Deno.env.get("PORTAL_URL") || "https://sobremidias.com.br").replace(/\/portal.*$/, "");

function inicioDaSemana(): string {
  const d = new Date();
  const dia = (d.getUTCDay() + 6) % 7; // segunda = 0
  d.setUTCDate(d.getUTCDate() - dia);
  return d.toISOString().substring(0, 10);
}

function htmlConsolidado(nome: string, linhas: { nome: string; total: number; segundos: number }[], ate: string, rodape: string): string {
  const total = linhas.reduce((a, l) => a + l.total, 0);
  const seg = linhas.reduce((a, l) => a + l.segundos, 0);
  const card = (rotulo: string, valor: string) => `<td style="padding:12px;background:#f5f7fb;border-radius:8px;text-align:center"><div style="font-size:22px;font-weight:700;color:#111">${valor}</div><div style="font-size:12px;color:#555">${rotulo}</div></td>`;
  const tab = [...linhas].sort((a, b) => b.total - a.total).slice(0, 15)
    .map((l) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee">${esc(l.nome)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${l.total.toLocaleString("pt-BR")}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${tempoNoAr(l.segundos)}</td></tr>`).join("");
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222">
<h2 style="margin:0 0 4px">Resumo da semana</h2>
<p style="margin:0 0 16px;color:#555">Olá, ${esc(nome || "tudo bem")}. Últimos 7 dias (até ${esc(ate)})</p>
<table style="width:100%;border-spacing:8px"><tr>${card("exibições", total.toLocaleString("pt-BR"))}${card("tempo no ar", tempoNoAr(seg))}${card("anunciantes no ar", String(linhas.length))}</tr></table>
${tab ? `<h3 style="margin:20px 0 8px">Anunciantes que mais passaram</h3><table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th style="text-align:left;padding:6px 8px">Anunciante</th><th style="text-align:right;padding:6px 8px">Exibições</th><th style="text-align:right;padding:6px 8px">Tempo</th></tr>${tab}</table>` : ""}
<p style="margin:24px 0"><a href="${SITE_URL}/dashboard" style="background:#4A3FE4;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Abrir o painel</a></p>
<p style="font-size:12px;color:#888">SOBRE MÍDIA · ${esc(rodape)}</p></div>`;
}

async function emLotes<T, R>(itens: T[], tamanho: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < itens.length; i += tamanho) out.push(...await Promise.all(itens.slice(i, i + tamanho).map(fn)));
  return out;
}

async function enviarRelatoriosSemanais(simular: boolean, dias = 7): Promise<object> {
  const semana = inicioDaSemana();
  const ate = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const [rU, rP, rR, rC] = await Promise.all([
    admin.from("usuarios").select("id, nome, email, telefone, cliente_id, empresa_operadora_id, is_owner, perfil_id").eq("ativo", true).is("deleted_at", null),
    admin.from("perfis").select("id, nome"),
    admin.from("representantes").select("id, usuario_id, razao_social").eq("ativo", true).is("deleted_at", null),
    admin.from("clientes").select("id, empresa_operadora_id, representante_id, codigo_cliente").is("deleted_at", null),
  ]);
  const erroCarga = rU.error || rP.error || rR.error || rC.error;
  if (erroCarga) return { ok: false, erro: erroCarga.message };
  const usuarios = (rU.data || []) as any[];
  const perfilNome = new Map((rP.data || []).map((p: any) => [p.id, String(p.nome || "").toUpperCase()]));
  const ids = usuarios.map((u) => u.id);
  const { data: profs } = ids.length ? await admin.from("profiles").select("user_id, alerta_whatsapp").in("user_id", ids) : { data: [] as any[] };
  const zap = new Map((profs || []).map((p: any) => [p.user_id, p.alerta_whatsapp]));
  const userPorId = new Map(usuarios.map((u) => [u.id, u]));
  const emailOk = (u: any) => String(u?.email || "").trim().toLowerCase();
  const foneDe = (u: any) => zap.get(u.id) || u.telefone || null;

  // Dados da semana de cada cliente (uma consulta por cliente, 8 por vez).
  const clientes = (rC.data || []) as any[];
  const dados = new Map<string, any>();
  await emLotes(clientes, 8, async (c) => {
    const { data } = await admin.rpc("fn_anunciante_insercoes_json" as any, { p_cliente: c.id, p_dias: dias });
    if (data && (data as any).status === "OK" && Number((data as any).total) > 0) dados.set(c.id, data);
  });
  const nomeCliente = new Map<string, string>();
  for (const u of usuarios) if (u.cliente_id && u.nome && !nomeCliente.has(u.cliente_id)) nomeCliente.set(u.cliente_id, u.nome);
  const linhaDe = (c: any) => {
    const d = dados.get(c.id);
    return { nome: nomeCliente.get(c.id) || c.codigo_cliente || "Anunciante", total: Number(d.total) || 0, segundos: Number(d.segundos) || 0 };
  };

  type Envio = { chave: string; tipo: string; nome: string; emails: string[]; fones: string[]; total: number; segundos: number; assunto: string; html: string; link: string };
  const envios: Envio[] = [];

  // 1) Anunciante: o relatório do próprio cliente.
  const porCliente = new Map<string, any[]>();
  for (const u of usuarios) if (u.cliente_id) { if (!porCliente.has(u.cliente_id)) porCliente.set(u.cliente_id, []); porCliente.get(u.cliente_id)!.push(u); }
  for (const [cid, us] of porCliente) {
    const d = dados.get(cid);
    if (!d) continue;
    envios.push({
      chave: `cliente:${cid}`, tipo: "anunciante", nome: us[0].nome || "",
      emails: [...new Set(us.map(emailOk).filter((e) => e.includes("@")))], fones: us.map(foneDe).filter(Boolean),
      total: Number(d.total) || 0, segundos: Number(d.segundos) || 0,
      assunto: "Seu resumo semanal de exibições — SOBRE MÍDIA",
      html: htmlRelatorio(d, ate, "Últimos 7 dias", "você recebe este resumo toda segunda-feira por ser anunciante."),
      link: PORTAL_URL,
    });
  }

  // 2) Representante: soma dos clientes dele.
  for (const r of (rR.data || []) as any[]) {
    const u = userPorId.get(r.usuario_id);
    if (!u) continue;
    const linhas = clientes.filter((c) => c.representante_id === r.id && dados.has(c.id)).map(linhaDe);
    if (!linhas.length) continue;
    const nome = u.nome || r.razao_social || "";
    envios.push({
      chave: `rep:${r.id}`, tipo: "representante", nome,
      emails: [emailOk(u)].filter((e) => e.includes("@")), fones: [foneDe(u)].filter(Boolean),
      total: linhas.reduce((a, l) => a + l.total, 0), segundos: linhas.reduce((a, l) => a + l.segundos, 0),
      assunto: "Resumo semanal dos seus anunciantes — SOBRE MÍDIA",
      html: htmlConsolidado(nome, linhas, ate, "você recebe este resumo toda segunda-feira por ser representante."),
      link: `${SITE_URL}/dashboard`,
    });
  }

  // 3) Dono e administradores: soma da empresa inteira (um e-mail por empresa, para todos eles).
  const donosPorEmpresa = new Map<string, any[]>();
  for (const u of usuarios) {
    const p = perfilNome.get(u.perfil_id) || "";
    if (!u.empresa_operadora_id || u.cliente_id || !(u.is_owner || p === "OWNER" || p === "ADMIN")) continue;
    if (!donosPorEmpresa.has(u.empresa_operadora_id)) donosPorEmpresa.set(u.empresa_operadora_id, []);
    donosPorEmpresa.get(u.empresa_operadora_id)!.push(u);
  }
  for (const [eid, us] of donosPorEmpresa) {
    const linhas = clientes.filter((c) => c.empresa_operadora_id === eid && dados.has(c.id)).map(linhaDe);
    if (!linhas.length) continue;
    envios.push({
      chave: `empresa:${eid}`, tipo: "dono_adm", nome: us.length === 1 ? (us[0].nome || "") : "equipe",
      emails: [...new Set(us.map(emailOk).filter((e) => e.includes("@")))], fones: us.map(foneDe).filter(Boolean),
      total: linhas.reduce((a, l) => a + l.total, 0), segundos: linhas.reduce((a, l) => a + l.segundos, 0),
      assunto: "Resumo semanal da operação — SOBRE MÍDIA",
      html: htmlConsolidado(us.length === 1 ? us[0].nome : "equipe", linhas, ate, "você recebe este resumo toda segunda-feira por ser dono ou administrador."),
      link: `${SITE_URL}/dashboard`,
    });
  }

  const resumo = {
    simulado: simular, semana, dias, clientes_com_exibicao: dados.size,
    anunciante: envios.filter((e) => e.tipo === "anunciante").length,
    representante: envios.filter((e) => e.tipo === "representante").length,
    dono_adm: envios.filter((e) => e.tipo === "dono_adm").length,
    sem_contato: 0, ja_enviado: 0, emails: 0, whatsapp: 0, whatsapp_ligado: whatsappLigado(MODELO_WA_RELATORIO), falhas: 0, erros: [] as string[],
  };
  for (const e of envios) if (!e.emails.length && !e.fones.length) resumo.sem_contato++;
  if (simular) return { ok: true, ...resumo };

  for (const e of envios) {
    if (!e.emails.length && !(whatsappLigado(MODELO_WA_RELATORIO) && e.fones.length)) continue;
    const { data: marcado, error } = await admin.from("relatorio_semanal_envios")
      .upsert({ chave: e.chave, semana, tipo: e.tipo, destinatarios: e.emails.length + e.fones.length, total_exibicoes: e.total }, { onConflict: "chave,semana", ignoreDuplicates: true })
      .select("chave");
    if (error) { resumo.falhas++; resumo.erros.push(`${e.chave}: ${error.message}`); continue; }
    if (!marcado || marcado.length === 0) { resumo.ja_enviado++; continue; }
    const canais: string[] = [], erros: string[] = [];
    if (e.emails.length) {
      const r = await enviarEmailDe(RELATORIO_FROM, e.emails, e.assunto, e.html);
      if (r.ok) { canais.push("email"); resumo.emails++; } else erros.push(`email: ${r.erro}`);
    }
    if (whatsappLigado(MODELO_WA_RELATORIO)) {
      for (const f of [...new Set(e.fones)]) {
        const w = await enviarWhatsAppModelo(f, MODELO_WA_RELATORIO, [e.nome || "cliente", e.total.toLocaleString("pt-BR"), tempoNoAr(e.segundos), e.link]);
        if (w.ok) { if (!canais.includes("whatsapp")) canais.push("whatsapp"); resumo.whatsapp++; } else erros.push(`whatsapp: ${w.motivo}`);
      }
    }
    if (erros.length) { resumo.falhas++; resumo.erros.push(`${e.chave}: ${erros.join(" | ")}`); }
    await admin.from("relatorio_semanal_envios").update({ ok: canais.length > 0, canais: canais.join(","), erro: erros.join(" | ") || null }).eq("chave", e.chave).eq("semana", semana);
  }
  return { ok: true, ...resumo };
}

async function enviarEmailDe(from: string, to: string[], subject: string, html: string): Promise<{ ok: boolean; erro?: string }> {
  if (!RESEND_API_KEY) return { ok: false, erro: "RESEND_API_KEY ausente" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, ...corpoResend(html) }),
    });
    const t = await res.text();
    return res.ok ? { ok: true } : { ok: false, erro: `${res.status}: ${t.slice(0, 200)}` };
  } catch (e) {
    return { ok: false, erro: String(e) };
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { erro: "metodo não permitido" });

  const auth = await autenticar(req);
  if (!auth.ok) return json(401, { erro: "nao autorizado" });

  let body: any = {};
  try { body = await req.json(); } catch { /* vazio */ }

  if (body.action === "process_queue") {
    if (auth.userId && body.empresa_operadora_id) {
      const pertence = await usuarioPertenceAoTenant(auth.userId, String(body.empresa_operadora_id));
      if (!pertence) return json(403, { erro: "tenant divergente" });
    }
    const limite = Math.min(Number(body.limit) || 25, 100);
    let q = admin.from("jobs").select("id").like("tipo_job", "COLECTION%").eq("status", "PENDING").lte("retry_at", new Date().toISOString()).limit(limite);
    if (body.empresa_operadora_id) q = q.eq("empresa_operadora_id", String(body.empresa_operadora_id));
    const { data: pendentes, error } = await q;
    if (error) return json(500, { erro: error.message });
    const resultados = [];
    for (const row of pendentes || []) {
      resultados.push(await processarJob(row.id));
    }
    return json(200, { processados: resultados.length, resultados });
  }

  if (body.action === "relatorio_mensal") {
    if (auth.userId) return json(403, { erro: "somente o agendador" });
    return json(200, await enviarRelatoriosMensais(body.simular === true));
  }

  if (body.action === "relatorio_semanal") {
    if (auth.userId) return json(403, { erro: "somente o agendador" });
    // "dias" só vale na simulação (para conferir a montagem com um período maior).
    const sim = body.simular === true;
    return json(200, await enviarRelatoriosSemanais(sim, sim ? Math.min(Math.max(Number(body.dias) || 7, 1), 365) : 7));
  }

  if (body.action === "generate_monthly_billing") {
    const competencia = body.competencia || new Date().toISOString().substring(0, 7); // Default to current month 'YYYY-MM'
    const { data, error } = await admin.rpc('rpc_generate_monthly_billing', { p_competencia: competencia });
    
    if (error) {
      return json(500, { erro: error.message, details: error.details });
    }
    return json(200, { success: true, message: "Billing generation completed.", result: data });
  }

  if (!body.job_id) return json(400, { erro: "informe job_id ou action=process_queue" });
  const r = await processarJob(String(body.job_id));
  return json(r.ok ? 200 : 500, r);
});
