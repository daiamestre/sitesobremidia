// SOBRE MÍDIA STUDIO — animações simples por elemento, como as do Canva (F-225). A arte continua sendo uma imagem;
// quando algum elemento tem animação, o editor mostra o movimento e grava um VÍDEO (mesmo desenho do PNG, quadro a
// quadro). Entradas acontecem uma vez (surgir, subir, deslizar, zoom, girar, digitar); efeitos contínuos repetem
// durante todo o vídeo (pulsar, balançar, piscar, panorâmica lenta na foto).
import type { Camada, Documento } from './documento';

export type TipoDeAnimacao =
  | 'surgir' | 'subir' | 'descer' | 'esquerda' | 'direita' | 'zoom' | 'girar' | 'digitar'
  /* F-290: entradas novas */ | 'quicar' | 'zoom-de-longe' | 'virar' | 'surgir-lento'
  /* P-34: entradas de impacto (padrão do concorrente de vídeo com IA) */ | 'estourar' | 'mola-esquerda' | 'mola-direita' | 'chegar-gigante'
  /* F-317: a logo de campanha CAI DO CÉU e bate no centro (com a parede quebrando e o fogo, em efeitosDeImpacto) */ | 'cair-do-ceu'
  /* pedido do dono: a logo SURGE GIGANTE cobrindo a tela e ENCOLHE RETO até o centro, batendo como um martelo (o vidro quebra ATRÁS) */ | 'martelo'
  /* F-364: os CACOS do vidro EXPLODEM para fora (passam de todas as bordas) e SOMEM */ | 'espalhar'
  /* F-446: efeitos PADRÃO tirados dos vídeos dos concorrentes (usados por qualquer modelo) */
  | 'socar-de-cima' | 'socar-de-baixo' | 'socar-da-esquerda' | 'socar-da-direita' | 'chacoalhar' | 'pular-girando' | 'subir-com-mola' | 'zoom-com-tremor' | 'abrir-de-lado' | 'vibrar' | 'piscar-luz'
  | 'pulsar' | 'balancar' | 'piscar' | 'panoramica' | 'flutuar'
  /* F-382: as logos do palco flutuam DEVAGAR e JUNTAS (pelo tempo do vídeo, não da camada) */ | 'flutuar-lento'
  /* F-290: movimentos contínuos novos */ | 'oscilar' | 'tremer' | 'respirar' | 'girar-sempre' | 'quicar-sempre' | 'brilhar'
  /* F-308: movimentos do FUNDO da arte (sempre cobrindo a tela inteira, sem aparecer borda) */ | 'fundo-respirar' | 'fundo-deslizar' | 'fundo-subir' | 'fundo-luz';
/** F-290: como o elemento SAI no fim do tempo dele (antes da troca de produto/cena) */
export type TipoDeSaida = 'sumir' | 'subir' | 'descer' | 'esquerda' | 'direita' | 'diminuir' | 'aumentar' | 'girar';
/** F-483: um ponto da trilha medida. dx/dy/bx/by/b em px do documento, r em graus; o que faltar vale o neutro. */
export interface QuadroDeMovimento {
  t: number; dx?: number; dy?: number; s?: number; r?: number; a?: number;
  /** borrão de movimento na direção (bx, by) e borrão macio (b) */
  bx?: number; by?: number; b?: number;
}

export interface Animacao {
  tipo: TipoDeAnimacao; /** segundos até começar */ atraso: number; /** segundos da entrada */ duracao: number;
  /** F-234: efeito contínuo DEPOIS da entrada (ex.: o selo entra com zoom e fica pulsando; o produto sobe e fica flutuando) */
  depois?: TipoDeAnimacao | null;
  /** F-290: um SEGUNDO movimento contínuo junto com o primeiro (ex.: pulsar e balançar ao mesmo tempo) */
  depois2?: TipoDeAnimacao | null;
  /** F-290: efeito de SAÍDA no fim do tempo do elemento */
  saida?: { tipo: TipoDeSaida; duracao: number; /** F-445: começa a sair neste segundo (no meio do clipe) e fica escondida depois */ em?: number } | null;
  /** F-451 (concreto, v18): o 'martelo' nasce GIGANTE no centro da tela (cx, cy) e vai encolhendo até o lugar do elemento */
  origem?: { cx: number; cy: number; escala: number; /** F-460: rastro de movimento (0–1) enquanto se aproxima */ rastro?: number } | null;
  /** F-483: trilha medida quadro a quadro na referência (soma com a entrada/saída) */
  quadros?: QuadroDeMovimento[] | null;
  /** F-483: o mesmo, contado do FIM do clipe (t negativo): serve para a saída */
  quadrosDoFim?: QuadroDeMovimento[] | null;
}

