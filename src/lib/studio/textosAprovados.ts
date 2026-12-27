// F-477: os 9 estilos de texto APROVADOS pelo dono (26/12/2026), desenhados letra por letra com o traço da fonte.
// Cada estilo é uma receita de camadas, do fundo para a frente. Cada camada é pintada em TODAS as letras antes da próxima,
// por isso as bordas se juntam. Medidas com a maiúscula = 200. As cores seguem o que o user escolher.
import type { Montagem, ModeloDeLetras, OpcoesDeLetras } from './letrasDeImagem';

/** cor da camada: fixa, ou ligada à cor da letra ('c') ou do contorno ('b'), e aí muda junto quando o user troca */
type Cor = [liga: 'c' | 'b' | 'x', hex: string];
type Tinta = { cores: Cor[]; em?: number[] };
type Camada =
  | { t: 'brilhoFora'; tinta: Tinta; larg: number; sopro: number; dy?: number; alfa?: number }
  | { t: 'fundo3d'; tinta: Tinta; longe?: Tinta; larg: number; dx?: number; dy: number; fuga?: number }
  | { t: 'borda'; tinta: Tinta; larg: number; dy?: number }
  | { t: 'face'; tinta: Tinta }
  | { t: 'listras'; tinta: Tinta; passo: number; larg: number; dentro: number }
  | { t: 'linhaDentro'; tinta: Tinta; larg: number; alfa?: number }
  | { t: 'sombraDentro'; tinta: Tinta; encolhe: number; sopro: number; vezes?: number; alfa?: number }
  | { t: 'luz'; tinta: Tinta; larg: number; dx: number; dy: number; alfa?: number }
  | { t: 'reflexo'; tinta: Tinta; passo: number; ang: number }
  | { t: 'riscos'; tinta: Tinta; alfa?: number }
  | { t: 'sombraLonga'; tinta: Tinta; dx: number; dy: number; alfa?: number }
  | { t: 'quina'; tinta: Tinta; dx: number; dy: number; sopro?: number; alfa?: number };
type Receita = { cor: string; borda: string; camadas: Camada[] };

const T = (...cores: Cor[]): Tinta => ({ cores });
const c = (h: string): Cor => ['c', h], b = (h: string): Cor => ['b', h], x = (h: string): Cor => ['x', h];
const LUZ: Camada = { t: 'luz', tinta: T(x('#ffffff')), larg: 10, dx: 5, dy: 8, alfa: 0.75 };

const BARON: Receita = { cor: '#ffd24a', borda: '#8f150b', camadas: [
  { t: 'fundo3d', tinta: T(b('#7a1108')), larg: 80, dy: 17 }, { t: 'borda', tinta: T(b('#e8842c')), larg: 80 },
  { t: 'borda', tinta: T(b('#8f150b')), larg: 61 }, { t: 'borda', tinta: T(b('#b8421a')), larg: 14, dy: 7 },
  { t: 'face', tinta: T(c('#fffbe0'), c('#ffe9a0'), c('#f2a93a')) }, LUZ] };
const SUPER: Receita = { cor: '#7fd4ff', borda: '#1c3fb8', camadas: [
  { t: 'fundo3d', tinta: T(b('#0a1a66')), larg: 69, dy: 19 }, { t: 'borda', tinta: T(x('#ffffff')), larg: 69 },
  { t: 'borda', tinta: T(b('#1c3fb8')), larg: 47 }, { t: 'face', tinta: T(c('#e9fbff'), c('#7fd4ff'), c('#7a6bf0')) }, LUZ] };
const BONBON: Receita = { cor: '#ffe100', borda: '#8a0f9c', camadas: [
  { t: 'fundo3d', tinta: T(b('#4d0058')), larg: 80, dy: 19 }, { t: 'borda', tinta: T(b('#d63fe0')), larg: 80 },
  { t: 'borda', tinta: T(b('#8a0f9c')), larg: 61 }, { t: 'borda', tinta: T(c('#c25a00')), larg: 12, dy: 7 },
  { t: 'face', tinta: T(c('#fff34a'), c('#ffe100'), c('#ff9d00')) }, LUZ] };
