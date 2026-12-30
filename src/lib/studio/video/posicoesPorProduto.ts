// F-502 (pedido do dono): a pessoa clica e arrasta logos, balão de preço, cápsula de ofertas, nome e produto em QUALQUER modelo.
// - O modelo continua mandando nos efeitos: aqui só entra um DESLOCAMENTO (`desloca`) aplicado na hora de desenhar.
// - Cada troca de produto é uma cena com as suas próprias posições: mover no leite não mexe no arroz.
// - É o último passo sobre o vídeo pronto; a prévia e o arquivo final passam pelo mesmo caminho.
import { chaveCanonica } from '@/lib/tabloide/chave';
import { estadoNoTempo } from '../animacao';
import { TAMANHO_DOC, type Camada, type Documento } from '../documento';
import type { ProjetoDeVideo } from './linha';

export interface Ponto { x: number; y: number }
/** cena (modelo + formato + produto) → grupo (logo, preço, nome…) → quanto saiu do lugar do modelo */
export type PosicoesDoVideo = Record<string, Record<string, Ponto>>;

const GRUPOS: Record<string, string[]> = {
  produto: ['Produto'],
  nome: ['Nome do produto'],
  preco: ['Preço', 'Cifrão', 'Centavos', 'Base da unidade', 'Placa da unidade', 'Unidade', 'Por', 'Brilho do preço', 'Selo', 'Texto do desconto', 'Desconto', 'Preço final',
    'Placa do preço final', 'De', 'Cifrão antigo', 'Preço antigo', 'Centavos antigos', 'Risco do preço antigo', 'Placa do preço antigo', 'Texto do de', 'Preço de', 'Risco do preço', 'Placa de Natal'],
  ofertas: ['Botão', 'Selo de ofertas', 'Quantidade de ofertas', 'Texto do selo'],
  promocao: ['Logo da promoção', 'Logo do palco', 'Logo do encarte', 'Logo final'],
  loja: ['Logo do estabelecimento', 'Logo da loja', 'Placa da loja', 'Nome da loja', 'Sua logo na abertura', 'Nome da loja no fim'],
  inicio: ['Logo do início'],
  'frase-inicio': ['Frase da abertura'], 'frase-fim': ['Frase do fechamento'], faixa: ['Faixa'], letreiro: ['Letreiro'], fita: ['Texto da fita'], aviso: ['Aviso'],
};
const NOMES: Record<string, string> = {
  produto: 'Produto', nome: 'Nome do produto', preco: 'Preço', ofertas: 'Cápsula de ofertas', promocao: 'Logo da promoção', loja: 'Logo do estabelecimento', inicio: 'Logo',
  'frase-inicio': 'Texto do início', 'frase-fim': 'Texto do fim', faixa: 'Texto da faixa amarela', letreiro: 'Letreiro', fita: 'Fita', aviso: 'Aviso',
};
const GRUPO_DO_NOME = new Map(Object.entries(GRUPOS).flatMap(([g, nomes]) => nomes.map((n) => [n, g] as const)));

/** o que se arrasta junto ("preco", "nome#2" no encarte com vários produtos); null = decoração, não se arrasta */
export function grupoDaCamada(nome: string): string | null {
  const m = /^(.*?)(?: (\d+))?$/.exec(nome.replace(/ \(efeito\)$/, ''));
  const g = m && GRUPO_DO_NOME.get(m[1]);
  return g ? (m[2] ? `${g}#${m[2]}` : g) : null;
}
/** na cena de UM produto, "Produto 2" e "Produto 3" são cópias dele e andam juntas; no encarte (só numerados) cada um é um */
function grupoNaCena(d: Documento, c: Camada): string | null {
  const g = grupoDaCamada(c.nome);
  return g?.startsWith('produto#') && d.camadas.some((o) => o.nome === 'Produto') ? 'produto' : g;
}
/** brilhos e efeitos andam junto com o elemento, mas não contam no tamanho dele nem no toque */
const soEfeito = (c: Camada) => /^Brilho|\(efeito\)$/.test(c.nome);
export const nomeDoGrupo = (grupo: string) => NOMES[grupo.split('#')[0]] ?? 'Elemento';