export const ANIMACOES: { id: TipoDeAnimacao; nome: string; continua?: boolean; so?: Camada['tipo'][] }[] = [
  { id: 'surgir', nome: 'Surgir' },
  { id: 'subir', nome: 'Subir' },
  { id: 'descer', nome: 'Descer' },
  { id: 'esquerda', nome: 'Entrar da esquerda' },
  { id: 'direita', nome: 'Entrar da direita' },
  { id: 'zoom', nome: 'Zoom' },
  { id: 'girar', nome: 'Girar' },
  { id: 'quicar', nome: 'Quicar' },
  { id: 'zoom-de-longe', nome: 'Zoom de longe' },
  { id: 'virar', nome: 'Virar' },
  { id: 'surgir-lento', nome: 'Aparecer devagar (fade)' },
  // P-34: impacto
  { id: 'estourar', nome: 'Estourar (impacto)' },
  { id: 'mola-esquerda', nome: 'Mola da esquerda' },
  { id: 'mola-direita', nome: 'Mola da direita' },
  { id: 'chegar-gigante', nome: 'Chegar gigante' },
  { id: 'cair-do-ceu', nome: 'Cair do céu e quebrar' },
  // F-446: padrões dos concorrentes
  { id: 'socar-de-cima', nome: 'Soco de cima (luva/carrinho)' },
  { id: 'socar-de-baixo', nome: 'Soco de baixo (luva/carrinho)' },
  { id: 'socar-da-esquerda', nome: 'Soco da esquerda' },
  { id: 'socar-da-direita', nome: 'Soco da direita' },
  { id: 'chacoalhar', nome: 'Chacoalhar (logo/fundo)' },
  { id: 'pular-girando', nome: 'Pular girando (produto)' },
  { id: 'subir-com-mola', nome: 'Subir com mola (produto)' },
  { id: 'zoom-com-tremor', nome: 'Zoom com tremor (produto)' },
  { id: 'abrir-de-lado', nome: 'Abrir de lado (produto)' },
  { id: 'digitar', nome: 'Máquina de escrever', so: ['texto'] },
  { id: 'pulsar', nome: 'Pulsar', continua: true },
  { id: 'balancar', nome: 'Balançar', continua: true },
  { id: 'piscar', nome: 'Piscar', continua: true },
  { id: 'panoramica', nome: 'Panorâmica lenta', continua: true, so: ['imagem'] },
  { id: 'flutuar', nome: 'Flutuar', continua: true },
  { id: 'flutuar-lento', nome: 'Flutuar devagar', continua: true },
  { id: 'oscilar', nome: 'Ir e voltar (lados)', continua: true },
  { id: 'tremer', nome: 'Tremer', continua: true },
  { id: 'respirar', nome: 'Respirar', continua: true },
  { id: 'girar-sempre', nome: 'Girar sem parar', continua: true },
  { id: 'quicar-sempre', nome: 'Quicar sem parar', continua: true },
  { id: 'brilhar', nome: 'Brilhar', continua: true },
  { id: 'vibrar', nome: 'Vibrar (tremor contínuo)', continua: true },
  { id: 'piscar-luz', nome: 'Piscar como luz (falhando)', continua: true },
];

/** F-290: as saídas (no fim do tempo do elemento) */
export const SAIDAS: { id: TipoDeSaida; nome: string }[] = [
  { id: 'sumir', nome: 'Sumir (fade)' }, { id: 'subir', nome: 'Sair por cima' }, { id: 'descer', nome: 'Sair por baixo' },
  { id: 'esquerda', nome: 'Sair pela esquerda' }, { id: 'direita', nome: 'Sair pela direita' }, { id: 'diminuir', nome: 'Diminuir' },
  { id: 'aumentar', nome: 'Aumentar e sumir' }, { id: 'girar', nome: 'Girar e sumir' },
];

