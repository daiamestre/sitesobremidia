#!/usr/bin/env node
/**
 * F-409 — Liga o atendimento automático do WhatsApp (F-403) de uma vez só.
 *
 * Antes (o dono, no app da Meta): produto WhatsApp adicionado, seu número na lista "Para",
 * usuário do sistema com acesso à conta do WhatsApp e token com whatsapp_business_messaging
 * e whatsapp_business_management (no tokens.env como WHATSAPP_TOKEN ou META_SYSTEM_TOKEN),
 * e a Chave secreta do app no tokens.env como META_APP_SECRET.
 *
 * O script (nunca mostra valores):
 *  1. acha a conta do WhatsApp (WABA) e o número pelo próprio token;
 *  2. cria o WHATSAPP_VERIFY_TOKEN (se faltar) e grava no tokens.env;
 *  3. grava no Supabase WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN;
 *  4. aponta o webhook do app para a função whatsapp-webhook (campo messages) e assina a WABA;
 *  5. liga o atendimento (wa_config.ligado) e preenche o site.
 *
 * Uso: node scripts/ops/ligar-whatsapp.mjs            (faz tudo)
 *      node scripts/ops/ligar-whatsapp.mjs --conferir (só mostra o que encontrou, não muda nada)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { carregarSegredos, REF } from './segredos.mjs';

const APP_ID = '1176720934828464';
const GRAPH = 'https://graph.facebook.com/v21.0';
const URL_WEBHOOK = `https://${REF()}.supabase.co/functions/v1/whatsapp-webhook`;
const SO_CONFERIR = process.argv.includes('--conferir');

carregarSegredos();
const env = process.env;
const ARQ = path.join(os.homedir(), '.sobremidia-secrets', 'tokens.env');

function parar(msg) { console.error(`\n✗ ${msg}`); process.exit(1); }
async function graph(caminho, { metodo = 'GET', token, corpo } = {}) {
  const url = `${GRAPH}/${caminho}`;
  const r = await fetch(url, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.message || `HTTP ${r.status}`);
  return j;
}

// 1. Token com WhatsApp
const candidatos = ['WHATSAPP_TOKEN', 'META_SYSTEM_TOKEN'].filter((k) => env[k]);
let token = null, nomeToken = null, wabas = [];
for (const k of candidatos) {
  const d = await (await fetch(`${GRAPH}/debug_token?input_token=${env[k]}&access_token=${env[k]}`)).json();
  const x = d.data || {};
  const g = (x.granular_scopes || []).find((s) => s.scope === 'whatsapp_business_management');
  const temEnvio = (x.scopes || []).includes('whatsapp_business_messaging');
  console.log(`token ${k}: válido=${!!x.is_valid} envio=${temEnvio} gestão=${!!g}`);
  if (x.is_valid && temEnvio && g) { token = env[k]; nomeToken = k; wabas = g.target_ids || []; break; }
}
if (!token) parar('nenhum token com whatsapp_business_messaging + whatsapp_business_management. Gere o token do usuário do sistema de novo marcando essas duas permissões.');

if (!wabas.length) {
  // Token sem alvo explícito: tenta pelas empresas.
  try {
    const b = await graph('me/businesses?fields=id', { token });
    for (const x of b.data || []) {
      for (const e of ['owned_whatsapp_business_accounts', 'client_whatsapp_business_accounts']) {
        const w = await graph(`${x.id}/${e}?fields=id`, { token }).catch(() => ({ data: [] }));
        wabas.push(...(w.data || []).map((a) => a.id));
      }
    }
  } catch { /* segue */ }
}
// Token com acesso a todos os ativos não traz target_ids: aceita o ID fixo (--waba=ID ou WHATSAPP_WABA_ID).
if (!wabas.length) { const fixo = process.argv.find((a) => a.startsWith('--waba='))?.slice(7) || env.WHATSAPP_WABA_ID; if (fixo) wabas.push(fixo); }
if (!wabas.length) parar('o token não enxerga nenhuma conta do WhatsApp. Dê ao usuário do sistema acesso à conta do WhatsApp (Configurações do negócio → Contas do WhatsApp → Atribuir pessoas).');