const PRALINES: Receita = { cor: '#ffffff', borda: '#0e5cb0', camadas: [
  { t: 'fundo3d', tinta: T(b('#052c66')), larg: 75, dy: 19 }, { t: 'borda', tinta: T(b('#0e5cb0')), larg: 75 },
  { t: 'borda', tinta: T(x('#ffffff')), larg: 42 }, { t: 'borda', tinta: T(b('#1a78d0')), larg: 19, dy: 5 },
  { t: 'face', tinta: T(c('#ffffff'), c('#ffffff'), c('#d5ecff')) }, LUZ] };

/** estilo → receita da frase principal e, quando o modelo tem duas, a das outras linhas */
export const RECEITAS: Record<string, [Receita, Receita?]> = {
  'bold-3d': [{ cor: '#e6e9ed', borda: '#f9a512', camadas: [
    { t: 'brilhoFora', tinta: T(x('#000000')), larg: 24, sopro: 22, dy: 56, alfa: 0.55 },
    { t: 'fundo3d', tinta: T(b('#f08a0c'), b('#d95f04')), longe: T(b('#c44a02'), b('#a83200')), larg: 28, dy: 50, fuga: 0.05 },
    { t: 'borda', tinta: T(b('#ffc624'), b('#f9a512')), larg: 28 },
    { t: 'face', tinta: T(c('#f1f3f6'), c('#e6e9ed'), c('#d3d9df')) }, { t: 'linhaDentro', tinta: T(x('#ffffff')), larg: 5 }] }],
  charlie: [{ cor: '#e63322', borda: '#ffffff', camadas: [
    { t: 'fundo3d', tinta: T(x('#20150d')), larg: 36, dx: 34, dy: 34 }, { t: 'borda', tinta: T(x('#20150d')), larg: 36 },
    { t: 'borda', tinta: T(b('#ffffff')), larg: 25 }, { t: 'face', tinta: T(c('#e63322')) },
    { t: 'listras', tinta: T(x('#ffffff')), passo: 14, larg: 3.2, dentro: 4 }] }],
  'cinema-3d': [{ cor: '#16262e', borda: '#49c7e6', camadas: [
    { t: 'brilhoFora', tinta: T(b('#49c7e6')), larg: 20, sopro: 46, dy: 5, alfa: 0.9 },
    { t: 'fundo3d', tinta: { cores: [x('#5a6168'), x('#f4f8fb'), x('#7d868e'), x('#d5dde3')], em: [0, 0.35, 0.6, 1] }, longe: T(x('#2b3036')), larg: 0, dx: -17, dy: 19 },
    { t: 'face', tinta: { cores: [c('#2d5a68'), c('#16262e'), c('#07090b')], em: [0, 0.45, 1] } },
    { t: 'linhaDentro', tinta: T(x('#e6f7ff')), larg: 3.6 }] }],
  'luz-3d': [{ cor: '#ffffff', borda: '#39c4e8', camadas: [
    { t: 'brilhoFora', tinta: T(b('#39c4e8')), larg: 43, sopro: 62 }, { t: 'fundo3d', tinta: T(b('#0b3f4d')), larg: 9, dy: 15 },
    { t: 'face', tinta: T(c('#ffffff')) }, { t: 'sombraDentro', tinta: T(b('#1b93b5')), encolhe: 4, sopro: 24, vezes: 2 },
    { t: 'linhaDentro', tinta: T(x('#d9fbff')), larg: 4.3 }] }],
  pipoca: [{ cor: '#ea2a35', borda: '#8c1014', camadas: [
    { t: 'fundo3d', tinta: T(x('#7a4a12')), larg: 80, dy: 7 }, { t: 'borda', tinta: T(x('#f0cf8c'), x('#d9a24e')), larg: 80 },
    { t: 'borda', tinta: T(x('#ffffff'), x('#fff3df')), larg: 66 }, { t: 'borda', tinta: T(b('#a3161b'), b('#7a0d10')), larg: 40 },
    { t: 'borda', tinta: T(x('#ffe9bd')), larg: 19 }, { t: 'borda', tinta: T(b('#8c1014')), larg: 10 },
    { t: 'face', tinta: T(c('#f0323c'), c('#e4232f')) }] }],
  cursiva: [{ cor: '#f1ead8', borda: '#7a1a2c', camadas: [
    { t: 'brilhoFora', tinta: T(b('#c0485e')), larg: 46, sopro: 26, alfa: 0.7 }, { t: 'fundo3d', tinta: T(b('#4d0a16')), larg: 46, dy: 9 },
    { t: 'borda', tinta: T(b('#a23a50'), b('#8a2438')), larg: 46 }, { t: 'borda', tinta: T(b('#861f33'), b('#6a1222')), larg: 37 },
    { t: 'borda', tinta: T(b('#56101c')), larg: 12, dy: 4 }, { t: 'face', tinta: T(c('#f7f1e2'), c('#e6dabd')) },
    { t: 'quina', tinta: T(x('#ffffff')), dx: 4, dy: 5, sopro: 3, alfa: 0.95 }, { t: 'quina', tinta: T(c('#b7a57c')), dx: -4, dy: -5, sopro: 4, alfa: 0.7 }] }],
  fofinho: [{ cor: '#fff48a', borda: '#a85550', camadas: [
    { t: 'brilhoFora', tinta: T(x('#ffffff')), larg: 66, sopro: 44 }, { t: 'borda', tinta: T(b('#a04c4a')), larg: 58 },
    { t: 'borda', tinta: T(b('#b5625a'), b('#a85550')), larg: 46 }, { t: 'borda', tinta: T(b('#d08f6c'), b('#b8685a')), larg: 20 }, { t: 'borda', tinta: T(b('#8a3a30')), larg: 6 },
    { t: 'face', tinta: { cores: [c('#fffbd2'), c('#fff57e'), c('#fff48a'), c('#fffce0')], em: [0, 0.35, 0.7, 1] } },
    { t: 'sombraDentro', tinta: T(c('#fffdf0')), encolhe: 7, sopro: 16, alfa: 0.9 }, { t: 'quina', tinta: T(c('#e0a83c')), dx: -5, dy: -6, sopro: 12, alfa: 0.55 }] }],
  'super-ouro': [BARON, SUPER],
  bombom: [BONBON, PRALINES],
  // F-478: a 2ª rodada aprovada pelo dono
  'ouro-real': [{ cor: '#e0a94a', borda: '#4a2a06', camadas: [
    { t: 'brilhoFora', tinta: T(x('#1a0f02')), larg: 14, sopro: 22, dy: 10, alfa: 0.75 },
    { t: 'fundo3d', tinta: T(c('#a86c1f'), c('#7a4a12')), longe: T(b('#4a2a06')), larg: 10, dx: -8, dy: 12 }, { t: 'borda', tinta: T(c('#ffe9a3'), c('#d79a3a')), larg: 10 },
    { t: 'reflexo', tinta: { cores: [c('#b9853c'), c('#d8a650'), c('#ffe9a0'), c('#ecc068'), c('#b07a35')], em: [0, 0.3, 0.55, 0.75, 1] }, passo: 330, ang: 20 },
    { t: 'quina', tinta: T(c('#fff6cf')), dx: -3, dy: 4, sopro: 2, alfa: 0.9 }, { t: 'quina', tinta: T(c('#6a3f0e')), dx: 4, dy: -5, sopro: 4, alfa: 0.7 }] }],
  quadrinhos: [{ cor: '#ffffff', borda: '#00e676', camadas: [
    { t: 'brilhoFora', tinta: T(x('#000000')), larg: 60, sopro: 26, dy: 26, alfa: 0.6 }, { t: 'fundo3d', tinta: T(x('#ff7a00'), x('#f05a00')), larg: 60, dx: 14, dy: 22 },
    { t: 'borda', tinta: T(b('#1dff8e'), b('#00ea74')), larg: 60 }, { t: 'borda', tinta: T(b('#00461f')), larg: 8, dy: 5 },
    { t: 'face', tinta: { cores: [c('#ffffff'), c('#ffffff'), c('#dfe6ea')], em: [0, 0.55, 1] } }, { t: 'quina', tinta: T(c('#b4c2c8')), dx: -3, dy: -4, sopro: 3, alfa: 0.6 }] }],
  'aco-polido': [{ cor: '#c3c6cc', borda: '#2c2f35', camadas: [
    { t: 'brilhoFora', tinta: T(x('#000000')), larg: 20, sopro: 24, dy: 18, alfa: 0.7 }, { t: 'fundo3d', tinta: T(b('#2c2f35')), longe: T(b('#08090b')), larg: 20, dy: 18 },
    { t: 'borda', tinta: T(c('#f2f4f7'), c('#a4a8b0')), larg: 20 }, { t: 'borda', tinta: T(b('#25282d')), larg: 6 },
    { t: 'reflexo', tinta: { cores: [c('#7c7f86'), c('#a9acb3'), c('#f3f5f8'), c('#c3c6cc'), c('#85888f')], em: [0, 0.42, 0.5, 0.62, 1] }, passo: 230, ang: 28 },
    { t: 'riscos', tinta: T(c('#ffffff')), alfa: 0.28 }, { t: 'riscos', tinta: T(c('#3a3d44')), alfa: 0.22 },
    { t: 'quina', tinta: T(x('#ffffff')), dx: 4, dy: 5, sopro: 2, alfa: 0.9 }, { t: 'quina', tinta: T(c('#3a3d44')), dx: -4, dy: -6, sopro: 5, alfa: 0.75 }] }],
  'papel-3d': [{ cor: '#d8dadd', borda: '#101114', camadas: [
    { t: 'sombraLonga', tinta: T(b('#101114')), dx: -70, dy: 62, alfa: 0.6 }, { t: 'brilhoFora', tinta: T(b('#101114')), larg: 2, sopro: 10, dy: 5, alfa: 0.6 },
    { t: 'face', tinta: T(c('#e9ebed'), c('#c9ccd0')) }, { t: 'riscos', tinta: T(c('#ffffff')), alfa: 0.25 },
    { t: 'quina', tinta: T(x('#ffffff')), dx: -3, dy: 3, sopro: 1, alfa: 0.95 }, { t: 'quina', tinta: T(c('#8b8f95')), dx: 3, dy: -4, sopro: 4, alfa: 0.6 }] }],
  neon: [{ cor: '#ffd9a0', borda: '#ff2a10', camadas: [
    { t: 'brilhoFora', tinta: T(b('#ff2a10')), larg: 26, sopro: 70, alfa: 0.9 }, { t: 'brilhoFora', tinta: T(b('#ff2a10')), larg: 14, sopro: 26, alfa: 1 },
    { t: 'borda', tinta: T(b('#ff5a34'), b('#e8240c')), larg: 11 }, { t: 'face', tinta: T(c('#fff6dc'), c('#ffd09a')) },
    { t: 'sombraDentro', tinta: T(b('#ff6a3a')), encolhe: 3, sopro: 5, alfa: 0.6 }] }],
  brasa: [{ cor: '#ff9a1a', borda: '#ffd400', camadas: [
    { t: 'brilhoFora', tinta: T(c('#ff5a00')), larg: 14, sopro: 34, alfa: 0.75 }, { t: 'fundo3d', tinta: T(b('#ffe600'), b('#ffb400')), longe: T(b('#ffc400')), larg: 10, dy: 16 },
    { t: 'borda', tinta: T(c('#e88a1c'), c('#ff7a00')), larg: 10 }, { t: 'borda', tinta: T(x('#3a1206')), larg: 5 },
    { t: 'face', tinta: { cores: [c('#e8821c'), c('#8a4a1e'), x('#4b444a'), x('#5c4a44'), c('#d87a18'), b('#ffe600')], em: [0, 0.16, 0.32, 0.5, 0.72, 0.95] } },
    { t: 'riscos', tinta: T(c('#ffd9a0')), alfa: 0.2 }, { t: 'quina', tinta: T(c('#ffe2a8')), dx: 3, dy: 4, sopro: 2, alfa: 0.85 }, { t: 'quina', tinta: T(x('#2a0d04')), dx: -4, dy: -4, sopro: 5, alfa: 0.45 }] }],
  leite: [{ cor: '#dcd8ff', borda: '#8f88d0', camadas: [
    { t: 'brilhoFora', tinta: T(b('#4a4390')), larg: 8, sopro: 18, dy: 9, alfa: 0.55 }, { t: 'borda', tinta: T(c('#ffffff'), c('#c4beff')), larg: 10 },
    { t: 'face', tinta: T(c('#f1efff'), c('#dcd8ff')) }, { t: 'sombraDentro', tinta: T(b('#8f88d0')), encolhe: 6, sopro: 16, alfa: 0.8 },
    { t: 'quina', tinta: T(b('#7d75c4')), dx: -6, dy: -8, sopro: 9, alfa: 0.6 }, { t: 'luz', tinta: T(x('#ffffff')), larg: 9, dx: 13, dy: 15, alfa: 0.9 }] }],
  'italico-limpo': [{ cor: '#ffffff', borda: '#000000', camadas: [
    { t: 'brilhoFora', tinta: T(b('#000000')), larg: 0, sopro: 22, dy: 12, alfa: 0.7 }, { t: 'face', tinta: T(c('#ffffff')) }] }],
};
export const ehTextoAprovado = (id: string | null | undefined): boolean => !!id && id in RECEITAS;
/** a 2ª receita vale para as linhas menores; sem linha menor, vale da 2ª linha em diante */
export const usaSegunda = (id: string, papel: string, linha: number) => !!RECEITAS[id]?.[1] && (papel === 's' || (papel === 'n' && linha > 0));

