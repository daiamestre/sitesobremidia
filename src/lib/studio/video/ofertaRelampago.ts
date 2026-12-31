import { quadroNoTempo, type QuadroDeMovimento } from '../animacao';
import { efeitoReal, forma, imagem, selo as seloDoPreco, TAMANHO_DOC, texto, type Camada, type FormatoDoc } from '../documento';
import { camadasDoProduto, projetoDoCarrossel, type OpcoesDoPalco, type ProdutoNoPalco } from '../palco';
import { balaoEscolhido, lugarDoBalao, roupaDoBalao } from './balaoDaPessoa';
import { inicios, type ProjetoDeVideo } from './linha';
import { brilho, estrelinha, fita, fundoOficial, onda, rodape, seloEstrela, SOBRA_DA_ONDA, tom } from './relampagoCenario';

/**
 * F-483 (pedido do dono, 28/12/2026): modelo de vídeo em DUAS CORES com moedas de ouro 3D e objetos REAIS do segmento.
 * Os tempos, deslocamentos e tamanhos abaixo foram MEDIDOS quadro a quadro (30 fps) na referência do dono:
 * entrada do produto, batida do preço (a câmera treme e o produto pulsa junto), selo, riscado e rolagem entre produtos.
 */
export const ID_OFERTA_RELAMPAGO = 'video-oferta-relampago';

export interface CoresDoFundo { cor1: string; cor2: string }

const CORES: Record<string, CoresDoFundo> = {
  mercado: { cor1: '#254b93', cor2: '#f7b010' },
  padaria: { cor1: '#96431f', cor2: '#f7b010' },
  hortifruti: { cor1: '#1c9148', cor2: '#f7b010' },
  acougue: { cor1: '#a80f16', cor2: '#ffc62b' },
  farmacia: { cor1: '#0b6fb8', cor2: '#ffd23a' },
  pet: { cor1: '#5a2aa8', cor2: '#ffc72e' },
  bebidas: { cor1: '#0a3f93', cor2: '#ffb81f' },
};
export const coresDoSegmento = (segmento?: string): CoresDoFundo => CORES[segmento ?? ''] ?? CORES.mercado;

const o = (n: string) => `/studio/objetos/${n}.webp`;
const rec = (n: string) => `/studio/recortes/${n}.webp`;
/** Objetos do segmento: sempre foto real, no máximo do tamanho das moedas (regra do dono). */
const OBJETOS: Record<string, string[]> = {
  hortifruti: ['tomate', 'laranja-pera', 'banana-prata', 'morango', 'pimentao-amarelo', 'limao-taiti', 'maca-gala', 'uva-niagara'].map(o),
  mercado: ['arroz', 'cafe', 'oleo', 'leite', 'macarrao', 'feijao', 'acucar', 'nescau'].map(rec),
  padaria: ['pao', 'bolo', 'panetone', 'bolo-chocolate'].map(rec),
};
const FOLHAS = ['alface-crespa', 'hortela', 'manjericao'].map(o);

function unidade(u?: string | null): string {
  const t = (u ?? '').trim().toLowerCase();
  if (!t || t === 'un' || t === 'und' || t === 'unidade') return 'a unidade';
  if (t === 'kg') return 'o kg';
  if (t === 'cx' || t === 'caixa') return 'a caixa';
  if (t === 'pct' || t === 'pacote') return 'o pacote';
  return t;
}
/** quebra o nome em até 2 linhas parecidas */
function linhasDoNome(nome: string): string[] {
  const p = nome.trim().toUpperCase().split(/\s+/);
  if (p.length < 2 || nome.length <= 15) return [p.join(' ')];
  let melhor = [p.join(' ')], tam = Infinity;
  for (let k = 1; k < p.length; k++) {
    const l = [p.slice(0, k).join(' '), p.slice(k).join(' ')], m = Math.max(l[0].length, l[1].length);
    if (m < tam) { tam = m; melhor = l; }
  }
  return melhor;
}

const SELOS = ['SUPER\nOFERTA', 'PREÇO\nBAIXO', 'MENOR\nPREÇO', 'OFERTA\nBOA'];

const reais = (n: number) => {
  const [i, c] = n.toFixed(2).split('.');
  return { i: i.replace(/\B(?=(\d{3})+(?!\d))/g, '.'), c };
};

type Q = QuadroDeMovimento;
type Caixa = { x: number; y: number; w: number; h: number };
type Batida = { som: 'impacto' | 'brilho'; em: number; volume?: number };
type Cena = { camadas: Camada[]; tela: { em: number; forca: number }[]; batidas: Batida[] };

/** Um quadro do vídeo (30 fps). */
const F = 1 / 30;
const serie = (t0: number, valores: Partial<Q>[], passo = F): Q[] => valores.map((v, i) => ({ t: t0 + i * passo, ...v }));
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Soma várias trilhas de movimento numa só (posição e giro somam; tamanho e transparência multiplicam). */
function junta(...trilhas: Q[][]): Q[] {
  const vivas = trilhas.filter((t) => t.length);
  if (vivas.length < 2) return vivas[0] ?? [];
  const ts = [...new Set(vivas.flatMap((t) => t.map((q) => Number(q.t.toFixed(4)))))].sort((a, b) => a - b);
  return ts.map((t) => {
    const e = vivas.map((v) => quadroNoTempo(v, t));
    const soma = (f: (x: (typeof e)[number]) => number | undefined) => r3(e.reduce((s, x) => s + (f(x) ?? 0), 0));
    const vezes = (f: (x: (typeof e)[number]) => number) => r3(e.reduce((s, x) => s * f(x), 1));
    const q: Q = { t };
    const [dx, dy, r, bx, by, b] = [soma((x) => x.dx), soma((x) => x.dy), soma((x) => x.rot), soma((x) => x.bx), soma((x) => x.by), soma((x) => x.borrao)];
    const [s, a] = [vezes((x) => x.escala), vezes((x) => x.alfa)];
    if (dx) q.dx = dx;
    if (dy) q.dy = dy;
    if (r) q.r = r;
    if (bx) q.bx = bx;
    if (by) q.by = by;
    if (b) q.b = b;
    if (s !== 1) q.s = s;
    if (a !== 1) q.a = a;
    return q;
  });
}

const anima = (c: Camada, quadros: Q[], quadrosDoFim: Q[] = []): Camada =>
  quadros.length || quadrosDoFim.length
    ? ({ ...c, animacao: { tipo: 'surgir', atraso: -1, duracao: 0.1, quadros: quadros.length ? quadros : null, quadrosDoFim: quadrosDoFim.length ? quadrosDoFim : null } } as Camada)
    : c;

const surge = (t: number): Q[] => [{ t: t - 0.001, a: 0 }, { t, a: 1 }];
const some = (t: number): Q[] => [{ t: t - 0.001, a: 1 }, { t, a: 0 }];

/** Movimento de um GRUPO (giro e tamanho em volta de um centro) convertido para a trilha de uma camada dele. */
const doGrupo = (trilha: Q[], gx: number, gy: number, c: Caixa): Q[] =>
  trilha.map((q) => {
    const [cx, cy, s, r] = [c.x + c.w / 2, c.y + c.h / 2, q.s ?? 1, ((q.r ?? 0) * Math.PI) / 180];
    const [vx, vy] = [(cx - gx) * s, (cy - gy) * s];
    return { ...q, dx: r3(gx + vx * Math.cos(r) - vy * Math.sin(r) + (q.dx ?? 0) - cx), dy: r3(gy + vx * Math.sin(r) + vy * Math.cos(r) + (q.dy ?? 0) - cy) };
  });

/** Inclina a camada parada em volta do centro do grupo. */
const gira = (c: Camada, gx: number, gy: number, g: number): Camada => {
  const [q] = doGrupo([{ t: 0, r: g }], gx, gy, c as unknown as Caixa);
  return { ...c, x: c.x + (q.dx ?? 0), y: c.y + (q.dy ?? 0), rot: ((c as { rot?: number }).rot ?? 0) + g } as Camada;
};

/** Sai de um ponto (deslocado, girado, em outro tamanho) e chega ao lugar, com borrão na direção do movimento. */
// segura a pose inicial, sem borrão, até o movimento começar
const parado = (q: Q[]): Q[] => [{ ...q[0], t: 0, bx: 0, by: 0 }, { ...q[0], t: q[0].t - 0.001, bx: 0, by: 0 }, ...q];

function voa(de: { dx?: number; dy?: number; r?: number; s?: number }, n: number, t0 = 0): Q[] {
  const p = (i: number) => 1 - (1 - i / n) ** 2.6;
  return Array.from({ length: n + 1 }, (_, i) => {
    const [f, d] = [1 - p(i), i < n ? p(i + 1) - p(i) : 0];
    return {
      t: t0 + i * F, dx: r3((de.dx ?? 0) * f), dy: r3((de.dy ?? 0) * f), r: r3((de.r ?? 0) * f), s: r3(1 + ((de.s ?? 1) - 1) * f),
      bx: r3(Math.abs(de.dx ?? 0) * d * 0.6), by: r3(Math.abs(de.dy ?? 0) * d * 0.6),
    };
  });
}

