#!/usr/bin/env node
// Agente de criação de anúncios da SOBRE MÍDIA (Meta: Facebook + Instagram).
// REGRA FIXA: tudo nasce PAUSADO. Quem liga é o dono, no Gerenciador de Anúncios.
//
// Uso:
//   node scripts/ads/criar-campanha.mjs <video.mp4> [--objetivo mensagens|trafego]
//        [--orcamento 40] [--nome "Campanha X"] [--texto "..."] [--titulo "..."] [--simular]
//   --simular  só mostra o que seria criado e a estimativa de alcance (não cria nada).
import fs from 'node:fs';
import path from 'node:path';
import { carregarSegredos } from '../ops/segredos.mjs';

const G = 'https://graph.facebook.com/v21.0';
const BM = '778394132611778';
// Conta de anúncios da BM Sobre Mídia (já tem o cartão). A BM só libera conta nova depois de ter gasto.
const CONTA = process.env.META_AD_ACCOUNT || 'act_914388855749666';
const SITE = 'https://sobremidias.com.br';

// Público: Pernambuco, 24 a 60 anos, donos de negócio OU interesse em marketing/publicidade.
const DONOS = ['6002714898572', '6020530281783', '6297846662583', '6020530250383', '6020530269183', '6020568271383', '6377178995383', '6273108107383'];
const MARKETING = ['6003127206524', '6003526234370', '6003389760112', '6003584163107'];
const PUBLICO = {
  age_min: 24, age_max: 60,
  geo_locations: { regions: [{ key: '463' }] },
  flexible_spec: [{ behaviors: DONOS.map((id) => ({ id })) }, { interests: MARKETING.map((id) => ({ id })) }],
  publisher_platforms: ['facebook', 'instagram'],
};

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const SIMULAR = args.includes('--simular');
const video = args.find((a) => !a.startsWith('--') && /\.(mp4|mov)$/i.test(a));
const objetivo = opt('objetivo', 'mensagens');
const reais = Number(opt('orcamento', '40'));
const data = new Date().toISOString().slice(0, 10);
const nome = opt('nome', `Sobre Mídia ${objetivo} ${data}`);
const texto = opt('texto', 'Sua marca na TV do seu ponto de venda. A SOBRE MÍDIA coloca ofertas, avisos e vídeos nas telas da sua loja, atualizados pelo celular. Fale com a gente!');
const titulo = opt('titulo', 'Mídia indoor para o seu negócio');

if (!video || !fs.existsSync(video)) { console.error('Informe o vídeo .mp4 (ex.: saída do criar-video.mjs).'); process.exit(1); }
if (!['mensagens', 'trafego'].includes(objetivo)) { console.error('--objetivo mensagens|trafego'); process.exit(1); }
if (!(reais >= 6 && reais <= 200)) { console.error('--orcamento em reais por dia, entre 6 e 200.'); process.exit(1); }

await carregarSegredos();
const T = process.env.META_SYSTEM_TOKEN;
if (!T) { console.error('META_SYSTEM_TOKEN ausente no cofre.'); process.exit(1); }

async function api(caminho, corpo) {
  const url = `${G}/${caminho}${caminho.includes('?') ? '&' : '?'}access_token=${T}`;
  const r = corpo ? await fetch(url, { method: 'POST', body: corpo }) : await fetch(url);
  const j = await r.json();
  if (j.error) throw new Error(`${caminho.split('?')[0]}: ${j.error.error_user_msg || j.error.message}`);
  return j;
}
const form = (o) => { const f = new URLSearchParams(); for (const [k, v] of Object.entries(o)) f.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return f; };

// Página e Instagram da Sobre Mídia
const paginas = await api('me/accounts?fields=id,name,instagram_business_account');
const pagina = (paginas.data || []).find((p) => /sobre m/i.test(p.name));
if (!pagina) throw new Error('Página Sobre Mídia não encontrada para o robô.');
const ig = pagina.instagram_business_account?.id;