/** Efeitos que repetem durante o vídeo (servem como "depois" de uma entrada). */
export const CONTINUAS: TipoDeAnimacao[] = ['pulsar', 'balancar', 'piscar', 'panoramica', 'flutuar', 'flutuar-lento', 'oscilar', 'tremer', 'respirar', 'girar-sempre', 'quicar-sempre', 'brilhar', 'vibrar', 'piscar-luz', 'fundo-respirar', 'fundo-deslizar', 'fundo-subir', 'fundo-luz'];

/**
 * F-308 (pedido do dono): o FUNDO da arte também se mexe. Movimentos próprios do fundo: a imagem fica um pouco maior que a
 * tela, então ao se mexer nunca aparece borda. Valem na tela, na prévia e no vídeo exportado.
 */
export const MOVIMENTOS_DO_FUNDO: { id: TipoDeAnimacao | null; nome: string }[] = [
  { id: null, nome: 'Parado' },
  { id: 'panoramica', nome: 'Aproximar devagar' },
  { id: 'fundo-respirar', nome: 'Respirar (vai e volta)' },
  { id: 'fundo-deslizar', nome: 'Deslizar para os lados' },
  { id: 'fundo-subir', nome: 'Subir e descer' },
  { id: 'fundo-luz', nome: 'Luz pulsando' },
];
/** o movimento do fundo: contínuo desde o começo, o vídeo inteiro */
export const movimentoDoFundo = (id: TipoDeAnimacao | null): Animacao | null => (id ? { tipo: id, atraso: 0, duracao: 1, depois: null } : null);

export const DURACAO_PADRAO = 8;
export const duracaoDoVideo = (d: Documento) => Math.min(30, Math.max(2, d.video?.duracao ?? DURACAO_PADRAO));
export const temAnimacao = (d: Documento) => d.camadas.some((c) => c.visivel && c.animacao);

/** `zoom`: aproximação DENTRO da moldura da foto (panorâmica), sem a foto crescer por cima do resto */
export interface EstadoAnimado { alfa: number; dx: number; dy: number; escala: number; rot: number; letras: number | null; zoom: number; /** F-290: largura (virar) */ ex: number; /** F-460: rastro de movimento (0–1) na aproximação gigante */ rastro?: number; /** F-483: borrão de movimento (px do documento) */ bx?: number; by?: number; borrao?: number }
const PARADO: EstadoAnimado = { alfa: 1, dx: 0, dy: 0, escala: 1, rot: 0, letras: null, zoom: 1, ex: 1 };
/** soma dois estados (os movimentos se somam sem salto) */
const somar = (a: EstadoAnimado, b: EstadoAnimado): EstadoAnimado => ({ alfa: a.alfa * b.alfa, dx: a.dx + b.dx, dy: a.dy + b.dy, escala: a.escala * b.escala, rot: a.rot + b.rot, letras: a.letras ?? b.letras, zoom: a.zoom * b.zoom, ex: a.ex * b.ex, rastro: Math.max(a.rastro ?? 0, b.rastro ?? 0) || undefined,
  bx: (a.bx ?? 0) + (b.bx ?? 0) || undefined, by: (a.by ?? 0) + (b.by ?? 0) || undefined, borrao: Math.max(a.borrao ?? 0, b.borrao ?? 0) || undefined });

/** F-483: a trilha no instante t (reta entre os pontos; antes do 1º e depois do último, o próprio ponto). */
export function quadroNoTempo(q: QuadroDeMovimento[], t: number): EstadoAnimado {
  let k = 0;
  while (k < q.length - 1 && q[k + 1].t <= t) k++;
  const A = q[k], B = q[Math.min(k + 1, q.length - 1)];
  const u = B.t > A.t ? Math.min(1, Math.max(0, (t - A.t) / (B.t - A.t))) : 0;
  const v = (c: Exclude<keyof QuadroDeMovimento, 't'>, neutro: number) => { const x = A[c] ?? neutro, y = B[c] ?? neutro; return x + (y - x) * u; };
  return { ...PARADO, alfa: v('a', 1), dx: v('dx', 0), dy: v('dy', 0), escala: v('s', 1), rot: v('r', 0), bx: v('bx', 0), by: v('by', 0), borrao: v('b', 0) };
}
const suave = (p: number) => 1 - Math.pow(1 - p, 3);
/** P-34: passa do ponto e volta (curva back) */
const passaEVolta = (p: number) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);
/** P-34: mola amortecida (0 → 1, balança e assenta) */
function mola(t: number, w = 12, z = 0.6) {
  if (t <= 0) return 0;
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}

