// separa os glifos da folha em png (maiúscula=200) e traça a silhueta
const R = require('path').resolve(__dirname, '../..') + '/';
const sharp = require(R + 'node_modules/sharp'), fs = require('fs');
const P = R + 'fontes/oferta-amarela/letras/', S = process.argv[2];
fs.mkdirSync(S, { recursive: true });
const rec = JSON.parse(fs.readFileSync(P + 'recorte.json')), M = JSON.parse(fs.readFileSync(R + 'public/studio/letras/oferta-amarela/letras.json'));
function dp(p, eps) { if (p.length < 3) return p; let m = 0, k = 0; const [a, b] = [p[0], p[p.length - 1]]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let i = 1; i < p.length - 1; i++) { const d = a[0] === b[0] && a[1] === b[1] ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > m) { m = d; k = i; } } return m > eps ? [...dp(p.slice(0, k + 1), eps).slice(0, -1), ...dp(p.slice(k), eps)] : [a, b]; }
(async () => {
  const out = {};
  for (const ch of Object.keys(M.letras)) {
    const g = M.letras[ch], cod = ch.codePointAt(0).toString(16), src = P + (rec[ch] ? rec[ch].arq : `extra-${cod}.png`);
    const { data: d, info: { width: w, height: h } } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
    const prox = new Map(); const add = (a, b) => { const k = a.join(); if (!prox.has(k)) prox.set(k, []); prox.get(k).push(b); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { if (!on(x, y - 1)) add([x, y], [x + 1, y]); if (!on(x + 1, y)) add([x + 1, y], [x + 1, y + 1]); if (!on(x, y + 1)) add([x + 1, y + 1], [x, y + 1]); if (!on(x - 1, y)) add([x, y + 1], [x, y]); }
    const polis = [];
    for (const [k0] of prox) while ((prox.get(k0) || []).length) { const pts = []; let k = k0; do { const n = prox.get(k).pop(); pts.push(k.split(',').map(Number)); k = n.join(); } while (k !== k0 && prox.get(k)?.length); if (pts.length > 40) { const m = pts.length >> 1; const s = [...dp(pts.slice(0, m + 1), 0.9).slice(0, -1), ...dp([...pts.slice(m), pts[0]], 0.9).slice(0, -1)]; if (s.length > 2) polis.push(s); } }
    out[ch] = polis;
    await sharp(src).resize(Math.round(g.w * g.e), Math.round(g.h * g.e), { kernel: 'lanczos3', fit: 'fill' }).png({ compressionLevel: 9 }).toFile(`${S}/${cod.padStart(4, '0')}.png`);
  }
  fs.writeFileSync(S + '/contornos.json', JSON.stringify(out));
})();
