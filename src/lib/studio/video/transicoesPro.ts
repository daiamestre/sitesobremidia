/**
 * F-457 — TRANSIÇÕES PROFISSIONAIS (nível Premiere/After Effects): glitch com separação RGB e fatias, swish com borrão
 * de movimento, soco de zoom com borrão, giro, esticar, onda, VHS, pixelar, vazamento de luz, tremor de impacto e fatias.
 * Trabalham em PIXELS: cada cena é desenhada numa tela à parte e as duas são misturadas na tela principal.
 * Tudo determinístico (mesmo p = mesmo quadro), para o vídeo gravado sair igual à prévia.
 */
export const TRANSICOES_PRO = [
  { id: 'glitch', nome: 'Glitch (RGB + fatias)' },
  { id: 'distorcao-rgb', nome: 'Distorção RGB' },
  { id: 'glitch-blocos', nome: 'Glitch digital (blocos)' },
  { id: 'swish-esquerda', nome: 'Swish ←' },
  { id: 'swish-direita', nome: 'Swish →' },
  { id: 'swish-cima', nome: 'Swish ↑' },
  { id: 'swish-baixo', nome: 'Swish ↓' },
  { id: 'zoom-blur', nome: 'Soco de zoom (borrão)' },
  { id: 'giro-blur', nome: 'Giro com borrão' },
  { id: 'esticar', nome: 'Esticar' },
  { id: 'onda', nome: 'Onda (distorção)' },
  { id: 'vhs', nome: 'Fita VHS' },
  { id: 'pixelar', nome: 'Pixelar' },
  { id: 'vazamento-luz', nome: 'Vazamento de luz' },
  { id: 'tremor', nome: 'Impacto com tremor' },
  // F-458 — grade 2: nível do concorrente + as mais usadas em 2026 (CapCut/Premiere/Envato)
  { id: 'fita-tripla', nome: 'Fita vermelha tripla (aproxima e distorce)' },
  { id: 'texto-gigante', nome: 'Texto 3D gigante (toma a tela, volta e chacoalha)' },
  { id: 'aproximacao', nome: 'Aproximação (chega gigante e volta ao lugar)' },
  { id: 'atravessar', nome: 'Voar através (zoom through)' },
  { id: 'queimar-filme', nome: 'Queima de filme' },
  { id: 'raio-de-luz', nome: 'Raio de luz' },
  { id: 'cubo-3d', nome: 'Cubo 3D' },
  // F-460 — cópia quadro a quadro da troca "BLACK IMBATÍVEL" do concorrente
  { id: 'black-imbativel', nome: 'Black Imbatível (a tela chacoalha: fundo e produto)' },
  // F-462 — a troca longa do concorrente: primeiro SÓ O FUNDO sobe, desce, chacoalha, vem à frente e volta; depois o produto
  { id: 'chacoalha-longa', nome: 'Chacoalha longa (o fundo sobe, desce e treme; depois o produto faz igual)' },
  // guardada a pedido do dono para outro modelo: mesma troca, mas a cena A sobe e desce RÁPIDO várias vezes
  { id: 'chacoalha-rapida', nome: 'Chacoalha rápida (zonza, sobe e desce rápido e sai para baixo; produto entra em zoom)' },
  // F-461 — família "chacoalha a tela" (whip/camera shake do concorrente e dos pacotes CapCut/invideo/CinePacks)
  { id: 'chicote-lateral', nome: 'Chicote lateral com listras (sai ←, entra →, treme)' },
  { id: 'chicote-diagonal', nome: 'Chicote inclinado (gira e cai de baixo, endireita)' },
  { id: 'cai-do-ceu', nome: 'Cai do céu (impacto, flash e tremor)' },
  { id: 'soco-tremor', nome: 'Soco de zoom com tremor' },
  { id: 'giro-chicote', nome: 'Giro chicote (rodopia e assenta)' },
  { id: 'glitter-dourado', nome: 'Glitter dourado (chicote + brilho de ouro)' },
  { id: 'glitter-colorido', nome: 'Glitter colorido (sobe, brilho rosa/azul/ouro)' },
  { id: 'swish-de-luz', nome: 'Swish de luz (risco de luz atravessa)' },
  { id: 'tremor-rgb', nome: 'Tremor RGB (chacoalha com separação de cor)' },
  { id: 'chicote-vertical', nome: 'Chicote vertical com listras (sobe ↑ e quica)' },
  // F-481: as trocas que combinam com os fundos ultrarrealistas
  { id: 'coluna-de-luz', nome: 'Coluna de luz dourada' },
  { id: 'chuva-de-luz', nome: 'Clarão com chuva de luz dourada' },
  { id: 'faixa-diagonal', nome: 'Faixa diagonal vermelha e amarela' },
  { id: 'clarao-de-sirene', nome: 'Clarão de sirene' },
  { id: 'portas-brancas', nome: 'Portas brancas batendo' },
] as const;

/** Texto e cor da transição "Texto vem à frente" (o modelo pode trocar: ex. "OFERTAS", "BLACK"). */
let palavra = 'OFERTA', corTexto = '#e8401c';
export function definirTextoDaTransicao(texto?: string, cor?: string) {
  if (texto) palavra = texto.toUpperCase().slice(0, 14);
  if (cor) corTexto = cor;
}

export type TipoDeTransicaoPro = (typeof TRANSICOES_PRO)[number]['id'];
const IDS = new Set<string>(TRANSICOES_PRO.map((t) => t.id));
export const ehTransicaoPro = (tipo: string): tipo is TipoDeTransicaoPro => IDS.has(tipo);

type Tela = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const telas: Tela[] = [];
function tela(i: number, W: number, H: number): { c: Tela; x: Ctx } {
  let c = telas[i];
  if (!c) {
    c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
    telas[i] = c;
  }
  if (c.width !== W) c.width = W;
  if (c.height !== H) c.height = H;
  const x = c.getContext('2d') as Ctx;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.imageSmoothingEnabled = true;
  return { c, x };
}

/** Número "aleatório" fixo para a semente n (0–1). */
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pico = (p: number) => 1 - Math.abs(1 - 2 * p);

/** Separa os canais vermelho/verde/azul com deslocamento (e escala) próprios — o "RGB split". */
function separarRGB(dst: Ctx, src: Tela, W: number, H: number, desl: [number, number][], esc: number[] = [1, 1, 1]) {
  const t = tela(3, W, H);
  const cores = ['#ff0000', '#00ff00', '#0000ff'];
  dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0); dst.globalAlpha = 1; dst.globalCompositeOperation = 'source-over';
  dst.fillStyle = '#000'; dst.fillRect(0, 0, W, H);
  for (let i = 0; i < 3; i++) {
    t.x.globalCompositeOperation = 'source-over'; t.x.fillStyle = '#000'; t.x.fillRect(0, 0, W, H);
    const s = esc[i], [dx, dy] = desl[i];
    t.x.drawImage(src, (W - W * s) / 2 + dx, (H - H * s) / 2 + dy, W * s, H * s);
    t.x.globalCompositeOperation = 'multiply'; t.x.fillStyle = cores[i]; t.x.fillRect(0, 0, W, H);
    dst.globalCompositeOperation = 'lighter'; dst.drawImage(t.c, 0, 0);
  }
  dst.restore();
}

/** Desloca faixas horizontais da imagem para os lados (com volta pela outra borda). */
function fatiar(dst: Ctx, src: Tela, W: number, H: number, semente: number, forca: number, n: number) {
  dst.drawImage(src, 0, 0);
  for (let i = 0; i < n; i++) {
    const y = Math.floor(rnd(semente * 13.7 + i * 1.3) * H);
    const hb = Math.max(2, Math.min(H - y, Math.floor((0.008 + rnd(semente * 7.1 + i * 3.7) * 0.07) * H)));
    const dx = (rnd(semente * 5.3 + i * 11.1) - 0.5) * 2 * forca * W;
    if (hb <= 0) continue;
    dst.drawImage(src, 0, y, W, hb, dx, y, W, hb);
    dst.drawImage(src, 0, y, W, hb, dx - Math.sign(dx || 1) * W, y, W, hb);
  }
}

/** Ondula as linhas da imagem (seno na horizontal). */
function ondular(dst: Ctx, src: Tela, W: number, H: number, amp: number, voltas: number, fase: number) {
  dst.drawImage(src, 0, 0);
  if (amp < 0.5) return;
  const banda = Math.max(2, Math.round(H / 360));
  for (let y = 0; y < H; y += banda) {
    const hb = Math.min(banda, H - y);
    const dx = Math.sin((y / H) * voltas * Math.PI * 2 + fase) * amp;
    dst.drawImage(src, 0, y, W, hb, dx, y, W, hb);
  }
}


/** Interpolação por pontos [x, y] (x crescente). */
const curva = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return pts[pts.length - 1][1];
};

/** Desenha `src` escalado/girado em volta do centro, com deslocamento. */
function centrado(dst: Ctx, src: Tela, W: number, H: number, sx: number, sy: number, ang = 0, dx = 0, dy = 0) {
  dst.save(); dst.translate(W / 2 + dx, H / 2 + dy); if (ang) dst.rotate(ang); dst.scale(sx, sy); dst.drawImage(src, -W / 2, -H / 2, W, H); dst.restore();
}

/** Borrão de movimento: média de n cópias (cada cópia com alfa 1/(j+1) = média exata). */
function borrao(dst: Ctx, n: number, copia: (f: number) => void) {
  const k = Math.max(1, Math.round(n));
  for (let j = 0; j < k; j++) { dst.globalAlpha = 1 / (j + 1); copia(k === 1 ? 0 : j / (k - 1) - 0.5); }
  dst.globalAlpha = 1;
}

