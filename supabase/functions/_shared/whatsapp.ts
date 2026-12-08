// WhatsApp pela API oficial da Meta (WhatsApp Cloud API).
// Fica DESLIGADO até o dono configurar os segredos WHATSAPP_TOKEN e WHATSAPP_PHONE_NUMBER_ID
// (e o nome do modelo aprovado na Meta para cada aviso). Sem isso devolve { ok:false, motivo:"desligado" }.
// Mensagem iniciada pela empresa só sai com MODELO aprovado: os textos vão como parâmetros {{1}}, {{2}}...

const TOKEN = Deno.env.get("WHATSAPP_TOKEN");
const PHONE_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
const IDIOMA = Deno.env.get("WHATSAPP_IDIOMA") || "pt_BR";

export type ResultadoWhatsApp = { ok: boolean; motivo?: string };

/** Deixa só dígitos e põe o 55 do Brasil quando vier com DDD (10 ou 11 dígitos). */
export function normalizarTelefoneBR(bruto: string | null | undefined): string | null {
  const d = String(bruto || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return d;
  return null;
}

export function whatsappLigado(modelo?: string | null): boolean {
  return Boolean(TOKEN && PHONE_ID && modelo);
}

export async function enviarWhatsAppModelo(
  telefone: string | null | undefined,
  modelo: string | null | undefined,
  parametros: string[],
): Promise<ResultadoWhatsApp> {
  if (!TOKEN || !PHONE_ID || !modelo) return { ok: false, motivo: "desligado" };
  const para = normalizarTelefoneBR(telefone);
  if (!para) return { ok: false, motivo: "telefone inválido" };
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: para,
        type: "template",
        template: {
          name: modelo,
          language: { code: IDIOMA },
          components: [{
            type: "body",
            // A Meta recusa parâmetro vazio, com quebra de linha ou muito longo.
            parameters: parametros.map((t) => ({ type: "text", text: (String(t ?? "").replace(/\s+/g, " ").trim() || "-").slice(0, 900) })),
          }],
        },
      }),
    });
    if (res.ok) return { ok: true };
    const t = await res.text();
    return { ok: false, motivo: `${res.status}: ${t.slice(0, 200)}` };
  } catch (e) {
    return { ok: false, motivo: String(e) };
  }
}

// ── Respostas do atendimento (F-403). Só dentro da janela de 24 h aberta pelo cliente: grátis, sem modelo.
import { corpoSaida, type Saida } from "./whatsapp_corpo.ts";
export { corpoSaida, type Botao, type LinhaLista, type Saida } from "./whatsapp_corpo.ts";

export async function enviarWhatsAppSaida(telefone: string, s: Saida): Promise<ResultadoWhatsApp & { id?: string }> {
  if (!TOKEN || !PHONE_ID) return { ok: false, motivo: "desligado" };
  const para = String(telefone || "").replace(/\D/g, "");
  if (para.length < 10) return { ok: false, motivo: "telefone inválido" };
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(corpoSaida(para, s)),
    });
    const t = await res.text();
    if (!res.ok) return { ok: false, motivo: `${res.status}: ${t.slice(0, 200)}` };
    let id: string | undefined;
    try { id = JSON.parse(t)?.messages?.[0]?.id; } catch { /* sem id */ }
    return { ok: true, id };
  } catch (e) {
    return { ok: false, motivo: String(e) };
  }
}

/** Marca como lida (os dois tracinhos azuis) — passo opcional, falha é ignorada. */
export async function marcarLidaWhatsApp(waMessageId: string): Promise<void> {
  if (!TOKEN || !PHONE_ID || !waMessageId) return;
  try {
    await fetch(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: waMessageId }),
    });
  } catch { /* opcional */ }
}