/** Medido na referência: altura (% da tela), tamanho e giro do produto, quadro a quadro, ao entrar. */
const ENTRADA_DY = [45, 30, 19, 9, 3.5, 2, 1.35, 1.2, 0.87, 0.38, 0.29, 0.55, 0.71, 0.74, 0.42, 0.21, 0.11, 0.09, 0];
const ENTRADA_S = [1, 1, 1.01, 1.03, 1.05, 1.055, 1.052, 1.037, 1.013, 0.995, 0.995, 1.007, 1.015, 1.017, 1.005, 0.997, 0.994, 0.994, 1];
const ENTRADA_R = [0, -0.4, -0.8, -1.2, -1.5, -1.6, -1.6, -1.3, -1, -0.7, -0.55, -0.4, -0.25, -0.1, 0, 0, 0, 0, 0];
const ENTRADA_BY = [0.09, 0.08, 0.06, 0.04, 0.015];
/** Medido: o produto pulsa a cada preço que bate. */
const SOCO_S = [1.002, 1.022, 1.034, 1.038, 1.021, 1.01, 1.002, 0.999, 0.999, 1];
const SOCO_DY = [0, -0.003, -0.006, -0.008, -0.005, -0.002, 0.001, 0.001, 0, 0];
/** Medido: rolagem do conteúdo entre um produto e outro (fração da altura). */
const ROLA_DY = [0.45, 0.3, 0.19, 0.09, 0.035, 0.01, 0];
const ROLA_BY = [0.09, 0.08, 0.06, 0.04, 0.015, 0, 0];

