// F-403 — Webhook do atendimento automático por WhatsApp (Cloud API oficial da Meta).
// F-407 — O mesmo webhook atende Messenger (object "page") e Instagram Direct (object "instagram"),
// com o mesmo motor e a mesma memória. Envio social liga com o segredo META_PAGE_TOKEN.
// GET: verificação da Meta (hub.challenge). POST: confere X-Hub-Signature-256, responde 200 na hora
// e processa em segundo plano: grava contato e mensagem, decide (motor.ts) e responde.
// Fica parado até o dono preencher os segredos e ligar em /workspace/atendimento.
// Segredos: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { enviarWhatsAppSaida, marcarLidaWhatsApp, type Saida } from "../_shared/whatsapp.ts";
import { enviarSocialSaida, marcarVistaSocial, nomeSocial } from "../_shared/meta_social.ts";
import { lerEventosSociais, type Canal, type EventoEntrada } from "../_shared/meta_social_corpo.ts";
import { textoGratis } from "../_shared/ia/provedores.ts";
import { decidir, intencao, roboVoltaAResponder, type Config, type Entrada, type Memoria } from "./motor.ts";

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
  boas_vindas: "Olá! Seja muito bem-vindo(a) à SOBRE MÍDIA 😊 Sou o assistente virtual e te atendo na hora. Toque em \"Ver opções\" e escolha o assunto, ou escreva sua dúvida.",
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

/** Envia pelo canal certo e registra no histórico. */
async function gravarSaida(contatoId: string, s: Saida, origem: string, memoriaId: string | undefined, canal: Canal, destino: string) {
  const r = canal === "whatsapp" ? await enviarWhatsAppSaida(destino, s) : await enviarSocialSaida(canal, destino, s);
  await db.from("wa_mensagens").insert({
    contato_id: contatoId, direcao: "saida", tipo: s.tipo, texto: s.texto.slice(0, 4000), origem,
    memoria_id: memoriaId ?? null, wa_message_id: r.id ?? null, envio_ok: r.ok, envio_erro: r.ok ? null : (r.motivo ?? "erro"),
  });
}

/** WhatsApp → formato comum de entrada (o mesmo do Messenger e do Instagram). */
function deWhatsApp(m: MsgMeta, nome: string | null): EventoEntrada | null {
  const telefone = String(m.from || "").replace(/\D/g, "");
  if (!/^[0-9]{10,15}$/.test(telefone)) return null;
  return {
    canal: "whatsapp", chave: telefone, msgId: m.id, nome,
    tipo: m.type === "text" ? "text" : (m.type === "interactive" || m.type === "button") ? "interactive" : "outro",
    idBotao: m.interactive?.button_reply?.id || m.interactive?.list_reply?.id || m.button?.payload || null,
    texto: m.text?.body || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || m.button?.text || "",
  };
}

