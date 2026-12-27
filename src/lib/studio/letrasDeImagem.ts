// SOBRE MÍDIA STUDIO — F-372: TEXTO COM AS LETRAS DO DONO (alfabeto enviado como imagem, 01/12/2026).
// As letras são os pixels ORIGINAIS da folha (scripts/studio/recortar-letras.mjs): digitou a frase, ela sai com as mesmas letras.

import medidasAmarela from './letras/oferta-amarela.json';
import medidasRedondas from './letras/letras-arredondadas.json';
import medidasEstreitas from './letras/letras-arredondadas-estreitas.json';
import medidasAltas from './letras/letras-arredondadas-altas.json';
import medidasMetal from './letras/letras-metal.json';
import medidasQuadradas from './letras/letras-quadradas.json';
import aprMontserrat from './letras/aprovada-montserrat.json';
import aprCaprasimo from './letras/aprovada-caprasimo.json';
import aprTeko from './letras/aprovada-teko.json';
import aprLuckiest from './letras/aprovada-luckiest.json';
import aprPacifico from './letras/aprovada-pacifico.json';
import aprSniglet from './letras/aprovada-sniglet.json';
import aprLemon from './letras/aprovada-lemon.json';
import aprTitan from './letras/aprovada-titan.json';
import aprAlfaslab from './letras/aprovada-alfaslab.json';
import aprShrikhand from './letras/aprovada-shrikhand.json';
import { desenharAprovado, ehTextoAprovado, RECEITAS } from './textosAprovados';

export type LetraDeImagem = {
  x: number; y: number; w: number; h: number;
  /** escala até a altura padrão da maiúscula */
  e: number;
  /** quanto a base da imagem fica acima (+) ou abaixo (-) da linha de base */
  b: number;
  /** contorno esquerdo e direito por faixa de altura */
  esq: (number | null)[]; dir: (number | null)[];
  /** F-436 (letra desenhada): margem esquerda, quanto a próxima anda e o traço da letra */
  l?: number; a?: number; d?: string;
};
/** F-436: forma do bloco das letras desenhadas (retas, arredondadas, borda grossa e fundo 3D). Medidas com maiúscula = 200. */
export type FormaDasLetras = { vao: number; linhas: number; borda: number; fundo: number; /** vão extra entre palavras (a borda grossa fecha o espaço) */ palavra?: number;
  /** F-477 (textos aprovados): curva do bloco, inclinação da letra, "Assim" em vez de "ASSIM" e borda na medida da linha */
  arco?: number; inclina?: number; minusculas?: boolean; acompanha?: boolean };
export type ModeloDeLetras = { cap: number; espaco: number; letras: Record<string, LetraDeImagem>; forma?: FormaDasLetras };
export type LetraPosta = { ch: string; x: number; y: number; w: number; h: number };

