#!/usr/bin/env node
/**
 * F-493 — Modelo de aviso de mensalidade no WhatsApp (a Meta aprova antes de poder enviar).
 * Uso: node scripts/ops/modelo-whatsapp-cobranca.mjs            (só mostra a situação)
 *      node scripts/ops/modelo-whatsapp-cobranca.mjs --enviar   (manda o modelo para a aprovação da Meta)
 *      node scripts/ops/modelo-whatsapp-cobranca.mjs --ligar    (só depois de APROVADO: grava o segredo no Supabase)
 * Nunca mostra valores de segredo.
 */
import { carregarSegredos, REF } from './segredos.mjs';

const GRAPH = 'https://graph.facebook.com/v21.0';
const NOME = 'mensalidade_sobre_midia';
const CORPO = 'Olá, {{1}}! Aviso da sua mensalidade da Sobre Mídia no valor de {{2}}, com vencimento em {{3}}.\n\nPague com PIX aqui: {{4}}\n\nDepois de 2 dias de atraso o acesso e as telas ficam pausados. Nada é apagado: tudo volta assim que o pagamento é confirmado.';
carregarSegredos();
const env = process.env;
const parar = (m) => { console.error(`✗ ${m}`); process.exitCode = 1; };

async function graph(caminho, token, corpo) {
  const r = await fetch(`${GRAPH}/${caminho}`, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(20000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.error_user_msg || j.error?.message || `HTTP ${r.status}`);
  return j;
}

async function contaDoWhatsApp() {
  for (const k of ['WHATSAPP_TOKEN', 'META_SYSTEM_TOKEN'].filter((x) => env[x])) {
    const d = (await graph(`debug_token?input_token=${encodeURIComponent(env[k])}`, env[k]).catch(() => ({}))).data || {};
    const g = (d.granular_scopes || []).find((s) => s.scope === 'whatsapp_business_management');
    console.log(`token ${k}: válido=${!!d.is_valid} gestão=${!!g}`);
    const waba = g?.target_ids?.[0] || env.WHATSAPP_WABA_ID;
    if (d.is_valid && g && waba) return { token: env[k], waba };
  }
  return null;
}

async function principal() {
  const c = await contaDoWhatsApp();
  if (!c) return parar('nenhum token válido com a permissão whatsapp_business_management e a conta do WhatsApp.');
  const busca = async () => (await graph(`${c.waba}/message_templates?name=${NOME}&fields=name,status,rejected_reason`, c.token)).data?.find((m) => m.name === NOME);
  let m = await busca();
  if (!m && process.argv.includes('--enviar')) {
    await graph(`${c.waba}/message_templates`, c.token, {
      name: NOME, language: env.WHATSAPP_IDIOMA || 'pt_BR', category: 'UTILITY',
      components: [{ type: 'BODY', text: CORPO, example: { body_text: [['Maria', 'R$ 49,99', '10/01/2027', 'https://sobremidias.com.br/studio/assinatura']] } }],
    });
    m = await busca();
  }
  console.log(`modelo ${NOME}: ${m ? m.status : 'não existe'}${m?.rejected_reason && m.rejected_reason !== 'NONE' ? ` (${m.rejected_reason})` : ''}`);
  if (!process.argv.includes('--ligar')) return;
  if (m?.status !== 'APPROVED') return parar('a Meta ainda não aprovou: nada foi ligado.');
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF()}/secrets`, {
    method: 'POST', headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify([{ name: 'WHATSAPP_TEMPLATE_COBRANCA', value: NOME }]),
  });
  if (!r.ok) return parar(`Supabase recusou o segredo (HTTP ${r.status})`);
  console.log('✓ avisos de mensalidade no WhatsApp ligados');
}
principal().catch((e) => parar(e.message));
