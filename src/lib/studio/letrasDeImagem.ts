// SOBRE MÍDIA STUDIO — F-372: TEXTO COM AS LETRAS DO DONO (alfabeto enviado como imagem, 01/12/2026).
// As letras são os pixels ORIGINAIS da folha (scripts/studio/recortar-letras.mjs): digitou a frase, ela sai com as mesmas letras.

import medidasAmarela from './letras/oferta-amarela.json';

export type LetraDeImagem = {
  x: number; y: number; w: number; h: number;
  /** escala até a altura padrão da maiúscula */
  e: number;
  /** quanto a base da imagem fica acima (+) ou abaixo (-) da linha de base */
  b: number;
  /** contorno esquerdo e direito por faixa de altura */
  esq: (number | null)[]; dir: (number | null)[];
};
export type ModeloDeLetras = { cap: number; espaco: number; letras: Record<string, LetraDeImagem> };
export type LetraPosta = { ch: string; x: number; y: number; w: number; h: number };

/** medidas das letras de cada modelo (a imagem fica em public/studio/letras/<modelo>/folha.webp) */
export const MEDIDAS: Record<string, ModeloDeLetras> = { 'oferta-amarela': medidasAmarela as ModeloDeLetras };

const FOLGA = 3; // vão entre as letras (altura da maiúscula = 200)

/** Quanto a letra seguinte anda: pela FORMA das duas (letras inclinadas encaixam, sem buraco e sem atropelar). */
export function avanco(a: LetraDeImagem, b: LetraDeImagem, aperto = 0): number {
  const w = a.w * a.e;
  let m = -Infinity;
  for (let i = 0; i < a.dir.length; i++) {
    const d = a.dir[i];
    if (d == null) continue;
    for (let j = Math.max(0, i - 1); j <= Math.min(b.esq.length - 1, i + 1); j++) {
      const e = b.esq[j];
      if (e != null) m = Math.max(m, d - e);
    }
  }
  if (m === -Infinity) m = w * 0.8;
  return Math.max(m + FOLGA - aperto, w * 0.62);
}

/** Posição de cada letra da linha (linha de base em y=0). Sinal que não existe vira a letra sem acento; se nem assim, sai. */
export function arranjarLinha(texto: string, m: ModeloDeLetras, aperto = 0): { postas: LetraPosta[]; largura: number } {
  const postas: LetraPosta[] = [];
  let x = 0, fim = 0, ant: LetraDeImagem | null = null;
  for (const bruto of texto.toLocaleUpperCase('pt-BR')) {
    if (/\s/.test(bruto)) { x = fim + m.espaco * (aperto ? 0.55 : 1); ant = null; continue; }
    const ch = m.letras[bruto] ? bruto : bruto === '–' || bruto === '—' ? '-' : bruto.normalize('NFD')[0];
    const g = m.letras[ch];
    if (!g) continue;
    if (ant) x += avanco(ant, g, aperto);
    const w = g.w * g.e, h = g.h * g.e;
    postas.push({ ch, x, y: -g.b - h, w, h });
    fim = Math.max(fim, x + w);
    ant = g;
  }
  return { postas, largura: fim };
}

// ---------- MONTAGEM "SUPER OFERTA" (foto do dono, 01/12/2026) ----------
// letras ALTAS (não largas), coladas umas nas outras, linhas encaixadas, subindo para a direita e crescendo um pouco.
const ALTO = 1.55; // altura da letra em relação à largura
const APERTO = 11; // quanto uma letra entra na lateral da anterior
const ENCAIXE = 20; // quanto a linha de baixo entra na lateral 3D da de cima
const SUBIDA = Math.tan((6.5 * Math.PI) / 180); // a linha sobe
const INCLINA = Math.tan((2.6 * Math.PI) / 180); // a letra acompanha (ela já vem meio inclinada da folha)
const CRESCE = 0.13; // a ponta direita é maior que a esquerda

export type LetraMontada = { ch: string; x: number; y: number; w: number; h: number; giro: number };
export type Montagem = { letras: LetraMontada[]; largura: number; altura: number };

