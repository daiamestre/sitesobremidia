// F-407: Messenger (Página do Facebook) e Instagram Direct — puro, sem Deno (testado no vitest).
// Lê os eventos do webhook (object "page"/"instagram") e monta o corpo da Send API (/me/messages)
// a partir da mesma Saida do WhatsApp, para o motor responder igual nos três canais.

import type { Saida } from "./whatsapp_corpo.ts";

export type Canal = "whatsapp" | "messenger" | "instagram";

/** Mensagem recebida, já no formato comum aos três canais. */
export type EventoEntrada = {
  canal: Canal;
  chave: string;            // telefone (WhatsApp) ou id da pessoa (Messenger/Instagram)
  msgId: string;            // id único da mensagem (para ignorar repetidas)
  tipo: "text" | "interactive" | "outro";
  texto: string;
  idBotao: string | null;
  nome: string | null;
};

type EvMessaging = {
  sender?: { id?: string }; recipient?: { id?: string }; timestamp?: number;
  message?: { mid?: string; text?: string; is_echo?: boolean; quick_reply?: { payload?: string }; attachments?: unknown[]; sticker_id?: number };
  postback?: { mid?: string; payload?: string; title?: string };
  referral?: Referencia;    // clique em anúncio (Click-to-Messenger/Direct) sem mensagem escrita
};
type Referencia = { ref?: string; source?: string; type?: string; ad_id?: string };
type CorpoSocial = { object?: string; entry?: { id?: string; messaging?: EvMessaging[] }[] };

const corta = (t: string, n: number) => String(t ?? "").trim().slice(0, n);

/** Converte o corpo do webhook do Messenger/Instagram em entradas. Ignora eco (o que a própria Página mandou). */
export function lerEventosSociais(corpo: CorpoSocial): EventoEntrada[] {
  const canal: Canal | null = corpo?.object === "page" ? "messenger" : corpo?.object === "instagram" ? "instagram" : null;
  if (!canal) return [];
  const saida: EventoEntrada[] = [];
  for (const entry of corpo.entry || []) {
    for (const ev of entry.messaging || []) {
      const quem = String(ev.sender?.id || "");
      if (!/^[0-9]{5,30}$/.test(quem) || quem === String(entry.id || "")) continue;
      if (ev.message?.is_echo) continue;
      if (ev.postback) {
        const id = ev.postback.mid || `pb_${quem}_${ev.timestamp || Date.now()}`;
        saida.push({ canal, chave: quem, msgId: id, tipo: "interactive", texto: corta(ev.postback.title || "", 1000),
          idBotao: corta(ev.postback.payload || "", 256) || null, nome: null });
        continue;
      }
      const m = ev.message;
      // Veio de anúncio e ainda não escreveu nada: entra como "menu" para o robô cumprimentar e mostrar as opções.
      if (!m?.mid && ev.referral) {
        const r = ev.referral;
        const origem = r.ad_id ? `anúncio ${corta(r.ad_id, 40)}` : corta(r.source || r.ref || "link", 40);
        saida.push({ canal, chave: quem, msgId: `ref_${quem}_${ev.timestamp || Date.now()}`, tipo: "interactive",
          texto: `[veio de ${origem}]`, idBotao: "menu", nome: null });
        continue;
      }
      if (!m?.mid) continue;
      const payload = corta(m.quick_reply?.payload || "", 256);
      const texto = corta(m.text || "", 4000);
      const tipo = payload ? "interactive" : texto ? "text" : "outro";
      saida.push({ canal, chave: quem, msgId: m.mid, tipo, texto, idBotao: payload || null, nome: null });
    }
  }
  return saida;
}

/** Títulos curtos (até 20 letras) para Instagram/Messenger, onde o botão corta o resto. O WhatsApp segue com o título longo. */
export const TITULO_CURTO: Record<string, string> = {
  estabelecimento: "Tenho uma loja",
  // F-425: ids reais do menu (antes "Tenho um estabelecimento" virava só "Tenho" no Instagram).
  perfil_estabelecimento: "Tenho um negócio",
  perfil_gestor: "Sou gestor de mídia",
  perfil_anunciante: "Quero anunciar",
  perfil_parceiro: "Ser ponto parceiro",
  perfil_representante: "Ser representante",
  menu_cliente: "Já sou cliente",
  perfil_sistema: "Conhecer o sistema",
  cli_anuncio: "Trocar anúncio",
  gestor: "Sou gestor de mídia",
  r_divulgar: "Divulgar meu negócio",
  r_ganhar: "Ganhar com anúncios",
};

/** Cabe em 20 letras sem cortar palavra no meio (tira palavras do fim). */
export function tituloBotao(id: string, titulo: string, max = 20): string {
  const curto = TITULO_CURTO[id];
  if (curto && [...curto].length <= max) return curto;
  const t = String(titulo ?? "").trim().replace(/\s+/g, " ");
  if ([...t].length <= max) return t;
  const palavras = t.split(" ");
  while (palavras.length > 1 && [...palavras.join(" ")].length > max) palavras.pop();
  const soltas = /^(e|ou|de|da|do|das|dos|com|para|o|a|um|uma|meu|minha|no|na)$/i;
  while (palavras.length > 1 && soltas.test(palavras[palavras.length - 1])) palavras.pop();
  const r = palavras.join(" ").replace(/[,;:.\-–]+$/, "").trim();
  return [...(r || t)].slice(0, max).join("");
}

/** Monta o corpo da Send API para uma Saida. Botões e listas viram respostas rápidas (até 13, título 20 sem cortar palavra). */
export function corpoSocial(destino: string, s: Saida, canal: Exclude<Canal, "whatsapp">): Record<string, unknown> {
  const base = { recipient: { id: destino }, messaging_type: "RESPONSE" };
  const lim = canal === "instagram" ? 1000 : 2000;
  const rapidas = (itens: { id: string; titulo: string }[]) =>
    itens.slice(0, 13).map((b) => ({ content_type: "text", title: tituloBotao(b.id, b.titulo), payload: corta(b.id, 1000) }));
  if (s.tipo === "texto") return { ...base, message: { text: corta(s.texto, lim) } };
  if (s.tipo === "botoes") return { ...base, message: { text: corta(s.texto, lim), quick_replies: rapidas(s.botoes) } };
  if (s.tipo === "lista") return { ...base, message: { text: corta(s.texto, lim), quick_replies: rapidas(s.linhas) } };
  // Link: no Messenger vira botão; no Instagram vai o endereço no próprio texto (sempre funciona).
  if (canal === "messenger") {
    return { ...base, message: { attachment: { type: "template", payload: { template_type: "button", text: corta(s.texto, 640),
      buttons: [{ type: "web_url", url: s.url, title: corta(s.rotulo, 20) }] } } } };
  }
  return { ...base, message: { text: corta(`${s.texto}\n${s.rotulo}: ${s.url}`, 1000) } };
}
