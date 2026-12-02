// SOBRE MÍDIA — depois de recortar-letras.mjs: cria acentos/pontuação no mesmo estilo e monta o modelo usado pelo Studio
// (folha.webp + letras.json). Uso: node scripts/studio/montar-modelo-de-letras.mjs <pasta-das-letras> [pasta-do-site]
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const P = process.argv[2], SAI = process.argv[3] ?? P; const rec = JSON.parse(fs.readFileSync(path.join(P, 'recorte.json'), 'utf8'));
const CAP = 200, ALT = [199, 185, 178, 168, 161, 153]; // altura da maiúscula em cada linha da folha
const MAIOR = { M: 1.035, G: 1.05, D: 1.04 }; // dono (01/12): o M na mesma altura das outras
const NADA = { r: 0, g: 0, b: 0, alpha: 0 };
const G = {}; // sinal -> { buf, w, h, e (escala), y (base da imagem acima da linha de base) }
const svgLetra = (w, h, caminho, esp, cores) => {
  const l = (dx, dy, e, c) => `<path d="${caminho}" transform="translate(${dx} ${dy})" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let s = ''; for (let t = 18; t >= 1; t--) s += l(t * 0.42, t * 0.9, esp + 14, t > 9 ? '#7d0000' : '#9c0000');
  s += l(0, 0, esp + 15, '#f40000') + l(0.6, 1.2, esp + 2, '#b00000');
  s += `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="${h * 0.1}" x2="0" y2="${h * 0.75}"><stop offset="0" stop-color="${cores[0]}"/><stop offset="1" stop-color="${cores[1]}"/></linearGradient></defs>`;
  s += l(0, 0, esp, 'url(#g)') + l(-1, -esp * 0.32, Math.max(1.5, esp * 0.09), cores[2]);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${s}</svg>`);
};
const AM = ['#ffe600', '#ffb400', '#fff6a0'], BR = ['#ffffff', '#e2e2e2', '#ffffff'];
const desenho = async (w, h, c, e, cor) => {
  const inteiro = await sharp(svgLetra(w, h, c, e, cor)).png().toBuffer();
  const b = await sharp(inteiro).trim({ background: NADA, threshold: 1 }).png().toBuffer();
  const m = await sharp(b).metadata();
  return { b, w: m.width, h: m.height };
};
for (const [ch, r] of Object.entries(rec)) G[ch] = { buf: fs.readFileSync(path.join(P, r.arq)), w: r.w, h: r.h, e: CAP / ALT[r.linha] * (MAIOR[ch] ?? 1), y: ch === '-' ? 52 : ch === '+' ? 8 : ch === '$' ? -20 : 0 };
const novo = async (ch, w, h, c, e, cor, y) => { const d = await desenho(w, h, c, e, cor); G[ch] = { buf: d.b, w: d.w, h: d.h, e: 1, y }; };
await novo('.', 100, 110, 'M44 44 L45 44', 42, BR, 0);
await novo(',', 110, 140, 'M56 40 C60 58 52 72 38 80', 36, BR, -34);
await novo(':', 120, 240, 'M66 44 L67 44 M50 150 L51 150', 42, BR, 0);
await novo('/', 190, 280, 'M140 34 L46 214', 36, BR, 0);
await novo('?', 220, 280, 'M52 66 C66 24 160 24 152 78 C146 112 102 112 96 146 M86 208 L87 208', 38, AM, 0);
// acentos: ficam ATRÁS da letra, no topo dela
const imgAc = {};
for (const [n, c, e] of [['agudo', 'M62 66 L100 34', 24], ['grave', 'M52 34 L88 66', 24], ['circ', 'M34 68 L76 36 L108 68', 22], ['til', 'M30 62 C46 30 70 38 84 52 C98 66 118 58 128 34', 22], ['trema', 'M44 50 L45 50 M108 46 L109 46', 28]]) imgAc[n] = await desenho(170, 130, c, e, AM);
// @ # & e a cedilha: desenhados por scripts/studio/desenhar-sinais-de-letras.mjs no mesmo estilo (face, contorno vermelho, lateral 3D)
const SN = JSON.parse(fs.readFileSync(path.join(P, 'sinais.json'), 'utf8'));
for (const ch of ['@', '#', '&']) G[ch] = { buf: fs.readFileSync(path.join(P, SN[ch].arq)), w: SN[ch].w, h: SN[ch].h, e: 1, y: SN[ch].y };
const cede = { b: fs.readFileSync(path.join(P, SN['¸'].arq)), w: SN['¸'].w, h: SN['¸'].h };
const topo = async (g) => {
  const { data: d, info: i } = await sharp(g.buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); let a = i.width, b = 0;
  for (let y = 4; y < i.height * 0.22; y++) for (let x = 0; x < i.width; x++) if (d[(y * i.width + x) * 4 + 3] > 128) { a = Math.min(a, x); b = Math.max(b, x); }
  return (a + b) / 2;
};
for (const [ch, base, n] of [['Á', 'A', 'agudo'], ['À', 'A', 'grave'], ['Â', 'A', 'circ'], ['Ã', 'A', 'til'], ['É', 'E', 'agudo'], ['Ê', 'E', 'circ'], ['Í', 'I', 'agudo'], ['Ó', 'O', 'agudo'], ['Ô', 'O', 'circ'], ['Õ', 'O', 'til'], ['Ú', 'U', 'agudo'], ['Ü', 'U', 'trema']]) {
  const g = G[base], a = imgAc[n], cx = (await topo(g)) * g.e, w0 = Math.round(g.w * g.e), h0 = Math.round(g.h * g.e), sobe = Math.round(a.h * 0.72);
  const left = Math.max(0, Math.round(cx - a.w / 2 + 2)), W = Math.max(w0, left + a.w), H = h0 + sobe;
  const letra = await sharp(g.buf).resize(w0, h0, { kernel: 'lanczos3', fit: 'fill' }).png().toBuffer();
  G[ch] = { buf: await sharp({ create: { width: W, height: H, channels: 4, background: NADA } }).composite([{ input: a.b, left, top: 0 }, { input: letra, left: 0, top: sobe }]).png().toBuffer(), w: W, h: H, e: 1, y: 0 };
}
{
  const g = G.C, w0 = Math.round(g.w * g.e), h0 = Math.round(g.h * g.e), d = cede.h - 24; // a cedilha entra 24 px por baixo do C (presa, sem ficar solta)
  const letra = await sharp(g.buf).resize(w0, h0, { kernel: 'lanczos3', fit: 'fill' }).png().toBuffer();
  G['Ç'] = { buf: await sharp({ create: { width: w0, height: h0 + d, channels: 4, background: NADA } }).composite([{ input: cede.b, left: Math.round(w0 * 0.40 - cede.w / 2), top: h0 + d - cede.h }, { input: letra, left: 0, top: 0 }]).png().toBuffer(), w: w0, h: h0 + d, e: 1, y: -d };
}
// perfil de cada letra (espaçamento pela forma) + folha única
const FX = 24, LG = 2048, comp = [], json = {}; let x = 2, y = 2, alt = 0;
const itens = Object.entries(G).sort((a, b) => b[1].h - a[1].h);
for (const [ch, g] of itens) {
  if (x + g.w + 2 > LG) { x = 2; y += alt + 3; alt = 0; }
  comp.push({ input: g.buf, left: x, top: y }); alt = Math.max(alt, g.h);
  const { data: d, info: i } = await sharp(g.buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const E = Array(FX).fill(null), D = Array(FX).fill(null); // faixas de -60 a 260 (maiúscula = 200)
  for (let yy = 0; yy < i.height; yy++) {
    const f = Math.floor(((g.y + (i.height - yy) * g.e + 60) / 320) * FX); if (f < 0 || f >= FX) continue;
    for (let xx = 0; xx < i.width; xx++) if (d[(yy * i.width + xx) * 4 + 3] > 100) { const v = Math.round(xx * g.e); E[f] = E[f] == null ? v : Math.min(E[f], v); D[f] = Math.max(D[f] ?? 0, v); }
  }
  json[ch] = { x, y, w: g.w, h: g.h, e: +g.e.toFixed(4), b: Math.round(g.y), esq: E, dir: D }; x += g.w + 3;
  if (!rec[ch]) fs.writeFileSync(path.join(P, `extra-${ch.codePointAt(0).toString(16)}.png`), g.buf);
}
await sharp({ create: { width: LG, height: y + alt + 2, channels: 4, background: NADA } }).composite(comp).webp({ quality: 96, alphaQuality: 100, smartSubsample: true, effort: 6 }).toFile(path.join(SAI, 'folha.webp'));
fs.writeFileSync(path.join(SAI, 'letras.json'), JSON.stringify({ cap: CAP, espaco: 78, letras: json }));
console.log(itens.length, 'sinais; folha', LG, 'x', y + alt + 2);