type HSL = [number, number, number];
function hsl(hex: string): HSL {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, u = (n & 255) / 255;
  const mx = Math.max(r, g, u), mn = Math.min(r, g, u), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const h = mx === r ? (g - u) / d + (g < u ? 6 : 0) : mx === g ? (u - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn), l];
}
/** Troca a cor guardando a diferença de claro e escuro que a camada tinha em relação à cor original. */
export function recolorir(hex: string, padrao: string, nova: string | null | undefined): string {
  if (!nova || !/^#[0-9a-f]{6}$/i.test(nova) || nova.toLowerCase() === padrao) return hex;
  const o = hsl(hex)[2], p = hsl(padrao)[2], [h, s, l] = hsl(nova);
  const z = o >= p ? l + (1 - l) * (p < 1 ? (o - p) / (1 - p) : 0) : (l * o) / p;
  return `hsl(${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(z * 100).toFixed(1)}%)`;
}

const tela = (w: number, h: number) => { const t = document.createElement('canvas'); t.width = w; t.height = h; return t; };
/** desenha a máscara só como sombra (borrão que funciona também no iPhone, onde ctx.filter não existe) */
function borrao(g: CanvasRenderingContext2D, m: HTMLCanvasElement, cor: string, sopro: number, dy: number, alfa: number) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alfa; g.shadowColor = cor; g.shadowBlur = sopro;
  g.shadowOffsetX = m.width * 2; g.shadowOffsetY = dy; g.drawImage(m, -m.width * 2, 0); g.restore();
}