/** F-461 — receita de cada troca "chacoalha a tela": pose de saída da cena A e de entrada da cena B
 *  ([x, y] em fração da tela, giro em rad, zoom extra), força do tremor e o acabamento por cima. */
type Pose4 = [number, number, number, number];
type Chicote = { sai: Pose4; entra: Pose4; tremor: number; mola?: number; listras?: 'v' | 'h'; rgb?: number; brilho?: 'ouro' | 'cores' | 'luz'; flash?: number };
const CHICOTES: Record<string, Chicote> = {
  'chicote-lateral': { sai: [-0.7, 0, 0, 0.15], entra: [0.55, 0, 0, 0.12], tremor: 1, listras: 'v' },
  'chicote-diagonal': { sai: [-0.18, 0.1, -0.3, 0.45], entra: [0.05, 0.3, 0.22, 0.25], tremor: 1 },
  'cai-do-ceu': { sai: [0, 0.6, 0, 0.1], entra: [0, -0.55, 0, 0.15], tremor: 1.6, mola: 1.3, flash: 0.45 },
  'soco-tremor': { sai: [0, 0, 0, 1.3], entra: [0, 0, 0, 0.7], tremor: 1.8, flash: 0.3, rgb: 0.6 },
  'giro-chicote': { sai: [0, 0, 1.1, 0.3], entra: [0, 0, -0.8, 0.3], tremor: 0.8 },
  'glitter-dourado': { sai: [-0.12, 0.06, -0.22, 0.35], entra: [0.08, 0.22, 0.16, 0.2], tremor: 1, brilho: 'ouro', flash: 0.25 },
  'glitter-colorido': { sai: [0, -0.5, 0, 0.12], entra: [0, 0.45, 0, 0.15], tremor: 1, brilho: 'cores', flash: 0.2 },
  'swish-de-luz': { sai: [0.7, 0, 0, 0.12], entra: [-0.55, 0, 0, 0.1], tremor: 0.7, brilho: 'luz' },
  'tremor-rgb': { sai: [0.08, 0, 0.04, 0.3], entra: [-0.06, 0.03, -0.03, 0.25], tremor: 2.2, rgb: 1 },
  'chicote-vertical': { sai: [0, -0.7, 0, 0.12], entra: [0, 0.55, 0, 0.12], tremor: 1.2, mola: 1.2, listras: 'h' },
};

/** Desenha a cena com a pose (o buraco que abre na borda é coberto por uma cópia da própria cena, como no whip pan). */
function pose(dst: Ctx, src: Tela, W: number, H: number, [x, y, g, z]: Pose4, envolver = true) {
  const zz = 1 + z + 1.8 * Math.abs(g);
  dst.save(); dst.translate(W / 2 + x * W, H / 2 + y * H); if (g) dst.rotate(g); dst.scale(zz, zz);
  dst.drawImage(src, -W / 2, -H / 2, W, H);
  if (envolver && Math.abs(x) > 0.01) dst.drawImage(src, -W / 2 - Math.sign(x) * W, -H / 2, W, H);
  if (envolver && Math.abs(y) > 0.01) dst.drawImage(src, -W / 2, -H / 2 - Math.sign(y) * H, W, H);
  dst.restore();
}

/** Brilho que cruza a tela na troca: glitter de ouro, glitter colorido ou risco de luz (sempre somando luz). */
function brilhar(x: Ctx, W: number, H: number, tipo: 'ouro' | 'cores' | 'luz', u: number, forca: number) {
  if (forca < 0.01) return;
  x.save(); x.globalCompositeOperation = 'lighter';
  if (tipo === 'luz') {
    const cx = W * (-0.4 + 1.8 * u), cy = H * 0.48;
    x.globalAlpha = forca;
    x.save(); x.translate(cx, cy); x.scale(7, 0.5);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, W * 0.22);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,226,170,0.85)'); g.addColorStop(0.55, 'rgba(255,140,60,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(-W * 0.22, -W * 0.22, W * 0.44, W * 0.44); x.restore();
    const l = x.createLinearGradient(0, cy - 3, 0, cy + 3); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(0.5, 'rgba(255,255,255,0.9)'); l.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = l; x.fillRect(0, cy - 3, W, 6);
    x.globalAlpha = forca * 0.35; x.fillStyle = '#ffb46a'; x.fillRect(0, 0, W, H);
    x.restore(); return;
  }
  const cores = tipo === 'ouro' ? ['#ffd76a', '#fff1b8', '#ffb02e', '#ffe9a0'] : ['#ff5fc8', '#5fd8ff', '#ffd76a', '#b78bff', '#fff1b8'];
  // faixa diagonal que varre a tela de baixo-esquerda para cima-direita
  const c0 = -0.35 + 1.7 * u, larg = 0.32;
  const lava = x.createLinearGradient(0, H, W, 0);
  const a0 = Math.min(1, Math.max(0, c0 - larg)), a1 = Math.min(1, Math.max(0, c0)), a2 = Math.min(1, Math.max(0, c0 + larg));
  lava.addColorStop(a0, 'rgba(0,0,0,0)'); lava.addColorStop(a1, tipo === 'ouro' ? 'rgba(255,190,80,0.45)' : 'rgba(255,120,220,0.35)'); lava.addColorStop(a2, 'rgba(0,0,0,0)');
  x.globalAlpha = forca; x.fillStyle = lava; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const d = (rnd(i * 1.37) - 0.5) * larg * 2, t = rnd(i * 2.71 + 9);
    const k = c0 + d; // posição ao longo da diagonal
    const px = (k + (t - 0.5)) * W * 0.5 + W * 0.5 * (t), py = H - (k - (t - 0.5)) * H * 0.5 - H * 0.5 * t;
    if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
    const perto = 1 - Math.abs(d) / larg; if (perto <= 0) continue;
    const pis = 0.5 + 0.5 * Math.sin(u * 60 + i * 1.9);
    const r = (i % 9 === 0 ? 5 + rnd(i) * 6 : 1 + rnd(i + 3) * 2.2) * (W / 540);
    const a = forca * perto * (0.35 + 0.65 * pis), cor = cores[i % cores.length];
    x.globalAlpha = a;
    const g = x.createRadialGradient(px, py, 0, px, py, r * 2.4);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 2.4, 0, Math.PI * 2); x.fill();
    if (i % 9 === 0) { // estrela de 4 pontas nos brilhos grandes
      x.fillStyle = '#fff'; const L = r * 4.5 * (0.6 + 0.4 * pis), e = r * 0.28;
      x.beginPath(); x.moveTo(px - L, py); x.lineTo(px, py - e); x.lineTo(px + L, py); x.lineTo(px, py + e); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(px, py - L); x.lineTo(px + e, py); x.lineTo(px, py + L); x.lineTo(px - e, py); x.closePath(); x.fill();
    }
  }
  x.restore();
}

/** F-462 — pose da troca longa: [x, y] em fração da tela, giro (rad) e escala (1 = tela cheia; < 1 RECUA e mostra as cópias). */
type PoseL = [number, number, number, number];
// sobe/desce zonza (recuando e voltando) e na última batida sai para baixo
const SAI_A = (t: number): PoseL => [
  curva([[0, 0], [0.35, 0.02], [0.7, -0.03], [1, 0.05]], t),
  curva([[0, 0], [0.35, -0.04], [0.6, 0.08], [1, 1.15]], t),
  curva([[0, 0], [0.35, -0.03], [0.65, 0.07], [1, 0.22]], t),
  curva([[0, 1], [0.35, 0.82], [0.65, 0.78], [1, 0.95]], t),
];
// guardada (chacoalha-rapida): sobe e desce RÁPIDO várias vezes, zonza, e na última batida sai para baixo
const SAI_A_RAPIDA = (t: number): PoseL => [
  curva([[0, 0], [0.12, 0.025], [0.24, -0.03], [0.36, 0.03], [0.48, -0.03], [0.6, 0.025], [0.72, -0.02], [0.84, 0.02], [1, 0.05]], t),
  curva([[0, 0], [0.06, -0.1], [0.14, 0.11], [0.22, -0.1], [0.3, 0.1], [0.38, -0.09], [0.46, 0.09], [0.54, -0.08], [0.62, 0.08], [0.7, -0.07], [0.78, 0.07], [0.86, -0.05], [1, 1.15]], t),
  curva([[0, 0], [0.14, -0.04], [0.28, 0.04], [0.42, -0.04], [0.56, 0.04], [0.7, -0.035], [0.84, 0.04], [1, 0.22]], t),
  curva([[0, 1], [0.1, 0.84], [0.2, 0.92], [0.3, 0.8], [0.4, 0.9], [0.5, 0.78], [0.6, 0.88], [0.7, 0.78], [0.8, 0.86], [1, 0.95]], t),
];

/** Entra de cima, DESCE passando do ponto, SOBE, desce de novo, assenta; VEM À FRENTE, VAI PARA TRÁS (recua e aparecem as
 *  cópias em cima e embaixo), volta; cada batida chacoalha. */