/** Como a camada aparece no instante `t` (segundos). Sem animação: parada. */
export function estadoNoTempo(c: Camada, t: number, total = DURACAO_PADRAO): EstadoAnimado {
  const a = c.animacao;
  if (!a) return PARADO;
  let e = estadoDe(c, a, t, total);
  // F-234: terminou de entrar → passa a se mexer com o efeito contínuo; F-290: até DOIS movimentos juntos (somados, sem salto)
  const inicioDepois = CONTINUAS.includes(a.tipo) ? a.atraso : a.atraso + a.duracao;
  for (const dep of [CONTINUAS.includes(a.tipo) ? null : a.depois, a.depois2]) {
    if (dep && t >= inicioDepois) e = somar(e, estadoDe(c, { tipo: dep, atraso: inicioDepois, duracao: 1 }, t, total));
  }
  // F-290: saída no fim do tempo do elemento
  if (a.saida) {
    const ini = a.saida.em ?? total - a.saida.duracao;
    if (t > ini) e = somar(e, saidaDe(c, a.saida.tipo, Math.min(1, (t - ini) / Math.max(0.1, a.saida.duracao))));
  }
  if (a.quadros?.length) e = somar(e, quadroNoTempo(a.quadros, t));
  if (a.quadrosDoFim?.length) e = somar(e, quadroNoTempo(a.quadrosDoFim, t - total));
  return e;
}

/** F-290: o estado da saída (p de 0 a 1), suave no começo */
function saidaDe(c: Camada, tipo: TipoDeSaida, p: number): EstadoAnimado {
  const e = p * p * (3 - 2 * p);
  switch (tipo) {
    case 'sumir': return { ...PARADO, alfa: 1 - e };
    case 'subir': return { ...PARADO, alfa: 1 - e, dy: -e * Math.max(160, c.h * 0.8) };
    case 'descer': return { ...PARADO, alfa: 1 - e, dy: e * Math.max(160, c.h * 0.8) };
    case 'esquerda': return { ...PARADO, alfa: 1 - e, dx: -e * Math.max(300, c.w) };
    case 'direita': return { ...PARADO, alfa: 1 - e, dx: e * Math.max(300, c.w) };
    case 'diminuir': return { ...PARADO, alfa: 1 - e, escala: 1 - 0.7 * e };
    case 'aumentar': return { ...PARADO, alfa: 1 - e, escala: 1 + 0.6 * e };
    case 'girar': return { ...PARADO, alfa: 1 - e, rot: 200 * e, escala: 1 - 0.5 * e };
  }
}

