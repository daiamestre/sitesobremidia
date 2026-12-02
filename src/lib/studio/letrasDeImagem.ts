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

// ---------- CORES E FRASE PRINCIPAL (dono, 02/12/2026) ----------
/** Opções do texto com letras do dono: cor da letra, do contorno e qual frase fica maior. */
export type OpcoesDeLetras = {
  /** cor da letra (face) da frase principal; vazio = amarelo da folha */
  cor?: string | null;
  /** cor do contorno e da lateral 3D (vermelho na folha) */
  contorno?: string | null;
  /** cor da letra das frases menores; vazio = branco */
  cor2?: string | null;
  /** F-382: cor do contorno das frases menores; vazio = a mesma da principal */
  contorno2?: string | null;
  /** F-382: tamanho das menores em relação à principal (padrão MENOR); com ele a principal NÃO cresce para alcançar a largura */
  menor?: number | null;
  /** F-382: letras mais apertadas e esticadas (frases do início/fim do vídeo, como o SUPER OFERTA) */
  compacto?: boolean | null;
  /** frase principal (maior): 'auto' = regra, 'igual' = todas do mesmo tamanho, número = aquela linha (0 = primeira) */
  destaque?: 'auto' | 'igual' | number | null;
};
export const COR_DA_LETRA = '#ffe600', COR_DO_CONTORNO = '#f40000', COR_DAS_MENORES = '#ffffff';
/** tamanho das frases menores em relação à principal */
export const MENOR = 0.68;
const LIGACAO = new Set(['DE', 'DO', 'DA', 'DOS', 'DAS', 'E', 'O', 'A', 'OS', 'AS', 'EM', 'NO', 'NA', 'NOS', 'NAS', 'COM', 'PARA', 'PRA', 'POR', 'PELO', 'PELA', 'SÓ', 'AO', 'AOS', 'À', 'ÀS', 'ATÉ', 'OU', 'UM', 'UMA']);
export type Papel = 'p' | 's' | 'n';

/** Regra de posicionamento: qual linha é a principal (p), quais são menores (s) ou todas iguais (n).
 *  Automática: a linha do PREÇO é a principal; linha que começa com ligação (DA SEMANA, DE HOJE) ou termina em ":" é menor. */
export function papeisDasLinhas(linhas: string[], destaque?: OpcoesDeLetras['destaque']): Papel[] {
  const n = linhas.length, igual = linhas.map((): Papel => 'n');
  if (n < 2 || destaque === 'igual') return igual;
  if (typeof destaque === 'number') return destaque >= 0 && destaque < n ? linhas.map((_, i) => (i === destaque ? 'p' : 's')) : igual;
  const preco = linhas.map((l) => /R\$|\d/.test(l));
  if (preco.some(Boolean) && !preco.every(Boolean)) return preco.map((p) => (p ? 'p' : 's'));
  const menor = linhas.map((l) => { const t = l.trim().toLocaleUpperCase('pt-BR'); return t.endsWith(':') || LIGACAO.has(t.split(/\s+/)[0]); });
  if (menor.some(Boolean) && !menor.every(Boolean)) return menor.map((s) => (s ? 's' : 'p'));
  return igual;
}

export type LetraMontada = { ch: string; x: number; y: number; w: number; h: number; giro: number; papel: Papel };
export type Montagem = { letras: LetraMontada[]; largura: number; altura: number };

