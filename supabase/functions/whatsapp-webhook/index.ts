// F-403 — Webhook do atendimento automático por WhatsApp (Cloud API oficial da Meta).
// GET: verificação da Meta (hub.challenge). POST: confere X-Hub-Signature-256, responde 200 na hora
// e processa em segundo plano: grava contato e mensagem, decide (motor.ts) e responde.
// Fica parado até o dono preencher os segredos e ligar em /workspace/atendimento.
// Segredos: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { enviarWhatsAppSaida, marcarLidaWhatsApp, type Saida } from "../_shared/whatsapp.ts";
import { textoGratis } from "../_shared/ia/provedores.ts";
import { decidir, intencao, type Config, type Entrada, type Memoria } from "./motor.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
declare const Supabase: { ai: { Session: new (m: string) => { run(t: string, o: Record<string, unknown>): Promise<unknown> } } };

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const VERIFY = Deno.env.get("WHATSAPP_VERIFY_TOKEN") || "";
const SEGREDO_APP = Deno.env.get("WHATSAPP_APP_SECRET") || "";

let sessaoEmb: { run(t: string, o: Record<string, unknown>): Promise<unknown> } | null = null;
async function embedding(texto: string): Promise<number[] | null> {
  try {
    sessaoEmb ??= new Supabase.ai.Session("gte-small");
    const v = await sessaoEmb.run(texto.slice(0, 1000), { mean_pool: true, normalize: true });
    return Array.from(v as ArrayLike<number>);
  } catch (e) {
    console.error("embedding", String(e));
    return null;
  }
}

async function assinaturaOk(corpo: string, cabecalho: string | null): Promise<boolean> {
  if (!SEGREDO_APP || !cabecalho?.startsWith("sha256=")) return false;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(SEGREDO_APP), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(corpo)));
  const hex = Array.from(sig).map((b) => b.toString(16).padStart(2, "0")).join("");
  const recebido = cabecalho.slice(7);
  if (recebido.length !== hex.length) return false;
  let dif = 0;
  for (let i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ recebido.charCodeAt(i);
  return dif === 0;
}

const CONFIG_PADRAO: Config = {
  ligado: false, numero_humano: null, nome_humano: "nosso atendente",
  boas_vindas: "Olá! Aqui é o atendimento automático da SOBRE MÍDIA. Escolha uma opção:",
  fora_do_menu: "Não tenho essa resposta ainda. Quer falar com uma pessoa da equipe?",
  aprovacao_automatica: false, usar_ia: true, limiar: 0.86,
};

async function lerConfig(): Promise<Config> {
  const { data } = await db.from("wa_config").select("*").eq("id", 1).maybeSingle();
  return { ...CONFIG_PADRAO, ...(data || {}), limiar: Number(data?.limiar ?? 0.86) } as Config;
}

async function lerVariaveis(): Promise<Record<string, string>> {
  const { data } = await db.from("wa_variaveis").select("chave, valor");
  return Object.fromEntries((data || []).map((r: { chave: string; valor: string | null }) => [r.chave, r.valor || ""]));
}

function iaGratis(): ((sistema: string, pergunta: string) => Promise<string | null>) | null {
  const g = textoGratis((k) => Deno.env.get(k));
  if (!g) return null;
  return async (sistema, pergunta) => {
    const r = await g.exec(g.modelo, {
      messages: [{ role: "system", content: sistema }, { role: "user", content: pergunta }],
      temperature: 0.3, max_tokens: 300,
    }) as { choices?: { message?: { content?: string } }[] };
    return r?.choices?.[0]?.message?.content ?? null;
  };
}

type MsgMeta = {
  id: string; from: string; type: string;
  text?: { body?: string };
  interactive?: { button_reply?: { id: string; title: string }; list_reply?: { id: string; title: string } };
  button?: { payload?: string; text?: string };
};

async function gravarSaida(contatoId: string, s: Saida, origem: string, memoriaId: string | undefined, telefone: string) {
  const r = await enviarWhatsAppSaida(telefone, s);
  await db.from("wa_mensagens").insert({
    contato_id: contatoId, direcao: "saida", tipo: s.tipo, texto: s.texto.slice(0, 4000), origem,
    memoria_id: memoriaId ?? null, wa_message_id: r.id ?? null, envio_ok: r.ok, envio_erro: r.ok ? null : (r.motivo ?? "erro"),
  });
}