function estadoDe(c: Camada, a: Animacao, t: number, total: number): EstadoAnimado {
  const local = t - a.atraso;
  const p = Math.min(1, Math.max(0, local / Math.max(0.1, a.duracao)));
  const e = suave(p);
  switch (a.tipo) {
    case 'surgir': return { ...PARADO, alfa: e };
    case 'subir': return { ...PARADO, alfa: e, dy: (1 - e) * Math.max(120, c.h * 0.6) };
    case 'descer': return { ...PARADO, alfa: e, dy: -(1 - e) * Math.max(120, c.h * 0.6) };
    case 'esquerda': return { ...PARADO, alfa: e, dx: -(1 - e) * Math.max(240, c.w * 0.8) };
    case 'direita': return { ...PARADO, alfa: e, dx: (1 - e) * Math.max(240, c.w * 0.8) };
    case 'zoom': return { ...PARADO, alfa: e, escala: 0.4 + 0.6 * e };
    case 'girar': return { ...PARADO, alfa: e, rot: (1 - e) * -180, escala: 0.6 + 0.4 * e };
    // F-290: entradas novas
    case 'quicar': {
      // cai de cima e quica 2 vezes, cada vez mais baixo (curva lisa)
      const altura = Math.max(200, c.h * 0.9);
      const q = p < 0.55 ? 1 - Math.pow(p / 0.55, 2) : p < 0.8 ? 0.22 * Math.sin(((p - 0.55) / 0.25) * Math.PI) : 0.07 * Math.sin(((p - 0.8) / 0.2) * Math.PI);
      return { ...PARADO, alfa: Math.min(1, p * 4), dy: -q * altura };
    }
    case 'zoom-de-longe': return { ...PARADO, alfa: e, escala: 2.2 - 1.2 * e };
    case 'virar': return { ...PARADO, alfa: local < 0 ? 0 : 1, ex: Math.max(0.02, Math.abs(Math.cos((1 - e) * Math.PI / 2 * 1)) ) };
    // P-34: o preço ESTOURA: cresce passando do ponto, leva um soco de 18% e assenta
    case 'estourar': {
      if (local < 0) return { ...PARADO, alfa: 0, escala: 0.001 };
      let k = Math.max(0.001, passaEVolta(p));
      k *= 1 + 0.18 * Math.exp(-Math.pow(p - 0.6, 2) / 0.012);
      return { ...PARADO, escala: k };
    }
    // P-34: o produto entra de lado com MOLA (passa um pouco, volta e assenta) e cresce de 72% para 100%
    case 'mola-esquerda': case 'mola-direita': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      const m = mola(local * (0.7 / Math.max(0.1, a.duracao)));
      const lado = a.tipo === 'mola-esquerda' ? -1 : 1;
      return { ...PARADO, dx: lado * (1 - m) * Math.max(900, c.w * 2.2), escala: 0.72 + 0.28 * Math.min(1.05, m) };
    }
    // P-34: a logo/selo da abertura chega GIGANTE (220%) e assenta com mola
    case 'chegar-gigante': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      const m = mola(local * (0.8 / Math.max(0.1, a.duracao)), 11, 0.5);
      return { ...PARADO, alfa: Math.min(1, local / 0.18), escala: 2.2 - 1.2 * m };
    }
    // F-317: cai do alto, gigante e inclinada, acelerando (gravidade); bate, achata e assenta com mola
    case 'cair-do-ceu': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      if (p < 1) { const q = p * p; return { ...PARADO, alfa: Math.min(1, p * 6), dy: -(1 - q) * Math.max(1600, c.h * 3.2), escala: 1.75 - 0.75 * q, rot: -11 * (1 - q) }; }
      const s = local - a.duracao;
      const amassa = Math.exp(-s * 8) * Math.cos(s * 26);
      const k = 1 - 0.09 * amassa;
      return { ...PARADO, escala: k, ex: (1 + 0.09 * amassa) / k };
    }
    // PEDIDO DO DONO: a logo SURGE GIGANTE cobrindo a tela inteira e ENCOLHE RETO (sem inclinar) até o centro,
    // na proporção que já tem, batendo como um MARTELO de cima pra baixo (o vidro quebra ATRÁS). Assenta com mola.
    case 'martelo': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      if (p < 1) {
        const q = p * p, o = a.origem;
        if (o) { const r = 1 - q; return { ...PARADO, alfa: Math.min(1, p * 5), escala: o.escala - (o.escala - 1) * q, dx: r * (o.cx - (c.x + c.w / 2)), dy: r * (o.cy - (c.y + c.h / 2)), rastro: o.rastro ? o.rastro * Math.sin(Math.PI * Math.min(1, p * 1.15)) : undefined }; }
        return { ...PARADO, alfa: Math.min(1, p * 5), escala: 3.3 - 2.3 * q };
      }
      const s = local - a.duracao;
      const amassa = Math.exp(-s * 9) * Math.cos(s * 28);
      const k = 1 - 0.1 * amassa;
      return { ...PARADO, escala: k, ex: (1 + 0.1 * amassa) / k };
    }
    // F-364: os CACOS do vidro EXPLODEM para fora a partir da batida (arranque rápido, desacelera),
    // passam de TODAS as bordas (cima, baixo, lados) e SOMEM. Serve às filmagens de estilhaços.
    case 'espalhar': {
      if (local < 0) return { ...PARADO, alfa: 0, escala: 1 };
      const q = 1 - Math.pow(1 - p, 2.2);                        // arranque rápido, desacelera
      const escala = 1 + 2.4 * q;                                // 1 → 3.4: ultrapassa a tela por todos os lados
      const alfa = p < 0.4 ? 1 : Math.max(0, 1 - (p - 0.4) / 0.6); // segura e some
      return { ...PARADO, alfa, escala };
    }
    // F-446 — PADRÕES DOS CONCORRENTES (luvas/carrinhos que se socam, logo chacoalhando, produtos revelados)
    // soco: vem de FORA da tela em linha reta, rápido, bate no ponto e recua com tranco (some antes de começar)
    case 'socar-de-cima': case 'socar-de-baixo': case 'socar-da-esquerda': case 'socar-da-direita': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      const vert = a.tipo === 'socar-de-cima' || a.tipo === 'socar-de-baixo';
      const lado = a.tipo === 'socar-de-cima' || a.tipo === 'socar-da-esquerda' ? -1 : 1;
      const longe = vert ? Math.max(1100, c.h * 1.4) : Math.max(1300, c.w * 1.4);
      let d: number;
      if (p < 1) d = lado * Math.pow(1 - p, 1.15) * longe; // quase linear, igual às luvas da referência (já aparecem grandes antes da batida)
      else { const s = local - a.duracao; d = -lado * Math.max(18, (vert ? c.h : c.w) * 0.035) * Math.exp(-s * 11) * Math.sin(s * 32); }
      return vert ? { ...PARADO, dy: d } : { ...PARADO, dx: d };
    }
    // chacoalhar: o elemento (logo, fundo) treme forte e para em `duracao` (visível antes e depois)
    case 'chacoalhar': {
      if (local < 0 || p >= 1) return PARADO;
      const f = Math.max(10, Math.min(c.w, c.h) * 0.04) * (1 - p);
      return { ...PARADO, dx: f * Math.sin(local * 97), dy: f * Math.cos(local * 83), rot: 1.6 * (1 - p) * Math.sin(local * 71) };
    }
    // pular girando: o produto nasce do zero girando e estoura passando do tamanho
    case 'pular-girando': {
      if (local < 0) return { ...PARADO, alfa: 0, escala: 0.001 };
      return { ...PARADO, escala: Math.max(0.001, passaEVolta(p)), rot: (1 - e) * -200 };
    }
    // sobe de baixo da tela com mola (passa, volta e assenta)
    case 'subir-com-mola': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      const m = mola(local * (0.7 / Math.max(0.1, a.duracao)));
      return { ...PARADO, dy: (1 - m) * Math.max(900, c.h * 2) };
    }
    // chega grande e treme ao assentar
    case 'zoom-com-tremor': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      if (p < 1) return { ...PARADO, alfa: Math.min(1, p * 4), escala: 1.9 - 0.9 * e };
      const s = local - a.duracao, f = Math.max(6, c.w * 0.02) * Math.exp(-s * 9);
      return { ...PARADO, dx: f * Math.sin(s * 90), dy: f * Math.cos(s * 77) };
    }
    // abre de lado como uma porta (estica da linha até o tamanho)
    case 'abrir-de-lado': {
      if (local < 0) return { ...PARADO, alfa: 0 };
      return { ...PARADO, alfa: Math.min(1, p * 3), ex: Math.max(0.02, passaEVolta(p)) };
    }
    // vibrar: tremor baixo e contínuo (posição), como a logo do concorrente parada na tela
    // F-446 (logo da referência v24): a luz da logo FALHA — de 1 s a 1,9 s depois de chegar ela pisca quadro a quadro (clara/apagada)
    // e depois fica firme; repete a cada 2,6 s
    case 'piscar-luz': {
      if (local < 0) return PARADO;
      // referência v24 medida quadro a quadro: a logo fica firme ~1,1 s e a luz falha por ~0,65 s, mudando A CADA quadro
      const fase = local % 2.6;
      if (fase < 1.0 || fase > 1.7) return PARADO;
      const q = Math.floor(local * 30), r = Math.abs(Math.sin(q * 12.9898 + 4.1) * 43758.5453) % 1;
      return { ...PARADO, alfa: 0.3 + 0.7 * r };
    }
    case 'vibrar': { if (local < 0) return PARADO; const f = Math.max(2, Math.min(c.w, c.h) * 0.006); return { ...PARADO, dx: f * Math.sin(local * 61), dy: f * Math.cos(local * 53) }; }
    case 'surgir-lento': { const q = Math.min(1, Math.max(0, local / Math.max(0.1, a.duracao * 2))); return { ...PARADO, alfa: q * q * (3 - 2 * q) }; }
    case 'digitar': {
      const n = c.tipo === 'texto' ? c.texto.length : 0;
      return { ...PARADO, alfa: local < 0 ? 0 : 1, letras: Math.floor(n * p) };
    }
    case 'pulsar': return local < 0 ? PARADO : { ...PARADO, escala: 1 + 0.06 * Math.sin((local * 2 * Math.PI) / 1.2) };
    case 'balancar': return local < 0 ? PARADO : { ...PARADO, rot: 4 * Math.sin((local * 2 * Math.PI) / 1.6) };
    case 'piscar': return local < 0 ? PARADO : { ...PARADO, alfa: 0.55 + 0.45 * Math.cos((local * 2 * Math.PI) / 1.1) };
    case 'flutuar': return local < 0 ? PARADO : { ...PARADO, dy: -10 * Math.sin((local * 2 * Math.PI) / 2.4) };
    // F-382: sobe e desce devagar (4 s) pelo relógio do VÍDEO — as duas logos andam juntas; entra suave (sem salto)
    case 'flutuar-lento': { if (local < 0) return PARADO; const k = Math.min(1, local / 0.8), s = Math.sin((t * 2 * Math.PI) / 4); return { ...PARADO, dy: -k * Math.max(5, c.h * 0.05) * s, escala: 1 + k * 0.012 * s }; }
    // F-290: movimentos contínuos novos (todos por seno: lisos, sem salto)
    case 'oscilar': return local < 0 ? PARADO : { ...PARADO, dx: Math.max(10, c.w * 0.04) * Math.sin((local * 2 * Math.PI) / 2) };
    case 'tremer': return local < 0 ? PARADO : { ...PARADO, rot: 2.2 * Math.sin(local * 2 * Math.PI * 4) * (0.5 + 0.5 * Math.sin(local * 2 * Math.PI * 0.5)) };
    case 'respirar': return local < 0 ? PARADO : { ...PARADO, escala: 1 + 0.035 * Math.sin((local * 2 * Math.PI) / 3) };
    case 'girar-sempre': return local < 0 ? PARADO : { ...PARADO, rot: (local * 360) / 6 };
    case 'quicar-sempre': return local < 0 ? PARADO : { ...PARADO, dy: -Math.abs(Math.sin((local * Math.PI) / 0.9)) * Math.max(12, c.h * 0.06) };
    case 'brilhar': return local < 0 ? PARADO : { ...PARADO, alfa: 0.82 + 0.18 * (0.5 + 0.5 * Math.cos((local * 2 * Math.PI) / 1.4)), escala: 1 + 0.02 * Math.sin((local * 2 * Math.PI) / 1.4) };
    // F-308: movimentos do fundo (sempre maior que a tela: nunca mostra borda)
    case 'fundo-respirar': return { ...PARADO, escala: 1.07 + 0.05 * Math.sin((Math.max(0, local) * 2 * Math.PI) / 6) };
    case 'fundo-deslizar': return { ...PARADO, escala: 1.12, dx: c.w * 0.045 * Math.sin((Math.max(0, local) * 2 * Math.PI) / 8) };
    case 'fundo-subir': return { ...PARADO, escala: 1.12, dy: c.h * 0.04 * Math.sin((Math.max(0, local) * 2 * Math.PI) / 8) };
    case 'fundo-luz': return { ...PARADO, escala: 1.03, alfa: 0.86 + 0.14 * (0.5 + 0.5 * Math.cos((Math.max(0, local) * 2 * Math.PI) / 2.2)) };
    case 'panoramica': {
      const q = Math.min(1, Math.max(0, local / Math.max(1, total - a.atraso)));
      return { ...PARADO, zoom: 1 + 0.15 * suave(q) };
    }
  }
}