/** medidas das letras de cada modelo (a imagem fica em public/studio/letras/<modelo>/folha.webp) */
const REDONDA: FormaDasLetras = { vao: 10, linhas: 34, borda: 21, fundo: 22 };
/** F-440: letras de metal (ouro + vermelho e prata): o relevo engorda a letra, por isso o vão é maior */
const METAL: FormaDasLetras = { vao: 62, linhas: 92, borda: 62, fundo: 0, palavra: 110 };
/** F-446: letra quadrada de metal riscado (Black Ops One, OFL): coladas como na frase do vídeo de referência */
const QUADRADA: FormaDasLetras = { vao: 8, linhas: 46, borda: 24, fundo: 0, palavra: 10 };
/** Letra cheia (Anton): grossa e estreita, para frase curta de oferta */
const CHEIA: FormaDasLetras = { vao: 34, linhas: 84, borda: 60, fundo: 0, palavra: 40 };
const aprovada = (m: unknown, forma: Partial<FormaDasLetras>): ModeloDeLetras => ({ ...(m as ModeloDeLetras), forma: { vao: 0, linhas: 60, borda: 40, fundo: 20, acompanha: true, ...forma } });
export const MEDIDAS: Record<string, ModeloDeLetras> = {
  'oferta-amarela': medidasAmarela as ModeloDeLetras,
  'letras-arredondadas': { ...(medidasRedondas as ModeloDeLetras), forma: REDONDA },
  'letras-arredondadas-estreitas': { ...(medidasEstreitas as ModeloDeLetras), forma: REDONDA },
  'letras-arredondadas-altas': { ...(medidasAltas as ModeloDeLetras), forma: { ...REDONDA, vao: 16 } },
  'ouro-vermelho-3d': { ...(medidasMetal as ModeloDeLetras), forma: METAL },
  'prata-3d': { ...(medidasMetal as ModeloDeLetras), forma: METAL },
  'fogo-3d': { ...(medidasAltas as ModeloDeLetras), forma: CHEIA },
  'ouro-3d': { ...(medidasAltas as ModeloDeLetras), forma: CHEIA },
  'aco-3d': { ...(medidasAltas as ModeloDeLetras), forma: CHEIA },
  'azul-3d': { ...(medidasAltas as ModeloDeLetras), forma: CHEIA },
  'verde-3d': { ...(medidasAltas as ModeloDeLetras), forma: CHEIA },
  'vermelho-3d': { ...(medidasAltas as ModeloDeLetras), forma: CHEIA },
  'rosa-3d': { ...(medidasAltas as ModeloDeLetras), forma: CHEIA },
  'letras-quadradas': { ...(medidasQuadradas as ModeloDeLetras), forma: QUADRADA },
  'bold-3d': aprovada(aprMontserrat, { vao: 14, linhas: 88, borda: 16, fundo: 84 }),
  charlie: aprovada(aprCaprasimo, { vao: 16, linhas: 74, borda: 20, fundo: 34 }),
  'cinema-3d': aprovada(aprTeko, { vao: 8, linhas: 46, borda: 38, fundo: 12, inclina: 0.176 }),
  'luz-3d': aprovada(aprMontserrat, { vao: 14, linhas: 74, borda: 56, fundo: 6 }),
  pipoca: aprovada(aprLuckiest, { vao: 22, linhas: 74, borda: 42, fundo: 6, arco: 0.1 }),
  cursiva: aprovada(aprPacifico, { linhas: 40, borda: 36, fundo: 6, minusculas: true }),
  fofinho: aprovada(aprSniglet, { vao: 12, linhas: 50, borda: 56, fundo: 0, arco: 0.1, minusculas: true }),
  'super-ouro': aprovada(aprLemon, { vao: 8, linhas: 80, borda: 41, fundo: 20 }),
  bombom: aprovada(aprLemon, { vao: 8, linhas: 80, borda: 41, fundo: 20 }),
  'ouro-real': aprovada(aprTeko, { vao: 14, linhas: 46, borda: 14, fundo: 14 }),
  'quadrinhos': aprovada(aprLuckiest, { vao: 26, linhas: 78, borda: 46, fundo: 24 }),
  'aco-polido': aprovada(aprTitan, { vao: 16, linhas: 62, borda: 20, fundo: 20 }),
  'papel-3d': aprovada(aprLuckiest, { vao: 10, linhas: 56, borda: 60, fundo: 10 }),
  'neon': aprovada(aprPacifico, { linhas: 44, borda: 54, fundo: 0, minusculas: true }),
  'brasa': aprovada(aprAlfaslab, { vao: 10, linhas: 54, borda: 14, fundo: 16 }),
  'leite': aprovada(aprTitan, { vao: 10, linhas: 50, borda: 12, fundo: 6 }),
  'italico-limpo': aprovada(aprShrikhand, { vao: 2, linhas: 50, borda: 0, fundo: 16, minusculas: true }),
};
/** F-440: modelos de metal, desenhados em 3D de verdade (texto3d.ts) com as mesmas medidas e opções dos outros modelos. */
/** F-440: as cores com que cada modelo nasce (o que os seletores de cor mostram antes de o user mexer). borda null = sem borda. */
export const CORES_DO_MODELO: Record<string, { cor: string; borda: string | null; cor2: string; borda2: string | null }> = {
  'oferta-amarela': { cor: '#ffe600', borda: '#c80000', cor2: '#ffffff', borda2: '#c80000' },
  'letras-arredondadas': { cor: '#ffffff', borda: '#eeeef3', cor2: '#ffffff', borda2: '#eeeef3' },
  'ouro-vermelho-3d': { cor: '#ffbf2e', borda: null, cor2: '#ff3b30', borda2: null },
  'prata-3d': { cor: '#f3f4f6', borda: null, cor2: '#f3f4f6', borda2: null },
  'fogo-3d': { cor: '#ffb400', borda: null, cor2: '#ff3000', borda2: null },
  'ouro-3d': { cor: '#ffbe00', borda: null, cor2: '#ffffff', borda2: null },
  'aco-3d': { cor: '#ffffff', borda: null, cor2: '#ff7a00', borda2: null },
  'azul-3d': { cor: '#ffffff', borda: null, cor2: '#12a0ff', borda2: null },
  'verde-3d': { cor: '#ffd400', borda: null, cor2: '#ffffff', borda2: null },
  'vermelho-3d': { cor: '#ffffff', borda: null, cor2: '#ffd000', borda2: null },
  'rosa-3d': { cor: '#ffffff', borda: null, cor2: '#ff2f92', borda2: null },
  ...Object.fromEntries(Object.entries(RECEITAS).map(([id, [p, s = p]]) => [id, { cor: p.cor, borda: p.borda, cor2: s.cor, borda2: s.borda }])),
};
const LETRAS_DE_METAL = new Set(['ouro-vermelho-3d', 'prata-3d', 'fogo-3d', 'ouro-3d', 'aco-3d', 'azul-3d', 'verde-3d', 'vermelho-3d', 'rosa-3d']);
export const ehLetraDeMetal = (modelo: string | null | undefined) => !!modelo && LETRAS_DE_METAL.has(modelo);
/** F-477: modelo que já vem com as próprias cores (metal antigo ou texto aprovado): só muda quando o cliente escolhe a cor */
export const temCorPropria = (modelo: string | null | undefined): boolean => ehLetraDeMetal(modelo) || (!!modelo && ehTextoAprovado(modelo));
/** F-477: sinais que o teclado do celular troca sozinho viram o sinal que a letra tem (senão sumiriam do texto) */
const SINAL_PARECIDO: Record<string, string> = { '–': '-', '—': '-', '−': '-', '’': "'", '‘': "'", '´': "'", '`': "'", '“': '"', '”': '"', '„': '"', '«': '"', '»': '"', '•': '-', '·': '-', '×': 'x', '÷': '/', '[': '(', ']': ')', '{': '(', '}': ')', '²': '2', '³': '3', '¹': '1', '€': 'E', '£': 'L' };
function letraQueExiste(bruto: string, m: ModeloDeLetras): string {
  if (m.letras[bruto]) return bruto;
  const troca = SINAL_PARECIDO[bruto] ?? bruto.normalize('NFD')[0];
  return m.letras[troca] ? troca : troca.toLocaleUpperCase('pt-BR');
}
/** F-436: fontes que o segundo modelo aceita (o primeiro usa as letras originais do dono, que são imagem). */
export const FONTES_ARREDONDADAS = [
  { id: 'letras-arredondadas', nome: 'Redonda' },
  { id: 'letras-arredondadas-estreitas', nome: 'Redonda estreita' },
  { id: 'letras-arredondadas-altas', nome: 'Alta' },
  { id: 'letras-quadradas', nome: 'Quadrada riscada' },
];
/** F-477: "Assim" nos modelos com minúscula; palavra que a pessoa já misturou (iPhone) fica como ela digitou. */
export const caixaDoModelo = (t: string, m: ModeloDeLetras) => (!m.forma?.minusculas ? t.toLocaleUpperCase('pt-BR')
  : t.replace(/\S+/g, (w) => { const M = w.toLocaleUpperCase('pt-BR'), n = w.toLocaleLowerCase('pt-BR'); return w !== M && w !== n && w[0] !== n[0] ? w : n.replace(/\p{L}/u, (l) => l.toLocaleUpperCase('pt-BR')); }));