async function processarMensagem(m: MsgMeta, nome: string | null, cfg: Config) {
  const telefone = String(m.from || "").replace(/\D/g, "");
  if (!/^[0-9]{10,15}$/.test(telefone)) return;

  // Contato (novo ou existente).
  const { data: existente } = await db.from("wa_contatos").select("id, etapa").eq("telefone", telefone).maybeSingle();
  let contatoId = existente?.id as string | undefined;
  if (!contatoId) {
    const { data: novo, error } = await db.from("wa_contatos").insert({ telefone, nome, etapa: "novo" }).select("id").single();
    if (error || !novo) { console.error("contato", error?.message); return; }
    contatoId = novo.id;
  }

  const idBotao = m.interactive?.button_reply?.id || m.interactive?.list_reply?.id || m.button?.payload || null;
  const texto = m.text?.body || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || m.button?.text || "";

  // Entrada; repetida (mesmo wa_message_id) para aqui.
  const { error: errEntrada } = await db.from("wa_mensagens").insert({
    contato_id: contatoId, direcao: "entrada", tipo: m.type, texto: (texto || `[${m.type}]`).slice(0, 4000), origem: "cliente", wa_message_id: m.id,
  });
  if (errEntrada) { if (!String(errEntrada.code).startsWith("23505")) console.error("entrada", errEntrada.message); return; }
  await db.from("wa_contatos").update({ ultima_mensagem_em: new Date().toISOString(), ...(nome ? { nome } : {}) }).eq("id", contatoId);
  await marcarLidaWhatsApp(m.id);

  if (!cfg.ligado) return;

  const entrada: Entrada = { texto, idBotao, primeiraVez: !existente };
  // Quem pediu para parar só volta escrevendo "menu"/"oi".
  if (existente?.etapa === "parou" && intencao(entrada) !== "menu") return;

  // Áudio, foto, figurinha…: só texto por enquanto.
  if (!["text", "interactive", "button"].includes(m.type)) {
    await gravarSaida(contatoId!, { tipo: "botoes", texto: "Por enquanto eu entendo só mensagens escritas. Escolha uma opção:",
      botoes: [{ id: "menu", titulo: "Ver menu" }, { id: "humano", titulo: "Falar com atendente" }] }, "sistema", undefined, telefone);
    return;
  }

  const variaveis = await lerVariaveis();
  const decisao = await decidir(entrada, cfg, {
    variaveis,
    ia: cfg.usar_ia ? iaGratis() : null,
    porGatilho: async (g) => {
      const { data } = await db.from("wa_memoria").select("id, pergunta, resposta").eq("gatilho", g).eq("status", "aprovada").maybeSingle();
      return (data as Memoria) || null;
    },
    parecidas: async (t, limiar, qtd) => {
      const v = await embedding(t);
      if (!v) return [];
      const { data, error } = await db.rpc("wa_buscar_memoria", { p_embedding: JSON.stringify(v), p_limiar: limiar, p_qtd: qtd });
      if (error) { console.error("busca", error.message); return []; }
      return (data || []) as Memoria[];
    },
  });

  if (decisao.memoriaId) {
    const { data: mem } = await db.from("wa_memoria").select("usos").eq("id", decisao.memoriaId).maybeSingle();
    await db.from("wa_memoria").update({ usos: Number(mem?.usos || 0) + 1 }).eq("id", decisao.memoriaId);
  }
  if (decisao.aprender) {
    const v = await embedding(decisao.aprender.pergunta);
    const aprovada = cfg.aprovacao_automatica;
    const { error } = await db.from("wa_memoria").insert({
      pergunta: decisao.aprender.pergunta, resposta: decisao.aprender.resposta, embedding: v ? JSON.stringify(v) : null,
      status: aprovada ? "aprovada" : "pendente", origem: "ia", ...(aprovada ? { decidido_em: new Date().toISOString() } : {}),
    });
    if (error) console.error("aprender", error.message);
  }
  if (decisao.etapa || decisao.interesse) {
    await db.from("wa_contatos").update({
      ...(decisao.etapa ? { etapa: decisao.etapa } : {}), ...(decisao.interesse ? { interesse: decisao.interesse } : {}),
    }).eq("id", contatoId);
  }
  for (const s of decisao.saidas) await gravarSaida(contatoId!, s, decisao.origem, decisao.memoriaId, telefone);
}

/** Memórias criadas pelo dono no painel chegam sem vetor: preenche até 5 por vez. */
async function indexarPendentes() {
  const { data } = await db.from("wa_memoria").select("id, pergunta").is("embedding", null).limit(5);
  for (const r of data || []) {
    const v = await embedding(r.pergunta);
    if (v) await db.from("wa_memoria").update({ embedding: JSON.stringify(v) }).eq("id", r.id);
  }
}

async function processar(corpo: { entry?: { changes?: { field?: string; value?: Record<string, unknown> }[] }[] }) {
  const cfg = await lerConfig();
  for (const entry of corpo.entry || []) {
    for (const ch of entry.changes || []) {
      if (ch.field && ch.field !== "messages") continue;
      const valor = (ch.value || {}) as { messages?: MsgMeta[]; contacts?: { profile?: { name?: string } }[] };
      const nome = valor.contacts?.[0]?.profile?.name?.slice(0, 120) || null;
      for (const m of valor.messages || []) {
        try { await processarMensagem(m, nome, cfg); } catch (e) { console.error("mensagem", String(e)); }
      }
      // statuses[] (entregue/lida) são ignorados.
    }
  }
  try { await indexarPendentes(); } catch (e) { console.error("indexar", String(e)); }
}

serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" && VERIFY && url.searchParams.get("hub.verify_token") === VERIFY;
    return ok ? new Response(url.searchParams.get("hub.challenge") || "", { status: 200 }) : new Response("proibido", { status: 403 });
  }
  if (req.method !== "POST") return new Response("método não permitido", { status: 405 });

  const bruto = await req.text();
  if (!(await assinaturaOk(bruto, req.headers.get("x-hub-signature-256")))) return new Response("assinatura inválida", { status: 401 });
  let corpo: unknown;
  try { corpo = JSON.parse(bruto); } catch { return new Response("json inválido", { status: 400 }); }

  const tarefa = processar(corpo as Parameters<typeof processar>[0]).catch((e) => console.error("processar", String(e)));
  if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) EdgeRuntime.waitUntil(tarefa);
  else await tarefa;
  return new Response("ok", { status: 200 });
});