export function desenharAprovado(g: CanvasRenderingContext2D, bl: Montagem, m: ModeloDeLetras, k: number, ox: number, oy: number, modelo: string, op?: OpcoesDeLetras | null): void {
  const W = g.canvas.width, H = g.canvas.height, incl = m.forma?.inclina ?? 0, duas = RECEITAS[modelo];
  const itens = bl.letras.map((p) => {
    const l = m.letras[p.ch], esc = p.h / (l.h * l.e), base = p.y + p.h + l.b * esc, seg = usaSegunda(modelo, p.papel, p.linha);
    const menor = p.papel === 's' || seg;
    return { p, l, esc, base, seg, traco: new Path2D(l.d), q: (p.w * k) / l.w, v: (p.h * k) / l.h, bl: l.h + l.b / l.e, cap: m.cap / l.e,
      cor: menor ? op?.cor2 : op?.cor, borda: (menor ? op?.contorno2 : null) ?? op?.contorno };
  });
  type Item = (typeof itens)[number];
  const meio = ox + (bl.largura * k) / 2;
  const por = (t: CanvasRenderingContext2D, it: Item, dx = 0, dy = 0, fuga = 1) => {
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.translate(meio + (ox + (it.p.x + it.p.w / 2) * k + dx * it.esc * k - meio) * fuga, oy + (it.base + dy * it.esc) * k);
    if (it.p.gira) t.rotate(it.p.gira);
    t.transform(it.q * fuga, 0, -incl * it.v, it.v, 0, 0);
    t.translate(-it.l.w / 2, -it.bl);
  };
  const tom = (r: Receita, it: Item, q: Cor) => (q[0] === 'x' ? q[1] : q[0] === 'c' ? recolorir(q[1], r.cor, it.cor) : recolorir(q[1], r.borda, it.borda));
  const tinta = (t: CanvasRenderingContext2D, r: Receita, it: Item, y: Tinta) => {
    if (y.cores.length === 1) return tom(r, it, y.cores[0]);
    const d = t.createLinearGradient(0, it.bl - it.cap, 0, it.bl);
    y.cores.forEach((q, i) => d.addColorStop(y.em?.[i] ?? i / (y.cores.length - 1), tom(r, it, q)));
    return d;
  };
  const nova = () => { const cv = tela(W, H), t = cv.getContext('2d')!; t.lineJoin = 'round'; t.lineCap = 'round'; return { cv, t }; };
  const risca = (t: CanvasRenderingContext2D, it: Item, larg: number) => { if (larg > 0) { t.lineWidth = (larg * it.esc * k) / it.v; t.stroke(it.traco); } };
  const limpa = (t: CanvasRenderingContext2D) => t.setTransform(1, 0, 0, 1, 0, 0);

  g.lineJoin = 'round'; g.lineCap = 'round';
  // as linhas de trás (2ª receita) primeiro e a frase principal por cima
  for (const qual of [1, 0] as const) {
    const r = duas[qual], todas = itens.filter((it) => (qual ? it.seg : !it.seg));
    if (!r || !todas.length) continue;
    const e0 = todas[0].esc * k;
    // cada cor escolhida é pintada no seu grupo: a linha grande e as menores podem ter cores diferentes
    const grupos = [...new Set(todas.map((it) => `${it.cor}|${it.borda}`))].map((q) => todas.filter((it) => `${it.cor}|${it.borda}` === q)).map((meus) => {
    const mascara = (larg = 0) => { const n = nova(); for (const it of meus) { por(n.t, it); n.t.fill(it.traco); risca(n.t, it, larg); } limpa(n.t); return n.cv; };
    let cheia: HTMLCanvasElement | null = null;
    const M = () => (cheia ??= mascara());
    /** a letra mais fina em `q` por todos os lados (vale para letras emendadas) */
    const fina = (q: number) => { const n = nova(); n.t.drawImage(M(), 0, 0); n.t.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 16; i++) n.t.drawImage(M(), Math.cos((i * Math.PI) / 8) * q * e0, Math.sin((i * Math.PI) / 8) * q * e0); return n.cv; };
    const pinta = (cv: HTMLCanvasElement, y: Tinta) => { const t = cv.getContext('2d')!; limpa(t); t.globalCompositeOperation = 'source-in'; t.fillStyle = tom(r, meus[0], y.cores[0]); t.fillRect(0, 0, W, H); return cv; };
    const cola = (cv: HTMLCanvasElement, alfa = 1) => { limpa(g); g.globalAlpha = alfa; g.drawImage(cv, 0, 0); g.globalAlpha = 1; };
    return (a: Camada) => {
      if (a.t === 'brilhoFora') borrao(g, mascara(a.larg), tom(r, meus[0], a.tinta.cores[0]), a.sopro * e0, (a.dy ?? 0) * e0, a.alfa ?? 1);
      else if (a.t === 'fundo3d') {
        const n = Math.max(4, Math.min(40, Math.round(Math.hypot(a.dx ?? 0, a.dy) * e0)));
        for (let i = n; i >= 1; i--) for (const it of meus) {
          const f = i / n;
          por(g, it, (a.dx ?? 0) * f, a.dy * f, 1 - (a.fuga ?? 0) * f);
          g.fillStyle = g.strokeStyle = tinta(g, r, it, a.longe && f > 0.72 ? a.longe : a.tinta);
          g.fill(it.traco); risca(g, it, a.larg);
        }
      } else if (a.t === 'borda') for (const it of meus) { por(g, it, 0, a.dy ?? 0); g.fillStyle = g.strokeStyle = tinta(g, r, it, a.tinta); g.fill(it.traco); risca(g, it, a.larg); }
      else if (a.t === 'face') for (const it of meus) { por(g, it); g.fillStyle = tinta(g, r, it, a.tinta); g.fill(it.traco); }
      else if (a.t === 'listras') {
        const cv = fina(a.dentro), t = cv.getContext('2d')!, n = nova(), ps = a.passo * e0 * Math.SQRT2;
        n.t.strokeStyle = tom(r, meus[0], a.tinta.cores[0]); n.t.lineWidth = a.larg * e0; n.t.beginPath();
        for (let q = -H; q < W; q += ps) { n.t.moveTo(q, 0); n.t.lineTo(q + H, H); }
        n.t.stroke(); t.globalCompositeOperation = 'source-in'; t.drawImage(n.cv, 0, 0); cola(cv);
      } else if (a.t === 'linhaDentro') {
        const n = nova(); n.t.drawImage(M(), 0, 0); n.t.globalCompositeOperation = 'destination-out'; n.t.drawImage(fina(a.larg), 0, 0); cola(pinta(n.cv, a.tinta), a.alfa);
      } else if (a.t === 'sombraDentro') { // cor na beirada que some para o meio da letra
        const n = nova(); n.t.fillStyle = tom(r, meus[0], a.tinta.cores[0]); n.t.fillRect(0, 0, W, H);
        n.t.globalCompositeOperation = 'destination-out'; borrao(n.t, fina(a.encolhe), '#000', a.sopro * e0, 0, 1);
        n.t.globalCompositeOperation = 'destination-in'; n.t.drawImage(M(), 0, 0);
        for (let i = 0; i < (a.vezes ?? 1); i++) cola(n.cv, a.alfa);
      } else if (a.t === 'luz') {
        const n = nova(); n.t.strokeStyle = tom(r, meus[0], a.tinta.cores[0]); for (const it of meus) { por(n.t, it, a.dx, a.dy); risca(n.t, it, a.larg); }
        limpa(n.t); n.t.globalCompositeOperation = 'destination-in'; n.t.drawImage(M(), 0, 0); cola(n.cv, a.alfa);
      } else if (a.t === 'reflexo') { // metal polido: faixas claras e escuras na diagonal, seguidas na frase inteira
        const n = nova(), an = (a.ang * Math.PI) / 180, P = a.passo * e0, L = W * Math.cos(an) + H * Math.sin(an), v = Math.ceil(L / P);
        const d = n.t.createLinearGradient(0, 0, Math.cos(an) * v * P, Math.sin(an) * v * P), q = a.tinta.cores, em = (i: number) => a.tinta.em?.[i] ?? i / (q.length - 1);
        for (let i = 0; i < v; i++) for (let j = 0; j < q.length; j++) { const o = i % 2 ? q.length - 1 - j : j; d.addColorStop((i + (i % 2 ? 1 - em(o) : em(o))) / v, tom(r, meus[0], q[o])); }
        n.t.fillStyle = d; n.t.fillRect(0, 0, W, H); n.t.globalCompositeOperation = 'destination-in'; n.t.drawImage(M(), 0, 0); cola(n.cv);
      } else if (a.t === 'riscos') { // riscos finos do metal e do papel (sempre os mesmos: a prévia e o vídeo ficam iguais)
        const n = nova(); let s = a.tinta.cores[0][1].charCodeAt(1) * 977 + 13;
        const z = () => (s = (s * 16807) % 2147483647) / 2147483647, u = Math.max(0.5, 1.1 * e0);
        n.t.strokeStyle = tom(r, meus[0], a.tinta.cores[0]); n.t.lineCap = 'butt';
        for (let i = Math.min(2600, Math.round((W * H) / (900 * e0 * e0))); i > 0; i--) { const px = z() * W, py = z() * H, c = (12 + z() * 60) * e0; n.t.lineWidth = u * (0.4 + z()); n.t.globalAlpha = 0.3 + 0.7 * z(); n.t.beginPath(); n.t.moveTo(px, py); n.t.lineTo(px + c, py - c * 0.06); n.t.stroke(); }
        n.t.globalAlpha = 1; n.t.globalCompositeOperation = 'destination-in'; n.t.drawImage(M(), 0, 0); cola(n.cv, a.alfa);
      } else if (a.t === 'sombraLonga') { // sombra comprida que some com a distância
        const n = nova(), q = Math.max(6, Math.min(48, Math.round(Math.hypot(a.dx, a.dy) * e0))), cv = pinta(mascara(), a.tinta);
        for (let i = q; i >= 1; i--) { n.t.globalAlpha = Math.min(1, (3.2 * (1 - i / (q + 1))) / Math.sqrt(q)); n.t.drawImage(cv, (a.dx * e0 * i) / q, (a.dy * e0 * i) / q); }
        n.t.globalAlpha = 1; cola(n.cv, a.alfa);
      } else { // quina: claro ou escuro só do lado de onde vem a luz
        const n = nova(); n.t.fillStyle = tom(r, meus[0], a.tinta.cores[0]); n.t.fillRect(0, 0, W, H); n.t.globalCompositeOperation = 'destination-out';
        const q = nova(); q.t.drawImage(M(), a.dx * e0, a.dy * e0); borrao(n.t, q.cv, '#000', (a.sopro ?? 0) * e0, 0, 1);
        n.t.globalCompositeOperation = 'destination-in'; n.t.drawImage(M(), 0, 0); cola(n.cv, a.alfa);
      }
    };
    });
    for (const a of r.camadas) for (const pintar of grupos) pintar(a);
  }
  limpa(g);
}