/** Letras que o texto usa de verdade: o modelo, ou a fonte escolhida dentro do modelo desenhado. */
export function idDasLetras(modelo: string, op?: OpcoesDeLetras | null): string {
  const f = op?.fonte;
  return f && !ehTextoAprovado(modelo) && MEDIDAS[modelo]?.forma && MEDIDAS[f]?.forma ? f : modelo;
}
export function medidaDe(modelo: string, op?: OpcoesDeLetras | null): ModeloDeLetras {
  const id = idDasLetras(modelo, op);
  // a fonte escolhida já é grossa: no metal ela pede menos vão que a letra fina do modelo
  return ehLetraDeMetal(modelo) && id !== modelo && id !== 'letras-quadradas' ? { ...MEDIDAS[id], forma: { vao: 34, linhas: 60, borda: 40, fundo: 0 } } : MEDIDAS[id];
}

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
  for (const bruto of caixaDoModelo(texto, m)) {
    if (/\s/.test(bruto)) { x = fim + (m.espaco + (m.forma?.palavra ?? 0)) * (aperto ? 0.55 : 1); ant = null; continue; }
    const ch = letraQueExiste(bruto, m);
    const g = m.letras[ch];
    if (!g) continue;
    const w = g.w * g.e, h = g.h * g.e;
    if (m.forma && g.a != null) { // letra desenhada: anda pela medida da própria fonte, mais o vão da borda
      const px = x + (postas.length ? g.l ?? 0 : 0);
      postas.push({ ch, x: px, y: -g.b - h, w, h });
      fim = Math.max(fim, px + w);
      x = px - (g.l ?? 0) + g.a + m.forma.vao;
      ant = g;
      continue;
    }
    if (ant) x += avanco(ant, g, aperto);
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
  destaque?: 'auto' | 'igual' | number | number[] | null;
  /** F-436: fonte do modelo desenhado (FONTES_ARREDONDADAS) */
  fonte?: string | null;
  /** F-436: lado em que as linhas se encostam; vazio = centro, ou esquerda quando há espaço no começo de uma linha */
  alinhamento?: 'left' | 'center' | 'right' | null;
  /** F-436: as linhas e os espaços do começo valem exatamente como foram digitados */
  comoDigitado?: boolean | null;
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
  if (Array.isArray(destaque)) { const p = linhas.map((_, i): Papel => (destaque.includes(i) ? 'p' : 's')); return p.includes('p') && p.includes('s') ? p : igual; }
  if (typeof destaque === 'number') return destaque >= 0 && destaque < n ? linhas.map((_, i) => (i === destaque ? 'p' : 's')) : igual;
  const preco = linhas.map((l) => /R\$|\d/.test(l));
  if (preco.some(Boolean) && !preco.every(Boolean)) return preco.map((p) => (p ? 'p' : 's'));
  const menor = linhas.map((l) => { const t = l.trim().toLocaleUpperCase('pt-BR'); return t.endsWith(':') || LIGACAO.has(t.split(/\s+/)[0]); });
  if (menor.some(Boolean) && !menor.every(Boolean)) return menor.map((s) => (s ? 's' : 'p'));
  return igual;
}