/** a cena do vídeo: o mesmo produto guarda uma posição para cada modelo e formato */
export function cenaDoVideo(modelo: string, formato: string, nomes: string[], indice: number): string {
  const nome = chaveCanonica(nomes[indice] ?? '');
  const antes = nomes.slice(0, indice).filter((n) => chaveCanonica(n) === nome).length;
  return `${modelo}|${formato}|${nome}${antes ? `#${antes + 1}` : ''}`;
}

/** a caixa do grupo na cena, já no lugar em que está; null quando a cena não tem esse grupo */
export function caixaDoGrupo(d: Documento, grupo: string): { x: number; y: number; w: number; h: number } | null {
  const cs = d.camadas.filter((c) => c.visivel && !soEfeito(c) && grupoNaCena(d, c) === grupo);
  if (!cs.length) return null;
  const px = (c: Camada) => c.x + (c.desloca?.x ?? 0), py = (c: Camada) => c.y + (c.desloca?.y ?? 0);
  const x = Math.min(...cs.map(px)), y = Math.min(...cs.map(py));
  return { x, y, w: Math.max(...cs.map((c) => px(c) + c.w)) - x, h: Math.max(...cs.map((c) => py(c) + c.h)) - y };
}

/** quanto o grupo já saiu do lugar do modelo */
export const lugarDoGrupo = (d: Documento, grupo: string): Ponto => d.camadas.find((c) => c.desloca && grupoNaCena(d, c) === grupo)?.desloca ?? { x: 0, y: 0 };

/** o elemento que se arrasta naquele ponto da cena: o menor entre os que estão embaixo do dedo (preço em cima do produto → preço); com `local`, só os que já apareceram naquele segundo da cena */
export function grupoNoPonto(d: Documento, x: number, y: number, folga = 0, local?: number): string | null {
  let achado: string | null = null, menor = Infinity;
  for (const c of d.camadas) {
    const g = c.visivel && !soEfeito(c) ? grupoNaCena(d, c) : null;
    if (!g || (local !== undefined && estadoNoTempo(c, local).alfa <= 0)) continue;
    const a = (-c.rot * Math.PI) / 180, dx = x - (c.x + (c.desloca?.x ?? 0) + c.w / 2), dy = y - (c.y + (c.desloca?.y ?? 0) + c.h / 2);
    if (Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) > c.w / 2 + folga || Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) > c.h / 2 + folga) continue;
    const area = c.w * c.h;
    if (area <= menor) { menor = area; achado = g; }
  }
  return achado;
}

/** o meio do elemento nunca sai da tela: ele não se perde fora do vídeo */
export function dentroDaTela(d: Documento, grupo: string, p: Ponto): Ponto {
  const k = caixaDoGrupo({ ...d, camadas: d.camadas.map((c) => (c.desloca ? { ...c, desloca: undefined } : c)) }, grupo);
  if (!k) return p;
  const { w, h } = TAMANHO_DOC[d.formato], cx = k.x + k.w / 2, cy = k.y + k.h / 2;
  const entre = (v: number, a: number, b: number) => Math.round(Math.min(Math.max(v, Math.min(a, 0)), Math.max(b, 0)));
  return { x: entre(p.x, -cx, w - cx), y: entre(p.y, -cy, h - cy) };
}

export function deslocarGrupo(d: Documento, grupo: string, p: Ponto): Documento {
  return { ...d, camadas: d.camadas.map((c) => (grupoNaCena(d, c) === grupo ? { ...c, desloca: p } : c)) };
}

/** o vídeo com as posições escolhidas pela pessoa; sem nenhuma escolha, devolve o mesmo vídeo do modelo */
export function comPosicoes<P extends ProjetoDeVideo>(projeto: P, posicoes: PosicoesDoVideo | undefined, modelo: string): P {
  if (!posicoes || !Object.keys(posicoes).length) return projeto;
  const nomes = projeto.clipes.map((c) => c.nome ?? '');
  let mudou = false;
  const clipes = projeto.clipes.map((c, i) => {
    const daCena = c.documento && posicoes[cenaDoVideo(modelo, projeto.formato, nomes, i)];
    if (!daCena || !Object.keys(daCena).length) return c;
    mudou = true;
    return { ...c, documento: Object.entries(daCena).reduce((d, [g, p]) => deslocarGrupo(d, g, p), c.documento!) };
  });
  return mudou ? { ...projeto, clipes } : projeto;
}

