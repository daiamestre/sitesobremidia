// F-408 — Publica no Facebook e no Instagram a postagem que o DONO aprovou no painel (Aprovar postagens).
// Só o dono chama (confere a sessão e usuarios.is_owner). Token: META_SYSTEM_TOKEN (usuário de sistema "Publicador
// Automatico"), nunca devolvido. Se uma rede falhar, a outra fica gravada e "tentar de novo" pula a que já saiu.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const API = "https://graph.facebook.com/v21.0";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function graph(caminho: string, params: Record<string, string>, metodo: "GET" | "POST" = "POST") {
  const corpo = new URLSearchParams(params);
  const r = metodo === "GET"
    ? await fetch(`${API}/${caminho}?${corpo}`)
    : await fetch(`${API}/${caminho}`, { method: "POST", body: corpo });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d?.error) throw new Error(d?.error?.error_user_msg || d?.error?.message || `HTTP ${r.status}`);
  return d;
}

async function paginaEInsta(tokenSistema: string) {
  const d = await graph("me/accounts", { fields: "id,name,access_token,instagram_business_account", access_token: tokenSistema }, "GET");
  const paginas = (d?.data ?? []) as Array<{ id: string; access_token: string; instagram_business_account?: { id: string } }>;
  const pg = paginas.find((p) => p.instagram_business_account) ?? paginas[0];
  if (!pg) throw new Error("Nenhuma página do Facebook ligada ao token.");
  return { pagina: pg.id, tokenPagina: pg.access_token, insta: pg.instagram_business_account?.id ?? null };
}

async function publicarFacebook(pagina: string, token: string, legenda: string, imagem: string | null) {
  if (imagem) {
    const d = await graph(`${pagina}/photos`, { url: imagem, caption: legenda, access_token: token });
    return String(d.post_id ?? d.id);
  }
  const d = await graph(`${pagina}/feed`, { message: legenda, access_token: token });
  return String(d.id);
}

async function publicarInstagram(insta: string, token: string, legenda: string, imagem: string) {
  const c = await graph(`${insta}/media`, { image_url: imagem, caption: legenda, access_token: token });
  for (let i = 0; i < 15; i++) {
    const s = await graph(String(c.id), { fields: "status_code", access_token: token }, "GET");
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram recusou a imagem (${s.status_code}).`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  const p = await graph(`${insta}/media_publish`, { creation_id: String(c.id), access_token: token });
  return String(p.id);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const adm = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  if (!jwt) return json({ error: "Não autorizado" }, 401);
  const { data: { user } } = await adm.auth.getUser(jwt);
  if (!user) return json({ error: "Sessão inválida" }, 401);
  const { data: u } = await adm.from("usuarios").select("is_owner").eq("id", user.id).maybeSingle();
  if (u?.is_owner !== true) return json({ error: "Só o dono aprova postagens." }, 403);

  const body = await req.json().catch(() => ({}));
  const id = String(body?.id ?? "");
  if (!UUID.test(id)) return json({ error: "id inválido" }, 400);

  const tokenSistema = Deno.env.get("META_SYSTEM_TOKEN");
  if (!tokenSistema) return json({ error: "Token da Meta não configurado no servidor." }, 500);

  // Trava: só uma aprovação por vez (aguardando/erro -> publicando).
  const { data: p } = await adm.from("redes_postagens")
    .update({ status: "publicando", aprovado_em: new Date().toISOString(), erro: null })
    .eq("id", id).in("status", ["aguardando", "erro"]).select("*").maybeSingle();
  if (!p) return json({ error: "Postagem não está aguardando aprovação." }, 409);

  const erros: string[] = [];
  let fb: string | null = p.fb_post_id;
  let ig: string | null = p.ig_media_id;
  try {
    const { pagina, tokenPagina, insta } = await paginaEInsta(tokenSistema);
    if (p.plataformas.includes("facebook") && !fb) {
      try { fb = await publicarFacebook(pagina, tokenPagina, p.legenda, p.imagem_url); }
      catch (e) { erros.push(`Facebook: ${(e as Error).message}`); }
    }
    if (p.plataformas.includes("instagram") && !ig) {
      if (!insta) erros.push("Instagram: conta não ligada à página.");
      else {
        try { ig = await publicarInstagram(insta, tokenPagina, p.legenda, p.imagem_url); }
        catch (e) { erros.push(`Instagram: ${(e as Error).message}`); }
      }
    }
  } catch (e) {
    erros.push((e as Error).message);
  }

  const ok = erros.length === 0;
  await adm.from("redes_postagens").update({
    status: ok ? "publicado" : "erro",
    fb_post_id: fb, ig_media_id: ig,
    erro: ok ? null : erros.join(" | ").slice(0, 1000),
    publicado_em: ok ? new Date().toISOString() : null,
  }).eq("id", id);

  return json({ ok, fb_post_id: fb, ig_media_id: ig, erro: ok ? null : erros.join(" | ") }, ok ? 200 : 502);
});