/** Largura aproximada da letra (Poppins extra negrito), em fração do tamanho. */
const larguraDe = (t: string) => [...t].reduce((n, l) => n + (/[ .,:;!|iíl1'-]/.test(l) ? 0.36 : /[MW%@]/.test(l) ? 0.98 : /[A-ZÀ-Ý0-9]/.test(l) ? 0.74 : 0.64), 0);

/** Divide a frase em até 4 linhas equilibradas e devolve o maior tamanho que cabe inteiro na área. */
export function encaixa(t: string, area: { w: number; h: number; raio?: number }, maximo: number, ent = 1.02, ex = 1): { tam: number; linhas: string[]; larga: number } {
  const palavras = t.trim().split(/\s+/);
  const cabe = (linhas: string[], tam: number) => linhas.every((l, j) => {
    const meia = (larguraDe(l) * tam * ex) / 2;
    if (!area.raio) return meia * 2 <= area.w && linhas.length * tam * ent <= area.h * 1.001;
    const y = Math.abs(j - (linhas.length - 1) / 2) * tam * ent + tam * 0.36;
    return meia * meia + y * y <= area.raio * area.raio;
  });
  let melhor = { tam: 0, linhas: [t.trim()] };
  for (let n = 1; n <= Math.min(4, palavras.length); n++) {
    // menor largura em que a frase cabe em n linhas
    const total = larguraDe(palavras.join(' '));
    let linhas: string[] = [];
    for (let alvo = total / n; alvo <= total + 1; alvo += 0.2) {
      linhas = palavras.reduce<string[]>((l, p) => { const u = l[l.length - 1]; if (u !== undefined && larguraDe(`${u} ${p}`) <= alvo) l[l.length - 1] = `${u} ${p}`; else l.push(p); return l; }, []);
      if (linhas.length <= n) break;
    }
    let tam = maximo;
    while (tam > maximo * 0.08 && !cabe(linhas, tam)) tam *= 0.97;
    if (tam > melhor.tam * 1.04) melhor = { tam, linhas };
  }
  return { ...melhor, larga: Math.max(...melhor.linhas.map(larguraDe)) * melhor.tam * ex };
}

export function projetoOfertaRelampago(
  lista: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, segmento: string | undefined,
  logoDaCampanha: string | null, logoDoCliente: string | null, reservas: string[] = [],
): ProjetoDeVideo {
  const base = projetoDoCarrossel(lista, formato, opcoes);
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const deitado = W / H > 1.2;
  const { cor1, cor2 } = opcoes.cores ?? coresDoSegmento(segmento);
  const itens = OBJETOS[segmento ?? ''] ?? (reservas.length ? reservas : lista.map((p) => p.imagem?.url ?? '').filter(Boolean));
  const item = (i: number) => itens[i % Math.max(1, itens.length)] ?? o('moeda-2');
  const horta = segmento === 'hortifruti';
  /** "Só a logo": sem placa nem nome, com a logo do estabelecimento maior no canto. */
  const soLogo = !!(logoDoCliente && (opcoes.soLogo || deitado));
  const loja = soLogo ? '' : opcoes.loja?.trim() ?? '';
  /** Frase do usuário para aquele lugar; vazio = a frase padrão do modelo. */
  const tx = (chave: string, padrao: string) => opcoes.textos?.[chave]?.trim() || padrao;

  // A coluna do nome/preço é a mesma da referência (1080×1920); nos outros formatos ela muda de tamanho e de lugar.
  // TV (pedido do dono, 29/12/2026): loja no canto esquerdo, campanha no direito, produto grande perto do centro com o nome embaixo dele, preço à direita
  const k = deitado ? 0.93 : Math.min(1, (H / 1920) * 1.08);
  const hk = deitado ? 0.9 : k;
  const larg = 1080 * k;
  const X = (x: number) => (deitado ? W * 0.545 - 0.055 * larg : (W - larg) / 2) + x * larg;
  const Y = (y: number) => (deitado ? 0.3 : 0.505) * H + (y - 0.505) * 1920 * k;
  const L = (v: number) => v * larg;
  const P1: Caixa = deitado ? { x: 0.188 * W, y: 0.23 * H, w: 0.376 * W, h: 0.53 * H } : { x: 0.07 * W, y: 0.17 * H, w: 0.8 * W, h: 0.32 * H };
  const PX = (x: number) => P1.x + ((x - 0.07) / 0.8) * P1.w;
  const PY = (y: number) => P1.y + ((y - 0.17) / 0.32) * P1.h;
  const D = (d: number) => d * 1080 * (deitado ? 0.8 : k);

  const vermelho = { de: '#e8222c', para: '#b5121f' };
  const escuro = { de: tom(cor1, -0.25), para: tom(cor1, -0.6) };
  const ladoEscuro = tom(cor1, -0.72);
  const cor = tom(cor1, -0.45);

  // ---------- peças ----------
  const img = (nome: string, src: string, b: Caixa, extra: object = {}) => imagem(nome, src, b.x, b.y, b.w, b.h, { ajuste: 'conter', ...extra } as never) as Camada;
  const quad = (cx: number, cy: number, d: number, a = d): Caixa => ({ x: cx - d / 2, y: cy - a / 2, w: d, h: a });
  const sombra = (f = 1) => ({ cor: 'rgba(0,0,0,.36)', desfoque: 24 * k * f, dx: 0, dy: 15 * k * f });
  const caixa = (nome: string, b: Caixa, raio: number, fundo: string, extra: object = {}) => forma(nome, b.x, b.y, b.w, b.h, { forma: 'retangulo', cor: fundo, raio, ...extra } as never) as Camada;
  /** Texto pelo CENTRO; `ex` estica na horizontal (os números da referência são mais estreitos que a fonte). */
  const rotulo = (nome: string, t: string, xc: number, yc: number, tam: number, c: string, extra: object = {}, ex = 1, largura = 0): Camada => {
    const linhas = t.split('\n');
    const w = largura ? largura / ex : Math.max(...linhas.map((l) => l.length)) * tam * 0.95 + tam;
    const ent = (extra as { entrelinha?: number }).entrelinha ?? 1;
    // o motor mede a profundidade do 3D como fração da letra; aqui ela é dada em pixels
    const r3 = (extra as { relevo3d?: { profundidade: number } }).relevo3d;
    if (r3) extra = { ...extra, relevo3d: { ...r3, profundidade: r3.profundidade / tam } };
    return texto(nome, t, xc - w / 2, yc - (tam * ent * linhas.length) / 2, w, {
      fonte: 'poppins', peso: 800, tamanho: tam, cor: c, alinhamento: 'center', entrelinha: 1, ...(largura ? { caber: true } : {}), ...(ex !== 1 ? { esticaX: ex } : {}), ...extra,
    } as never) as Camada;
  };
  /**
   * Texto DENTRO de uma forma (balão, fita, cápsula, estrela): sempre no centro exato, no maior tamanho que
   * cabe; frase grande quebra em mais linhas. `raio` = área redonda (estrela), em vez de `w`×`h`.
   */
  const dentro = (nome: string, t: string, xc: number, yc: number, area: { w: number; h: number; raio?: number }, maximo: number, c: string, extra: object = {}, ex = 1): Camada => {
    const ent = (extra as { entrelinha?: number }).entrelinha ?? 1.02;
    const { tam, linhas, larga } = encaixa(t, area, maximo, ent, ex);
    return rotulo(nome, linhas.join('\n'), xc, yc, tam, c, { ...extra, entrelinha: ent }, ex, larga * 1.03);
  };
  const relevo = (g: { de: string; para: string }, lado: string, prof: number, luz = 125) => ({
    relevo3d: { profundidade: prof, face: g.de, faceDegrade: g, lado, borda: null, sombra: 0.22, anguloLuz: luz },
  });
  const trilhaDe = (c: Camada, ...g: Q[][]) => anima(c, junta(...g));

  // ---------- movimentos ----------
  const rolagem = (t0 = 0) => serie(t0, ROLA_DY.map((d, i) => ({ dy: d * H, by: ROLA_BY[i] * H })));
  const sai: Q[] = [
    { t: -4 * F, dy: 0 }, { t: -3 * F, dy: -0.03 * H, by: 0.02 * H }, { t: -2 * F, dy: -0.14 * H, a: 0.85, by: 0.06 * H },
    { t: -F, dy: -0.28 * H, a: 0.5, by: 0.09 * H }, { t: 0, dy: -0.5 * H, a: 0.2, by: 0.1 * H },
  ];
  /** Flutuar lento medido entre as batidas: ±0,4% da altura, ±0,7% de tamanho, ±1,2°. */
  const balanco = (ini: number, fase: number, dur: number, f = 1, ate = 0): Q[] => {
    const n = Math.ceil((dur - ini + (ate ? 0 : 1)) / 0.3);
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = ate ? Math.min(ate, ini + i * 0.3) : ini + i * 0.3;
      const e = Math.min(1, (t - ini) / 0.6 + (ate ? 1 : 0)) * (ate ? Math.min(1, (ate - t) / 0.5) : 1) * f;
      const g = 2 * Math.PI * (t - ini);
      return { t, dy: r3(0.004 * H * Math.sin(g / 3.4 + fase) * e), s: r3(1 + 0.007 * Math.sin(g / 2.9 + fase * 1.7) * e), r: r3(1.2 * Math.sin(g / 3.6 + fase * 0.6) * e) };
    });
  };
  const soco = (t: number, f = 1) => serie(t, SOCO_S.map((s, i) => ({ s: 1 + (s - 1) * f, dy: SOCO_DY[i] * H * f })));
  /** Número entrando: grande e borrado, assenta em 4 quadros. `tb` é o instante da batida. */
  const bate = (tb: number, lado = -1, atraso = 0): Q[] => {
    const t = tb + atraso * F;
    return [
      { t: t - 4 * F - 0.001, a: 0, s: 1.65, dx: 0.04 * larg * lado, dy: 0.02 * H, b: 14 * k },
      ...serie(t - 4 * F, [
        { s: 1.65, dx: 0.04 * larg * lado, dy: 0.02 * H, b: 14 * k, a: 0.8 }, { s: 1.35, dx: 0.02 * larg * lado, dy: 0.01 * H, b: 8 * k, a: 1 },
        { s: 1.2, b: 5 * k }, { s: 1.06, b: 1 }, { s: 1.01 }, { s: 1 },
      ]),
    ];
  };
  /**
   * Preço principal, quadro a quadro como na referência: aparece enorme e um pouco inclinado, crava em
   * 2 quadros passando do ponto (0,946) e volta ao tamanho certo em mais 5. `tb` é o instante da batida.
   */
  const batePrincipal = (tb: number): Q[] => [
    { t: tb - 2 * F - 0.001, a: 0, s: 1.7, r: -5.5, dx: -0.01 * W, dy: -0.039 * H, b: 11 * k },
    ...serie(tb - 2 * F, [
      { a: 1, s: 1.7, r: -5.5, dx: -0.01 * W, dy: -0.039 * H, b: 11 * k }, { s: 1.18, r: -1.5, dy: -0.0125 * H, b: 5 * k },
      { s: 0.98 }, { s: 0.946 }, { s: 0.967 }, { s: 0.973 }, { s: 0.992 }, { s: 0.997 }, { s: 1 },
    ]),
    { t: tb + 12 * F, s: 1 }, { t: tb + 20 * F, s: 1.005 },
  ];
  const deslizaDaEsquerda = (t: number): Q[] => [
    { t: t - 0.001, a: 0, dx: -0.12 * larg }, { t, a: 0.6, dx: -0.12 * larg, bx: 40 * k }, { t: t + F, a: 1, dx: -0.05 * larg, bx: 24 * k }, { t: t + 2 * F, dx: -0.012 * larg, bx: 8 * k }, { t: t + 3 * F, dx: 0 },
  ];
  const pula = (t: number): Q[] => [{ t: t - 0.001, a: 0, s: 0.3 }, ...serie(t, [{ a: 0.6, s: 0.3 }, { a: 1, s: 0.62 }, { s: 0.9 }, { s: 1.07 }, { s: 1.03 }, { s: 1 }])];
  const encolhe = (t: number): Q[] => serie(t, [{ s: 1, a: 1 }, { s: 0.8, a: 0.9 }, { s: 0.5, a: 0.5 }, { s: 0.25, a: 0 }]);

  // ---------- cenário (o mesmo em todas as cenas) ----------
  const fundo = fundoOficial(W, H, cor1);
  const pe = rodape(W, H, cor1, deitado);
  // F-487 (pedido do dono): o fundo que a pessoa escolheu entra no lugar do fundo de duas cores (a textura e as ondas são dele e saem junto)
  const daPessoa = opcoes.ajustes?.[formato]?.['Fundo oficial'] as { src?: string; visivel?: boolean } | undefined;
  const soCor = daPessoa?.visivel === false;
  const fundoTrocado = !!daPessoa?.src || soCor;
  const cxOnda: Caixa = { x: 0, y: 0, w: W, h: deitado ? H : Math.round(H * SOBRA_DA_ONDA) };
  const ondaDe = new Map<string, string>();
  const camadaDaOnda = (de: 'repouso' | 'morro' | 'abre', q: number, quadros: Q[] = []) => {
    const chave = `${de}${q}`;
    if (!ondaDe.has(chave)) ondaDe.set(chave, onda(W, H, cor2, deitado, de, q));
    return anima(img('Onda do fundo', ondaDe.get(chave)!, cxOnda), quadros);
  };
  const cenario = () => soCor ? [] : daPessoa?.src ? [img('Fundo oficial', daPessoa.src, { x: 0, y: 0, w: W, h: H }, { ajuste: 'cobrir' })] : [
    img('Fundo oficial', fundo, { x: 0, y: 0, w: W, h: H }),
    img('Textura do fundo', o(deitado ? 'fundo-letras-h' : 'fundo-letras'), { x: 0, y: 0, w: W, h: H }, { opacidade: 1 }),
  ];
  /** A onda muda de forma por quadros interpolados: [forma, mistura, quadros que fica]. */
  const ondaViva = (de: 'morro' | 'abre', passos: [number, number][]) => {
    if (deitado) return [camadaDaOnda('repouso', 1)];
    let t = 0;
    const r = passos.map(([q, n]) => {
      const ini = t;
      t += n * F;
      return camadaDaOnda(de, q, [...(ini ? surge(ini) : []), ...some(t)]);
    });
    return [...r, camadaDaOnda('repouso', 1, surge(t))];
  };
  const base2 = () => [
    img('Rodapé em onda', pe, { x: 0, y: 0, w: W, h: H }),
    texto('Aviso', tx('aviso', 'Imagens ilustrativas. Ofertas válidas enquanto durarem os estoques.'), 0.06 * W, (deitado ? 0.955 : 0.945) * H, 0.88 * W, {
      fonte: 'poppins', peso: 500, tamanho: 21 * hk, cor: 'rgba(255,255,255,.86)', alinhamento: 'center', caber: true,
    } as never) as Camada,
  ];

  /** Vermelho vivo e nítido no pino. */
  const PINO = { saturacao: 160, contraste: 120, brilho: 98 };

  const placaDaLoja = (cx: number, cy: number, quadros: Q[] = [], fim: Q[] = []): Camada[] => {
    if (!logoDoCliente && !loja) return [];
    if (soLogo) {
      // só a logo, sem círculo nem placa, grande e proporcional à tela (dono, 29/12/2026)
      const [lw, lh] = deitado ? [0.215 * W, 0.18 * H] : [0.42 * W, 0.12 * H];
      const [lx, ly] = [(deitado ? 0.018 : 0.03) * W + lw / 2, (deitado ? 0.03 : 0.025) * H + lh / 2];
      const c = img('Logo da loja', logoDoCliente!, quad(lx, ly, lw, lh), { sombra: sombra(0.8) });
      return [anima(c, quadros.length ? doGrupo(quadros, lx, ly, c) : [], fim)];
    }
    const [w, h] = [0.39 * 1080 * hk, 129 * hk];
    const [x, y, m] = [cx - w / 2, cy - h / 2, h * 0.1];
    const temLogo = !!logoDoCliente;
    const partes = [caixa('Placa da loja', { x, y, w, h }, h / 2, '#ffffff', { borda: { cor: '#e9b53a', largura: 3 * hk }, sombra: sombra(0.8) })];
    if (temLogo) {
      partes.push(img('Logo da loja', logoDoCliente!, { x: x + m * 2.2, y: y + m, w: h * 1.12, h: h - m * 2 }));
    }
    if (loja) {
      const util = w - (temLogo ? h * 1.4 : m * 3) - m * 2.4;
      partes.push(dentro('Nome da loja', loja, x + w - m * 2.4 - util / 2, cy, { w: util, h: h * 0.8 }, 50 * hk, cor, { peso: 800, entrelinha: 1.08 }));
    }
    return partes.map((c) => anima(c, quadros.length ? doGrupo(quadros, cx, cy, c) : [], fim));
  };

  const placaDoLocal = (quadros: Q[] = [], fim: Q[] = []): Camada[] => {
    const local = opcoes.local?.trim();
    if (!local) return [];
    // o pino é maior que a cápsula e sai dela; o endereço fica no centro exato, com a mesma folga dos dois lados
    const [tam, folga] = [37 * k, L(0.071)];
    const w = Math.min(L(0.82), Math.max(L(0.34), larguraDe(local) * tam * 1.05 + folga * 2.1));
    const util = w - folga * 2.1;
    const h = larguraDe(local) * tam > util * 1.02 ? L(0.092) : L(0.071);
    const [x, y] = [X(0.875) - w, Y(0.8)];
    return [
      caixa('Placa do local', { x, y, w, h }, h / 2, '#ffffff', { borda: { cor: '#e9b53a', largura: 2 * k }, sombra: sombra(0.7) }),
      img('Pino do local', o('pino'), quad(x + folga * 0.4, y + h * 0.56 - folga * 0.42, folga * 1.95), { ...PINO, sombra: sombra(0.5) }),
      dentro('Local', local, x + w / 2, y + h / 2, { w: util, h: h * 0.82 }, tam, cor, { peso: 700 }),
    ].map((c) => anima(c, quadros, fim));
  };

  const logoFinal: Caixa = deitado ? quad(0.86 * W, 0.175 * H, 0.26 * W, 0.31 * H) : quad(0.71 * W, 0.1375 * H, 0.34 * W, 0.143 * H);
  const logoAbre = deitado ? { x: 0.32 * W, y: 0.495 * H, s: 1.9 } : { x: 0.475 * W, y: 0.31 * H, s: 2.38 };
  const centroLogo = { x: logoFinal.x + logoFinal.w / 2, y: logoFinal.y + logoFinal.h / 2 };
  const placaFinal = deitado ? { x: 0.125 * W, y: 0.11 * H } : { x: 0.235 * W, y: 0.1235 * H };
  const placaAbre = deitado ? placaFinal : { x: 0.4675 * W, y: 0.1225 * H };
  const produtoAbre = deitado ? { dx: 0.69 * W - (P1.x + P1.w / 2), dy: 0.6225 * H - (P1.y + P1.h / 2) } : { dx: 0.12 * W, dy: 0.3525 * H };
  const seloAbre = deitado ? { x: 0.9 * W, y: 0.24 * H } : { x: 0.215 * W, y: 0.67 * H };
  const seloFinal = { x: X(0.47), y: Y(0.68) };

  const produto = (p: ProdutoNoPalco, rot: number, d = { dx: 0, dy: 0 }): Camada[] =>
    !p.imagem?.url ? []
      // TV: a regra dos 3 produtos (1 na frente e 2 atrás, juntos); em pé fica 1, como na referência
      : (deitado ? camadasDoProduto(p, { ...P1, x: P1.x + d.dx, y: P1.y + d.dy }, { ajuste: 'conter', focoY: 100, larguraVisivelMax: Math.round(P1.w * 0.67), sombra: sombra(1.3) }, { tipo: 'surgir', atraso: 0, duracao: 0 }).map((c) => ({ ...c, animacao: undefined }))
        : [img('Produto', p.imagem.url, { ...P1, x: P1.x + d.dx, y: P1.y + d.dy }, { focoY: 100, larguraVisivelMax: Math.round(P1.w * 0.92), sombra: sombra(1.3) })]).map((c) => ({ ...c, rot }) as Camada);

  const seloDeOfertas = (cx: number, cy: number, d: number, quadros: Q[], fim: Q[] = []): Camada[] =>
    [
      img('Selo de ofertas', seloEstrela(), quad(cx, cy, d), { sombra: sombra(0.8) }),
      gira(rotulo('Quantidade de ofertas', String(lista.length), cx, cy - d * 0.055, d * 0.31, vermelho.de, relevo(vermelho, '#8d0d17', 5 * k)), cx, cy, -6),
      gira(dentro('Texto do selo', tx('selo', lista.length === 1 ? 'OFERTA' : 'OFERTAS'), cx, cy + d * 0.13, { w: d * 0.4, h: d * 0.11 }, d * 0.085, cor, { peso: 900 }), cx, cy, -6),
    ].map((c) => anima(c, doGrupo(quadros, cx, cy, c), fim));

  const faixa = (cx: number, cy: number, w: number, nome: string, t: string, c: string, corDoTexto: string, g: number, quadros: Q[], fim: Q[] = []): Camada[] => {
    const h = (w * 190) / 800;
    return [
      img('Faixa', fita(c), quad(cx, cy, w, h), { sombra: sombra(0.8) }),
      dentro(nome, t, cx, cy - h * 0.115, { w: w * 0.74, h: h * 0.54 }, h * 0.42, corDoTexto, { peso: 900 }, 0.92),
    ].map((x) => { const y = gira(x, cx, cy, g); return anima(y, doGrupo(quadros, cx, cy, y), fim); });
  };

  // ---------- objetos soltos: moedas e dados com objetos do segmento (nunca maiores que as moedas) ----------
  type Solto = { nome: string; src: string; x: number; y: number; d: number; r?: number; b?: number; fase: number };
  const solto = (s: Solto, quadros: Q[], fim: Q[] = []): Camada =>
    anima({ ...img(s.nome, s.src, quad(s.x, s.y, s.d), { ...(s.b ? { desfoque: s.b * k } : { sombra: sombra(0.6) }) }), rot: s.r ?? 0 } as Camada, quadros, fim);
  const soltosDaAbertura = (): { tras: Solto[]; frente: Solto[] } => {
    const p = (x: number, y: number, dx: number, dy: number) => (deitado ? { x: dx * W, y: dy * H } : { x: x * W, y: y * H });
    return {
      tras: [
        { nome: 'Moeda', src: o('moeda-1'), ...p(0.83, 0.215, 0.5, 0.2), d: D(0.15), r: 6, fase: 0.4 },
        { nome: 'Moeda', src: o('moeda-2'), ...p(0.12, 0.47, 0.06, 0.62), d: D(0.12), r: -8, fase: 1.6 },
        { nome: 'Moeda', src: o('moeda-3'), ...p(0.59, 0.17, 0.55, 0.1), d: D(0.05), b: 5, fase: 2.4 },
        { nome: 'Objeto do segmento', src: item(0), ...p(0.93, 0.42, 0.66, 0.3), d: D(0.13), r: 10, fase: 3 },
      ],
      frente: [
        { nome: 'Dado', src: o('dado-1'), ...p(0.815, 0.575, 0.93, 0.25), d: D(0.12), r: 8, fase: 1.1 },
        { nome: 'Dado', src: o('dado-2'), ...p(0.915, 0.61, 0.97, 0.4), d: D(0.12), r: -12, fase: 2.2 },
        { nome: 'Objeto do segmento', src: item(1), ...p(0.3, 0.8, 0.06, 0.3), d: D(0.13), r: -10, fase: 0.8 },
        { nome: 'Moeda', src: o('moeda-1'), ...p(0.92, 0.81, 0.95, 0.88), d: D(0.2), r: 14, b: 9, fase: 2.9 },
      ],
    };
  };

  // ---------- cenas ----------
  const cenaDeAbertura = (dur: number): Cena => {
    // a logo abre cobrindo a tela inteira (em pé ou deitada), despenca até o lugar dela e o vídeo todo treme na batida
    const ti = 0.4;
    const [lw, lh] = [logoFinal.w * logoAbre.s, logoFinal.h * logoAbre.s];
    const cobre = 1.12 * Math.max(W / lw, H / lh);
    const [cdx, cdy] = [W / 2 - logoAbre.x, H / 2 - logoAbre.y];
    const cai = [0, 0.004, 0.01, 0.02, 0.035, 0.055, 0.09, 0.16, 0.32, 0.56, 0.8, 0.95, 1].map((v, n) => ({
      s: cobre + (1 - cobre) * v, dx: cdx * (1 - v), dy: cdy * (1 - v), b: n > 6 && n < 12 ? 5 * k : 0,
    }));
    const logoGrande = (extra: Q[]) => (logoDaCampanha ? [anima(img('Logo da promoção', logoDaCampanha, quad(logoAbre.x, logoAbre.y, lw, lh), { sombra: sombra(1.2) }), extra)] : []);
    const estouro = serie(ti - 0.07, [{ s: 1 }, { s: 1 }, { s: 1.1 }, { s: 1.25 }, { s: 1.2 }, { s: 1.12 }, { s: 1.05 }, { s: 1 }]);
    const mexe = (fase: number, f = 1) => balanco(0, fase, dur, f, dur);
    const { tras, frente } = soltosDaAbertura();
    const [ax, ay] = deitado ? [0.32 * W, 0.495 * H] : [0.475 * W, 0.4 * H];
    const camadas = [
      ...cenario(), camadaDaOnda(deitado ? 'repouso' : 'abre', deitado ? 1 : 0),
      ...tras.map((s) => solto(s, junta(estouro, mexe(s.fase, 1.6)))),
      anima(forma('Anel de luz', ax - D(0.35), ay - D(0.35), D(0.7), D(0.7), { forma: 'elipse', cor: 'rgba(255,255,255,0)', borda: { cor: 'rgba(255,255,255,.9)', largura: 10 * k } } as never) as Camada,
        [{ t: ti - 0.001, a: 0, s: 0.2 }, { t: ti, a: 0.8, s: 0.2 }, { t: ti + 0.33, a: 0, s: 1.6, b: 6 * k }]),
      ...logoGrande(junta([{ t: 0, a: 0 }, { t: ti - 0.001, a: 0 }, { t: ti, a: 1 }], serie(ti, [{ a: 1, s: 1 }, { s: 0.93 }, { s: 0.97 }, { s: 1.045 }, { s: 1.03 }, { s: 0.985 }, { s: 1 }]), balanco(ti + 0.4, 0, dur, 0.8, dur))),
      ...(deitado ? faixa(0.32 * W, 0.835 * H, 0.34 * W, 'Texto da fita', tx('fita', 'SÓ HOJE'), cor2, cor, -4, mexe(0.7)) : faixa(0.48 * W, 0.51 * H, Math.min(0.8 * W, 0.4505 * H), 'Texto da fita', tx('fita', 'SÓ HOJE'), cor2, cor, -4, mexe(0.7))),
      ...seloDeOfertas(seloAbre.x, seloAbre.y, L(0.33), mexe(1.4)),
      ...produto(lista[0], 8, produtoAbre).map((c) => trilhaDe(c, mexe(2))),
      ...frente.map((s) => solto(s, junta(estouro, mexe(s.fase, 1.6)))),
      ...base2(), ...placaDaLoja(placaAbre.x, placaAbre.y),
      ...logoGrande([...serie(0, cai), { t: ti + 0.001, a: 0, s: 1 }]),
      anima(caixa('Clarão', { x: 0, y: 0, w: W, h: H }, 0, '#ffffff'), [{ t: ti - 0.07, a: 0 }, { t: ti, a: 0.55 }, { t: ti + 0.06, a: 0.35 }, { t: ti + 0.23, a: 0 }]),
    ];
    return { camadas, tela: [{ em: ti, forca: 3 }, { em: ti + 0.2, forca: 1.6 }], batidas: [{ som: 'impacto', em: ti, volume: 0.8 }, { som: 'brilho', em: ti }] };
  };

  const cenaDoProduto = (p: ProdutoNoPalco, i: number, dur: number, primeiro: boolean): Cena => {
    const off = primeiro ? 1.45 : 0;
    const preco = p.preco ?? 0;
    const temDe = !!(p.precoDe && p.precoDe > preco);
    const [t1, t2] = [(temDe ? 2.02 : 1.97) + off, 3.35 + F + off];
    const [meia, final] = [2.05 + off, temDe ? 3.38 + off : t1];
    const va = 0.12;
    const chega = primeiro ? [] : rolagem();
    const nasce = (t: number) => (primeiro ? pula(t) : rolagem());
    const nl = linhasDoNome(p.nome);
    const duas = nl.length > 1;
    const desce = duas ? (temDe ? 0.036 : 0.024) : 0;
    const camadas: Camada[] = [...cenario()];
    camadas.push(...(primeiro ? ondaViva('abre', [[0, 5.6], [0.2, 2], [0.45, 2], [0.7, 2], [0.9, 2]]) : ondaViva('morro', [[0, 4], [0.35, 1], [0.65, 1], [0.85, 1]])));

    // brilho branco atrás do preço
    camadas.push(anima(img('Brilho do preço', brilho(), quad(X(0.5), Y(0.68 + desce), L(0.86), L(0.645))), primeiro ? serie(1.6, [{ a: 0 }, { a: 1 }], 0.3) : junta(chega, []), sai));

    // objetos atrás do produto
    // F-489: na TV o preço fica à direita do produto, então a estrela é sempre à esquerda, longe do "R$"
    const dir = !deitado && i % 2 === 1;
    const soltos: Solto[] = [
      { nome: 'Moeda', src: o('moeda-3'), x: PX(0.35), y: PY(0.18), d: D(0.08), b: 5, fase: 2.1 + i },
      { nome: 'Moeda', src: o('moeda-1'), x: PX(0.1), y: PY(0.29), d: D(0.14), r: -10, fase: 0.3 + i },
      { nome: 'Moeda', src: o('moeda-2'), x: PX(0.91), y: PY(0.3), d: D(0.13), r: 12, fase: 1.5 + i },
      { nome: 'Objeto do segmento', src: item(i * 2 + 2), x: PX(dir ? 0.13 : 0.86), y: PY(dir ? 0.42 : 0.44), d: D(0.155), r: dir ? -8 : 9, fase: 2.7 + i },
      { nome: 'Objeto do segmento', src: item(i * 2 + 3), x: PX(dir ? 0.93 : 0.075), y: PY(dir ? 0.215 : 0.205), d: D(0.115), r: dir ? 12 : -12, fase: 0.9 + i },
      ...(horta ? [{ nome: 'Folha', src: FOLHAS[i % 3], x: PX(dir ? 0.2 : 0.8), y: PY(0.22), d: D(0.17), r: dir ? -20 : 20, fase: 1.9 + i }] : []),
    ];
    camadas.push(...soltos.map((s, j) => solto(s, junta(nasce(0.42 + j * 0.05), balanco(0.6, s.fase, dur, 1.6)), sai)));

    // o que ainda está na tela vindo da abertura
    const velhos = primeiro ? soltosDaAbertura() : { tras: [], frente: [] };
    const fogem = (s: Solto): Q[] => { const l = s.x > W / 2 ? 1 : -1; return serie(va, [0, 0.03, 0.1, 0.22, 0.36, 0.5, 0.6].map((v, n) => ({ dx: v * W * l, bx: [0, 0.03, 0.06, 0.08, 0.08, 0.06, 0][n] * W, a: n === 6 ? 0 : 1 }))); };
    camadas.push(...velhos.tras.map((s) => solto(s, fogem(s))));
    if (primeiro) {
      const foge = serie(0, [1, 0.8, 0.6, 0.35, 0.12, 0].map((a, n) => ({ dx: -0.002 * n * W, a, b: n * 2.6 * k })));
      camadas.push(...(deitado ? faixa(0.32 * W, 0.835 * H, 0.34 * W, 'Texto da fita', tx('fita', 'SÓ HOJE'), cor2, cor, -4, foge) : faixa(0.48 * W, 0.51 * H, Math.min(0.8 * W, 0.4505 * H), 'Texto da fita', tx('fita', 'SÓ HOJE'), cor2, cor, -4, foge)));
      camadas.push(...seloDeOfertas(seloFinal.x, seloFinal.y, L(0.43), junta(parado(voa({ dx: seloAbre.x - seloFinal.x, dy: seloAbre.y - seloFinal.y, s: 0.33 / 0.43 }, 12, va)), encolhe(1.65), balanco(0.5, 1, 1.6))));
    }

    // produto: entra, bate e pulsa junto com cada preço
    const rot = i % 2 ? 3 : -2;
    const pousa = serie(10 * F + va, ENTRADA_S.slice(9).map((s, n) => ({ s, dy: (ENTRADA_DY[n + 9] / 100) * H })));
    const entra = primeiro
      ? junta(parado(voa({ ...produtoAbre, r: 8 - rot }, 10, va)), pousa)
      : serie(0, ENTRADA_DY.map((d, n) => ({ dy: (d / 100) * H, s: ENTRADA_S[n], r: ENTRADA_R[n], by: (ENTRADA_BY[n] ?? 0) * H })));
    camadas.push(...produto(p, rot).map((c) => anima(c, junta(entra, balanco(0.7, 0, dur), ...(temDe ? [soco(meia, 0.5)] : []), soco(final)), sai)));
    camadas.push(solto({ nome: 'Moeda', src: o('moeda-1'), x: PX(i % 2 ? 0.2 : 0.66), y: PY(0.468), d: D(0.1), r: 16, fase: 1.2 + i }, junta(nasce(0.5), balanco(0.7, 1.2 + i, dur)), sai));
    camadas.push(...velhos.frente.map((s) => solto(s, fogem(s))));

    // nome: passa borrado e fica nítido
    const tn = 0.13 + off;
    const revela = [{ t: tn - 0.001, a: 0, dx: -0.03 * larg, b: 18 * k }, ...serie(tn, [{ a: 0.3, dx: -0.03 * larg, b: 18 * k }, { a: 0.6, dx: -0.018 * larg, b: 11 * k }, { a: 0.85, dx: -0.008 * larg, b: 6 * k }, { a: 1, dx: -0.002 * larg, b: 2 * k }, { a: 1 }])];
    const maior = Math.max(...nl.map((l) => l.length));
    const tamNome = Math.min(duas ? (temDe ? 74 : 88) : 96, (0.86 * 1080) / (maior * 0.72 * 0.87)) * k;
    // F-487: sobre o fundo da pessoa o nome fica branco com contorno, para ler em qualquer cor
    // na TV o nome fica embaixo do produto, no mesmo eixo dele: numa linha só quando cabe grande, senão em duas
    const cabe = (l: string[], alto: number) => Math.min(alto * H, (0.33 * W) / (Math.max(...l.map((x) => x.length)) * 0.72 * 0.87));
    const umaLinha = [nl.join(' ')];
    const nomeTv = cabe(umaLinha, 0.1) >= cabe(nl, 0.068) ? umaLinha : nl;
    const tamTv = cabe(nomeTv, nomeTv.length > 1 ? 0.068 : 0.1);
    camadas.push(anima(deitado ? rotulo('Nome do produto', nomeTv.join('\n'), P1.x + P1.w / 2, 0.85 * H, tamTv, '#ffffff', { contorno: { cor: tom(cor1, -0.45), largura: 0.2 * tamTv }, ...relevo({ de: '#ffffff', para: '#dfe6f2' }, ladoEscuro, 6 * k), entrelinha: 1.06 }, 0.87) : rotulo('Nome do produto', nl.join('\n'), X(0.47), Y(duas ? (temDe ? 0.5455 : 0.5525) : 0.53), tamNome, fundoTrocado ? '#ffffff' : tom(cor1, 0.02), { ...(fundoTrocado ? { contorno: { cor: tom(cor1, -0.45), largura: 0.2 * tamNome }, ...relevo({ de: '#ffffff', para: '#dfe6f2' }, ladoEscuro, 6 * k) } : relevo({ de: tom(cor1, 0.02), para: tom(cor1, -0.55) }, ladoEscuro, 6 * k)), entrelinha: 1.06 }, 0.87), revela, sai));

    // moedas paradas no ar enquanto o preço não chega (medido no modelo: não giram, só flutuam)
    const tm = primeiro ? 1.7 : 0;
    const espera = primeiro ? pula(tm) : rolagem();
    const apaga: Q[] = [{ t: t1 - 3 * F, a: 1 }, { t: t1 + F, a: 0 }];
    const yb = (y: number) => Y(y + desce);
    ([[0.33, 0.69, 0.23, 'moeda-1', 0, 0], [0.62, 0.65, 0.175, 'moeda-2', 6, 0.15]] as const).forEach(([x, y, d, arq, g, depois], n) => {
      camadas.push(solto({ nome: 'Moeda', src: o(arq), x: X(x), y: yb(y), d: L(d), r: g, fase: 0.8 + n * 1.7 }, junta(primeiro ? pula(tm + depois) : espera, balanco(tm + 0.4, 0.8 + n * 1.7, dur), apaga), []));
    });
    camadas.push(anima(img('Estrelinha', estrelinha(), quad(X(0.41), yb(0.645), L(0.09))), junta(espera, apaga, serie(tm + 0.3, [{ s: 0.2 }, { s: 1 }, { s: 0.3 }, { s: 0.9 }, { s: 0.2 }, { s: 1 }], 0.3))));

    // preço
    const cifra = (t: string, um: boolean, quadros: Q[], fim: Q[]) => anima(rotulo('Cifrão', t, X(um ? 0.165 : 0.11), yb(0.6175), 96 * k, vermelho.de, relevo(vermelho, '#8d0d17', 5 * k), 0.93), quadros, fim);
    const numero = (v: number, nomes: [string, string], tb: number, g: { de: string; para: string }, lado: string, fimDele: Q[], sair: (c: Camada) => Q[]) => {
      const { i: inteiro, c } = reais(v);
      const n = [...inteiro].reduce((s, d) => s + (d === '.' ? 0.4 : 1), 0);
      const [tam, ex, xc, yc] = n === 1 ? (duas ? [400, 0.87, 0.395, 0.692] : [462, 1, 0.395, 0.705]) : n <= 2 ? [386, 0.87, 0.3675, 0.7] : [Math.min(423, 394 / (n * 0.63 * 0.62)), 0.62, 0.3675, 0.6775];
      const a = rotulo(nomes[0], inteiro, X(xc), yb(yc), tam * k, g.de, relevo(g, lado, 10 * k), ex);
      const b = rotulo(nomes[1], `,${c}`, X(0.672), yb(0.6474), 180 * k, g.de, relevo(g, lado, 7 * k), 0.87);
      camadas.push(anima(a, junta(batePrincipal(tb), sair(a)), fimDele), anima(b, junta(bate(tb, 1, 1), sair(b)), fimDele));
    };
    const um = (v: number) => reais(v).i.length === 1;
    const pilula = (quadros: Q[]) => {
      const t = unidade(p.unidade);
      const [cx, cy, w, h] = [X(0.7445), yb(0.7025), L(0.261), L(0.071)];
      camadas.push(
        ...[
          caixa('Base da unidade', { x: cx - w / 2, y: cy - h / 2 + 5 * k, w, h }, h / 2, ladoEscuro, { sombra: sombra(0.6) }),
          caixa('Placa da unidade', { x: cx - w / 2, y: cy - h / 2, w, h }, h / 2, escuro.de, { degrade: { ...escuro, angulo: 90 } }),
          dentro('Unidade', t, cx, cy, { w: w * 0.86, h: h * 0.84 }, 44 * k, '#ffffff', { peso: 700 }),
        ].map((c) => anima(c, doGrupo(quadros, cx, cy, c), sai)),
      );
    };
    const tela = [{ em: final, forca: 1 }];
    const batidas: Batida[] = [{ som: 'impacto', em: primeiro ? 10 * F + va : 5 * F, volume: 0.35 }, { som: 'impacto', em: final, volume: 0.65 }, { som: 'brilho', em: final + 0.2 }];
    if (!temDe) {
      // do segundo produto em diante, o R$ e a placa da unidade sobem junto com o produto (medido no modelo)
      camadas.push(cifra('R$', um(preco), primeiro ? deslizaDaEsquerda(t1 - 0.2) : rolagem(), sai));
      numero(preco, ['Preço', 'Centavos'], t1, vermelho, '#8d0d17', sai, () => []);
      pilula(primeiro ? pula(t1 + 0.07) : rolagem());
    } else {
      tela.unshift({ em: meia, forca: 0.5 });
      batidas.push({ som: 'impacto', em: meia, volume: 0.45 });
      const de = p.precoDe as number;
      const [gx, gy, px, py] = [X(0.43), yb(0.67), X(0.19), yb(0.5728)];
      const tv = 2.92 + off;
      const vira: Q[] = serie(tv, [0, 0.28, 0.5, 0.68, 0.8, 0.88, 1].map((v, n) => ({ dx: (px - gx) * v, dy: (py - gy) * v, s: 1 - 0.75 * v, a: [1, 1, 1, 1, 0.85, 0.65, 0][n] })));
      const vai = (c: Camada) => doGrupo(vira, gx, gy, c);
      const velho = { de: tom(cor1, -0.35), para: '#8d0d17' };
      const antes = [
        rotulo('De', tx('de', 'DE'), X(0.11), yb(0.615), 51 * k, escuro.de, { peso: 800 }, 0.9),
        rotulo('Cifrão antigo', 'R$', X(um(de) ? 0.13 : 0.11), yb(0.65), 80 * k, velho.de, relevo(velho, ladoEscuro, 5 * k), 0.93),
      ];
      camadas.push(...antes.map((c) => anima(c, junta(deslizaDaEsquerda(1.82 + off), vai(c)))));
      numero(de, ['Preço antigo', 'Centavos antigos'], t1, velho, ladoEscuro, [], vai);
      // risco vermelho, da esquerda para a direita
      const risco = { ...caixa('Risco do preço antigo', { x: X(0.05), y: yb(0.638) - 16 * k, w: L(0.8), h: 32 * k }, 16 * k, '#e8222c', { sombra: sombra(0.4) }), rot: -6.5 } as Camada;
      const traco = [{ t: 2.65 + off - 0.001, a: 0, s: 0.02, dx: -L(0.4), dy: L(0.0456) }, ...serie(2.65 + off, [0.05, 0.3, 0.5, 0.7, 0.87, 1].map((v) => ({ a: 1, s: v, dx: -L(0.4) * (1 - v), dy: L(0.0456) * (1 - v) })))];
      camadas.push(anima(risco, junta(traco, vai(risco))));
      // placa branca do "DE"
      const [w, h] = [L(0.267), L(0.07)];
      const antigo = reais(de);
      const placa = [
        caixa('Placa do preço antigo', { x: px - w / 2, y: py - h / 2, w, h }, h / 2, '#ffffff', { borda: { cor: '#e9b53a', largura: 2 * k }, sombra: sombra(0.7) }),
        dentro('Texto do de', tx('de', 'DE'), px - L(0.095), py, { w: L(0.055), h: L(0.05) }, 24 * k, cor, { peso: 800 }),
        rotulo('Preço de', `R$ ${antigo.i},${antigo.c}`, px + L(0.03), py, 48 * k, cor, { peso: 900 }, 0.92, L(0.19)),
        { ...caixa('Risco do preço', { x: px + L(0.03) - L(0.095), y: py - 3.5 * k, w: L(0.19), h: 7 * k }, 4 * k, '#e8222c'), rot: -4 } as Camada,
      ];
      const nascePlaca = [{ t: tv + 0.2 + F - 0.001, a: 0, s: 0.7 }, ...serie(tv + 0.2 + F, [{ a: 0.6, s: 0.7, b: 8 * k }, { a: 1, s: 0.9, b: 3 * k }, { s: 1 }])];
      camadas.push(...placa.map((c) => { const g = gira(c, px, py, -3); return anima(g, doGrupo(nascePlaca, px, py, g), sai); }));
      const tr = 3.18 + off;
      camadas.push(
        anima(rotulo('Por', tx('por', 'POR'), X(0.11), yb(0.615), 51 * k, escuro.de, { peso: 800 }, 0.9), deslizaDaEsquerda(tr), sai),
        anima(rotulo('Cifrão', 'R$', X(um(preco) ? 0.13 : 0.11), yb(0.65), 80 * k, vermelho.de, relevo(vermelho, '#8d0d17', 5 * k), 0.93), deslizaDaEsquerda(tr), sai),
      );
      numero(preco, ['Preço', 'Centavos'], t2, vermelho, '#8d0d17', sai, () => []);
      pilula(pula(3.42 + off));
    }

    // F-487: o balão que a pessoa escolheu entra no lugar do preço solto, com a mesma batida e a mesma saída
    const balao = balaoEscolhido(opcoes.movimento?.balao, opcoes.movimento?.balaoDaPessoa ? null : 'placa-vermelha');
    const valor = camadas.find((c) => c.nome === 'Preço');
    if (balao && valor) {
      const doPreco = new Set(['Cifrão', 'Preço', 'Centavos', 'Base da unidade', 'Placa da unidade', 'Unidade', 'Por']);
      const { i: inteiro, c: centavos } = reais(preco);
      const onde = lugarDoBalao({ x: X(0.06), y: yb(0.6), w: L(0.8), h: L(0.4) }, balao.formato);
      const troca = { ...seloDoPreco(onde.x, onde.y, onde.h, { topo: temDe ? tx('por', 'POR') : balao.chamada ?? '', moeda: 'R$', valor: inteiro, sufixo: `,${centavos}`, base: unidade(p.unidade) }), ...roupaDoBalao(balao), ...onde, id: valor.id, nome: 'Preço', animacao: valor.animacao } as Camada;
      const ficam = camadas.filter((c) => !doPreco.has(c.nome));
      camadas.splice(0, camadas.length, ...ficam, troca);
    }

    // selo: nasce pequeno, girado e borrado, no lado oposto ao objeto do segmento
    const [sx, sy, sd, sg] = [PX(dir ? 0.74 : 0.145), PY(duas ? 0.409 : 0.435), D(0.31), dir ? 10 : -8];
    const ts = 0.27 + off;
    const seloEntra = [{ t: ts - 0.001, a: 0, s: 0.5, r: -60, b: 16 * k }, ...serie(ts, [{ a: 1, s: 0.5, r: -60, b: 16 * k }, { s: 0.62, r: -40, b: 11 * k }, { s: 0.78, r: -20, b: 6 * k }, { s: 0.93, r: -6, b: 2 * k }, { s: 1.05 }, { s: 1 }])];
    const mexeSelo = junta(seloEntra, balanco(ts + 0.4, 0.5 + i, dur, 0.8));
    const economia = temDe ? Math.round((1 - preco / (p.precoDe as number)) * 100) : 0;
    const textos = economia > 0
      ? [dentro('Texto do desconto', tx('economize', 'ECONOMIZE'), sx, sy - sd * 0.125, { w: sd * 0.42, h: sd * 0.095 }, sd * 0.085, cor, { peso: 900 }, 0.92), rotulo('Desconto', `-${economia}%`, sx, sy + sd * 0.055, sd * 0.2, vermelho.de, relevo(vermelho, '#8d0d17', 3 * k), 0.86)]
      : [dentro('Texto do desconto', tx('estrela', 'SÓ HOJE'), sx, sy, { w: 0, h: 0, raio: sd * 0.255 }, sd * 0.225, vermelho.de, { peso: 900, entrelinha: 0.95 }, 0.95)];
    camadas.push(...[img('Selo', seloEstrela(), quad(sx, sy, sd), { sombra: sombra(0.8) }), ...textos].map((c) => { const g = gira(c, sx, sy, sg); return anima(g, doGrupo(mexeSelo, sx, sy, g), sai); }));

    // frente fixa: rodapé, loja, logo da promoção e local
    camadas.push(...base2());
    camadas.push(...placaDaLoja(placaFinal.x, placaFinal.y, primeiro && !deitado && !soLogo ? parado(voa({ dx: placaAbre.x - placaFinal.x, dy: placaAbre.y - placaFinal.y }, 10, va)) : []));
    if (logoDaCampanha) camadas.push(anima({ ...img('Logo da promoção', logoDaCampanha, logoFinal, { sombra: sombra(0.8) }), rot: -8 } as Camada, primeiro ? parado(voa({ dx: logoAbre.x - centroLogo.x, dy: logoAbre.y - centroLogo.y, s: logoAbre.s, r: 8 }, 15, va)) : []));
    camadas.push(...placaDoLocal(primeiro ? [{ t: 0.769, a: 0, dx: 0.12 * W }, ...serie(0.77, [{ a: 0.4, dx: 0.12 * W, bx: 50 * k }, { a: 0.8, dx: 0.05 * W, bx: 30 * k }, { a: 1, dx: 0.015 * W, bx: 10 * k }, { dx: 0 }])] : []));

    // primeiro plano desfocado
    const perto: Solto[] = [
      { nome: 'Moeda', src: o('moeda-2'), x: deitado ? 0.04 * W : X(0.03), y: deitado ? 0.86 * H : 0.9 * H, d: D(0.2), r: 20, b: 11, fase: 0.2 + i },
      { nome: 'Dado', src: o('dado-1'), x: deitado ? 0.985 * W : X(0.985), y: deitado ? 0.33 * H : Y(0.63), d: D(0.12), r: 10, b: 7, fase: 1.4 + i },
      { nome: 'Dado', src: o('dado-2'), x: deitado ? 0.965 * W : X(0.975), y: deitado ? 0.42 * H : Y(0.71), d: D(0.12), r: -14, b: 7, fase: 2.6 + i },
    ];
    camadas.push(...perto.map((s, j) => solto(s, junta(nasce(0.4 + j * 0.06), balanco(0.6, s.fase, dur, 1.6)), sai)));
    return { camadas, tela, batidas };
  };

  const cenaDeFechamento = (dur: number): Cena => {
    const meio = Math.min(2.6, dur * 0.45);
    const chega = rolagem();
    const fora = encolhe(meio - 4 * F);
    const some6 = serie(0, [{ a: 1 }, { a: 0.8 }, { a: 0.55 }, { a: 0.3 }, { a: 0.1 }, { a: 0 }]);
    const cxC = deitado ? { x: 0.5 * W, y: 0.36 * H, d: 0.6 * H } : { x: 0.5 * W, y: 0.36 * H, d: Math.min(0.62 * W, 0.4 * H) };
    const fx = { x: 0.5 * W, y: deitado ? 0.78 * H : cxC.y + cxC.d * 0.72, w: deitado ? 0.46 * W : Math.min(0.86 * W, 0.6 * H) };
    const calendario = (cx: number, cy: number, d: number, quadros: Q[], nome: string): Camada[] =>
      [
        img('Calendário', o('calendario'), quad(cx, cy, d), { sombra: sombra(1.2) }),
        dentro(nome, tx('calendario', 'SÓ HOJE'), cx, cy + d * 0.165, { w: d * 0.66, h: d * 0.47 }, d * 0.225, vermelho.de, { ...relevo(vermelho, '#8d0d17', d * 0.01), entrelinha: 1 }, 0.95),
      ].map((c) => anima(c, doGrupo(quadros, cx, cy, c)));
    const fase1 = junta(chega, soco(6 * F, 1.5), balanco(0.6, 0, dur), fora);
    const camadas: Camada[] = [
      ...cenario(), ...ondaViva('morro', [[0, 4], [0.35, 1], [0.65, 1], [0.85, 1]]),
      ...([['moeda-1', 0.1, 0.2, 0.14, -10], ['moeda-2', 0.9, 0.3, 0.13, 12], ['moeda-3', 0.08, 0.62, 0.12, 8]] as const).map(([n, x, y, d, r], j) => solto({ nome: 'Moeda', src: o(n), x: x * W, y: y * H, d: D(d), r, fase: j }, junta(chega, balanco(0.6, j, dur, 1.6)))),
      ...[0, 1].map((j) => solto({ nome: 'Objeto do segmento', src: item(j + 4), x: (j ? 0.93 : 0.06) * W, y: (j ? 0.55 : 0.42) * H, d: D(0.13), r: j ? 10 : -10, fase: 2 + j }, junta(chega, balanco(0.6, 2 + j, dur, 1.6)))),
      ...calendario(cxC.x, cxC.y, cxC.d, fase1, 'Prazo'),
      ...faixa(fx.x, fx.y, fx.w, 'Estoque', tx('estoque', 'OU ENQUANTO DURAR O ESTOQUE').toUpperCase(), tom(cor1, -0.45), '#ffffff', 0, junta(chega, balanco(0.6, 1, dur, 0.6), fora)),
      trilhaDe(img('Carrinho', o('carrinho'), quad(fx.x + fx.w * 0.4, fx.y + fx.w * 0.17, fx.w * 0.22), { sombra: sombra(0.8) }), pula(0.45), balanco(0.8, 2, dur), fora),
    ];
    // cartão final
    const t = meio;
    const em = (n: number) => pula(t + n * 0.08);
    const c1 = deitado ? { x: 0.27 * W, y: 0.42 * H, d: 0.42 * H } : { x: 0.5 * W, y: 0.33 * H, d: Math.min(0.36 * W, 0.24 * H) };
    if (logoDaCampanha) camadas.push(anima({ ...img('Logo final', logoDaCampanha, deitado ? quad(0.865 * W, 0.17 * H, 0.25 * W, 0.3 * H) : quad(0.24 * W, 0.13 * H, 0.32 * W, 0.13 * H), { sombra: sombra(0.8) }), rot: -6 } as Camada, em(0)));
    camadas.push(...calendario(deitado ? 0.6 * W : 0.8 * W, 0.13 * H, Math.min(0.2 * W, 0.2 * H), em(1), 'Prazo no fim'));
    // só a logo da loja, sem círculo, grande e proporcional à tela (dono, 29/12/2026)
    if (logoDoCliente) camadas.push(anima(img('Logo da loja', logoDoCliente, quad(c1.x, c1.y, (deitado ? 0.4 : 0.72) * W, (deitado ? 0.42 : 0.2) * H), { sombra: sombra(1.2) }), em(2)));
    const yFita = deitado ? 0.72 * H : c1.y + c1.d * 0.72;
    if (loja) camadas.push(...faixa(c1.x, yFita, deitado ? 0.4 * W : Math.min(0.74 * W, 0.5 * H), 'Nome da loja no fim', loja.toUpperCase(), tom(cor1, -0.45), '#ffffff', 0, em(3)));
    const local = opcoes.local?.trim();
    const cx2 = deitado ? 0.74 * W : 0.5 * W;
    if (local) {
      const [w, h, y] = [deitado ? 0.4 * W : 0.76 * W, 150 * hk, deitado ? 0.4 * H : 0.585 * H];
      camadas.push(
        ...[
          caixa('Placa do local', { x: cx2 - w / 2, y: y - h / 2, w, h }, 34 * hk, '#ffffff', { sombra: sombra(1) }),
          img('Pino do local', o('pino'), quad(cx2 - w / 2 + h * 0.36, y - h * 0.2, h * 1.35), { ...PINO, sombra: sombra(0.6) }),
          dentro('Convite', tx('convite', 'Venha nos visitar'), cx2, y - h * 0.24, { w: w - h * 1.65, h: h * 0.34 }, 36 * hk, vermelho.para, { peso: 700 }),
          dentro('Local', local, cx2, y + h * 0.17, { w: w - h * 1.65, h: h * 0.5 }, 42 * hk, cor, { peso: 800 }),
        ].map((c) => anima(c, doGrupo(em(4), cx2, y, c))),
      );
    }
    const mini = lista.filter((p) => p.imagem?.url).slice(0, 4);
    const passo = (deitado ? 0.44 * W : 0.88 * W) / Math.max(1, mini.length);
    const [lado, yM] = [Math.min(passo * 0.9, (deitado ? 0.24 : 0.13) * H), (deitado ? 0.66 : 0.72) * H];
    mini.forEach((p, j) => {
      const x = cx2 + (j - (mini.length - 1) / 2) * passo;
      const v = reais(p.preco ?? 0);
      const [w, h, y] = [Math.min(passo * 0.86, 210 * hk), 52 * hk, yM + lado * 0.62];
      camadas.push(
        ...[
          img('Miniatura', p.imagem!.url, quad(x, yM, lado), { focoY: 100, sombra: sombra(0.7) }),
          caixa('Placa do preço final', { x: x - w / 2, y: y - h / 2, w, h }, h / 2, '#d61a25', { borda: { cor: '#ffffff', largura: 3 * hk }, sombra: sombra(0.5) }),
          rotulo('Preço final', `R$ ${v.i},${v.c}`, x, y, 32 * hk, '#ffffff', { peso: 800 }, 0.95, w * 0.86),
        ].map((c) => anima(c, doGrupo(em(5 + j), x, yM, c))),
      );
    });
    const chamada = tx('chamada', opcoes.textoBotao?.trim() ?? '');
    if (chamada) camadas.push(anima(dentro('Chamada', chamada.toUpperCase(), cx2, (deitado ? 0.853 : 0.836) * H, { w: (deitado ? 0.42 : 0.86) * W, h: (deitado ? 0.08 : 0.055) * H }, 46 * hk, cor, { peso: 900 }), em(9)));
    camadas.push(...base2(), ...placaDaLoja(placaFinal.x, placaFinal.y, some6), ...placaDoLocal(some6));
    if (logoDaCampanha) camadas.push(anima({ ...img('Logo da promoção', logoDaCampanha, logoFinal, { sombra: sombra(0.8) }), rot: -8 } as Camada, some6));
    return { camadas, tela: [{ em: 6 * F, forca: 0.5 }], batidas: [{ som: 'impacto', em: 6 * F, volume: 0.5 }, { som: 'brilho', em: meio + 0.2 }] };
  };

  // ---------- montagem: corte seco; a rolagem é feita pelas próprias camadas, como na referência ----------
  let feito = 0;
  let n = 0;
  let abriu = false;
  const cenas: (Cena | null)[] = [];
  const clipes = base.clipes.map((c, j) => {
    if (!c.documento) { cenas.push(null); return c; }
    const [abre, fecha] = [c.nome === 'Abertura', c.nome === 'Fechamento'];
    const p = lista[feito % lista.length];
    const primeiro = !abre && !fecha && feito === 0 && abriu;
    const temDe = !!(p.precoDe && p.precoDe > (p.preco ?? 0));
    const duracao = abre ? (opcoes.locucao ? c.duracao : 2.5) : fecha ? Math.max(c.duracao, 5.8) : Math.max(c.duracao, (temDe ? (primeiro ? 6.28 : 5.8) : 4.2) + (primeiro ? 1.45 : 0));
    const cena = abre ? cenaDeAbertura(duracao) : fecha ? cenaDeFechamento(duracao) : cenaDoProduto(p, feito, duracao, primeiro);
    if (abre) abriu = true;
    else if (!fecha) feito++;
    cenas.push(cena);
    return {
      ...c, duracao, transicao: { tipo: 'corte' as const, duracao: 0 },
      documento: {
        ...c.documento,
        video: { ...c.documento.video, duracao },
        efeitos: cena.tela.length ? { tela: cena.tela.map((x) => ({ efeito: 'batida-de-preco' as const, ...x })) } : undefined,
        camadas: cena.camadas.filter((x) => !fundoTrocado || x.nome !== 'Onda do fundo').map((x) => ({ ...x, id: `relampago-${j}-${n++}` })),
      },
    };
  });
  const ini = inicios(clipes);
  const sons = base.sons && [
    ...base.sons.filter((s) => !['concreto', 'brilho', 'subida', 'impacto', 'caixa'].includes(s.som)),
    ...cenas.flatMap((c, j) => (c?.batidas ?? []).map((b) => ({ ...b, em: ini[j] + b.em }))),
  ].sort((a, b) => a.em - b.em);
  return { ...base, fundo: tom(cor1, -0.45), clipes, ...(sons ? { sons } : {}) };
}

export function exemploDaRelampago(segmento?: string): { loja: string; produtos: ProdutoNoPalco[] } {
  const fruta = (arquivo: string, nome: string, preco: number, unidade = 'KG'): ProdutoNoPalco => ({ nome, preco, precoDe: null, unidade, imagem: { url: `/studio/objetos/${arquivo}.webp`, fonte: 'MARCA', recortada: true } });
  const loja: Record<string, string> = { mercado: 'Seu Mercado', padaria: 'Sua Padaria', hortifruti: 'Seu Hortifrúti', acougue: 'Seu Açougue', farmacia: 'Sua Farmácia', pet: 'Seu Pet Shop', bebidas: 'Sua Adega' };
  return {
    loja: loja[segmento ?? ''] ?? 'Sua Loja',
    produtos: segmento === 'hortifruti' ? [fruta('tomate', 'Tomate', 4.99), fruta('banana-prata', 'Banana prata', 5.49), fruta('laranja-pera', 'Laranja pera', 3.99), fruta('maca-gala', 'Maçã gala', 8.99)] : [],
  };
}