const conf = objetivo === 'mensagens'
  ? { objective: 'OUTCOME_ENGAGEMENT', optimization_goal: 'CONVERSATIONS', destination_type: 'MESSAGING_INSTAGRAM_DIRECT_MESSENGER', cta: { type: 'MESSAGE_PAGE', value: { app_destination: 'MESSENGER' } } }
  : { objective: 'OUTCOME_TRAFFIC', optimization_goal: 'LINK_CLICKS', destination_type: 'WEBSITE', cta: { type: 'LEARN_MORE', value: { link: SITE } } };

const est = await api(`${CONTA}/delivery_estimate?optimization_goal=${conf.optimization_goal}&targeting_spec=${encodeURIComponent(JSON.stringify(PUBLICO))}`).catch((e) => ({ erro: e.message }));
const curva = est.data?.[0]?.daily_outcomes_curve || [];
const ponto = curva.reduce((m, p) => (Math.abs(p.spend - reais * 100) < Math.abs(m.spend - reais * 100) ? p : m), curva[0] || {});
console.log(`Conta ${CONTA} · página ${pagina.name} · Instagram ${ig ? 'sim' : 'não'} · ${objetivo} · R$${reais}/dia`);
console.log(est.erro ? `Estimativa indisponível: ${est.erro}` : `Estimativa: alcance ~${ponto.reach ?? '?'} pessoas/dia, ~${ponto.actions ?? '?'} resultados/dia`);
if (SIMULAR) { console.log('SIMULAÇÃO: nada foi criado.'); process.exit(0); }

// 1) Vídeo
const fd = new FormData();
fd.set('name', path.basename(video));
fd.set('source', new Blob([fs.readFileSync(video)], { type: 'video/mp4' }), path.basename(video));
const vid = await (await fetch(`${G}/${CONTA}/advideos?access_token=${T}`, { method: 'POST', body: fd })).json();
if (vid.error) throw new Error(`vídeo: ${vid.error.error_user_msg || vid.error.message}`);
let capa;
for (let i = 0; i < 40 && !capa; i++) {
  const st = await api(`${vid.id}?fields=status,thumbnails{uri,is_preferred}`);
  if (st.status?.video_status === 'error') throw new Error('A Meta recusou o vídeo.');
  const th = st.thumbnails?.data || [];
  capa = (th.find((t) => t.is_preferred) || th[0])?.uri;
  if (!capa) await new Promise((r) => setTimeout(r, 6000));
}
if (!capa) throw new Error('Vídeo ainda processando; rode de novo em alguns minutos.');

// 2) Campanha → 3) Conjunto → 4) Criativo → 5) Anúncio (todos PAUSADOS)
const camp = await api(`${CONTA}/campaigns`, form({ name: nome, objective: conf.objective, status: 'PAUSED', special_ad_categories: [], is_adset_budget_sharing_enabled: false }));
const conj = await api(`${CONTA}/adsets`, form({
  name: `${nome} · PE donos de negócio`, campaign_id: camp.id, status: 'PAUSED',
  daily_budget: String(Math.round(reais * 100)), billing_event: 'IMPRESSIONS', bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
  optimization_goal: conf.optimization_goal, destination_type: conf.destination_type,
  promoted_object: { page_id: pagina.id }, targeting: PUBLICO,
}));
const spec = { page_id: pagina.id, video_data: { video_id: vid.id, image_url: capa, message: texto, title: titulo, call_to_action: conf.cta } };
if (ig) spec.instagram_user_id = ig;
const cri = await api(`${CONTA}/adcreatives`, form({ name: `${nome} · criativo`, object_story_spec: spec }));
const ad = await api(`${CONTA}/ads`, form({ name: `${nome} · anúncio`, adset_id: conj.id, creative: { creative_id: cri.id }, status: 'PAUSED' }));

console.log(JSON.stringify({ campanha: camp.id, conjunto: conj.id, criativo: cri.id, anuncio: ad.id, video: vid.id, status: 'PAUSED' }));
console.log(`Revisar e ligar: https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${CONTA.replace('act_', '')}&business_id=${BM}`);
