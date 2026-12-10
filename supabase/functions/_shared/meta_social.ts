// F-407 — Envio pelo Messenger (Página do Facebook) e Instagram Direct (Send API oficial da Meta).
// Fica DESLIGADO até o dono gravar o segredo META_PAGE_TOKEN (token da Página ligada ao Instagram).

import { corpoSocial, type Canal } from "./meta_social_corpo.ts";
import type { Saida } from "./whatsapp_corpo.ts";

const TOKEN = Deno.env.get("META_PAGE_TOKEN");
const API = "https://graph.facebook.com/v21.0";

export function socialLigado(): boolean { return Boolean(TOKEN); }

export async function enviarSocialSaida(canal: Exclude<Canal, "whatsapp">, destino: string, s: Saida): Promise<{ ok: boolean; motivo?: string; id?: string }> {
  if (!TOKEN) return { ok: false, motivo: "desligado" };
  try {
    const res = await fetch(`${API}/me/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(corpoSocial(destino, s, canal)),
    });
    const t = await res.text();
    if (!res.ok) return { ok: false, motivo: `${res.status}: ${t.slice(0, 200)}` };
    let id: string | undefined;
    try { id = JSON.parse(t)?.message_id; } catch { /* sem id */ }
    return { ok: true, id };
  } catch (e) {
    return { ok: false, motivo: String(e) };
  }
}

/** Marca como vista (opcional; falha é ignorada). */
export async function marcarVistaSocial(destino: string): Promise<void> {
  if (!TOKEN) return;
  try {
    await fetch(`${API}/me/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ recipient: { id: destino }, sender_action: "mark_seen" }),
    });
  } catch { /* opcional */ }
}

/** Nome da pessoa (só no primeiro contato; sem permissão extra volta null). */
export async function nomeSocial(canal: Exclude<Canal, "whatsapp">, id: string): Promise<string | null> {
  if (!TOKEN) return null;
  try {
    const campos = canal === "instagram" ? "name,username" : "first_name,last_name";
    const res = await fetch(`${API}/${id}?fields=${campos}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!res.ok) return null;
    const j = await res.json();
    const nome = canal === "instagram" ? (j?.name || (j?.username ? `@${j.username}` : "")) : [j?.first_name, j?.last_name].filter(Boolean).join(" ");
    return String(nome || "").slice(0, 120) || null;
  } catch { return null; }
}
