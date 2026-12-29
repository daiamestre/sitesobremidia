/**
 * Cria fundo ultra realista para vídeo e palco, de graça (FLUX 2 klein na Cloudflare, cota diária grátis).
 * Regra e jeito de escrever a cena: docs/studio/FUNDOS_COM_IA.md (padrão aprovado pelo dono em 2026-12-28).
 *   node scripts/studio/criar-fundo-ia.mjs --lista
 *   node scripts/studio/criar-fundo-ia.mjs --receita natal-laranja [--quantas 2]
 *   node scripts/studio/criar-fundo-ia.mjs --cena cena.txt --nome volta-as-aulas [--formato deitado]
 * --cena: arquivo de texto em inglês só com a cena; o acabamento e as proibições entram sozinhos.
 * Cota: até umas 48 imagens por dia, dividida com os recursos de IA do sistema; renova às 21h de Brasília.
 * Sai em scratch/fundos-ia/ para o dono aprovar. Só a CENA vem da IA: produto, título e logo entram por cima.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { carregarSegredos, exigir } from '../ops/segredos.mjs';

const ACABAMENTO = 'Ultra realistic premium 3D render, retail advertising background, cinematic studio lighting, sharp detailed materials, very high detail. The centre is clean and empty, reserved for products.';
const PROIBIDO = 'No text, no letters, no numbers, no logo, no products, no people, no arches, no neon tubes.';
const FORMATOS = { 'em-pe': [1088, 1920, 1080, 1920, 'Vertical'], deitado: [1920, 1088, 1920, 1080, 'Horizontal widescreen'] };

const arg = (n, p) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : p; };
const sair = (m) => { console.error(m); process.exit(1); };
const receitas = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'receitas-fundos-ia.json'), 'utf8'));

if (process.argv.includes('--lista')) {
  for (const [id, r] of Object.entries(receitas)) console.log(`${id}: ${r.nome}`);
  process.exit(0);
}
const id = arg('--receita');
const arquivo = arg('--cena');
if (id && !receitas[id]) sair(`Receita "${id}" não existe. Veja com --lista.`);
if (!id && !arquivo) sair('Diga --receita <id> ou --cena <arquivo.txt> --nome <nome>.');
const formato = FORMATOS[arg('--formato', 'em-pe')] ?? sair('Formato: em-pe ou deitado.');
const cena = (id ? receitas[id].cena : fs.readFileSync(arquivo, 'utf8')).trim();
const nome = arg('--nome', id ?? path.basename(arquivo, path.extname(arquivo)));
const quantas = Math.min(4, Math.max(1, Number(arg('--quantas', 2)) || 2));
const [w, h, larg, alt, sentido] = formato;
// --base: arte em pé que JÁ É do sistema; a IA refaz a mesma arte deitada (pedido do dono 29/12/2026: igual, só que em 16:9)
const arqBase = arg('--base');
const base = arqBase ? await sharp(arqBase).resize(512, 512, { fit: 'inside' }).png().toBuffer() : null;

try { carregarSegredos(); } catch { /* sem cofre: variáveis de ambiente */ }
exigir('CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN');
const pasta = 'scratch/fundos-ia';
fs.mkdirSync(pasta, { recursive: true });

let semCota = false;
const resultados = await Promise.all(Array.from({ length: quantas }, async (_, i) => {
  const semente = (i + 1) * 11;
  const corpo = new FormData();
  corpo.append('prompt', base ? `${cena} ${PROIBIDO}` : `${sentido} sale background. ${cena} ${ACABAMENTO} ${(id && receitas[id].proibido) || PROIBIDO}`);
  corpo.append('width', String(w));
  corpo.append('height', String(h));
  corpo.append('seed', String(semente));
  if (base) corpo.append('input_image_0', new Blob([base], { type: 'image/png' }), 'base.png');
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` }, body: corpo,
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 429 && /allocation/i.test(JSON.stringify(j?.errors ?? ''))) { semCota = true; return false; }
  if (!j?.result?.image) { console.error(`semente ${semente}: erro ${r.status} ${JSON.stringify(j?.errors ?? {}).slice(0, 200)}`); return false; }
  const destino = path.join(pasta, `${nome}-${semente}.jpg`);
  await sharp(Buffer.from(j.result.image, 'base64')).resize(larg, alt, { fit: 'cover' }).jpeg({ quality: 94 }).toFile(destino);
  console.log(destino);
  return true;
}));
if (semCota) console.error('O limite grátis de hoje acabou. Renova às 21h de Brasília.');
if (!resultados.some(Boolean)) process.exitCode = 1;
