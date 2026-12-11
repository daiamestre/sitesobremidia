#!/usr/bin/env node
// F-408 — O Claude cria uma postagem para o dono aprovar em /workspace/postagens.
// NÃO publica nada: só deixa a postagem "aguardando". Quem publica é o dono, no painel.
//
// Uso:
//   node scripts/ops/criar-postagem.mjs --legenda "Texto da postagem" --imagem caminho/arte.png [--so facebook|instagram]
//   node scripts/ops/criar-postagem.mjs --legenda-arquivo legenda.txt --imagem arte.jpg
// Sem --imagem, só vai para o Facebook (o Instagram exige imagem).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { carregarSegredos, exigir, REF } from './segredos.mjs';

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

let legenda = arg('legenda');
if (!legenda && arg('legenda-arquivo')) legenda = fs.readFileSync(arg('legenda-arquivo'), 'utf8');
legenda = (legenda || '').trim();
const imagem = arg('imagem');
const so = arg('so');
if (!legenda) { console.error('Falta --legenda (ou --legenda-arquivo).'); process.exit(1); }
if (legenda.length > 2200) { console.error('Legenda passa de 2200 caracteres (limite do Instagram).'); process.exit(1); }
if (so && !['facebook', 'instagram'].includes(so)) { console.error('--so aceita facebook ou instagram.'); process.exit(1); }
if (imagem && !fs.existsSync(imagem)) { console.error(`Imagem não encontrada: ${imagem}`); process.exit(1); }

let plataformas = so ? [so] : imagem ? ['facebook', 'instagram'] : ['facebook'];
if (plataformas.includes('instagram') && !imagem) { console.error('O Instagram precisa de --imagem.'); process.exit(1); }

carregarSegredos();
exigir('SUPABASE_ACCESS_TOKEN');
// chave de serviço viva (a do cofre pode estar desatualizada), como em publicar-mapa.mjs
const rk = await fetch(`https://api.supabase.com/v1/projects/${REF()}/api-keys?reveal=true`, { headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}` } });
if (!rk.ok) { console.error('Não consegui ler a chave de serviço:', rk.status); process.exit(1); }
const KEY = (await rk.json()).find((k) => k.name === 'service_role')?.api_key;
if (!KEY) { console.error('Sem chave de serviço.'); process.exit(1); }
const BASE = `https://${REF()}.supabase.co`;
const cab = { apikey: KEY, Authorization: `Bearer ${KEY}` };

let imagem_url = null;
if (imagem) {
  // Instagram aceita JPEG; formato entre 4:5 e 1.91:1. Arte quadrada/vertical 1080 é o ideal.
  const img = sharp(imagem).rotate();
  const { width = 0, height = 0 } = await img.metadata();
  const razao = width / height;
  let pipe = img;
  if (razao < 0.8) pipe = pipe.resize({ width: 1080, height: 1350, fit: 'cover' });
  else if (razao > 1.91) pipe = pipe.resize({ width: 1080, height: 566, fit: 'cover' });
  else if (width > 1440) pipe = pipe.resize({ width: 1440 });
  const jpg = await pipe.flatten({ background: '#ffffff' }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  const nome = `postagens/${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID().slice(0, 8)}-${path.parse(imagem).name.replace(/[^a-z0-9-]/gi, '-').slice(0, 40)}.jpg`;
  const up = await fetch(`${BASE}/storage/v1/object/redes_sociais/${nome}`, {
    method: 'POST', headers: { ...cab, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, body: jpg,
  });
  if (!up.ok) { console.error('Falha ao enviar a imagem:', up.status, await up.text()); process.exit(1); }
  imagem_url = `${BASE}/storage/v1/object/public/redes_sociais/${nome}`;
}

const r = await fetch(`${BASE}/rest/v1/redes_postagens`, {
  method: 'POST', headers: { ...cab, 'Content-Type': 'application/json', Prefer: 'return=representation' },
  body: JSON.stringify({ plataformas, legenda, imagem_url, criado_por: 'claude' }),
});
if (!r.ok) { console.error('Falha ao criar a postagem:', r.status, await r.text()); process.exit(1); }
const [linha] = await r.json();
console.log(`Postagem criada (${plataformas.join(' + ')}), aguardando o dono aprovar.`);
console.log(`id: ${linha.id}`);
console.log('Aprovar em: https://sobremidias.com.br/workspace/postagens');