/** Monta o bloco inteiro no estilo da foto. Medidas com o canto superior esquerdo do bloco em (0,0). */
export function montarBloco(linhas: string[], m: ModeloDeLetras): Montagem {
  const arr = linhas.map((l) => {
    const r = arranjarLinha(l, m, APERTO);
    return { postas: r.postas, largura: r.largura, k: 1 };
  }).filter((a) => a.postas.length);
  if (!arr.length) return { letras: [], largura: 1, altura: 1 };
  const maior = Math.max(...arr.map((a) => a.largura));
  // linha curta cresce um pouco (até 18%), como o bloco da foto
  arr.forEach((a) => { a.k = Math.min(1.18, (maior * 0.94) / a.largura); if (a.k < 1) a.k = 1; });
  const bloco = Math.max(...arr.map((a) => a.largura * a.k));
  const CORPO = m.cap * 1.03;
  const ys: number[] = [];
  arr.forEach((a, i) => {
    if (!i) { ys.push(0); return; }
    const ant = arr[i - 1];
    const fundo = Math.max(0, ...ant.postas.map((p) => p.y + p.h)) * ant.k, topo = Math.max(...a.postas.map((p) => -p.y)) * a.k;
    const rabo = fundo > CORPO * 0.12, acento = topo > CORPO * a.k * 1.12; // cedilha/vírgula não é coberta; o acento pousa na lateral vermelha de cima
    ys.push(ys[i - 1] + (fundo + topo - (rabo ? 4 : acento ? ENCAIXE + 10 : ENCAIXE)) * ALTO);
  });
  const meio = ys[ys.length - 1] / 2;
  const X = (x: number) => x + (CRESCE / 2) * ((x * x) / bloco - x);
  const letras: LetraMontada[] = [];
  arr.forEach((a, i) => {
    const ox = (bloco - a.largura * a.k) / 2;
    for (const p of a.postas) {
      const x0 = X(ox + p.x * a.k), x1 = X(ox + (p.x + p.w) * a.k), f = 1 + CRESCE * ((ox + (p.x + p.w / 2) * a.k) / bloco - 0.5);
      const base = (ys[i] - meio) * f - ((x0 + x1) / 2) * SUBIDA; // linha de base no meio da letra
      letras.push({ ch: p.ch, x: x0, y: base + p.y * a.k * ALTO * f, w: x1 - x0, h: p.h * a.k * ALTO * f, giro: INCLINA });
    }
  });
  let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
  for (const l of letras) { const d = (l.w / 2) * l.giro * 0.4; ax = Math.min(ax, l.x); bx = Math.max(bx, l.x + l.w); ay = Math.min(ay, l.y - d); by = Math.max(by, l.y + l.h + d); }
  for (const l of letras) { l.x -= ax; l.y -= ay; }
  return { letras, largura: bx - ax, altura: by - ay };
}

/** Altura que o bloco ocupa numa caixa de largura `w`. */
export function alturaDoBloco(linhas: string[], m: ModeloDeLetras, w: number): number {
  const b = montarBloco(linhas, m);
  return (w * b.altura) / b.largura;
}

/** Quebra a frase em linhas como na foto (bloco compacto). Se o cliente apertou Enter, vale o que ele digitou. */
export function quebrarParaBloco(texto: string, m: ModeloDeLetras): string[] {
  const t = texto.trim().toLocaleUpperCase('pt-BR');
  if (t.includes('\n')) return t.split('\n');
  const pal = t.split(/\s+/).filter(Boolean);
  if (pal.length < 2 || pal.length > 9) return [t];
  let melhor = [t], nota = Infinity;
  for (let mask = 0; mask < 1 << (pal.length - 1); mask++) {
    const ls = [pal[0]];
    for (let i = 1; i < pal.length; i++) { if (mask & (1 << (i - 1))) ls.push(pal[i]); else ls[ls.length - 1] += ` ${pal[i]}`; }
    if (ls.length < 2 || ls.length > 4 || ls.some((l) => /R\$$/.test(l))) continue; // "R$" não se separa do valor
    const b = montarBloco(ls, m), larg = ls.map((l) => arranjarLinha(l, m).largura);
    const n = Math.abs(Math.log(b.largura / b.altura / 1.45)) + 0.55 * (1 - Math.min(...larg) / Math.max(...larg));
    if (n < nota) { nota = n; melhor = ls; }
  }
  return melhor;
}

function carregarFolha(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}

const FOLHAS = new Map<string, Promise<HTMLImageElement | null>>();
async function carregar(modelo: string) {
  let p = FOLHAS.get(modelo);
  if (!p) { p = carregarFolha(`/studio/letras/${modelo}/folha.webp`); FOLHAS.set(modelo, p); }
  const folha = await p;
  if (!folha) FOLHAS.delete(modelo); // falhou: tenta de novo na próxima vez
  return folha && MEDIDAS[modelo] ? { m: MEDIDAS[modelo], folha } : null;
}

/** Desenha o bloco com as letras do modelo, no maior tamanho que cabe na caixa, centralizado. */
export async function desenharComLetras(linhas: string[], modelo: string, w: number, h: number, ss: number): Promise<HTMLCanvasElement | null> {
  const r = await carregar(modelo);
  if (!r) return null;
  const { m, folha } = r;
  const b = montarBloco(linhas, m);
  const out = document.createElement('canvas');
  out.width = Math.round(w * ss);
  out.height = Math.round(h * ss);
  const g = out.getContext('2d');
  if (!g) return null;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  const k = Math.min(out.width / b.largura, out.height / b.altura);
  const ox = (out.width - b.largura * k) / 2, oy = (out.height - b.altura * k) / 2;
  // de cima para baixo e da esquerda para a direita: a letra da frente cobre a lateral da anterior
  for (const p of b.letras) {
    const l = m.letras[p.ch];
    g.setTransform(1, -p.giro, 0, 1, ox + (p.x + p.w / 2) * k, oy + p.y * k);
    g.drawImage(folha, l.x, l.y, l.w, l.h, (-p.w / 2) * k, 0, p.w * k, p.h * k);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  return out;
}
