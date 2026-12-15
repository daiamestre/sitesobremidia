// F-408 — Publica no Facebook e no Instagram a postagem que o DONO aprovou no painel (Aprovar postagens).
// F-410 — também vídeo (Reels no Instagram, vídeo na Página) e stories (foto ou vídeo) conforme redes_postagens.formato.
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

type Peca = { legenda: string; imagem: string | null; video: string | null; story: boolean };
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

// F-410: feed (foto, vídeo ou texto) e story (foto ou vídeo) na Página do Facebook.
async function publicarFacebook(pagina: string, token: string, p: Peca) {
  if (p.story && p.video) {
    const ini = await graph(`${pagina}/video_stories`, { upload_phase: "start", access_token: token });
    const up = await fetch(String(ini.upload_url), { method: "POST", headers: { Authorization: `OAuth ${token}`, file_url: p.video } });
    if (!up.ok) throw new Error(`envio do vídeo do story falhou (HTTP ${up.status})`);
    const fim = await graph(`${pagina}/video_stories`, { upload_phase: "finish", video_id: String(ini.video_id), access_token: token });
    return String(fim.post_id ?? ini.video_id);
  }
  if (p.story && p.imagem) {
    const foto = await graph(`${pagina}/photos`, { url: p.imagem, published: "false", access_token: token });
    const d = await graph(`${pagina}/photo_stories`, { photo_id: String(foto.id), access_token: token });
    return String(d.post_id ?? foto.id);
  }
  if (p.video) {
    const d = await graph(`${pagina}/videos`, { file_url: p.video, description: p.legenda, access_token: token });
    return String(d.id);
  }
  if (p.imagem) {
    const d = await graph(`${pagina}/photos`, { url: p.imagem, caption: p.legenda, access_token: token });
    return String(d.post_id ?? d.id);
  }
  const d = await graph(`${pagina}/feed`, { message: p.legenda, access_token: token });
  return String(d.id);
}

// F-410: imagem no feed, Reels (vídeo no feed), story de foto ou de vídeo no Instagram.
async function publicarInstagram(insta: string, token: string, p: Peca) {
  const params: Record<string, string> = { access_token: token };
  if (p.video) { params.media_type = p.story ? "STORIES" : "REELS"; params.video_url = p.video; }
  else if (p.imagem) { params.image_url = p.imagem; if (p.story) params.media_type = "STORIES"; }
  else throw new Error("o Instagram precisa de imagem ou vídeo.");
  if (!p.story) params.caption = p.legenda;
  const c = await graph(`${insta}/media`, params);
  const voltas = p.video ? 24 : 15; // vídeo: até ~100 s processando
  for (let i = 0; i < voltas; i++) {
    const s = await graph(String(c.id), { fields: "status_code", access_token: token }, "GET");
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram recusou a mídia (${s.status_code}).`);
    if (i === voltas - 1) throw new Error("o Instagram ainda está processando o vídeo; tente de novo em 1 minuto.");
    await espera(p.video ? 4000 : 2000);
  }
  const pub = await graph(`${insta}/media_publish`, { creation_id: String(c.id), access_token: token });
  return String(pub.id);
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
    // F-424: pastas privadas. A Meta baixa a mídia por um link temporário (24 h) assinado aqui.
    const assinar = async (u: string | null): Promise<string | null> => {
      const m = u?.match(new RegExp("/storage/v1/object/(?:public|sign)/(redes_sociais|avatars|screenshots|proof_of_play)/([^?]+)"));
      if (!u || !m) return u;
      const { data } = await adm.storage.from(m[1]).createSignedUrl(decodeURIComponent(m[2]), 86400);
      return data?.signedUrl ?? u;
    };
    const peca: Peca = { legenda: p.legenda, imagem: await assinar(p.imagem_url), video: await assinar(p.video_url ?? null), story: p.formato === "story" };
    if (p.plataformas.includes("facebook") && !fb) {
      try { fb = await publicarFacebook(pagina, tokenPagina, peca); }
      catch (e) { erros.push(`Facebook: ${(e as Error).message}`); }
    }
    if (p.plataformas.includes("instagram") && !ig) {
      if (!insta) erros.push("Instagram: conta não ligada à página.");
      else {
        try { ig = await publicarInstagram(insta, tokenPagina, peca); }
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
