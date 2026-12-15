// Agente de segurança nativo (F-394). Roda dentro do SOBRE MÍDIA, sem depender do Claude.
// Quem chama: fn_agente_seguranca_verificar() (pg_cron semanal, vigia a cada 6 h e botão "Verificar agora"),
// por net.http_post com o segredo do vault. O banco já conferiu RLS, políticas, 2FA, donos e ataques;
// aqui se confere o site (cabeçalhos e arquivos expostos), se junta tudo na mesma verificação e se avisa o dono.
// Corpo: { verificacao_id: uuid, modo: 'semanal'|'vigia'|'manual', simular?: boolean }.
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
const SITE = (Deno.env.get("PORTAL_URL") || "https://sobremidias.com.br").replace(/\/portal.*$/, "").replace(/\/$/, "");
const PAINEL_URL = SITE + "/workspace/seguranca";
const MODELO_WHATSAPP = Deno.env.get("WHATSAPP_TEMPLATE_SEGURANCA");

type Nivel = "critico" | "alto" | "medio" | "baixo" | "ok";
type Achado = { id: string; nivel: Nivel; area: string; titulo: string; detalhe: string; corrigir: string; novo: boolean };

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const achado = (id: string, nivel: Nivel, area: string, titulo: string, detalhe = "", corrigir = ""): Achado =>
  ({ id, nivel, area, titulo, detalhe, corrigir, novo: false });

async function buscar(url: string, ms = 10000): Promise<Response | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { redirect: "manual", signal: ctl.signal, headers: { "User-Agent": "sobremidia-agente-seguranca" } });
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

// Confere o site publicado: cabeçalhos de segurança e arquivos que nunca podem abrir.
export async function conferirSite(base = SITE): Promise<Achado[]> {
  const A: Achado[] = [];
  const raiz = await buscar(base + "/");
  if (!raiz) {
    A.push(achado("site-fora", "alto", "site", "O site não respondeu", `${base} não abriu em 10 s.`, "Conferir a Vercel e o domínio."));
    return A;
  }
  await raiz.body?.cancel();
  const h = raiz.headers;
  const faltam = [
    ["strict-transport-security", "HSTS"],
    ["x-frame-options", "X-Frame-Options"],
    ["x-content-type-options", "X-Content-Type-Options"],
    ["referrer-policy", "Referrer-Policy"],
  ].filter(([k]) => !h.get(k)).map(([, nome]) => nome);
  if (faltam.length) {
    A.push(achado("cabecalhos", "alto", "site", "Cabeçalhos de segurança faltando", faltam.join(", "), "Adicionar em vercel.json (headers) e publicar."));
  } else {
    A.push(achado("cabecalhos", "ok", "site", "Cabeçalhos de segurança presentes"));
  }
  if (!h.get("content-security-policy")) {
    A.push(achado("sem-csp", "medio", "site", "Sem Content-Security-Policy", "O navegador não limita de onde vêm scripts.", "Criar uma CSP em modo report-only e depois ligar."));
  }

  const sensiveis: [string, RegExp][] = [
    ["/.env", /SUPABASE|SECRET|KEY\s*=/i],
    ["/.env.local", /SUPABASE|SECRET|KEY\s*=/i],
    ["/.git/config", /\[core\]/],
    ["/package.json", /"dependencies"/],
  ];
  let vazou = 0;
  for (const [caminho, sinal] of sensiveis) {
    const r = await buscar(base + caminho);
    if (!r) continue;
    const texto = r.status === 200 ? (await r.text()).slice(0, 4000) : (await r.body?.cancel(), "");
    if (r.status === 200 && sinal.test(texto)) {
      vazou++;
      A.push(achado("vazou" + caminho, "critico", "site", `Arquivo sensível aberto: ${caminho}`,
        "Qualquer pessoa consegue baixar este arquivo.", "Bloquear no .vercelignore/vercel.json e trocar as chaves que estiverem nele."));
    }
  }
  if (!vazou) A.push(achado("arquivos-site", "ok", "site", "Nenhum arquivo sensível aberto no site"));
  return A;
}

export function resumir(A: Achado[]) {
  const c = (f: (a: Achado) => boolean) => A.filter(f).length;
  return {
    total: A.length,
    ok: c((a) => a.nivel === "ok"),
    critico: c((a) => a.nivel === "critico"),
    alto: c((a) => a.nivel === "alto"),
    medio: c((a) => a.nivel === "medio"),
    baixo: c((a) => a.nivel === "baixo"),
    novos: c((a) => a.novo),
    novos_graves: c((a) => a.novo && (a.nivel === "critico" || a.nivel === "alto")),
  };
}

const ORDEM: Record<Nivel, number> = { critico: 0, alto: 1, medio: 2, baixo: 3, ok: 4 };
const ROTULO: Record<Nivel, string> = { critico: "CRÍTICO", alto: "ALTO", medio: "MÉDIO", baixo: "BAIXO", ok: "OK" };
const COR: Record<Nivel, string> = { critico: "#b00020", alto: "#d35400", medio: "#b7950b", baixo: "#555", ok: "#1e8449" };

