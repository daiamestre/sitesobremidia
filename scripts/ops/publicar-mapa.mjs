/**
 * Envia a página do Mapa Sobre Mídia para a pasta PRIVADA audit_logs (só gestão lê; a tela do site é só do dono).
 *   node scripts/ops/publicar-mapa.mjs <caminho/do/mapa.html>
 * Lê a chave de serviço viva pela API de gestão (token em ~/.sobremidia-secrets/tokens.env); nunca mostrada.
 */
import fs from 'node:fs';
import { exigir, REF } from './segredos.mjs';
import { acharSegredos, lerCofre } from './barrar-segredos.mjs';

const arq = process.argv[2];
if (!arq || !fs.existsSync(arq)) { console.error('uso: node scripts/ops/publicar-mapa.mjs <mapa.html>'); process.exit(2); }
const achados = acharSegredos(fs.readFileSync(arq, 'utf8'), lerCofre());
if (achados.length) { console.error('⛔ BARRADO: o mapa tem chave/senha (linhas ' + achados.map((a) => a.linha).join(', ') + '). Nada enviado.'); process.exit(1); }
exigir('SUPABASE_ACCESS_TOKEN');
// chave viva (a do cofre pode estar desatualizada), como em funcao-local.mjs
const rk = await fetch(`https://api.supabase.com/v1/projects/${REF()}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}` } });
if (!rk.ok) { console.error('não consegui ler a chave de serviço', rk.status); process.exit(1); }
const servico = (await rk.json()).find((k) => k.name === 'service_role')?.api_key;
if (!servico) { console.error('sem chave de serviço'); process.exit(1); }
const base = process.env.SUPABASE_URL || `https://${REF()}.supabase.co`;
const corpo = fs.readFileSync(arq);
const r = await fetch(`${base}/storage/v1/object/audit_logs/mapa/mapa-sobre-midia.html`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${servico}`, apikey: servico, 'Content-Type': 'text/html; charset=utf-8', 'x-upsert': 'true', 'Cache-Control': 'no-cache' },
  body: corpo,
});
if (!r.ok) { console.error('falhou', r.status, (await r.text()).slice(0, 200)); process.exit(1); }
console.log(`mapa enviado (${corpo.length} bytes) para audit_logs/mapa/mapa-sobre-midia.html`);