/**
 * F-234 — COREOGRAFIA: a versão em vídeo de qualquer arte, com os mesmos comandos de animação que o usuário usa à mão.
 * Todos os elementos se mexem em coerência: o fundo/foto abre com a panorâmica lenta; as faixas e formas surgem primeiro;
 * depois, de cima para baixo, cada texto entra pelo lado em que está (topo desce, esquerda entra da esquerda, direita da
 * direita, embaixo sobe), um após o outro; o selo de preço entra com zoom e fica pulsando; o botão sobe e pisca de leve;
 * fotos pequenas (produto, logo) entram com zoom e ficam flutuando. Nada entra junto: o olhar segue a leitura da arte.
 */
export function coreografia(d: Documento): Documento {
  const { w: W, h: H } = d.formato === '9:16' ? { w: 1080, h: 1920 } : { w: 1920, h: 1080 };
  const vivas = d.camadas.filter((c) => c.visivel && !c.bloqueada);
  const fotoPrincipal = vivas.filter((c) => c.tipo === 'imagem').sort((a, b) => b.w * b.h - a.w * a.h)[0];
  // ordem de leitura: de cima para baixo e, na mesma altura, da esquerda para a direita
  const leitura = vivas.filter((c) => c !== fotoPrincipal && c.tipo !== 'forma').sort((a, b) => (Math.abs(a.y - b.y) < 40 ? a.x - b.x : a.y - b.y));
  const ordem = new Map(leitura.map((c, i) => [c.id, i]));
  const r = (n: number) => Math.round(n * 100) / 100;
  const camadas = d.camadas.map((c) => {
    if (c.bloqueada || !c.visivel) return c;
    if (c === fotoPrincipal) return { ...c, animacao: { tipo: 'panoramica' as const, atraso: 0, duracao: 1 } };
    if (c.tipo === 'forma') {
      // faixas largas varrem a tela pelo lado em que estão; formas pequenas surgem
      const larga = c.w > W * 0.5;
      const tipo: TipoDeAnimacao = larga ? (c.x + c.w / 2 < W / 2 ? 'esquerda' : 'direita') : 'surgir';
      return { ...c, animacao: { tipo, atraso: r(Math.min(0.4, (c.y / H) * 0.4)), duracao: 0.6 } };
    }
    const i = ordem.get(c.id) ?? 0;
    const atraso = r(0.5 + 0.32 * i);
    const meioX = c.x + c.w / 2, meioY = c.y + c.h / 2;
    if (c.tipo === 'selo') return { ...c, animacao: { tipo: 'zoom' as const, atraso, duracao: 0.6, depois: 'pulsar' as const } };
    if (c.tipo === 'imagem') return { ...c, animacao: { tipo: 'zoom' as const, atraso, duracao: 0.7, depois: 'flutuar' as const } };
    if (c.nome === 'Botão' || /^cta|botão|preço/i.test(c.nome)) return { ...c, animacao: { tipo: 'subir' as const, atraso, duracao: 0.6, depois: 'pulsar' as const } };
    const tipo: TipoDeAnimacao = meioY < H * 0.28 ? 'descer' : meioY > H * 0.72 ? 'subir' : meioX < W * 0.38 ? 'esquerda' : meioX > W * 0.62 ? 'direita' : 'subir';
    return { ...c, animacao: { tipo, atraso, duracao: c.nome.startsWith('Título') ? 0.8 : 0.6 } };
  });
  const fim = camadas.reduce((m, c) => Math.max(m, c.animacao ? c.animacao.atraso + c.animacao.duracao : 0), 0);
  return { ...d, camadas, video: { duracao: Math.max(d.video?.duracao ?? DURACAO_PADRAO, Math.ceil(fim + 3)) } };
}

/** Sugestão pronta ("Animar tudo"): a coreografia coerente da arte inteira, como um "estilo" do Canva. */
export const animarTudo = (d: Documento): Documento => coreografia(d);

export const tirarAnimacoes = (d: Documento): Documento => ({ ...d, camadas: d.camadas.map((c) => ({ ...c, animacao: null })) });