/** Monta o bloco inteiro no estilo da foto. Medidas com o canto superior esquerdo do bloco em (0,0). */
export function montarBloco(linhas: string[], m: ModeloDeLetras, op?: OpcoesDeLetras | null): Montagem {
  const papeis = papeisDasLinhas(linhas, op?.destaque);
  const arr = linhas.map((l, i) => {
    const r = arranjarLinha(l, m, op?.compacto ? APERTO + 7 : APERTO);
    return { postas: r.postas, largura: r.largura, k: 1, papel: papeis[i] };
  }).filter((a) => a.postas.length);
  if (!arr.length) return { letras: [], largura: 1, altura: 1 };
  const princ = arr.filter((a) => a.papel === 'p');
  if (princ.length && princ.length < arr.length) {
    // frase principal maior; as outras menores. A principal cresce até ficar da largura das menores (até 45%).
    const kMenor = op?.menor && op.menor > 0.3 && op.menor <= 1 ? op.menor : null;
    arr.forEach((a) => { if (a.papel === 's') a.k = kMenor ?? MENOR; });
    if (kMenor) princ.forEach((a) => { a.k = 1; });
    else { const alvo = Math.max(Math.max(...princ.map((a) => a.largura)) * 0.94, ...arr.filter((a) => a.papel === 's').map((a) => a.largura * MENOR));
    princ.forEach((a) => { a.k = Math.max(1, Math.min(1.45, alvo / a.largura)); }); }
  } else {
    arr.forEach((a) => { a.papel = 'n'; });
    const maior = Math.max(...arr.map((a) => a.largura));
    // linha curta cresce um pouco (até 18%), como o bloco da foto
    arr.forEach((a) => { a.k = Math.min(1.18, (maior * 0.94) / a.largura); if (a.k < 1) a.k = 1; });
  }
  const bloco = Math.max(...arr.map((a) => a.largura * a.k));
  const alto = op?.compacto ? ALTO * 1.1 : ALTO; // F-382: compacto = letra mais esticada
  const CORPO = m.cap * 1.03;
  const ys: number[] = [];
  arr.forEach((a, i) => {
    if (!i) { ys.push(0); return; }
    const ant = arr[i - 1];
    const fundo = Math.max(0, ...ant.postas.map((p) => p.y + p.h)) * ant.k, topo = Math.max(...a.postas.map((p) => -p.y)) * a.k;
    const rabo = fundo > CORPO * 0.12, acento = topo > CORPO * a.k * 1.12; // cedilha/vírgula não é coberta; o acento pousa na lateral vermelha de cima
    const enc = Math.min(1, ant.k, a.k); // linha menor encaixa menos
    ys.push(ys[i - 1] + (fundo + topo - (rabo ? 4 : acento ? ENCAIXE + 10 : ENCAIXE) * enc) * alto);
  });
  const meio = ys[ys.length - 1] / 2;
  const X = (x: number) => x + (CRESCE / 2) * ((x * x) / bloco - x);
  const letras: LetraMontada[] = [];
  arr.forEach((a, i) => {
    const ox = (bloco - a.largura * a.k) / 2;
    for (const p of a.postas) {
      const x0 = X(ox + p.x * a.k), x1 = X(ox + (p.x + p.w) * a.k), f = 1 + CRESCE * ((ox + (p.x + p.w / 2) * a.k) / bloco - 0.5);
      const base = (ys[i] - meio) * f - ((x0 + x1) / 2) * SUBIDA; // linha de base no meio da letra
      letras.push({ ch: p.ch, x: x0, y: base + p.y * a.k * alto * f, w: x1 - x0, h: p.h * a.k * alto * f, giro: INCLINA, papel: a.papel });
    }
  });
  let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
  for (const l of letras) { const d = (l.w / 2) * l.giro * 0.4; ax = Math.min(ax, l.x); bx = Math.max(bx, l.x + l.w); ay = Math.min(ay, l.y - d); by = Math.max(by, l.y + l.h + d); }
  for (const l of letras) { l.x -= ax; l.y -= ay; }
  return { letras, largura: bx - ax, altura: by - ay };
}

/** Altura que o bloco ocupa numa caixa de largura `w`. */
export function alturaDoBloco(linhas: string[], m: ModeloDeLetras, w: number, op?: OpcoesDeLetras | null): number {
  const b = montarBloco(linhas, m, op);
  return (w * b.altura) / b.largura;
}