export type LetraMontada = { ch: string; x: number; y: number; w: number; h: number; giro: number; /** F-477: letra virada na curva do bloco (radianos) */ gira?: number; papel: Papel; linha: number };
export type Montagem = { letras: LetraMontada[]; largura: number; altura: number };

const espacosDoComeco = (l: string) => /^[ \t]*/.exec(l)![0].length;
/** F-436: a frase foi digitada com espaço no começo de alguma linha? (o desenho do campo é o desenho do vídeo) */
export function temRecuo(linhas: string[]): boolean { return linhas.some((l) => l.trim() && espacosDoComeco(l) > 0); }
/** Lado em que as linhas se encostam de verdade. */
export function ladoDoTexto(linhas: string[], alinhamento?: OpcoesDeLetras['alinhamento']): 'left' | 'center' | 'right' {
  return alinhamento ?? (temRecuo(linhas) ? 'left' : 'center');
}

/** Monta o bloco inteiro no estilo da foto. Medidas com o canto superior esquerdo do bloco em (0,0). */
export function montarBloco(linhas: string[], m: ModeloDeLetras, op?: OpcoesDeLetras | null): Montagem {
  const papeis = papeisDasLinhas(linhas, op?.destaque);
  const fm = m.forma, lado = op?.comoDigitado ? ladoDoTexto(linhas, op?.alinhamento) : op?.alinhamento ?? 'center';
  const recuado = !!op?.comoDigitado && lado !== 'right' && temRecuo(linhas);
  const media = [...'AEOSRN'].reduce((s, c) => s + (m.letras[c] ? m.letras[c].w * m.letras[c].e : 0), 0) / 6; // largura média da letra
  let vazias = 0;
  const arr = linhas.map((l, i) => {
    const r = arranjarLinha(l.trim(), m, op?.compacto ? APERTO + 7 : APERTO), antes = vazias;
    vazias = r.postas.length ? 0 : vazias + 1;
    return { postas: r.postas, largura: r.largura, k: 1, papel: papeis[i], recuo: recuado ? espacosDoComeco(l) * media * 0.42 : 0, antes };
  }).filter((a) => a.postas.length);
  if (!arr.length) return { letras: [], largura: 1, altura: 1 };
  const princ = arr.filter((a) => a.papel === 'p');
  if (recuado) { /* com espaços no começo, todas as linhas ficam do mesmo tamanho: igual ao que foi digitado */ } else if (princ.length && princ.length < arr.length) {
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
  const bloco = Math.max(...arr.map((a) => a.recuo + a.largura * a.k));
  const alto = fm ? 1 : op?.compacto ? ALTO * 1.1 : ALTO; // F-382: compacto = letra mais esticada
  const CRESCE_ = fm ? 0 : CRESCE, SUBIDA_ = fm ? 0 : SUBIDA, INCLINA_ = fm ? 0 : INCLINA;
  const CORPO = m.cap * 1.03;
  const ys: number[] = [];
  arr.forEach((a, i) => {
    if (!i) { ys.push(0); return; }
    const ant = arr[i - 1];
    const fundo = Math.max(0, ...ant.postas.map((p) => p.y + p.h)) * ant.k, topo = Math.max(...a.postas.map((p) => -p.y)) * a.k;
    const rabo = fundo > CORPO * 0.12, acento = topo > CORPO * a.k * 1.12; // cedilha/vírgula não é coberta; o acento pousa na lateral vermelha de cima
    const enc = Math.min(1, ant.k, a.k); // linha menor encaixa menos
    const junta = fm?.acompanha ? (rabo && fm.minusculas ? 0.25 : acento ? 0.7 : 1) * fm.linhas * Math.max(ant.k, a.k) : fm ? (rabo ? 8 : acento ? fm.linhas + 34 : fm.linhas) : -(rabo ? 4 : acento ? ENCAIXE + 10 : ENCAIXE) * enc;
    ys.push(ys[i - 1] + (fundo + topo + junta + (i ? a.antes : 0) * CORPO * 0.7) * alto);
  });
  const meio = ys[ys.length - 1] / 2;
  const X = (x: number) => x + (CRESCE_ / 2) * ((x * x) / bloco - x);
  const letras: LetraMontada[] = [];
  arr.forEach((a, i) => {
    const sobra = bloco - a.largura * a.k, ox = recuado ? (lado === 'center' ? sobra / 2 : 0) + a.recuo * (lado === 'center' ? 0.5 : 1) : lado === 'left' ? 0 : lado === 'right' ? sobra : sobra / 2;
    for (const p of a.postas) {
      const x0 = X(ox + p.x * a.k), x1 = X(ox + (p.x + p.w) * a.k), f = 1 + CRESCE_ * ((ox + (p.x + p.w / 2) * a.k) / bloco - 0.5);
      const base = (ys[i] - meio) * f - ((x0 + x1) / 2) * SUBIDA_; // linha de base no meio da letra
      letras.push({ ch: p.ch, x: x0, y: base + p.y * a.k * alto * f, w: x1 - x0, h: p.h * a.k * alto * f, giro: INCLINA_, papel: a.papel, linha: i });
    }
  });
  if (fm?.arco) for (const l of letras) { // F-477: bloco em curva, com cada letra virada junto
    const u = ((l.x + l.w / 2) / bloco) * 2 - 1, A = (fm.arco * bloco) / 2;
    l.y += A * u * u; l.gira = Math.atan(2 * fm.arco * u);
  }
  let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
  for (const l of letras) { const d = (l.w / 2) * l.giro * 0.4; ax = Math.min(ax, l.x); bx = Math.max(bx, l.x + l.w); ay = Math.min(ay, l.y - d); by = Math.max(by, l.y + l.h + d); }
  if (fm) { ax -= fm.borda; bx += fm.borda; ay -= fm.borda; by += fm.borda + fm.fundo; } // a borda e o fundo 3D fazem parte do tamanho
  if (fm?.acompanha) { const q = Math.max(...arr.map((a) => a.k)) - 1, i = (fm.inclina ?? 0) * m.cap, v = fm.arco ? 22 : 0; ax -= fm.borda * q + i * 0.25 + v; bx += fm.borda * q + i + v; ay -= fm.borda * q + v / 2; by += (fm.borda + fm.fundo) * q + v; if (fm.fundo === 34) bx += 34; }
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
  if (op?.comoDigitado) return caixaDoModelo(texto.replace(/\s+$/, ''), m).split('\n');
  const t = caixaDoModelo(texto.trim(), m);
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

/** F-436: quebra por PALAVRA, nunca por letra (como no Instagram). `f` vai de 0 (uma palavra por linha) a 1 (a linha inteira).
 *  Cada linha digitada é quebrada sozinha e guarda os espaços do começo. `origem` diz de qual linha digitada veio cada uma. */
export function quebrarPorLargura(linhas: string[], m: ModeloDeLetras, f: number): { linhas: string[]; origem: number[] } {
  const larg = (t: string) => arranjarLinha(t, m).largura;
  const palavras = linhas.map((l) => l.trim().replace(/R\$\s+(?=\d)/gi, 'R$\u00a0').split(/[ \t]+/).filter(Boolean)); // "R$" não se separa do valor
  const menor = Math.max(1, ...palavras.flat().map(larg)), maior = Math.max(menor, ...linhas.map((l) => larg(l.trim())));
  const alvo = menor + (maior - menor) * Math.max(0, Math.min(1, f)) + 0.5;
  const saida: string[] = [], origem: number[] = [];
  palavras.forEach((ps, i) => {
    const recuo = ' '.repeat(espacosDoComeco(linhas[i]));
    let atual = '';
    for (const p of ps) {
      const junto = atual ? `${atual} ${p}` : p;
      if (atual && larg(junto) > alvo) { saida.push(recuo + atual); origem.push(i); atual = p; } else atual = junto;
    }
    saida.push(atual ? recuo + atual : ''); origem.push(i);
  });
  return { linhas: saida.map((l) => l.replace(/\u00a0/g, ' ')), origem };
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

const misturar = (c: RGB, com: number, q: number) => `rgb(${c.map((v) => Math.round(v + (com - v) * q)).join(',')})`;

/** F-436: SEGUNDO MODELO — letras arredondadas desenhadas: uma cor na letra, outra na borda, fio fino entre as duas e fundo 3D. */
function desenharArredondadas(g: CanvasRenderingContext2D, b: Montagem, m: ModeloDeLetras, k: number, ox: number, oy: number, op?: OpcoesDeLetras | null): void {
  const fm = m.forma!;
  const itens = b.letras.map((p) => {
    const l = m.letras[p.ch], s = p.papel === 's';
    const face = rgb(s ? op?.cor2 : op?.cor) ?? ([255, 255, 255] as RGB), borda = rgb((s ? op?.contorno2 : null) ?? op?.contorno) ?? ([238, 238, 243] as RGB);
    return { p, traco: new Path2D(l.d), q: (p.w * k) / l.w, v: (p.h * k) / l.h, w: l.w, h: l.h, face, borda };
  });
  const por = (it: (typeof itens)[number], dy = 0) => g.setTransform(it.q, 0, 0, it.v, ox + it.p.x * k, oy + (it.p.y + dy) * k);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const passos = Math.max(4, Math.min(26, Math.round(fm.fundo * k)));
  for (let i = passos; i >= 1; i--) for (const it of itens) { // fundo 3D: do mais longe para o mais perto
    por(it, (fm.fundo * i) / passos);
    g.strokeStyle = misturar(it.borda, 0, 0.5 - 0.16 * (1 - i / passos)); g.lineWidth = (fm.borda * 2 * k) / it.q; g.stroke(it.traco);
  }
  for (const it of itens) { por(it); const c = g.createLinearGradient(0, 0, 0, it.h); c.addColorStop(0, misturar(it.borda, 255, 0.22)); c.addColorStop(1, misturar(it.borda, 0, 0.08)); g.strokeStyle = c; g.lineWidth = (fm.borda * 2 * k) / it.q; g.stroke(it.traco); }
  for (const it of itens) { por(it); g.strokeStyle = misturar(it.borda, 0, 0.34); g.lineWidth = (9 * k) / it.q; g.stroke(it.traco); }
  for (const it of itens) {
    por(it);
    const c = g.createLinearGradient(0, 0, 0, it.h);
    c.addColorStop(0, misturar(it.face, 255, 0.28)); c.addColorStop(0.5, misturar(it.face, 0, 0)); c.addColorStop(1, misturar(it.face, 0, 0.1));
    g.fillStyle = c; g.fill(it.traco);
    g.save(); g.clip(it.traco); g.lineWidth = 9;
    g.translate(-3, -4); g.strokeStyle = 'rgba(0,0,0,.13)'; g.stroke(it.traco);
    g.translate(6, 8); g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(it.traco);
    g.restore();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

/** Desenha o bloco com as letras do modelo, no maior tamanho que cabe na caixa, centralizado. */
export async function desenharComLetras(linhas: string[], modelo: string, w: number, h: number, ss: number, op?: OpcoesDeLetras | null): Promise<HTMLCanvasElement | null> {
  const desenhada = medidaDe(modelo, op);
  if (desenhada?.forma) {
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * ss); cv.height = Math.round(h * ss);
    const g = cv.getContext('2d');
    if (!g) return null;
    const b = montarBloco(linhas, desenhada, op), k = Math.min(cv.width / b.largura, cv.height / b.altura);
    const ox = (cv.width - b.largura * k) / 2, oy = (cv.height - b.altura * k) / 2;
    if (ehTextoAprovado(modelo)) desenharAprovado(g, b, desenhada, k, ox, oy, modelo, op); else desenharArredondadas(g, b, desenhada, k, ox, oy, op);
    return cv;
  }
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
