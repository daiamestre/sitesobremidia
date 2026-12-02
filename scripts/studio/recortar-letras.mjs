// SOBRE MÍDIA — recorta um ALFABETO enviado como imagem (PNG com transparência), letra por letra, sem perder qualidade.
// Regra: corta pela TRANSPARÊNCIA da imagem (nunca pela cor) e mantém os pixels originais 1:1.
//   node scripts/studio/recortar-letras.mjs <imagem.png> <pasta-de-saida> "ABCDEFG" "HIJKLMN" ...   (uma linha da folha por argumento)
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [, , IMG, SAIDA, ...LINHAS] = process.argv;
const FOLGA = 26; // linhas a mais embaixo: a folha corta a lateral 3D da última linha e ela é completada abaixo
const { data: d, info: { width: W, height: H } } = await sharp(IMG).ensureAlpha().extend({ bottom: FOLGA, background: { r: 0, g: 0, b: 0, alpha: 0 } }).raw().toBuffer({ resolveWithObject: true });
// lateral 3D cortada pela borda da imagem: cada base reta vira uma curva suave (poucos px); se a borda cortou logo depois
// do aro vermelho (cifrão), a lateral inteira é refeita
{
  const F = H - FOLGA - 1, al = (x, y) => d[(y * W + x) * 4 + 3];
  for (let x = 0; x < W; x++) {
    if (al(x, F - 1) < 128) continue;
    const xa = x; while (x < W && al(x, F - 1) >= 128) x++; const xb = x - 1, w = xb - xa + 1, m = (xa + xb) / 2;
    let aro = 0; for (let k = xa; k <= xb; k++) for (let y = F - 1; y >= F - 5; y--) if (d[(y * W + k) * 4] > 225 && d[(y * W + k) * 4 + 1] < 70) { aro++; break; }
    const tudo = aro > w * 0.4, h = tudo ? 16 : Math.min(6, w * 0.055), pot = tudo ? 8 : 2.4;
    for (let k = xa; k <= xb; k++) {
      const u = (k - m) / (w / 2 + 0.5), fim = F + h * (1 - Math.abs(u) ** pot) + (tudo ? -2 * u : 0), k0 = ((F - 2) * W + k) * 4;
      for (let y = F - 1; y < fim; y++) { if (tudo && (k - xa < (y - F) * 0.45 || xb - k < (y - F) * 0.2)) continue; const q = (y * W + k) * 4, f = tudo ? 1 - (y - F) * 0.006 : 1 - (y - F) * 0.015; d[q] = (tudo ? 138 - 10 * u : d[k0]) * f; d[q + 1] = tudo ? 4 : d[k0 + 1] * f; d[q + 2] = tudo ? 4 : d[k0 + 2] * f; d[q + 3] = Math.round(252 * Math.min(1, fim - y)); }
    }
  }
}
// letras que se COBREM: a linha da borda da letra da frente (e o contorno escondido da de trás, refeito em poucos pixels)
const ARQ_CORTES = process.env.CORTES; const CORTES = ARQ_CORTES ? JSON.parse(fs.readFileSync(ARQ_CORTES, 'utf8')) : [];
const emY = (l, x) => { if (x < l[0][0] || x > l[l.length - 1][0]) return null; let k = 1; while (l[k][0] < x) k++; const [a, b] = [l[k - 1], l[k]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
const N = W * H, A = (p) => d[p * 4 + 3];
const viz = (p) => { const x = p % W, r = []; if (x) r.push(p - 1); if (x < W - 1) r.push(p + 1); if (p >= W) r.push(p - W); if (p < N - W) r.push(p + W); return r; };

// distância (chanfro) de cada pixel até fora da letra: o pescoço entre duas letras que encostam é onde ela é menor
const D = new Float32Array(N);
for (let p = 0; p < N; p++) D[p] = A(p) >= 200 ? 1e6 : 0;
for (const c of CORTES) for (let x = Math.ceil(c.frente[0][0]); x < c.frente[c.frente.length - 1][0]; x++) { const y = emY(c.frente, x + 0.5); if (y != null) for (let k = -3; k <= 3; k++) D[(Math.floor(y) + k) * W + x] = 0; }
const G = Math.SQRT2;
for (let p = 0; p < N; p++) { const x = p % W; if (!D[p]) continue; if (p < W || x === 0 || x === W - 1 || p >= N - W) { D[p] = 1; continue; } D[p] = Math.min(D[p], D[p - 1] + 1, D[p - W] + 1, D[p - W - 1] + G, D[p - W + 1] + G); }
for (let p = N - 1; p >= 0; p--) { const x = p % W; if (!D[p] || x === 0 || x === W - 1 || p < W || p >= N - W) continue; D[p] = Math.min(D[p], D[p + 1] + 1, D[p + W] + 1, D[p + W + 1] + G, D[p + W - 1] + G); }

function rotular(dentro) {
  const L = new Int32Array(N); const g = [null];
  for (let p = 0; p < N; p++) {
    if (L[p] || !dentro(p)) continue;
    const id = g.length, st = [p], pts = []; L[p] = id;
    while (st.length) { const q = st.pop(); pts.push(q); for (const r of viz(q)) if (!L[r] && dentro(r)) { L[r] = id; st.push(r); } }
    g.push(pts);
  }
  return { L, g };
}
const total = [...LINHAS.join('')].length;
// aumenta a "erosão" até separar exatamente o nº de caracteres (sementes)
let sem = null, r = 0;
for (r = 0.5; r <= 9; r += 0.5) { const x = rotular((p) => D[p] > r); x.ok = x.g.map((pts, i) => (pts && pts.length > 250 ? i : 0)).filter(Boolean); if (x.ok.length === total) { sem = x; break; } }
if (!sem) throw new Error('não separou em ' + total);
console.log('separado com erosão de', r, 'px');

// cada pixel visível vai para a semente mais próxima POR DENTRO da letra (do miolo para a borda)
const L = new Int32Array(N); const baldes = Array.from({ length: 256 }, () => []);
const ok = new Set(sem.ok);
for (let p = 0; p < N; p++) if (ok.has(sem.L[p])) { L[p] = sem.L[p]; }
const niv = (p) => Math.min(255, Math.max(0, 255 - Math.round(D[p] * 6 + A(p) / 8)));
for (let p = 0; p < N; p++) if (L[p]) for (const q of viz(p)) if (!L[q] && A(q) > 6) baldes[niv(q)].push([q, L[p]]);
for (let b = 0; b < 256; b++) for (let k = 0; k < baldes[b].length; k++) { const [p, id] = baldes[b][k]; if (L[p]) continue; L[p] = id; for (const q of viz(p)) if (!L[q] && A(q) > 6) baldes[Math.max(b, niv(q))].push([q, id]); }

// nomes: ordena as peças pelas linhas da folha
const centro = sem.ok.map((id) => { let sx = 0, sy0 = H, sy1 = 0; for (const p of sem.g[id]) { const y = (p / W) | 0; sx += p % W; sy0 = Math.min(sy0, y); sy1 = Math.max(sy1, y); } return { id, x: sx / sem.g[id].length, y: sy0 + sy1 }; }).sort((a, b) => a.y - b.y);
const nomeId = {}; { let k = 0; for (const l of LINHAS) { const cs = [...l]; centro.slice(k, k + cs.length).sort((a, b) => a.x - b.x).forEach((c, j) => { nomeId[cs[j]] = c.id; }); k += cs.length; } }
const extras = {}, meio = new Map(); // meio = borda suave da letra da frente

for (const c of CORTES) {
  const up = nomeId[c.acima], dn = nomeId[c.abaixo]; extras[up] = [];
  for (let x = Math.ceil(c.contorno[0][0]); x < c.contorno[c.contorno.length - 1][0]; x++) { const ct = emY(c.contorno, x + 0.5), f = emY(c.frente, x + 0.5); if (ct != null) for (let y = Math.ceil(ct); y < ct + 14; y++) if (L[y * W + x] === up) L[y * W + x] = f != null && y + 0.5 >= f ? dn : 0; }
  for (let x = Math.ceil(c.frente[0][0]); x < c.frente[c.frente.length - 1][0]; x++) {
    const f = emY(c.frente, x + 0.5); if (f == null) continue;
    for (let y = Math.floor(f) - 12; y <= f + 12; y++) { const p = y * W + x; if (L[p] === dn || L[p] === up) { const cob = y + 1 - f; if (cob > 0 && cob < 1.6) meio.set(p, Math.min(1, cob / 1.6)); } if (L[p] === up || L[p] === dn) L[p] = y + 0.5 >= f ? dn : y + 0.5 > (emY(c.contorno, x + 0.5) ?? 1e9) + 0.6 ? 0 : up; }
    const ct = emY(c.contorno, x + 0.5); if (ct == null || ct <= f) continue;
    const src = (Math.floor(f) - 3) * W + x;
    for (let y = Math.floor(f) - 1; y < ct; y++) extras[up].push({ x, y, rgb: [...d.subarray(src * 4, src * 4 + 3)], a: Math.round(255 * Math.min(1, ct - y)) });
  }
}

// lascas soltas (pedacinho que sobrou da letra vizinha) saem
{ const x = new Int32Array(N); for (let p = 0; p < N; p++) { if (!L[p] || x[p]) continue; const st = [p], pts = [p]; x[p] = 1; while (st.length) { const q = st.pop(); for (const r of viz(q)) if (!x[r] && L[r] === L[p]) { x[r] = 1; st.push(r); pts.push(r); } } if (pts.length < 600) for (const q of pts) L[q] = 0; } }

// cor das bordas: pixel meio transparente recebe a cor do pixel cheio vizinho da MESMA letra (sem franja do fundo laranja)
const cor = new Uint8Array(N * 3), cheio = new Uint8Array(N); let frente = [];
for (let p = 0; p < N; p++) if (L[p] && A(p) >= 245) { cheio[p] = 1; cor.set(d.subarray(p * 4, p * 4 + 3), p * 3); frente.push(p); }
while (frente.length) { const prox = []; for (const p of frente) for (const q of viz(p)) if (!cheio[q] && L[q] === L[p]) { cheio[q] = 1; cor.copyWithin(q * 3, p * 3, p * 3 + 3); prox.push(q); } frente = prox; }

const caixas = sem.ok.map((id) => ({ id, x0: W, x1: 0, y0: H, y1: 0 })); const por = new Map(caixas.map((c) => [c.id, c]));
for (let p = 0; p < N; p++) { const c = por.get(L[p]); if (!c || A(p) < 24) continue; const x = p % W, y = (p / W) | 0; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); }
for (const [id, es] of Object.entries(extras)) for (const e of es) por.get(+id).y1 = Math.max(por.get(+id).y1, e.y);
caixas.sort((a, b) => a.y1 + a.y0 - b.y1 - b.y0);
fs.mkdirSync(SAIDA, { recursive: true });
const NOMES = { '%': 'porcento', $: 'cifrao', '+': 'mais', '-': 'menos', '!': 'exclamacao', '?': 'interrogacao', ',': 'virgula', '.': 'ponto' };
const mapa = {}; let i = 0;
for (const [nl, linha] of LINHAS.entries()) {
  const chars = [...linha]; const fila = caixas.slice(i, i + chars.length).sort((a, b) => a.x0 + a.x1 - b.x0 - b.x1); i += chars.length;
  const base = Math.max(...fila.map((c) => c.y1)), alt = Math.max(...fila.map((c) => c.y1 - c.y0 + 1));
  for (const [k, c] of fila.entries()) {
    const ch = chars[k], M = 2, w = c.x1 - c.x0 + 1 + 2 * M, h = c.y1 - c.y0 + 1 + 2 * M, o = Buffer.alloc(w * h * 4);
    for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) { const p = y * W + x; if (L[p] !== c.id) continue; const t = ((y - c.y0 + M) * w + x - c.x0 + M) * 4; o[t] = cor[p * 3]; o[t + 1] = cor[p * 3 + 1]; o[t + 2] = cor[p * 3 + 2]; o[t + 3] = Math.min(255, Math.round(A(p) * 255 / 250) * (meio.has(p) && c.id !== nomeId['0'] && c.id !== nomeId.U ? meio.get(p) : 1)); }
    for (const e of extras[c.id] ?? []) { const X = e.x - c.x0 + M, Y = e.y - c.y0 + M; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const t = (Y * w + X) * 4; o.set([...e.rgb, Math.max(e.a, 0)], t); }
    const arq = (NOMES[ch] ?? ch) + '.png';
    await sharp(o, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(path.join(SAIDA, arq));
    mapa[ch] = { arq, w, h, linha: nl, altLinha: alt, sobe: base - c.y1 };
  }
}
fs.writeFileSync(path.join(SAIDA, 'recorte.json'), JSON.stringify(mapa, null, 1));
console.log(Object.keys(mapa).length, 'letras em', SAIDA);
