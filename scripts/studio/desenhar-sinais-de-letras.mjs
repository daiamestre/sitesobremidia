// SOBRE MÍDIA — desenha os sinais que a folha original não tem (@ # &) e a cedilha do Ç no MESMO estilo das letras
// (face com brilho, contorno vermelho grosso, lateral 3D vermelha descendo à direita), já na escala do modelo (maiúscula = 200).
// Uso: node scripts/studio/desenhar-sinais-de-letras.mjs <pasta-das-letras>   → grava sinal-XX.png + sinais.json
// Depois: node scripts/studio/montar-modelo-de-letras.mjs <pasta-das-letras> <pasta-do-site>
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const P = process.argv[2];
const X = 2; // desenha em dobro e reduz (borda lisa)
const FS = 280 * X, INCL = -11; // Arial Black: maiúscula ≈ 0,716 em → 200 px; inclinação igual à das letras
// branco = números e sinais; amarelo = letras (cedilha)
const BR = ['#ffffff', '#f1f0f0', '#dcdada'], AM = ['#fff200', '#ffd000', '#ffa800'];
const KX = 1.28; // as letras do dono são mais largas que a Arial Black
const SINAIS = [['8', BR], ['@', BR], ['#', BR], ['&', BR], ['¸', AM]];

const svg = (ch, cor, i) => {
  const kx = ch === '8' || ch === '¸' ? 1 : KX; // alarga o desenho (vetor), contorno com a mesma espessura
  const t = `<text x="${150 * X / kx}" y="${300 * X}" font-family="Arial Black" font-weight="900" font-size="${FS}" transform="skewX(${INCL}) scale(${kx},1)" vector-effect="non-scaling-stroke" style="paint-order:stroke" stroke-linejoin="round">${ch === '&' ? '&amp;' : ch}</text>`;
  const usa = (attrs) => t.replace('<text ', `<text ${attrs} `);
  let s = '';
  // lateral 3D: cópias empurradas para baixo e para a direita, escurecendo
  for (let k = 22; k >= 1; k--) s += usa(`fill="${k > 14 ? '#6a0000' : k > 7 ? '#8e0000' : '#b30000'}" stroke="${k > 14 ? '#6a0000' : k > 7 ? '#8e0000' : '#b30000'}" stroke-width="${22 * X}" dx="${k * 0.42 * X}" dy="${k * 0.95 * X}"`);
  s += usa(`fill="#f40000" stroke="#f40000" stroke-width="${22 * X}"`); // contorno vermelho
  s += usa(`fill="#c80000" stroke="#c80000" stroke-width="${5 * X}"`); // fio escuro entre contorno e face
  s += usa(`fill="url(#g${i})" filter="url(#bisel${i})"`); // face
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${600 * X}" height="${420 * X}">
<defs><linearGradient id="g${i}" x1="0" y1="${110 * X}" x2="0" y2="${300 * X}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${cor[0]}"/><stop offset=".55" stop-color="${cor[1]}"/><stop offset="1" stop-color="${cor[2]}"/></linearGradient>
<filter id="bisel${i}" x="-10%" y="-10%" width="120%" height="120%">
 <feGaussianBlur in="SourceAlpha" stdDeviation="${3.2 * X}" result="b"/>
 <feComposite in="SourceAlpha" in2="b" operator="out" result="borda"/>
 <feFlood flood-color="#e01a1a" flood-opacity=".55"/><feComposite in2="borda" operator="in" result="rubor"/>
 <feOffset in="b" dx="${-2 * X}" dy="${-3 * X}" result="bo"/><feComposite in="SourceAlpha" in2="bo" operator="out" result="sombra"/>
 <feFlood flood-color="#000" flood-opacity=".16"/><feComposite in2="sombra" operator="in" result="sombra2"/>
 <feOffset in="b" dx="${2 * X}" dy="${3 * X}" result="lo"/><feComposite in="SourceAlpha" in2="lo" operator="out" result="luz"/>
 <feFlood flood-color="#fff" flood-opacity=".9"/><feComposite in2="luz" operator="in" result="luz2"/>
 <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="rubor"/><feMergeNode in="sombra2"/><feMergeNode in="luz2"/></feMerge>
</filter></defs>${s}</svg>`;
};

const nav = await chromium.launch();
const pg = await nav.newPage({ viewport: { width: 600 * X, height: 420 * X } });
const cru = {};
for (const [i, [ch, cor]] of SINAIS.entries()) {
  await pg.setContent(`<html><body style="margin:0;background:transparent">${svg(ch, cor, i)}</body></html>`);
  await pg.evaluate(() => document.fonts.ready);
  const png = await pg.screenshot({ omitBackground: true });
  const { data: d, info: n } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = n.width, x1 = 0, y0 = n.height, y1 = 0;
  for (let y = 0; y < n.height; y++) for (let x = 0; x < n.width; x++) if (d[(y * n.width + x) * 4 + 3] > 2) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  cru[ch] = { png, x0, x1, y0, y1 };
}
await nav.close();

// escala: o "8" desenhado fica da altura do "8" original na escala do modelo
const rec = JSON.parse(fs.readFileSync(path.join(P, 'recorte.json'), 'utf8'));
const ALT = [199, 185, 178, 168, 161, 153], alvo8 = rec['8'].h * (200 / ALT[rec['8'].linha]);
const c8 = cru['8'], k = alvo8 / (c8.y1 - c8.y0 + 1), base = c8.y1; // base do 8 = linha de base

const NOME = { '@': '40', '#': '23', '&': '26', '¸': 'b8' }, saida = {};
for (const ch of Object.keys(NOME)) {
  const c = cru[ch], w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1, W = Math.round(w * k), H = Math.round(h * k);
  const arq = `sinal-${NOME[ch]}.png`;
  await sharp(c.png).extract({ left: c.x0, top: c.y0, width: w, height: h }).resize(W, H, { kernel: 'lanczos3', fit: 'fill' }).png().toFile(path.join(P, arq));
  saida[ch] = { arq, w: W, h: H, y: Math.round((base - c.y1) * k) };
}
fs.writeFileSync(path.join(P, 'sinais.json'), JSON.stringify(saida, null, 1));
// prova lado a lado com o 8 original
const p8 = cru['8'];
fs.writeFileSync(path.join(P, 'prova-sinais-8.png'), await sharp(p8.png).extract({ left: p8.x0, top: p8.y0, width: p8.x1 - p8.x0 + 1, height: p8.y1 - p8.y0 + 1 }).resize({ height: Math.round(alvo8) }).png().toBuffer());
console.log(JSON.stringify(saida));