function movLongo(t: number): PoseL {
  const y = curva([[0, -1.1], [0.1, 0.14], [0.18, -0.11], [0.26, 0.08], [0.34, -0.05], [0.42, 0.04], [0.5, -0.03], [0.6, 0.02], [0.7, 0.06], [0.8, -0.04], [0.9, 0]], t);
  const g = curva([[0, -0.12], [0.13, 0.05], [0.24, -0.04], [0.34, 0.025], [0.45, 0], [0.58, -0.035], [0.7, 0.045], [0.82, -0.015], [0.92, 0]], t);
  const sc = curva([[0, 1.25], [0.1, 0.9], [0.18, 1.06], [0.28, 0.8], [0.5, 0.78], [0.6, 1.3], [0.7, 0.76], [0.8, 1.08], [0.9, 0.98], [1, 1]], t);
  let dx = 0, dy = 0;
  for (const [t0, k] of [[0.1, 1.2], [0.18, 0.9], [0.26, 0.7], [0.34, 0.6], [0.42, 0.5], [0.6, 0.8], [0.7, 1.1], [0.8, 0.6]] as const) {
    if (t < t0) continue; const u = (t - t0) * 70, a = Math.exp(-(t - t0) * 12) * k;
    dx += Math.sin(u * 1.7) * 0.022 * a; dy += Math.sin(u * 2.3 + 1.1) * 0.018 * a;
  }
  return [dx, y + dy, g, sc];
}

/** A imagem na pose, repetida em grade (cópia em cima, embaixo e dos lados) — quando recua ou sobe/desce, as cópias aparecem. */
function poseGrade(dst: Ctx, src: Tela, W: number, H: number, [x, y, g, sc]: PoseL, grade: boolean) {
  dst.save(); dst.translate(W / 2 + x * W, H / 2 + y * H); dst.rotate(g); dst.scale(sc, sc);
  if (!grade) dst.drawImage(src, -W / 2, -H / 2, W, H);
  else for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) dst.drawImage(src, -W / 2 + i * W, -H / 2 + j * H, W, H);
  dst.restore();
}

/** "Zonza": a pose + cópias fantasmas da mesma imagem — uma acima, uma abaixo e duas com zoom maior — mais fortes quanto mais rápido. */
function zonza(dst: Ctx, src: Tela, W: number, H: number, P: PoseL, e: number, grade: boolean) {
  const a0 = dst.globalAlpha;
  poseGrade(dst, src, W, H, P, grade);
  if (e < 0.03) return;
  const [x, y, g, sc] = P;
  for (const [ddy, dz, a] of [[0.12, 0.05, 0.5], [-0.12, 0.05, 0.45], [0, 0.16, 0.28]] as const) {
    dst.globalAlpha = a0 * a * e;
    poseGrade(dst, src, W, H, [x, y + ddy * e, g * (1 + dz), sc * (1 + dz * e)], grade);
  }
  dst.globalAlpha = a0;
}

/** Troca longa (F-462, igual ao concorrente): A recua, fica zonza (cópias em cima e embaixo) e cai girando; o FUNDO de B cai do
 *  céu, desce, sobe, chacoalha, vem à frente e vai para trás com as cópias e o borrão; depois a FRENTE de B (produto, preço,
 *  textos) faz o mesmo jogo por cima do fundo, que treme junto nas batidas. Sem as partes, a cena B inteira faz o jogo. */
function chacoalharLongo(ctx: Ctx, Fc: Tela, Ac: Tela, Bc: Tela, fundoB: Tela | null, frenteB: Tela | null, W: number, H: number, p: number, saiA: (t: number) => PoseL = SAI_A) {
  const S = tela(15, W, H);
  const jogo = (dst: Ctx, src: Tela, t: (pp: number) => number, mov: (t: number) => PoseL, grade: boolean, eBase = 0) => {
    const d = 0.01, P0 = mov(t(p - d)), P1 = mov(t(p + d));
    const vel = Math.abs(P1[0] - P0[0]) * W + Math.abs(P1[1] - P0[1]) * H + Math.abs(P1[2] - P0[2]) * W * 0.8 + Math.abs(P1[3] - P0[3]) * W;
    const e = Math.min(1, eBase + vel / (W * 0.22));
    const n = Math.min(9, 1 + Math.round(vel / (W * 0.03)));
    borrao(dst, n, (f) => zonza(dst, src, W, H, mov(t(p + f * d * 2.2)), e, grade));
  };
  S.x.drawImage(Fc, 0, 0);
  // a cena A fica zonza (duplica em cima/embaixo, recua com borrão) e SAI PARA BAIXO; aí o efeito ACABA: o fundo de B
  // fica parado e o produto entra RÁPIDO (zoom limpo, sem tremer nem duplicar). Sem as partes, B inteira entra assim.
  const CORTE = 0.69;
  if (p < CORTE) {
    jogo(S.x, Ac, (pp) => Math.min(1, Math.max(0, pp / CORTE)), saiA, true, Math.min(0.6, p * 2));
  } else if (!(fundoB && frenteB)) {
    // F-462: no app (sem as partes) a cena nova já vem com os seus objetos batendo: corte seco, sem zoom da tela
    S.x.drawImage(Bc, 0, 0);
  } else {
    const temFrente = !!(fundoB && frenteB);
    if (temFrente) S.x.drawImage(fundoB!, 0, 0);
    const src = temFrente ? frenteB! : Bc;
    const ent = (pp: number) => { const u = Math.min(1, Math.max(0, (pp - CORTE) / 0.145)); return 1 - Math.pow(1 - u, 3); };
    const v = Math.abs(ent(p + 0.01) - ent(p - 0.01)), n = Math.min(6, 1 + Math.round(v * 12));
    borrao(S.x, n, (k) => { const w = ent(p + k * 0.018); poseGrade(S.x, src, W, H, [0, (1 - w) * 0.05, 0, 1 + (1 - w) * 0.7], false); });
  }
  ctx.drawImage(S.c, 0, 0);
}

/** Troca "chacoalha a tela": a cena A sai num chicote (acelera e borra no sentido do movimento), corta no auge do borrão,
 *  a cena B entra no chicote contrário, passa do ponto (mola), e a tela inteira — fundo e produto — treme até parar. */
function chicotear(ctx: Ctx, Fc: Tela, Ac: Tela, Bc: Tela, W: number, H: number, p: number, r: Chicote) {
  const S = tela(15, W, H), corte = 0.42, mola = r.mola ?? 1;
  const em = (pp: number): Pose4 => {
    if (pp < corte) { const e = Math.pow(Math.max(0, pp) / corte, 2.6); return r.sai.map((v) => v * e) as Pose4; }
    const t = (pp - corte) / (1 - corte), m = Math.exp(-6.5 * t / mola) * Math.cos(10.5 * t / mola);
    const a = Math.exp(-4.2 * t) * (t > 0.12 ? 1 : 0) * r.tremor, f = t * 46;
    const pz = r.entra.map((v) => v * m) as Pose4;
    return [pz[0] + Math.sin(f) * 0.012 * a, pz[1] + Math.sin(f * 1.13 + 1.3) * 0.012 * a, pz[2] + Math.sin(f * 0.9 + 2.1) * 0.006 * a, pz[3] + 0.02 * a];
  };
  const dp = 0.035, P0 = em(p - dp), P1 = em(p + dp);
  const dist = Math.abs(P1[0] - P0[0]) * W + Math.abs(P1[1] - P0[1]) * H + Math.abs(P1[2] - P0[2]) * W * 0.8 + Math.abs(P1[3] - P0[3]) * W * 0.5;
  const v = Math.min(1, dist / (W * 0.25));
  const n = Math.min(20, 1 + Math.round(dist / (W * 0.007)));
  const src = p < corte ? Ac : Bc;
  S.x.drawImage(Fc, 0, 0);
  borrao(S.x, n, (f) => pose(S.x, src, W, H, em(p + f * dp * 1.6)));
  // listras de varredura (o "scan" do whip do concorrente), só com a tela em movimento
  if (r.listras && v > 0.05) {
    S.x.save(); S.x.globalAlpha = Math.min(0.55, v * 0.7);
    const passo = Math.max(3, Math.round(W / 140)), des = Math.floor(p * 97) % passo;
    for (let i = des; i < (r.listras === 'v' ? W : H); i += passo) {
      S.x.fillStyle = 'rgba(0,0,0,0.55)'; if (r.listras === 'v') S.x.fillRect(i, 0, passo * 0.45, H); else S.x.fillRect(0, i, W, passo * 0.45);
      S.x.fillStyle = 'rgba(255,255,255,0.10)'; if (r.listras === 'v') S.x.fillRect(i + passo * 0.5, 0, 1, H); else S.x.fillRect(0, i + passo * 0.5, W, 1);
    }
    S.x.restore();
  }
  const tc = (p - corte) / (1 - corte);
  if (r.brilho) brilhar(S.x, W, H, r.brilho, Math.min(1, Math.max(0, (p - corte + 0.3) / 0.7)), r.brilho === 'luz' ? pico(Math.min(1, Math.max(0, (p - corte + 0.22) / 0.44))) : 1 - ss(0.75, 1, p));
  if (r.flash && tc > -0.08 && tc < 0.25) { S.x.save(); S.x.globalCompositeOperation = 'lighter'; S.x.globalAlpha = r.flash * (tc < 0 ? 1 + tc / 0.08 : 1 - tc / 0.25); S.x.fillStyle = '#fff4dc'; S.x.fillRect(0, 0, W, H); S.x.restore(); }
  const d = (r.rgb ?? 0) * W * (0.008 + 0.03 * v) * (1 - ss(0.8, 1, p));
  if (d > 0.6) separarRGB(ctx, S.c, W, H, [[d, 0], [0, 0], [-d, d * 0.2]]); else ctx.drawImage(S.c, 0, 0);
}