function htmlRelatorio(modo: string, r: ReturnType<typeof resumir>, A: Achado[]): string {
  const falhas = A.filter((a) => a.nivel !== "ok").sort((x, y) => ORDEM[x.nivel] - ORDEM[y.nivel]);
  const linhas = falhas.map((a) =>
    `<tr><td style="padding:8px;border-bottom:1px solid #eee;color:${COR[a.nivel]};font-weight:bold;white-space:nowrap">${ROTULO[a.nivel]}${a.novo ? " · novo" : ""}</td>` +
    `<td style="padding:8px;border-bottom:1px solid #eee"><b>${esc(a.titulo)}</b><br><span style="color:#555">${esc(a.detalhe)}</span>` +
    (a.corrigir ? `<br><span style="color:#1a5276">Como corrigir: ${esc(a.corrigir)}</span>` : "") + `</td></tr>`
  ).join("");
  const titulo = modo === "semanal" ? "Relatório semanal de segurança" : "Alerta de segurança";
  return `<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#222">
<h2 style="margin:0 0 8px">${titulo}</h2>
<p style="margin:0 0 16px;color:#555">De ${r.total} verificações, ${r.ok} estão OK. Críticos: ${r.critico} · Altos: ${r.alto} · Médios: ${r.medio}${r.novos ? ` · Novos desde a última: ${r.novos}` : ""}.</p>
${falhas.length ? `<table style="width:100%;border-collapse:collapse;font-size:14px">${linhas}</table>` : `<p>Tudo certo. Nenhuma falha encontrada.</p>`}
<p style="margin:24px 0"><a href="${PAINEL_URL}" style="background:#4A3FE4;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Abrir o Agente de Segurança</a></p>
<p style="font-size:12px;color:#888">SOBRE MÍDIA · agente de segurança automático. Contas de dono nunca são bloqueadas ou apagadas por ele.</p></div>`;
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
    const msg = await res.text().catch(() => "");
    return { ok: false, erro: `${res.status} ${msg.replace(/[w.+-]+@[w.-]+/g, "[e-mail]").slice(0, 160)}` };
  } catch (e) {
    return { ok: false, erro: String(e).slice(0, 120) };
  }
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const segredos = [Deno.env.get("CRON_SECRET"), Deno.env.get("CONTENT_ENGINE_SECRET")].filter((s): s is string => !!s);
  const enviado = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!segredos.length) return json(500, { error: "segredo do cron não configurado" });
  if (!enviado || !segredos.includes(enviado)) return json(401, { error: "Acesso negado." });

  let body: { verificacao_id?: string; modo?: string; simular?: boolean } = {};
  try { body = await req.json(); } catch { /* vazio */ }
  if (!body.verificacao_id || !/^[0-9a-f-]{36}$/i.test(body.verificacao_id)) return json(400, { error: "verificacao_id inválido" });

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: v, error: e1 } = await sb.from("seguranca_verificacoes")
      .select("id, criado_em, modo, achados, site_conferido").eq("id", body.verificacao_id).maybeSingle();
    if (e1) throw e1;
    if (!v) return json(404, { error: "verificação não encontrada" });
    if (v.site_conferido) return json(200, { message: "já conferida" });

    // Achados graves da verificação anterior: o que não estava lá é "novo".
    const { data: ant } = await sb.from("seguranca_verificacoes")
      .select("achados").lt("criado_em", v.criado_em).eq("site_conferido", true)
      .order("criado_em", { ascending: false }).limit(1).maybeSingle();
    const idsAnt = new Set(((ant?.achados as Achado[]) || []).filter((a) => a.nivel !== "ok").map((a) => a.id));

    const site = (await conferirSite()).map((a) => ({ ...a, novo: a.nivel !== "ok" && !idsAnt.has(a.id) }));
    const achados: Achado[] = [...((v.achados as Achado[]) || []).filter((a) => a.area !== "site"), ...site];
    const resumo = resumir(achados);
    const modo = v.modo as string;

    if (body.simular) return json(200, { simular: true, resumo, site });

    // Avisa os donos: semanal sempre; vigia e manual só se apareceu falha grave nova.
    let alertaEnviado = false;
    const detalhes: string[] = [];
    if (modo === "semanal" || resumo.novos_graves > 0) {
      const { data: donos } = await sb.from("usuarios").select("email, telefone")
        .eq("owner_locked", true).is("deleted_at", null);
      const assunto = modo === "semanal"
        ? `Segurança semanal: ${resumo.ok}/${resumo.total} OK, ${resumo.critico} críticos, ${resumo.alto} altos`
        : `ALERTA de segurança: ${resumo.novos_graves} falha(s) grave(s) nova(s)`;
      const html = htmlRelatorio(modo, resumo, achados);
      let emails = 0, zaps = 0;
      for (const d of (donos || []) as { email: string | null; telefone: string | null }[]) {
        if (d.email && !/^e2e-/i.test(d.email)) {
          const r = await enviarEmail(d.email, assunto, html);
          if (r.ok) emails++; else detalhes.push("email: " + r.erro);
        }
        if (d.telefone && whatsappLigado(MODELO_WHATSAPP)) {
          const r = await enviarWhatsAppModelo(d.telefone, MODELO_WHATSAPP,
            [String(resumo.critico), String(resumo.alto), String(resumo.novos_graves)]);
          if (r.ok) zaps++; else detalhes.push("whatsapp: " + (r as { motivo?: string }).motivo);
        }
      }
      alertaEnviado = emails + zaps > 0;
      detalhes.unshift(`e-mails: ${emails}, whatsapp: ${zaps}`);
    } else {
      detalhes.push("sem falha grave nova: nenhum aviso");
    }

    const { error: e2 } = await sb.from("seguranca_verificacoes").update({
      achados, resumo, site_conferido: true, alerta_enviado: alertaEnviado, alerta_detalhe: detalhes.join(" · ").slice(0, 500),
    }).eq("id", v.id);
    if (e2) throw e2;

    return json(200, { ok: true, resumo, alerta_enviado: alertaEnviado });
  } catch (e) {
    return json(500, { error: String((e as Error)?.message || e).slice(0, 200) });
  }
});
