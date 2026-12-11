// F-413 — Central de Atendimento: o atendente responde o cliente pelo site, pelo número oficial.
// POST { contato_id, texto } com o token do atendente (Authorization). Passos:
//   1. confere quem é (JWT) e assume a conversa pela RPC wa_central_assumir (o robô se cala);
//   2. confere a janela de 24 h da Meta (desde a última mensagem do cliente);
//   3. envia pelo WhatsApp (ou Messenger/Instagram) e grava a mensagem com origem "humano" e quem respondeu.
// Sem segredo novo: usa os mesmos do webhook (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, META_PAGE_TOKEN).

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { enviarWhatsAppSaida } from "../_shared/whatsapp.ts";
import { enviarSocialSaida } from "../_shared/meta_social.ts";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const db = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } });

const JANELA_MS = 24 * 60 * 60 * 1000;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { erro: "Use POST." });

  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return json(401, { erro: "Entre no site para responder." });
  const usuario = createClient(URL_SB, ANON, { global: { headers: { Authorization: auth } } });
  const { data: quem } = await usuario.auth.getUser();
  if (!quem?.user) return json(401, { erro: "Sessão expirada. Entre de novo." });

  let corpo: { contato_id?: string; texto?: string };
  try { corpo = await req.json(); } catch { return json(400, { erro: "Pedido inválido." }); }
  const contatoId = String(corpo.contato_id || "");
  const texto = String(corpo.texto || "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(contatoId)) return json(400, { erro: "Conversa inválida." });
  if (!texto) return json(400, { erro: "Escreva a mensagem." });
  if (texto.length > 4000) return json(400, { erro: "Mensagem longa demais (máximo 4.000 letras)." });

  // Assumir: confere se é atendente e se a conversa não está com outra pessoa.
  const { error: errAssumir } = await usuario.rpc("wa_central_assumir", { p_contato: contatoId });
  if (errAssumir) return json(403, { erro: errAssumir.message });

  const { data: c } = await db.from("wa_contatos")
    .select("id, canal, telefone, externo_id, ultima_entrada_em").eq("id", contatoId).maybeSingle();
  if (!c) return json(404, { erro: "Contato não encontrado." });

  const ultima = c.ultima_entrada_em ? new Date(c.ultima_entrada_em).getTime() : 0;
  if (!ultima || Date.now() - ultima > JANELA_MS) {
    return json(409, { erro: "Passaram 24 horas desde a última mensagem do cliente. A Meta só libera resposta livre dentro desse prazo: espere o cliente escrever de novo." });
  }

  const canal = (c.canal || "whatsapp") as "whatsapp" | "messenger" | "instagram";
  const destino = canal === "whatsapp" ? String(c.telefone || "") : String(c.externo_id || "");
  if (!destino) return json(400, { erro: "Contato sem número ou identificação." });

  const saida = { tipo: "texto" as const, texto };
  const r = canal === "whatsapp" ? await enviarWhatsAppSaida(destino, saida) : await enviarSocialSaida(canal, destino, saida);

  const { data: msg, error: errMsg } = await db.from("wa_mensagens").insert({
    contato_id: contatoId, direcao: "saida", tipo: "texto", texto, origem: "humano", atendente_id: quem.user.id,
    wa_message_id: r.id ?? null, envio_ok: r.ok, envio_erro: r.ok ? null : (r.motivo ?? "erro"),
  }).select("id, criado_em").single();
  if (errMsg) console.error("gravar", errMsg.message);
  await db.from("wa_contatos").update({ ultima_mensagem_em: new Date().toISOString() }).eq("id", contatoId);

  if (!r.ok) return json(502, { erro: `A Meta não entregou: ${r.motivo || "erro"}.`, mensagem: msg ?? null });
  return json(200, { ok: true, mensagem: msg ?? null });
});
