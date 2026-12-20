// F-410 — Peças comuns dos robôs de redes sociais (coletor de concorrentes, analisador de vídeo, fábrica diária).
// Funciona no PC do dono (lê ~/.sobremidia-secrets/tokens.env) e no GitHub Actions (lê as variáveis de ambiente).
// Nunca imprime segredos.
import fs from 'node:fs';
import { carregarSegredos, REF } from './segredos.mjs';

try { carregarSegredos(); } catch { /* no GitHub Actions os segredos vêm do ambiente */ }

export const BASE = `https://${REF()}.supabase.co`;
export const GRAPH = 'https://graph.facebook.com/v21.0';

// Nenhum pedido pode ficar pendurado: o robô tem hora para acabar no GitHub.
const fetch = (u, o = {}) => globalThis.fetch(u, { signal: AbortSignal.timeout(90_000), ...o });

let chave;
export async function chaveServico() {
  if (chave) return chave;
  if (process.env.SUPABASE_SERVICE_KEY) return (chave = process.env.SUPABASE_SERVICE_KEY);
  if (!process.env.SUPABASE_ACCESS_TOKEN) throw new Error('Falta SUPABASE_SERVICE_KEY ou SUPABASE_ACCESS_TOKEN.');
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF()}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}` } });
  if (!r.ok) throw new Error(`Não consegui ler a chave de serviço: ${r.status}`);
  chave = (await r.json()).find((k) => k.name === 'service_role')?.api_key;
  if (!chave) throw new Error('Sem chave de serviço.');
  return chave;
}

export async function rest(caminho, { method = 'GET', body, prefer } = {}) {
  const k = await chaveServico();
  const r = await fetch(`${BASE}/rest/v1/${caminho}`, {
    method,
    headers: { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${caminho.split('?')[0]}: ${r.status} ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
}

export async function enviarArquivo(nome, arquivo, tipo) {
  const k = await chaveServico();
  const r = await fetch(`${BASE}/storage/v1/object/redes_sociais/${nome}`, {
    method: 'POST', headers: { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': tipo, 'x-upsert': 'true' }, body: fs.readFileSync(arquivo),
  });
  if (!r.ok) throw new Error(`Falha ao enviar ${nome}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return `${BASE}/storage/v1/object/public/redes_sociais/${nome}`;
}

export async function graph(caminho, params = {}) {
  const tok = process.env.META_SYSTEM_TOKEN;
  if (!tok) throw new Error('Falta META_SYSTEM_TOKEN.');
  const u = new URL(`${GRAPH}/${caminho}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (!params.access_token) u.searchParams.set('access_token', tok);
  const r = await fetch(u);
  const j = await r.json();
  if (j.error) throw new Error(j.error.message || 'erro da Meta');
  return j;
}

let igId;
export async function nossoInstagram() {
  if (igId) return igId;
  const j = await graph('me/accounts', { fields: 'instagram_business_account' });
  igId = j.data?.find((p) => p.instagram_business_account)?.instagram_business_account?.id;
  if (!igId) throw new Error('Nenhuma página com Instagram comercial ligado ao token.');
  return igId;
}

// IA grátis para textos/JSON: Groq primeiro, Gemini de reserva.
const esperar = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const MODELOS_GEMINI = ['gemini-flash-latest', 'gemini-flash-lite-latest'];

// Chama o Gemini grátis trocando de modelo e esperando quando está ocupado (429/503). `partes` pode levar vídeo ou imagem.
export async function gemini(partes, { json = false, busca = false, temperatura, voltas = 3, prazo = 180_000 } = {}) {
  if (!process.env.GEMINI_API_KEY) throw new Error('Sem GEMINI_API_KEY');
  const corpo = {
    contents: [{ parts: partes }],
    ...(busca ? { tools: [{ google_search: {} }] } : {}),
    generationConfig: { ...(json && !busca ? { responseMimeType: 'application/json' } : {}), ...(temperatura != null ? { temperature: temperatura } : {}) },
  };
  let erro = '';
  for (let volta = 0; volta < voltas; volta += 1) {
    if (volta) await esperar(volta * 15_000);
    for (const modelo of MODELOS_GEMINI) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(prazo),
      }).catch(() => ({ status: 503, json: async () => ({}) }));
      const j = await r.json().catch(() => ({}));
      const t = (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
      if (t) { try { return { resposta: json ? lerJson(t) : t, modelo }; } catch { erro = 'resposta fora do formato'; continue; } }
      erro = `gemini ${r.status}${j.error?.message ? `: ${j.error.message.slice(0, 120)}` : ''}`;
      if (![200, 404, 429, 500, 503].includes(r.status)) throw new Error(erro);
    }
  }
  throw new Error(erro || 'IA ocupada');
}

// A IA às vezes cerca o JSON com texto ou ```json.
export function lerJson(t) {
  try { return JSON.parse(t); } catch { /* tenta só o miolo */ }
  const a = t.search(/[[{]/); const b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  return JSON.parse(t.slice(a, b + 1));
}

// Pergunta com busca na internet de graça (ferramenta browser_search do Groq). A busca do Gemini não entra na cota grátis.
export async function iaComBusca(prompt) {
  if (!process.env.GROQ_API_KEY) throw new Error('Sem GROQ_API_KEY');
  let erro = '';
  for (const model of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, temperature: 0.2, reasoning_effort: 'low', tools: [{ type: 'browser_search' }], tool_choice: 'required', messages: [{ role: 'user', content: prompt }] }), signal: AbortSignal.timeout(90_000),
    }).catch((e) => ({ status: 0, json: async () => ({ error: { message: e.message } }) }));
    const j = await r.json().catch(() => ({}));
    const t = j.choices?.[0]?.message?.content;
    if (t) return t.trim();
    erro = `groq busca ${r.status}: ${(j.error?.message || '').slice(0, 160)}`;
  }
  throw new Error(erro);
}

export async function iaTexto(prompt, { json = false } = {}) {
  const erros = [];
  if (process.env.GROQ_API_KEY) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        // O llama-3.3 saiu do ar no Groq (404); este é o mesmo modelo que o agente do site usa.
        body: JSON.stringify({ model: process.env.GROQ_MODELO_AGENTE || 'openai/gpt-oss-120b', temperature: 0.8, messages: [{ role: 'user', content: prompt }], ...(json ? { response_format: { type: 'json_object' } } : {}) }),
        signal: AbortSignal.timeout(90_000),
      });
      const j = await r.json();
      const t = j.choices?.[0]?.message?.content;
      if (t) return json ? lerJson(t) : t.trim();
      erros.push(`groq ${r.status}`);
    } catch (e) { erros.push(`groq ${e.message}`); }
  }
  try { return (await gemini([{ text: prompt }], { json })).resposta; } catch (e) { erros.push(e.message); }
  throw new Error(`IA sem resposta (${erros.join('; ')})`);
}