/** Um só caminho para WhatsApp, Messenger e Instagram: mesmo motor, mesma memória, mesmas respostas. */
async function processarEntrada(ev: EventoEntrada, cfg: Config) {
  const { canal, chave } = ev;
  if (!ev.msgId) return;

  // Contato (novo ou existente): WhatsApp pelo telefone; redes sociais pelo id da pessoa no canal.
  const busca = db.from("wa_contatos").select("id, etapa, nao_lidas, nome, perfil, passo, respostas, cliente, ultima_entrada_em, pedido_humano_em");
  const { data: existente } = canal === "whatsapp"
    ? await busca.eq("telefone", chave).maybeSingle()
    : await busca.eq("canal", canal).eq("externo_id", chave).maybeSingle();
  let contatoId = existente?.id as string | undefined;
  let nome = ev.nome;
  if (!contatoId) {
    if (!nome && canal !== "whatsapp") nome = await nomeSocial(canal, chave);
    const linha = canal === "whatsapp" ? { telefone: chave, nome, etapa: "novo" } : { canal, externo_id: chave, nome, etapa: "novo" };
    const { data: novo, error } = await db.from("wa_contatos").insert(linha).select("id").single();
    if (error || !novo) { console.error("contato", error?.message); return; }
    contatoId = novo.id;
  }

  const { texto, idBotao } = ev;
  const tipoReg = ev.tipo === "outro" ? "outro" : ev.tipo;
  // Entrada; repetida (mesmo id de mensagem) para aqui.
  const { error: errEntrada } = await db.from("wa_mensagens").insert({
    contato_id: contatoId, direcao: "entrada", tipo: tipoReg, texto: (texto || `[${tipoReg}]`).slice(0, 4000), origem: "cliente",
    wa_message_id: canal === "whatsapp" ? ev.msgId : `${canal}:${ev.msgId}`,
  });
  if (errEntrada) { if (!String(errEntrada.code).startsWith("23505")) console.error("entrada", errEntrada.message); return; }
  const agora = new Date().toISOString();
  await db.from("wa_contatos").update({
    ultima_mensagem_em: agora, ultima_entrada_em: agora, nao_lidas: Number(existente?.nao_lidas || 0) + 1, ...(ev.nome ? { nome: ev.nome } : {}),
  }).eq("id", contatoId);
  if (canal === "whatsapp") await marcarLidaWhatsApp(ev.msgId); else await marcarVistaSocial(chave);

  if (!cfg.ligado) return;

  // F-413: na fila ou com uma pessoa, o robô fica calado; a Central de Atendimento responde.
  // F-425: mas só enquanto a equipe esteve ativa nas últimas 24 h. Passou disso (ou o "parar" ficou
  // para trás), o cliente que volta a escrever é atendido na hora, em qualquer canal.
  let etapaAtual: string | null = existente?.etapa ?? null;
  if (etapaAtual === "quer_humano" || etapaAtual === "humano" || etapaAtual === "parou") {
    let ultimaRespostaHumana: string | null = null;
    if (etapaAtual !== "parou") {
      const { data: h } = await db.from("wa_mensagens").select("criado_em").eq("contato_id", contatoId)
        .eq("origem", "humano").order("criado_em", { ascending: false }).limit(1).maybeSingle();
      ultimaRespostaHumana = (h?.criado_em as string) ?? null;
    }
    const volta = roboVoltaAResponder({ etapa: etapaAtual, ultimaEntradaAnterior: (existente?.ultima_entrada_em as string) ?? null,
      pedidoHumanoEm: (existente?.pedido_humano_em as string) ?? null, ultimaRespostaHumana });
    if (volta) {
      await db.from("wa_contatos").update({ etapa: "conversando", atendente_id: null, pedido_humano_em: null }).eq("id", contatoId);
      etapaAtual = "conversando";
    } else if (etapaAtual !== "parou") return;
  }

  // F-415: cliente da casa (número já cadastrado) e onde a conversa parou.
  let cliente = Boolean(existente?.cliente);
  if (!cliente && canal === "whatsapp") {
    const { data: ehCliente, error: errCli } = await db.rpc("wa_e_cliente", { p_telefone: chave });
    if (errCli) console.error("cliente", errCli.message); else cliente = Boolean(ehCliente);
  }
  const hora = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }).format(new Date())) % 24;
  const entrada: Entrada = { texto, idBotao, primeiraVez: !existente, etapaAtual,
    nome: nome || existente?.nome || null, perfil: existente?.perfil ?? null, passo: existente?.passo ?? null,
    respostas: (existente?.respostas as Record<string, string>) || {}, cliente, hora };
  // Quem pediu para parar só volta escrevendo "menu"/"oi".
  if (etapaAtual === "parou" && intencao(entrada) !== "menu") return;

  // Áudio, foto, figurinha…: só texto por enquanto.
  if (ev.tipo === "outro") {
    await gravarSaida(contatoId!, { tipo: "botoes", texto: "Por enquanto eu entendo só mensagens escritas. Escolha uma opção:",
      botoes: [{ id: "menu", titulo: "Ver menu" }, { id: "humano", titulo: "Falar com atendente" }] }, "sistema", undefined, canal, chave);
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
  const memoria = {
    ...(decisao.perfil !== undefined ? { perfil: decisao.perfil } : {}), ...(decisao.passo !== undefined ? { passo: decisao.passo } : {}),
    ...(decisao.respostas !== undefined ? { respostas: decisao.respostas } : {}),
    ...(cliente && !existente?.cliente ? { cliente: true } : {}),
  };
  if (decisao.etapa || decisao.interesse || Object.keys(memoria).length) {
    const fila = decisao.etapa === "quer_humano"
      ? { pedido_humano_em: new Date().toISOString(), motivo_humano: decisao.motivo ?? null, resumo_humano: decisao.resumo ?? null,
          prioridade: decisao.prioridade ?? "normal", atendente_id: null }
      : {};
    await db.from("wa_contatos").update({
      ...(decisao.etapa ? { etapa: decisao.etapa } : {}), ...(decisao.interesse ? { interesse: decisao.interesse } : {}), ...fila, ...memoria,
    }).eq("id", contatoId);
    if (decisao.etapa === "quer_humano") {
      const { error } = await db.from("wa_eventos").insert({
        contato_id: contatoId, tipo: "pediu_humano", texto: [decisao.motivo, decisao.resumo].filter(Boolean).join(" — ").slice(0, 1000) || null,
      });
      if (error) console.error("evento", error.message);
    }
  }
  for (const s of decisao.saidas) await gravarSaida(contatoId!, s, decisao.origem, decisao.memoriaId, canal, chave);
}

/** Memórias criadas pelo dono no painel chegam sem vetor: preenche até 5 por vez. */
async function indexarPendentes() {
  const { data } = await db.from("wa_memoria").select("id, pergunta").is("embedding", null).limit(5);
  for (const r of data || []) {
    const v = await embedding(r.pergunta);
    if (v) await db.from("wa_memoria").update({ embedding: JSON.stringify(v) }).eq("id", r.id);
  }
}

async function processar(corpo: { object?: string; entry?: { changes?: { field?: string; value?: Record<string, unknown> }[] }[] }) {
  const cfg = await lerConfig();
  const eventos: EventoEntrada[] = [];
  if (corpo.object === "page" || corpo.object === "instagram") {
    eventos.push(...lerEventosSociais(corpo as Parameters<typeof lerEventosSociais>[0]));
  } else {
    for (const entry of corpo.entry || []) {
      for (const ch of entry.changes || []) {
        if (ch.field && ch.field !== "messages") continue;
        const valor = (ch.value || {}) as { messages?: MsgMeta[]; contacts?: { profile?: { name?: string } }[] };
        const nome = valor.contacts?.[0]?.profile?.name?.slice(0, 120) || null;
        for (const m of valor.messages || []) { const ev = deWhatsApp(m, nome); if (ev) eventos.push(ev); }
        // statuses[] (entregue/lida) são ignorados.
      }
    }
  }
  for (const ev of eventos) {
    try { await processarEntrada(ev, cfg); } catch (e) { console.error("mensagem", ev.canal, String(e)); }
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