/** guarda (ou, sem ponto, desfaz) a posição de um grupo numa cena; sem grupo, a cena inteira volta ao lugar do modelo */
export function guardarPosicao(tudo: PosicoesDoVideo, cena: string, grupo: string | null, p?: Ponto): PosicoesDoVideo {
  const { [cena]: antiga, ...resto } = tudo;
  if (!grupo) return resto;
  const nova = { ...antiga };
  if (p && (p.x || p.y)) nova[grupo] = p; else delete nova[grupo];
  return Object.keys(nova).length ? { ...resto, [cena]: nova } : resto;
}

/** F-506 (pedido do dono): a cor, a borda e o tamanho que a pessoa escolheu para cada elemento */
export interface EstiloDoElemento { cor?: string; borda?: string; escala?: number }
export type EstilosDosTextos = Record<string, EstiloDoElemento>;
/** a faixa e o letreiro correm na tela: dá para tocar e mudar a cor, não para arrastar */
export const soToque = (grupo: string) => ['faixa', 'letreiro'].includes(grupo.split('#')[0]);

function comEstilo(c: Camada, e: EstiloDoElemento, k: { x: number; y: number; w: number; h: number } | null): Camada {
  let n: Camada = c;
  const { cor, borda } = e;
  if (n.tipo === 'texto' && (cor || borda)) n = {
    ...n, ...(cor ? { cor, degrade: null, corUltimaLinha: null, coresLinhas: null } : {}),
    ...(borda ? { contorno: { largura: n.contorno?.largura ?? Math.max(2, n.tamanho * 0.06), cor: borda } } : {}),
    ...(n.opcoesLetras || n.estilo3d ? { opcoesLetras: { ...n.opcoesLetras, ...(cor ? { cor, cor2: cor } : {}), ...(borda ? { contorno: borda, contorno2: borda } : {}) } } : {}),
  };
  if (n.tipo === 'selo' && (cor || borda)) n = { ...n, ...(cor ? { corValor: cor, corTopo: cor } : {}), ...(borda ? { contornoValor: { largura: n.contornoValor?.largura ?? 6, cor: borda } } : {}) };
  const s = e.escala ?? 1;
  if (s !== 1 && k) {
    const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
    n = { ...n, x: cx + (n.x - cx) * s, y: cy + (n.y - cy) * s, w: n.w * s, h: n.h * s };
    if (n.tipo === 'texto') n = { ...n, tamanho: n.tamanho * s, ...(n.contorno ? { contorno: { ...n.contorno, largura: n.contorno.largura * s } } : {}) };
  }
  return n;
}
/** o vídeo com as cores e os tamanhos escolhidos; sem nenhuma escolha, devolve o mesmo vídeo */
export function comEstilos<P extends ProjetoDeVideo>(projeto: P, estilos: EstilosDosTextos | undefined): P {
  if (!estilos || !Object.keys(estilos).length) return projeto;
  return { ...projeto, clipes: projeto.clipes.map((cl) => {
    const d = cl.documento;
    if (!d) return cl;
    const caixas = new Map<string, ReturnType<typeof caixaDoGrupo>>();
    let mudou = false;
    const camadas = d.camadas.map((c) => {
      const g = grupoNaCena(d, c), e = g ? estilos[g.split('#')[0]] : undefined;
      if (!g || !e) return c;
      if (!caixas.has(g)) caixas.set(g, caixaDoGrupo(d, g));
      mudou = true;
      return comEstilo(c, e, caixas.get(g) ?? null);
    });
    return mudou ? { ...cl, documento: { ...d, camadas } } : cl;
  }) };
}
/** estilo primeiro (medido no lugar do modelo), posição depois */
export const comEdicoes = <P extends ProjetoDeVideo>(projeto: P, posicoes: PosicoesDoVideo | undefined, estilos: EstilosDosTextos | undefined, modelo: string): P =>
  comPosicoes(comEstilos(projeto, estilos), posicoes, modelo);