/** Caminho de mancha orgânica (tinta, queimado) — só monta o caminho; quem chama pinta. */
function mancha(x: Ctx, cx: number, cy: number, r: number, sem: number, irreg: number) {
  x.beginPath();
  for (let i = 0; i <= 64; i++) {
    const th = (i / 64) * Math.PI * 2;
    const rr = r * (1 + irreg * (0.6 * Math.sin(3 * th + sem * 6.1) + 0.4 * Math.sin(7 * th + sem * 2.3) + 0.25 * Math.sin(13 * th + sem)));
    if (i) x.lineTo(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr); else x.moveTo(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr);
  }
  x.closePath();
}

/** Mostra a cena `src` só dentro da forma desenhada por `forma` (máscara). */
function revelar(dst: Ctx, src: Tela, W: number, H: number, forma: (x: Ctx) => void) {
  const M = tela(9, W, H); M.x.clearRect(0, 0, W, H); M.x.fillStyle = '#fff'; M.x.strokeStyle = '#fff';
  forma(M.x);
  M.x.globalCompositeOperation = 'source-in'; M.x.drawImage(src, 0, 0); M.x.globalCompositeOperation = 'source-over';
  dst.drawImage(M.c, 0, 0);
}

const entraSai = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

/** Um ponto de luz desfocado (bokeh): miolo claro, borda suave; somar com 'lighter'. */
function pontoDeLuz(x: Ctx, px: number, py: number, r: number, alfa: number, cor = '255,196,92') {
  if (alfa < 0.01 || r < 0.5) return;
  const g = x.createRadialGradient(px, py, 0, px, py, r);
  g.addColorStop(0, `rgba(255,246,214,${alfa})`); g.addColorStop(0.35, `rgba(${cor},${alfa * 0.75})`); g.addColorStop(0.8, `rgba(${cor},${alfa * 0.28})`); g.addColorStop(1, `rgba(${cor},0)`);
  x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
}