/** Quebra a frase em linhas como na foto (bloco compacto). Se o cliente apertou Enter, vale o que ele digitou. */
export function quebrarParaBloco(texto: string, m: ModeloDeLetras, op?: OpcoesDeLetras | null): string[] {
  const t = texto.trim().toLocaleUpperCase('pt-BR');
  if (t.includes('\n')) return t.split('\n');
  const pal = t.split(/\s+/).filter(Boolean);
  if (pal.length < 2 || pal.length > 9) return [t];
  let melhor = [t], nota = Infinity;
  for (let mask = 0; mask < 1 << (pal.length - 1); mask++) {
    const ls = [pal[0]];
    for (let i = 1; i < pal.length; i++) { if (mask & (1 << (i - 1))) ls.push(pal[i]); else ls[ls.length - 1] += ` ${pal[i]}`; }
    if (ls.length < 2 || ls.length > 4 || ls.some((l) => /R\$$/.test(l))) continue; // "R$" não se separa do valor
    const pp = papeisDasLinhas(ls, op?.destaque), b = montarBloco(ls, m, op);
    const larg = ls.map((l, i) => arranjarLinha(l, m).largura * (pp[i] === 's' ? MENOR / 0.8 : 1));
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

type RGB = [number, number, number];
function rgb(c: string | null | undefined): RGB | null {
  const t = (c ?? '').trim().replace('#', '');
  const h = t.length === 3 ? t.split('').map((x) => x + x).join('') : t;
  return /^[0-9a-f]{6}$/i.test(h) ? [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB : null;
}

/** Pinta a folha: o amarelo (letra) vira `face`, o vermelho (contorno e lateral) vira `borda`, mantendo luz e sombra.
 *  Branco (números, pontos) fica branco. `null` = não mexe naquela parte. */
export function recolorir(d: Uint8ClampedArray, face: RGB | null, borda: RGB | null): void {
  const tinta = (alvo: RGB, luz: number, ref: number, o: number) => {
    const t = luz / ref;
    if (t <= 1) return alvo[o] * t;
    return alvo[o] + (255 - alvo[o]) * Math.min(1, (t - 1) / (1 / ref - 1));
  };
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), c = mx - Math.min(r, g, b);
    const sat = c / mx;
    if (mx < 10 || sat < 0.03) continue; // branco, cinza e preto ficam
    // pixel de transição (borda suave entre letra e contorno): pinta na mesma proporção, sem sobrar fio rosado/amarelado
    const ws = sat >= 0.3 ? 1 : ((sat - 0.03) / 0.27) ** 2 * (3 - 2 * ((sat - 0.03) / 0.27));
    let mat = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
    mat *= 60; if (mat < 0) mat += 360;
    if (mat > 80 && mat < 300) continue;
    const y = mat >= 300 ? 0 : Math.max(0, Math.min(1, (mat - 14) / 12)), py = y * y * (3 - 2 * y); // quanto é amarelo
    const luz = (0.299 * r + 0.587 * g + 0.114 * b) / 255, cinza = luz * 255;
    for (let o = 0; o < 3; o++) {
      const orig = d[i + o];
      const a = face ? tinta(face, luz, 0.78, o) : orig, v = borda ? tinta(borda, luz, 0.286, o) : orig;
      const base = (face ? cinza : orig) * py + (borda ? cinza : orig) * (1 - py);
      d[i + o] = Math.round(base * (1 - ws) + (a * py + v * (1 - py)) * ws);
    }
  }
}

/** O R colado no $ ("R$ 49,90") faz parte do preço: pinta como número, não como letra. */
export function letraComoNumero(letras: LetraMontada[], i: number): boolean {
  const p = letras[i], q = letras[i + 1];
  return !!p && !!q && p.ch === 'R' && q.ch === '$' && q.x > p.x && q.x - (p.x + p.w) < p.w;
}

const PINTADAS = new Map<string, Promise<CanvasImageSource>>();
function pintada(modelo: string, folha: HTMLImageElement, face: string | null | undefined, borda: string | null | undefined, padraoFace: string): Promise<CanvasImageSource> {
  const fc = rgb(face) ?? rgb(padraoFace)!, bc = rgb(borda);
  const f = fc.join() === rgb(COR_DA_LETRA)!.join() ? null : fc, b = !bc || bc.join() === rgb(COR_DO_CONTORNO)!.join() ? null : bc;
  if (!f && !b) return Promise.resolve(folha);
  const chave = `${modelo}|${f}|${b}`;
  let p = PINTADAS.get(chave);
  if (!p) {
    p = Promise.resolve().then(() => {
      const cv = document.createElement('canvas');
      cv.width = folha.naturalWidth; cv.height = folha.naturalHeight;
      const g = cv.getContext('2d', { willReadFrequently: true });
      if (!g) return folha;
      g.drawImage(folha, 0, 0);
      const img = g.getImageData(0, 0, cv.width, cv.height);
      recolorir(img.data, f, b);
      g.putImageData(img, 0, 0);
      return cv;
    });
    PINTADAS.set(chave, p);
  }
  return p;
}

/** Desenha o bloco com as letras do modelo, no maior tamanho que cabe na caixa, centralizado. */
export async function desenharComLetras(linhas: string[], modelo: string, w: number, h: number, ss: number, op?: OpcoesDeLetras | null): Promise<HTMLCanvasElement | null> {
  const r = await carregar(modelo);
  if (!r) return null;
  const { m } = r;
  const b = montarBloco(linhas, m, op);
  const folhaP = await pintada(modelo, r.folha, op?.cor, op?.contorno, COR_DA_LETRA);
  const folhaS = b.letras.some((l) => l.papel === 's') ? await pintada(modelo, r.folha, op?.cor2, op?.contorno2 ?? op?.contorno, COR_DAS_MENORES) : folhaP;
  // o R do "R$" é número: mesma cor do $ e dos algarismos (face branca da folha + contorno escolhido)
  const comoNumero = b.letras.map((_, i) => letraComoNumero(b.letras, i));
  const folhaN = comoNumero.some(Boolean) ? await pintada(modelo, r.folha, '#ffffff', op?.contorno, COR_DA_LETRA) : folhaP;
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
  b.letras.forEach((p, i) => {
    const l = m.letras[p.ch];
    g.setTransform(1, -p.giro, 0, 1, ox + (p.x + p.w / 2) * k, oy + p.y * k);
    g.drawImage(comoNumero[i] ? folhaN : p.papel === 's' ? folhaS : folhaP, l.x, l.y, l.w, l.h, (-p.w / 2) * k, 0, p.w * k, p.h * k);
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  return out;
}