let escolhido = null;
for (const waba of wabas) {
  const ph = await graph(`${waba}/phone_numbers?fields=id,display_phone_number,verified_name,code_verification_status`, { token }).catch((e) => { console.log(`WABA ${waba}: ${e.message}`); return { data: [] }; });
  for (const n of ph.data || []) {
    console.log(`WABA ${waba}: número ${n.display_phone_number} (${n.verified_name}) id=${n.id}`);
    if (!escolhido) escolhido = { waba, phoneId: n.id, numero: n.display_phone_number };
  }
}
if (!escolhido) parar('a conta do WhatsApp não tem número. No app: WhatsApp → Configuração da API.');
if (!env.META_APP_SECRET) parar('falta META_APP_SECRET no tokens.env (Configurações do app → Básico → Chave secreta do app).');

console.log(`\n→ vai usar o número ${escolhido.numero} (WABA ${escolhido.waba}) com o token ${nomeToken}`);
if (SO_CONFERIR) { console.log('(--conferir: nada foi mudado)'); process.exit(0); }

// 2. Verify token
let verify = env.WHATSAPP_VERIFY_TOKEN;
if (!verify) {
  verify = crypto.randomBytes(24).toString('hex');
  fs.appendFileSync(ARQ, `\nWHATSAPP_VERIFY_TOKEN=${verify}\n`);
  console.log('verify token criado e guardado no tokens.env');
}

// 3. Segredos no Supabase
const segredos = [
  { name: 'WHATSAPP_TOKEN', value: token },
  { name: 'WHATSAPP_PHONE_NUMBER_ID', value: escolhido.phoneId },
  { name: 'WHATSAPP_APP_SECRET', value: env.META_APP_SECRET },
  { name: 'WHATSAPP_VERIFY_TOKEN', value: verify },
];
const rs = await fetch(`https://api.supabase.com/v1/projects/${REF()}/secrets`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(segredos),
});
if (!rs.ok) parar(`Supabase recusou os segredos (HTTP ${rs.status})`);
console.log('✓ segredos gravados no Supabase (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN)');

// A função reinicia com os segredos novos: espera a verificação responder.
let pronto = false;
for (let i = 0; i < 12 && !pronto; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const t = await fetch(`${URL_WEBHOOK}?hub.mode=subscribe&hub.verify_token=${verify}&hub.challenge=ok123`);
  pronto = t.status === 200 && (await t.text()) === 'ok123';
}
if (!pronto) parar('a função ainda não aceitou o verify token (tente de novo em 1 minuto).');
console.log('✓ função respondendo à verificação da Meta');

// 4. Webhook do app + assinatura da WABA
const appToken = `${APP_ID}|${env.META_APP_SECRET}`;
const form = new URLSearchParams({ object: 'whatsapp_business_account', callback_url: URL_WEBHOOK, verify_token: verify, fields: 'messages', access_token: appToken });
const rw = await fetch(`${GRAPH}/${APP_ID}/subscriptions`, { method: 'POST', body: form });
const jw = await rw.json().catch(() => ({}));
if (!rw.ok || jw.error) parar(`a Meta recusou o webhook: ${jw.error?.message || rw.status}`);
console.log('✓ webhook do app apontado para a função (campo messages)');
await graph(`${escolhido.waba}/subscribed_apps`, { metodo: 'POST', token });
console.log('✓ conta do WhatsApp assinada no app');

// 5. Liga o atendimento
const chaves = await (await fetch(`https://api.supabase.com/v1/projects/${REF()}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}` } })).json();
const service = (chaves.find?.((k) => k.name === 'service_role') || {}).api_key;
if (!service) parar('não consegui a chave de serviço para ligar o atendimento');
const rest = (tabela, filtro, corpo) => fetch(`https://${REF()}.supabase.co/rest/v1/${tabela}?${filtro}`, {
  method: 'PATCH',
  headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
  body: JSON.stringify(corpo),
});
if (!(await rest('wa_config', 'id=eq.1', { ligado: true, atualizado_em: new Date().toISOString() })).ok) parar('não consegui ligar o atendimento');
await rest('wa_variaveis', 'chave=eq.site&valor=eq.', { valor: 'https://sobremidias.com.br' });
console.log('✓ atendimento LIGADO');
console.log(`\nPronto. Mande "oi" do seu WhatsApp para ${escolhido.numero} e acompanhe em https://sobremidias.com.br/workspace/atendimento`);