/** F-481 — as trocas dos fundos ultrarrealistas. `p` vai de 0 a 1; a cena nova assume no pico da luz (ou com a tela coberta). */
function trocarDoFundo(ctx: Ctx, tipo: string, A: Tela, B: Tela, W: number, H: number, p: number) {
  const m = Math.min(W, H), forte = Math.max(0, 1 - Math.abs(p - 0.5) / 0.5);
  if (tipo === 'coluna-de-luz') {
    // a luz nasce fina no meio, abre para os lados e a cena nova aparece por dentro dela
    const abre = ss(0.18, 0.86, p), meia = W * 0.62 * abre;
    centrado(ctx, A, W, H, 1 + 0.06 * p, 1 + 0.06 * p);
    if (meia > 1) { ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - meia, 0, meia * 2, H); ctx.clip(); const z = 1.1 - 0.1 * ss(0.2, 1, p); centrado(ctx, B, W, H, z, z); ctx.restore(); }
    ctx.globalCompositeOperation = 'lighter';
    const luz = ss(0, 0.25, p) * (1 - ss(0.7, 1, p));
    for (const lado of [-1, 1]) {
      const cx = W / 2 + lado * meia, larg = W * (0.1 + 0.16 * luz);
      const g = ctx.createLinearGradient(cx - larg, 0, cx + larg, 0);
      g.addColorStop(0, 'rgba(255,150,30,0)'); g.addColorStop(0.36, `rgba(255,176,64,${0.5 * luz})`); g.addColorStop(0.5, `rgba(255,250,226,${luz})`); g.addColorStop(0.64, `rgba(255,176,64,${0.5 * luz})`); g.addColorStop(1, 'rgba(255,150,30,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - larg, 0, larg * 2, H);
    }
    for (let i = 0; i < 170; i++) {
      const lado = i % 2 ? 1 : -1, px = W / 2 + lado * meia + (rnd(i * 1.7) - 0.5) * W * 0.34, py = ((rnd(i * 2.3 + 4) + p * (0.5 + rnd(i * 3.1))) % 1.1) * H;
      pontoDeLuz(ctx, px, py, m * (0.003 + 0.013 * rnd(i * 5.3) ** 3), luz * (0.45 + 0.55 * Math.sin(p * 40 + i * 1.9) ** 2));
    }
  } else if (tipo === 'chuva-de-luz') {
    const z = p < 0.36 ? 1 + 0.25 * p : 1.12 - 0.12 * ss(0.36, 1, p);
    centrado(ctx, p < 0.36 ? A : B, W, H, z, z);
    const flash = p < 0.36 ? ss(0.12, 0.36, p) : 1 - ss(0.36, 0.62, p);
    ctx.fillStyle = `rgba(255,250,236,${flash})`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const cai = ss(0.3, 0.48, p) * (1 - ss(0.72, 1, p));
    for (let i = 0; i < 120; i++) {
      const perto = rnd(i * 7.7) ** 2, px = rnd(i * 1.3 + 2) * W, py = (rnd(i * 2.9) * 1.2 - 0.35 + (p - 0.3) * (0.5 + perto)) * H;
      pontoDeLuz(ctx, px, py, m * (0.006 + 0.07 * perto), cai * (0.75 - 0.4 * perto));
    }
  } else if (tipo === 'faixa-diagonal') {
    // a fita atravessa da direita para a esquerda, cobre a tela inteira no meio e leva a cena antiga embora
    const ang = -0.42, diag = Math.hypot(W, H), alt = diag * 1.35, comp = diag * 1.12;
    const u = p < 0.5 ? 0.5 * (1 - (1 - 2 * p) ** 1.6) : 0.5 + 0.5 * (2 * p - 1) ** 1.6;
    const cx = W / 2 + (0.5 - u) * 2 * (comp / 2 + diag * 0.56), tras = comp / 2;
    ctx.drawImage(A, 0, 0);
    ctx.save(); ctx.translate(cx, H / 2); ctx.rotate(ang);
    ctx.save(); ctx.beginPath(); ctx.rect(0, -alt, diag * 3, alt * 2); ctx.clip(); ctx.rotate(-ang); ctx.translate(-cx, -H / 2); ctx.drawImage(B, 0, 0); ctx.restore();
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = m * 0.06;
    const pano = ctx.createLinearGradient(-tras, 0, tras, 0);
    for (let k = 0; k <= 14; k++) { const v = 0.5 + 0.5 * Math.sin(k * 2.1 + 0.6); pano.addColorStop(k / 14, `rgb(${Math.round(150 + 78 * v)},${Math.round(6 + 16 * v)},${Math.round(12 + 14 * v)})`); }
    ctx.fillStyle = pano; ctx.fillRect(-tras, -alt, tras * 2, alt * 2); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    for (const lado of [-1, 1]) {
      const e = m * 0.07, x0 = lado * (tras - e * 1.6) - e / 2, ouro = ctx.createLinearGradient(x0, 0, x0 + e, 0);
      ouro.addColorStop(0, '#c98a00'); ouro.addColorStop(0.3, '#ffd21f'); ouro.addColorStop(0.5, '#fff3b0'); ouro.addColorStop(0.7, '#ffcf12'); ouro.addColorStop(1, '#b87600');
      ctx.fillStyle = ouro; ctx.fillRect(x0, -alt, e, alt * 2);
    }
    ctx.restore();
  } else if (tipo === 'clarao-de-sirene') {
    const z = p < 0.45 ? 1 + 0.16 * ss(0, 0.45, p) : 1.14 - 0.14 * ss(0.45, 1, p);
    centrado(ctx, p < 0.45 ? A : B, W, H, z, z);
    ctx.globalCompositeOperation = 'lighter';
    // dois fachos girando como o giroflex, que se juntam no clarão
    for (const lado of [0, Math.PI]) {
      const a = lado + p * 9, cx = W / 2, cy = H * 0.42, R = Math.hypot(W, H);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(255,190,110,${0.9 * forte})`); g.addColorStop(0.4, `rgba(255,96,10,${0.45 * forte})`); g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.filter = `blur(${Math.round(m * 0.03)}px)`; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, -R * 0.3); ctx.lineTo(R, R * 0.3); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    const flash = p < 0.45 ? ss(0.2, 0.45, p) : 1 - ss(0.45, 0.85, p);
    const f = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.hypot(W, H) * 0.7);
    f.addColorStop(0, `rgba(255,252,240,${flash})`); f.addColorStop(0.55, `rgba(255,170,70,${flash})`); f.addColorStop(1, `rgba(255,90,10,${flash})`);
    ctx.fillStyle = f; ctx.fillRect(0, 0, W, H);
  } else {
    // duas folhas brancas entram com rastro, batem no meio (com quique e clarão) e abrem já com a cena nova
    const fecha = ss(0, 0.36, p), abre = ss(0.54, 1, p), quique = p > 0.42 && p < 0.52 ? Math.sin((p - 0.42) / 0.1 * Math.PI) * 0.018 : 0;
    const vao = Math.max(1 - fecha, abre) + quique, veloz = p < 0.36 || p > 0.54 ? Math.sin(Math.PI * Math.min(1, vao)) : 0;
    const z = 1 + 0.08 * (1 - abre); if (p < 0.4) ctx.drawImage(A, 0, 0); else centrado(ctx, B, W, H, z, z);
    for (const lado of [-1, 1]) borrao(ctx, 1 + 7 * veloz, (f) => {
      const x0 = W / 2 + lado * (W / 2) * (vao + f * 0.12 * veloz), g = ctx.createLinearGradient(x0, 0, x0 + lado * W * 0.52, 0);
      g.addColorStop(0, '#c9ced6'); g.addColorStop(0.015, '#ffffff'); g.addColorStop(0.1, '#f4f6f9'); g.addColorStop(0.55, '#ffffff'); g.addColorStop(1, '#dfe4ea');
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = m * 0.05; ctx.fillStyle = g; ctx.fillRect(lado < 0 ? x0 - W * 0.56 : x0, -10, W * 0.56, H + 20); ctx.restore();
      // almofadas rebaixadas da folha: sombra em cima e à esquerda, luz embaixo e à direita
      for (const [y0, y1] of [[0.05, 0.46], [0.54, 0.95]]) {
        const px = Math.min(x0 + lado * W * 0.07, x0 + lado * W * 0.43), lw = W * 0.36, py = H * y0, ph = H * (y1 - y0), e = Math.max(2, m * 0.012);
        const d = ctx.createLinearGradient(px, py, px + lw, py + ph); d.addColorStop(0, '#dde2e8'); d.addColorStop(0.5, '#f1f4f7'); d.addColorStop(1, '#fbfcfd'); ctx.fillStyle = d; ctx.fillRect(px, py, lw, ph);
        ctx.fillStyle = 'rgba(70,80,95,.32)'; ctx.fillRect(px, py, lw, e); ctx.fillRect(px, py, e, ph);
        ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(px, py + ph - e, lw, e); ctx.fillRect(px + lw - e, py, e, ph);
      }
    });
    const bate = p > 0.34 ? Math.max(0, 1 - (p - 0.34) / 0.16) : 0;
    if (bate > 0) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(W * 0.3, 0, W * 0.7, 0); g.addColorStop(0, 'rgba(255,226,150,0)'); g.addColorStop(0.5, `rgba(255,236,180,${bate})`); g.addColorStop(1, 'rgba(255,226,150,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  }
}

/** Clareia (f>0) ou escurece (f<0) uma cor #rrggbb. */
function tom(hex: string, f: number) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!m) return hex;
  const c = [m[1], m[2], m[3]].map((h) => parseInt(h, 16)).map((v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return `rgb(${c.join(',')})`;
}

/** O ponto mais "cheio" de uma letra (perto do meio da palavra): é por ali que a câmera entra na letra e a tela fica toda tomada. */
let ancoraGuardada: { chave: string; ax: number; ay: number; r: number } | null = null;
function ancoraDaPalavra(fonte: (n: number) => string) {
  if (ancoraGuardada?.chave === palavra) return ancoraGuardada;
  const fs = 100, w = Math.ceil(fs * Math.max(1, palavra.length) * 0.9 + 40), h = 160;
  const T = tela(10, w, h); T.x.clearRect(0, 0, w, h);
  T.x.font = fonte(fs); T.x.textAlign = 'center'; T.x.textBaseline = 'middle'; T.x.fillStyle = '#fff'; T.x.fillText(palavra, w / 2, h / 2);
  const d = T.x.getImageData(0, 0, w, h).data;
  const cheio = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 128;
  let melhor = { ax: 0, ay: 0, r: 0.05, nota: -1e9 };
  for (let y = 2; y < h; y += 2) for (let x = 2; x < w; x += 2) {
    if (!cheio(x, y)) continue;
    let r = 1;
    busca: for (; r < 30; r++) for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; if (!cheio(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r))) break busca; }
    const nota = r - 0.04 * Math.hypot(x - w / 2, y - h / 2);
    if (nota > melhor.nota) melhor = { ax: (x - w / 2) / fs, ay: (y - h / 2) / fs, r: r / fs, nota };
  }
  ancoraGuardada = { chave: palavra, ax: melhor.ax, ay: melhor.ay, r: melhor.r };
  return ancoraGuardada;
}

/**
 * Desenha a transição profissional `tipo`. Devolve false se o tipo não é dela (aí a transição comum segue).
 * `a`/`b` desenham as cenas direto em `ctx` (com a escala do motor já aplicada).
 */
/** Partes da cena B para as trocas em camadas (F-462): só o fundo e só a frente (produto, preço, textos) com fundo transparente. */
export type PartesDaCena = { fundo: () => void; frente: () => void };

export function desenharTransicaoPro(ctx: CanvasRenderingContext2D, tipo: string, p: number, a: () => void, b: () => void, partes?: PartesDaCena): boolean {
  if (!ehTransicaoPro(tipo)) return false;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  // fundo que o motor já pintou + as duas cenas, cada uma na sua tela
  const F = tela(0, W, H); F.x.drawImage(ctx.canvas, 0, 0);
  const A = tela(1, W, H); a(); A.x.drawImage(ctx.canvas, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(F.c, 0, 0); ctx.restore();
  const B = tela(2, W, H); b(); B.x.drawImage(ctx.canvas, 0, 0);
  let fundoB: Tela | null = null, frenteB: Tela | null = null;
  if (partes && (tipo === 'chacoalha-longa' || tipo === 'chacoalha-rapida')) {
    const limpar = (copia: boolean) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'copy'; if (copia) ctx.drawImage(F.c, 0, 0); else ctx.clearRect(0, 0, W, H); ctx.restore(); };
    limpar(true); partes.fundo(); const t1 = tela(16, W, H); t1.x.clearRect(0, 0, W, H); t1.x.drawImage(ctx.canvas, 0, 0); fundoB = t1.c;
    limpar(false); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.restore(); partes.frente();
    const t2 = tela(17, W, H); t2.x.clearRect(0, 0, W, H); t2.x.drawImage(ctx.canvas, 0, 0); frenteB = t2.c;
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const sem = Math.floor(p * 24);
  const pisca = (lim: number) => p > 0.3 && p < 0.7 && rnd(sem * 3.1 + 0.7) < lim;
  const cena = (troca: boolean) => ((p >= 0.5) !== troca ? B.c : A.c);
  try {
    switch (tipo) {
      case 'glitch': {
        const k = Math.pow(pico(p), 0.8);
        const G = tela(4, W, H);
        separarRGB(G.x, cena(pisca(0.35)), W, H, [[k * W * 0.04, 0], [0, 0], [-k * W * 0.04, k * H * 0.004]]);
        fatiar(ctx, G.c, W, H, sem, k * 0.2, Math.round(3 + k * 12));
        // riscos de cor do sinal quebrado
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < Math.round(k * 6); i++) {
          ctx.globalAlpha = 0.35 * k; ctx.fillStyle = ['#ff0040', '#00e5ff', '#ffffff'][i % 3];
          ctx.fillRect(0, rnd(sem * 9.7 + i) * H, W, (0.002 + rnd(sem * 4.3 + i) * 0.012) * H);
        }
        break;
      }
      case 'distorcao-rgb': {
        const k = Math.pow(Math.sin(Math.PI * p), 1.2);
        const M = tela(4, W, H); M.x.drawImage(A.c, 0, 0); M.x.globalAlpha = ss(0.35, 0.65, p); M.x.drawImage(B.c, 0, 0); M.x.globalAlpha = 1;
        const R = tela(5, W, H);
        separarRGB(R.x, M.c, W, H, [[k * W * 0.05, 0], [0, 0], [-k * W * 0.05, 0]], [1 + k * 0.09, 1 + k * 0.035, 1 - k * 0.02]);
        ondular(ctx, R.c, W, H, k * W * 0.03, 2.5, p * 14);
        break;
      }
      case 'glitch-blocos': {
        const k = Math.pow(pico(p), 0.7);
        const src = cena(pisca(0.4)), outra = src === A.c ? B.c : A.c;
        ctx.drawImage(src, 0, 0);
        const n = Math.round(4 + k * 28);
        for (let i = 0; i < n; i++) {
          const bw = (0.06 + rnd(sem * 2.1 + i * 5.3) * 0.4) * W, bh = (0.01 + rnd(sem * 6.7 + i * 2.9) * 0.07) * H;
          const sx = rnd(sem * 3.3 + i * 7.7) * (W - bw), sy = rnd(sem * 8.9 + i * 1.7) * (H - bh);
          const dx = sx + (rnd(sem * 1.9 + i * 9.1) - 0.5) * k * W * 0.35, dy = sy + (rnd(sem * 4.1 + i * 3.1) - 0.5) * k * H * 0.03;
          ctx.drawImage(rnd(i * 2.3 + sem) < 0.4 ? outra : src, sx, sy, bw, bh, dx, dy, bw, bh);
          if (rnd(i * 6.1 + sem * 0.3) < 0.3) {
            ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.55 * k; ctx.fillStyle = rnd(i + sem) < 0.5 ? '#00e5ff' : '#ff00aa';
            ctx.fillRect(dx, dy, bw, bh); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          }
        }
        break;
      }
      case 'swish-esquerda': case 'swish-direita': case 'swish-cima': case 'swish-baixo': {
        // chicote de câmera: arranca e freia forte (quíntica), borrão do tamanho da velocidade
        const E = p < 0.5 ? 16 * p ** 5 : 1 - (-2 * p + 2) ** 5 / 2;
        const v = (p < 0.5 ? 80 * p ** 4 : 80 * (1 - p) ** 4) / 5; // 0–1
        const hor = tipo === 'swish-esquerda' || tipo === 'swish-direita';
        const sinal = tipo === 'swish-esquerda' || tipo === 'swish-cima' ? -1 : 1;
        const dist = hor ? W : H, L = v * dist * 0.4;
        const G = tela(4, W, H); G.x.fillStyle = '#000'; G.x.fillRect(0, 0, W, H);
        borrao(G.x, 1 + Math.min(18, L / (dist * 0.015)), (f) => {
          const o = sinal * (E * dist + f * L);
          const [ax, ay, bx, by] = hor ? [o, 0, o - sinal * W, 0] : [0, o, 0, o - sinal * H];
          G.x.drawImage(A.c, ax, ay); G.x.drawImage(B.c, bx, by);
        });
        const z = 1 + 0.07 * Math.sin(Math.PI * p);
        centrado(ctx, G.c, W, H, z, z);
        break;
      }
      case 'zoom-blur': {
        const q = p < 0.5 ? p * 2 : (1 - p) * 2;
        const s = 1 + 2.4 * q ** 3, v = 7.2 * q ** 2 / 7.2;
        const src = p < 0.5 ? A.c : B.c;
        borrao(ctx, 1 + v * 16, (f) => { const k = s * (1 + v * 0.35 * (f + 0.5)); centrado(ctx, src, W, H, k, k); });
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * ss(0.6, 1, q); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'giro-blur': {
        const q = p < 0.5 ? p * 2 : (1 - p) * 2;
        const lado = p < 0.5 ? 1 : -1;
        const th = lado * (Math.PI / 2) * q ** 3, vel = q ** 2;
        const src = p < 0.5 ? A.c : B.c;
        const cobre = (t: number) => Math.max((W * Math.abs(Math.cos(t)) + H * Math.abs(Math.sin(t))) / W, (W * Math.abs(Math.sin(t)) + H * Math.abs(Math.cos(t))) / H) * 1.02;
        borrao(ctx, 1 + vel * 16, (f) => { const t = th - lado * f * vel * 0.5; const k = cobre(t); centrado(ctx, src, W, H, k, k, t); });
        break;
      }
      case 'esticar': {
        const q = p < 0.5 ? p * 2 : (1 - p) * 2;
        const src = p < 0.5 ? A.c : B.c;
        const sx = 1 + 3.5 * q ** 3, sy = 1 + 0.12 * q, v = q ** 2;
        borrao(ctx, 1 + v * 14, (f) => centrado(ctx, src, W, H, sx * (1 + v * 0.5 * (f + 0.5)), sy));
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 * ss(0.7, 1, q); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'onda': {
        const k = Math.sin(Math.PI * p);
        const M = tela(4, W, H); M.x.drawImage(A.c, 0, 0); M.x.globalAlpha = ss(0.3, 0.7, p); M.x.drawImage(B.c, 0, 0); M.x.globalAlpha = 1;
        const z = 1 + 0.06 * k;
        const Z = tela(5, W, H); centrado(Z.x, M.c, W, H, z, z);
        ondular(ctx, Z.c, W, H, k * W * 0.07, 3 + 2 * k, p * 18);
        break;
      }
      case 'vhs': {
        const k = Math.pow(pico(p), 0.6);
        const base = cena(pisca(0.45));
        const G = tela(4, W, H);
        const d = W * (0.003 + 0.014 * k);
        separarRGB(G.x, base, W, H, [[d, 0], [0, 0], [-d, 0]]);
        // linhas tremidas
        ctx.drawImage(G.c, 0, 0);
        const banda = Math.max(2, Math.round(H / 240));
        for (let y = 0; y < H; y += banda) {
          const j = (rnd(y * 0.37 + sem * 17.1) - 0.5) * k * W * 0.012;
          if (Math.abs(j) > 0.5) ctx.drawImage(G.c, 0, y, W, Math.min(banda, H - y), j, y, W, Math.min(banda, H - y));
        }
        // faixa de "tracking" descendo
        const ty = ((p * 1.6 + 0.2) % 1) * H, th = H * 0.07;
        ctx.drawImage(G.c, 0, ty, W, Math.min(th, H - ty), k * W * 0.08, ty, W, Math.min(th, H - ty));
        // chiado
        const tw = 128, tH = Math.round((128 * H) / W);
        const R = tela(6, tw, tH), img = R.x.createImageData(tw, tH);
        for (let i = 0; i < tw * tH; i++) { const g = rnd(i * 0.013 + sem * 1.31) * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g; img.data[i * 4 + 3] = 255; }
        R.x.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.15 + 0.45 * k; ctx.drawImage(R.c, 0, 0, W, H);
        ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45 * k; ctx.drawImage(R.c, 0, ty / (H / tH), tw, th / (H / tH), 0, ty, W, th);
        // linhas de varredura
        ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.25 + 0.2 * k; ctx.fillStyle = '#333';
        for (let y = 0; y < H; y += banda * 2) ctx.fillRect(0, y, W, banda);
        break;
      }
      case 'pixelar': {
        const k = pico(p) ** 1.4;
        const tam = 1 + k * (W / 14);
        const tw = Math.max(1, Math.ceil(W / tam)), tH = Math.max(1, Math.ceil(H / tam));
        const P = tela(6, tw, tH);
        P.x.drawImage(A.c, 0, 0, tw, tH); P.x.globalAlpha = ss(0.42, 0.58, p); P.x.drawImage(B.c, 0, 0, tw, tH); P.x.globalAlpha = 1;
        ctx.imageSmoothingEnabled = false; ctx.drawImage(P.c, 0, 0, tw, tH, 0, 0, tw * tam, tH * tam); ctx.imageSmoothingEnabled = true;
        break;
      }
      case 'vazamento-luz': {
        const k = Math.sin(Math.PI * p);
        ctx.drawImage(A.c, 0, 0); ctx.globalAlpha = ss(0.3, 0.7, p); ctx.drawImage(B.c, 0, 0);
        ctx.globalCompositeOperation = 'screen';
        const manchas: [number, number, number, string][] = [
          [-0.3 + 1.6 * p, 0.25, 0.75, '255,110,20'], [1.2 - 1.5 * p, 0.6, 0.65, '255,40,30'], [-0.1 + 1.2 * p, 0.85, 0.55, '255,200,110'],
        ];
        for (const [mx, my, r, c] of manchas) {
          const g = ctx.createRadialGradient(mx * W, my * H, 0, mx * W, my * H, r * H);
          g.addColorStop(0, `rgba(${c},0.95)`); g.addColorStop(0.45, `rgba(${c},0.45)`); g.addColorStop(1, `rgba(${c},0)`);
          ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        ctx.globalAlpha = 0.5 * k ** 3; ctx.fillStyle = '#fff6e0'; ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'tremor': {
        const corte = 0.25;
        const G = tela(4, W, H); G.x.fillStyle = '#000'; G.x.fillRect(0, 0, W, H);
        let d = 0;
        if (p < corte) {
          const q = p / corte, z = 1 + 0.18 * q * q;
          centrado(G.x, A.c, W, H, z, z); d = q * q * W * 0.015;
        } else {
          const q = (p - corte) / (1 - corte), cai = (1 - q) ** 2;
          const z = 1.14 - 0.14 * (1 - (1 - q) ** 3);
          const sx = (rnd(sem * 2.7) - 0.5) * 2 * cai * W * 0.06, sy = (rnd(sem * 5.9) - 0.5) * 2 * cai * H * 0.035;
          centrado(G.x, B.c, W, H, z, z, (rnd(sem * 1.3) - 0.5) * cai * 0.05, sx, sy); d = cai * W * 0.025;
        }
        separarRGB(ctx, G.c, W, H, [[d, 0], [0, 0], [-d, 0]]);
        const flash = p < corte ? 0 : 1 - ss(corte, corte + 0.18, p);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * flash; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'fita-tripla': {
        // cena aproxima (A) e afasta (B) com borrão e esticada: a distorção do concorrente
        const ida = p < 0.5, q = ida ? ss(0, 0.5, p) : 1 - ss(0.5, 1, p);
        const s = 1 + 0.9 * q * q, src = ida ? A.c : B.c;
        borrao(ctx, 1 + q * 12, (f) => { const k = s * (1 + 0.12 * q * (f + 0.5)); centrado(ctx, src, W, H, k * (1 + 0.2 * q), k); });
        // uma fita vermelha entra, vira três, a câmera chega perto e elas saem com rastro
        const D = Math.hypot(W, H), e1 = ss(0, 0.2, p), e2 = ss(0.16, 0.42, p), z = 1 + 0.55 * pico(p);
        const hUm = H * 0.12, hCheio = D * 0.4;
        ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.21); ctx.scale(z * 1.1, z);
        for (let i = -1; i <= 1; i++) {
          const sai = ss(0.56 + (i + 1) * 0.05, 0.82 + (i + 1) * 0.05, p);
          const h = (hUm + (hCheio - hUm) * e2) * (1 - 0.75 * sai), y = i * e2 * D * 0.34;
          const x0 = -D * 0.8 + sai * D * 1.7, x1 = -D * 0.6 + D * 1.3 * e1 + sai * D * 1.8;
          if (e1 <= 0 || x1 <= x0) continue;
          const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
          g.addColorStop(0, '#6e0006'); g.addColorStop(0.14, '#dc1219'); g.addColorStop(0.5, '#ff3b2c'); g.addColorStop(0.86, '#cf0e16'); g.addColorStop(1, '#5e0005');
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 + h * 0.06, y - h / 2 + h * 0.08, x1 - x0, h);
          ctx.fillStyle = g; ctx.fillRect(x0, y - h / 2, x1 - x0, h);
          ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x0, y - h / 2 + h * 0.07, x1 - x0, Math.max(2, h * 0.03));
          // rastro de velocidade (riscos)
          const vel = (1 - e1) + pico(sai);
          if (vel > 0.02) {
            for (let k = 0; k < 14; k++) {
              const yy = y + (rnd(k * 9.7 + i * 31) - 0.5) * h, len = D * (0.15 + 0.35 * rnd(k * 3.3 + i)) * vel;
              ctx.fillStyle = `rgba(255,${60 + 120 * rnd(k + i * 7)},${40 + 60 * rnd(k * 2.1)},${0.55 * Math.min(1, vel)})`;
              ctx.fillRect(x1, yy, len, Math.max(2, h * 0.015 * (1 + rnd(k * 5.1))));
              if (sai > 0) ctx.fillRect(x0 - len, yy, len, Math.max(2, h * 0.012));
            }
          }
        }
        ctx.restore();
        // aberração de cor no pico da aproximação
        const k = W * 0.012 * pico(p) ** 2;
        if (k > 0.5) { const G = tela(4, W, H); G.x.drawImage(ctx.canvas, 0, 0); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); separarRGB(ctx, G.c, W, H, [[k, 0], [0, 0], [-k, 0]]); }
        break;
      }
      case 'texto-gigante': {
        // F-459 — igual ao concorrente: a palavra 3D (extrudada, com brilho) vem para a câmera com borrão de movimento, TOMA A TELA
        // (a câmera entra DENTRO da letra), volta para o seu lugar na cena nova e, no impacto, a tela inteira CHACOALHA
        // (fundo, produto e texto juntos), com borrão do tremor, separação de cor e clarão do impacto.
        const fonte = (n: number) => `900 ${n}px Impact, "Arial Black", sans-serif`;
        ctx.font = fonte(100);
        const fs = Math.min(H * 0.15, ((W * 0.84) / Math.max(1, ctx.measureText(palavra).width)) * 100);
        const an = ancoraDaPalavra(fonte), ax = an.ax * fs, ay = an.ay * fs;
        const sMax = (Math.hypot(W, H) * 0.62) / Math.max(1.5, an.r * fs);
        const POUSO = 0.7, dp = 1 / 48;
        const mola = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
        const idaDe = (q: number) => ss(0.08, 0.44, q), voltaDe = (q: number) => 1 - (1 - ss(0.5, POUSO, q)) ** 3;
        const estado = (q: number) => {
          if (q < 0.5) {
            const s0 = Math.max(0.001, 0.72 * mola(ss(0, 0.1, q))), ida = idaDe(q);
            const s = s0 * Math.pow(sMax / 0.72, ida ** 2.3), c = ida ** 0.6;
            const x0 = W / 2 + ax * s0, y0 = H / 2 + ay * s0;
            return { s, px: x0 + (W / 2 - x0) * c, py: y0 + (H / 2 - y0) * c };
          }
          const u = voltaDe(q), k = Math.min(1, Math.max(0, (q - POUSO) / 0.16));
          const s = Math.exp(Math.log(sMax) * (1 - u) ** 1.7) * (1 - 0.1 * Math.sin(k * Math.PI * 2) * (1 - k));
          return { s, px: W / 2 + ax * u, py: H / 2 + (H * 0.2 + ay - H / 2) * u };
        };
        const palavra3D = (x: Ctx, s: number, px: number, py: number) => {
          x.save(); x.translate(px, py); x.scale(s, s); x.translate(-ax, -ay);
          x.font = fonte(fs); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
          const camadas = s > 5 ? 4 : 12, prof = fs * 0.14;
          for (let i = camadas; i >= 1; i--) {
            const t = i / camadas;
            if (i === camadas) { x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = Math.min(60, fs * 0.25 * s); x.shadowOffsetY = Math.min(40, fs * 0.08 * s); }
            x.fillStyle = x.strokeStyle = tom(corTexto, -0.5 - 0.3 * t); x.lineWidth = fs * 0.07;
            x.strokeText(palavra, prof * 0.35 * t, prof * t); x.fillText(palavra, prof * 0.35 * t, prof * t);
            x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
          }
          x.lineWidth = fs * 0.07; x.strokeStyle = tom(corTexto, -0.68); x.strokeText(palavra, 0, 0);
          const g = x.createLinearGradient(0, -fs * 0.42, 0, fs * 0.42);
          g.addColorStop(0, tom(corTexto, 0.6)); g.addColorStop(0.46, tom(corTexto, 0.1)); g.addColorStop(0.54, tom(corTexto, -0.12)); g.addColorStop(1, tom(corTexto, -0.4));
          x.fillStyle = g; x.fillText(palavra, 0, 0);
          x.lineWidth = Math.max(1 / s, fs * 0.012); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.strokeText(palavra, 0, -fs * 0.006);
          // reflexo que corre pela letra (só onde já tem letra)
          x.globalCompositeOperation = 'source-atop';
          const c = -fs * 4 + fs * 8 * p, b = x.createLinearGradient(c - fs, -fs, c + fs, fs);
          b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(0.5, 'rgba(255,255,255,0.5)'); b.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = b; x.fillRect(-fs * 20, -fs * 3, fs * 40, fs * 6);
          x.restore();
        };
        // 1) a cena: A é empurrada para a câmera; B chega de perto e assenta — as duas com borrão de zoom
        const C = tela(13, W, H); C.x.fillStyle = '#000'; C.x.fillRect(0, 0, W, H);
        const zA = (q: number) => 1 + 0.55 * idaDe(q) ** 1.6, zB = (q: number) => 1 + 0.5 * (1 - voltaDe(q)) ** 2;
        const naCena = (src: Tela, z: number, v: number) =>
          borrao(C.x, 1 + Math.min(12, v * 60), (f) => { const kk = z * (1 + v * (f + 0.5)); centrado(C.x, src, W, H, kk, kk); });
        if (p < 0.47) { naCena(A.c, zA(p), Math.abs(zA(p) - zA(p - dp)) * 1.5); C.x.fillStyle = `rgba(0,0,0,${0.35 * idaDe(p)})`; C.x.fillRect(0, 0, W, H); }
        else naCena(B.c, zB(p), Math.abs(zB(Math.max(0.5, p - dp)) - zB(p)) * 1.5);
        // 2) a palavra 3D com borrão de movimento de verdade (média de cópias entre o quadro anterior e o atual)
        const e1 = estado(p), e0 = estado(Math.max(0, p - dp));
        const T = tela(11, W, H); T.x.clearRect(0, 0, W, H); palavra3D(T.x, e1.s, e1.px, e1.py);
        const razao = e0.s / e1.s, mx = e0.px - e1.px, my = e0.py - e1.py;
        const n = 1 + Math.min(16, Math.round(Math.abs(Math.log(razao)) * 24 + Math.hypot(mx, my) / (W * 0.01)));
        const TB = tela(12, W, H); TB.x.clearRect(0, 0, W, H); TB.x.globalCompositeOperation = 'lighter'; TB.x.globalAlpha = 1 / n;
        for (let j = 0; j < n; j++) {
          const f = n === 1 ? 0 : j / (n - 1), kk = Math.pow(razao, f);
          TB.x.save(); TB.x.translate(e1.px + mx * f, e1.py + my * f); TB.x.scale(kk, kk); TB.x.translate(-e1.px, -e1.py); TB.x.drawImage(T.c, 0, 0); TB.x.restore();
        }
        TB.x.globalAlpha = 1; TB.x.globalCompositeOperation = 'source-over';
        C.x.globalAlpha = ss(0, 0.04, p) * (1 - ss(0.9, 1, p)); C.x.drawImage(TB.c, 0, 0); C.x.globalAlpha = 1;
        // 3) o impacto: a TELA INTEIRA chacoalha (com borrão do tremor e separação de cor) e dá um clarão
        if (p > POUSO) {
          const k = (p - POUSO) / (1 - POUSO);
          const sacode = (q: number): [number, number, number] => {
            const sm = Math.floor(q * 24), a = (1 - Math.max(0, (q - POUSO) / (1 - POUSO))) ** 1.6;
            return [W * 0.055 * a * (rnd(sm * 7.3 + 1) * 2 - 1), H * 0.03 * a * (rnd(sm * 3.9 + 2) * 2 - 1), 0.04 * a * (rnd(sm * 5.1 + 3) * 2 - 1)];
          };
          const [dx, dy, th] = sacode(p), [dx0, dy0, th0] = sacode(Math.max(POUSO, p - 1 / 24));
          const z = 1.02 + 2.2 * Math.max(Math.abs(dx) / W, Math.abs(dy) / H, Math.abs(dx0) / W, Math.abs(dy0) / H) + Math.max(Math.abs(th), Math.abs(th0)) * 1.9;
          const G = tela(14, W, H); G.x.fillStyle = '#000'; G.x.fillRect(0, 0, W, H);
          borrao(G.x, 6, (f) => { const t = f + 0.5; centrado(G.x, C.c, W, H, z, z, th0 + (th - th0) * t, dx0 + (dx - dx0) * t, dy0 + (dy - dy0) * t); });
          const cs = Math.hypot(dx, dy) * 0.3;
          if (cs > 0.5) separarRGB(ctx, G.c, W, H, [[cs, 0], [0, 0], [-cs, cs * 0.3]]); else ctx.drawImage(G.c, 0, 0);
          const fl = 1 - ss(0, 0.22, k);
          if (fl > 0) {
            const g = ctx.createRadialGradient(W / 2, H * 0.2, 0, W / 2, H * 0.2, H * 0.6);
            g.addColorStop(0, `rgba(255,255,255,${0.6 * fl})`); g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
          }
        } else ctx.drawImage(C.c, 0, 0);
        break;
      }
      case 'aproximacao': {
        if (p < 0.4) {
          const t = ss(0, 0.4, p), k = 1 - 0.35 * t;
          borrao(ctx, 1 + t * 8, (f) => { const kk = k * (1 - 0.06 * t * (f + 0.5)); centrado(ctx, A.c, W, H, kk, kk); });
          ctx.fillStyle = `rgba(0,0,0,${0.6 * t})`; ctx.fillRect(0, 0, W, H);
        } else {
          const t = (p - 0.4) / 0.6, u = Math.min(1, t / 0.45);
          centrado(ctx, A.c, W, H, 0.65, 0.65); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
          const quique = t > 0.45 ? Math.sin(((t - 0.45) / 0.55) * Math.PI * 3) * 0.05 * (1 - (t - 0.45) / 0.55) : 0;
          const k = 1 + 3 * (1 - u) ** 3 - quique;
          const tr = t > 0.45 && t < 0.75 ? (rnd(sem * 1.7) - 0.5) * W * 0.05 * (1 - (t - 0.45) / 0.3) : 0;
          borrao(ctx, 1 + (1 - u) * 10, (f) => { const kk = k * (1 + 0.1 * (1 - u) * (f + 0.5)); centrado(ctx, B.c, W, H, kk, kk, 0, tr, tr * 0.6); });
          if (t > 0.45) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - ss(0.45, 0.62, t))})`; ctx.fillRect(0, 0, W, H); }
        }
        break;
      }
      case 'atravessar': {
        const tB = ss(0.3, 1, p), kB = 0.12 + 0.88 * (1 - (1 - tB) ** 3);
        if (tB > 0) borrao(ctx, 1 + (1 - tB) * 10, (f) => { const kk = kB * (1 + 0.15 * (1 - tB) * (f + 0.5)); centrado(ctx, B.c, W, H, kk, kk); });
        const tA = ss(0, 0.65, p), kA = Math.exp(Math.log(9) * tA * tA), aA = 1 - ss(0.3, 0.62, p);
        if (aA > 0) {
          const G = tela(4, W, H); G.x.clearRect(0, 0, W, H);
          borrao(G.x, 1 + tA * 14, (f) => { const kk = kA * (1 + 0.25 * tA * (f + 0.5)); centrado(G.x, A.c, W, H, kk, kk); });
          ctx.globalAlpha = aA; ctx.drawImage(G.c, 0, 0); ctx.globalAlpha = 1;
        }
        const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, H * 0.5);
        g.addColorStop(0, `rgba(255,255,255,${0.7 * pico(p) ** 2})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'queimar-filme': {
        const k = pico(p) ** 1.3;
        ctx.drawImage(cena(false), 0, 0);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const cx = W * (0.15 + 0.7 * rnd(i * 7.3)) + Math.sin(p * 6 + i) * W * 0.1, cy = H * (0.1 + 0.8 * rnd(i * 3.9 + 1)) + Math.cos(p * 5 + i) * H * 0.05;
          const r = W * (0.25 + 1.1 * k) * (0.7 + 0.5 * rnd(i * 2.2));
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, `rgba(255,240,200,${0.9 * k})`); g.addColorStop(0.35, `rgba(255,140,30,${0.75 * k})`); g.addColorStop(0.7, `rgba(200,30,0,${0.45 * k})`); g.addColorStop(1, 'rgba(120,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(255,250,235,${ss(0.7, 1, k)})`; ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'raio-de-luz': {
        const D = Math.hypot(W, H), pos = -D * 0.6 + entraSai(p) * D * 1.2;
        ctx.drawImage(A.c, 0, 0);
        ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(0.35); ctx.beginPath(); ctx.rect(-D, -D, pos + D, 2 * D); ctx.clip();
        ctx.rotate(-0.35); ctx.translate(-W / 2, -H / 2); ctx.drawImage(B.c, 0, 0); ctx.restore();
        ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(0.35); ctx.globalCompositeOperation = 'lighter';
        const lw = W * 0.5 * (0.4 + pico(p)), g = ctx.createLinearGradient(pos - lw, 0, pos + lw, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,230,180,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.95)'); g.addColorStop(0.58, 'rgba(255,230,180,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(pos - lw, -D, lw * 2, 2 * D); ctx.restore();
        ctx.fillStyle = `rgba(255,255,255,${0.25 * pico(p) ** 2})`; ctx.fillRect(0, 0, W, H);
        break;
      }
      case 'black-imbativel': {
        // Cópia quadro a quadro da troca "BLACK IMBATÍVEL" (q = quadro do concorrente, 30 fps):
        // q9→10.5 a cena A fica "zonza": gira ~15°, aproxima e borra na diagonal; q10.5 vira a cena B já CAÍDA (~17% para baixo,
        // aproximada, borrão vertical e leve ondulação — as correntes entortam); q11→16 sobe de volta com rastro vertical;
        // q16→23 ainda treme (fundo e produto juntos), cada vez menos, até parar.
        const q = curva([[0, 9], [0.22, 10.5], [0.27, 11], [0.55, 16], [1, 23]], p);
        const S = tela(13, W, H), O = tela(14, W, H);
        if (q < 10.5) {
          const e = ss(9, 10.5, q), v = ss(9, 10.2, q);
          borrao(ctx, 6 + Math.round(v * 16), (f) => {
            const k = e + f * 0.9 * v;
            centrado(ctx, A.c, W, H, 1 + 0.5 * k, 1 + 0.5 * k, -0.27 * k, -W * 0.12 * k, H * 0.06 * k);
          });
        } else {
          const queda = (x: number) => H * curva([[10.5, 0.1], [11, 0.17], [12, 0.13], [13, 0.085], [14, 0.045], [15, 0.018], [16, 0]], x);
          const zoom = (x: number) => curva([[10.5, 1.35], [11, 1.22], [13, 1.1], [16, 1.03], [23, 1]], x);
          const giro = (x: number) => curva([[10.5, -0.14], [11, -0.04], [12, 0], [40, 0]], x);
          // tremor que morre: 3 sacudidas (vertical mais forte que a lateral)
          const tr = (x: number) => { const t = Math.max(0, x - 15.5), a = Math.exp(-t * 0.45) * (x > 15.5 ? 1 : 0); return [Math.sin(t * 2.6) * W * 0.012 * a, Math.sin(t * 2.6 + 1.3) * H * 0.02 * a] as const; };
          const dv = Math.abs(queda(q + 0.5) - queda(q - 0.5)) + H * 0.02 * (1 - ss(10.5, 12, q));
          const n = Math.min(14, 1 + Math.round(dv / (H * 0.006)));
          // ondulação horizontal enquanto cai (some até q13)
          const ond = 1 - ss(10.5, 13, q);
          let fonte: Tela = B.c;
          if (ond > 0.02) { O.x.clearRect(0, 0, W, H); ondular(O.x, B.c, W, H, W * 0.018 * ond, 3, q * 1.7); fonte = O.c; }
          S.x.drawImage(F.c, 0, 0);
          borrao(S.x, n, (f) => { const x = q + f * 0.9, z = zoom(x), [tx, ty] = tr(x); centrado(S.x, fonte, W, H, z, z, giro(x), tx, queda(x) + ty); });
          ctx.drawImage(S.c, 0, 0);
        }
        break;
      }
      case 'chacoalha-longa':
        chacoalharLongo(ctx, F.c, A.c, B.c, fundoB, frenteB, W, H, p);
        break;
      case 'chacoalha-rapida':
        chacoalharLongo(ctx, F.c, A.c, B.c, fundoB, frenteB, W, H, p, SAI_A_RAPIDA);
        break;
      case 'chicote-lateral': case 'chicote-diagonal': case 'cai-do-ceu': case 'soco-tremor': case 'giro-chicote':
      case 'glitter-dourado': case 'glitter-colorido': case 'swish-de-luz': case 'tremor-rgb': case 'chicote-vertical':
        chicotear(ctx, F.c, A.c, B.c, W, H, p, CHICOTES[tipo]);
        break;
      case 'coluna-de-luz': case 'chuva-de-luz': case 'faixa-diagonal': case 'clarao-de-sirene': case 'portas-brancas':
        trocarDoFundo(ctx, tipo, A.c, B.c, W, H, p);
        break;
      case 'cubo-3d': {
        const phi = -(Math.PI / 2) * entraSai(p), h = W / 2, D0 = W * 2.2, co = Math.cos(phi), si = Math.sin(phi);
        const proj = (x: number, z: number): [number, number] => { const X = x * co - z * si, Z = x * si + z * co, s = D0 / (Z + h + D0); return [W / 2 + X * s, s]; };
        const face = (src: Tela, ponto: (u: number) => [number, number], sombra: number) => {
          const N = 48;
          for (let i = 0; i < N; i++) {
            const [x0, s0] = proj(...ponto(i / N)), [x1, s1] = proj(...ponto((i + 1) / N));
            if (x1 <= x0) return;
            const hh = H * (s0 + s1) / 2, y = H / 2 - hh / 2;
            ctx.drawImage(src, (i / N) * W, 0, W / N, H, x0, y, x1 - x0 + 0.8, hh);
            if (sombra > 0.01) { ctx.fillStyle = `rgba(0,0,0,${sombra})`; ctx.fillRect(x0, y, x1 - x0 + 0.8, hh); }
          }
        };
        face(A.c, (u) => [-h + 2 * h * u, -h], 0.65 * (1 - co));
        face(B.c, (u) => [h, -h + 2 * h * u], 0.65 * (1 - Math.abs(si)));
        break;
      }
    }
  } finally {
    ctx.restore();
  }
  return true;
}
