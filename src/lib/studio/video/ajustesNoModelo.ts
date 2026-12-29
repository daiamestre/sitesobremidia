// F-489 (pedido do dono): "tudo tem que funcionar em conjunto". O modelo arruma os elementos do jeito dele e, com isso,
// apagava a posição e o tamanho que a pessoa deu na tela. Aqui o que ela mudou (mover, aumentar, diminuir) é medido no
// arranjo que ela viu e aplicado em cima do arranjo do modelo. Sem ajuste, nada muda.
import { TAMANHO_DOC, type Camada, type FormatoDoc } from '../documento';
import type { AjustesDoPalco, OpcoesDoPalco } from '../palco';
import type { ProjetoDeVideo } from './linha';

const MEDIDAS = ['x', 'y', 'w', 'h', 'tamanho'] as const;
type Mudanca = { dx: number; dy: number; ex: number; ey: number; et: number; x: number; y: number; w: number; h: number };

/** os mesmos ajustes sem posição nem tamanho; o fundo e o que a pessoa criou ficam inteiros. `null` = não havia medida nenhuma */
export function semMedidas(ajustes: AjustesDoPalco | undefined, formato: FormatoDoc): AjustesDoPalco | null {
  const a = ajustes?.[formato];
  if (!a) return null;
  let tirou = false;
  const limpos = Object.fromEntries(Object.entries(a).map(([nome, v]) => {
    if (!v || nome === 'Fundo oficial' || 'tipo' in v || !MEDIDAS.some((m) => m in v)) return [nome, v];
    tirou = true;
    return [nome, Object.fromEntries(Object.entries(v).filter(([k]) => !(MEDIDAS as readonly string[]).includes(k)))];
  }));
  return tirou ? { ...ajustes, [formato]: limpos } : null;
}

/** elemento por elemento, o que a pessoa mudou entre o arranjo padrão e o dela */
function mudancas(padrao: Camada[], dela: Camada[]): Map<string, Mudanca> {
  const r = new Map<string, Mudanca>();
  for (const b of padrao) {
    const g = dela.find((c) => c.nome === b.nome);
    if (!g || r.has(b.nome) || b.nome === 'Fundo oficial') continue;
    const tb = (b as { tamanho?: number }).tamanho, tg = (g as { tamanho?: number }).tamanho;
    const m = { dx: g.x + g.w / 2 - b.x - b.w / 2, dy: g.y + g.h / 2 - b.y - b.h / 2, ex: g.w / b.w, ey: g.h / b.h, et: tb && tg ? tg / tb : 1, x: g.x, y: g.y, w: g.w, h: g.h };
    if (Math.abs(m.dx) + Math.abs(m.dy) > 0.5 || [m.ex, m.ey, m.et].some((v) => Math.abs(v - 1) > 0.002)) r.set(b.nome, m);
  }
  return r;
}

/** move e escala a camada em volta de um ponto (o centro dela, ou o do grupo a que pertence) */
function mexer(c: Camada, m: Mudanca, cx = c.x + c.w / 2, cy = c.y + c.h / 2, passo = 1): Camada {
  const w = c.w * m.ex, h = c.h * m.ey;
  const x = cx + m.dx * passo + (c.x + c.w / 2 - cx) * m.ex - w / 2, y = cy + m.dy * passo + (c.y + c.h / 2 - cy) * m.ey - h / 2;
  const t = (c as { tamanho?: number }).tamanho;
  // o texto que cresceu só na caixa cresce por ela; quem mexeu na letra manda na letra
  const et = m.et !== 1 ? m.et : c.tipo === 'texto' && m.ex !== 1 && m.ey !== 1 ? Math.min(m.ex, m.ey) : 1;
  return { ...c, x, y, w, h, ...(t ? { tamanho: t * et } : {}) } as Camada;
}

/** o passo da pessoa, somado ao lugar que o modelo dá, podia jogar a peça para fora: ela só sai o quanto já saía na tela da pessoa ou no modelo */
function volta(antes: Camada, novo: Camada, m: Mudanca, formato: FormatoDoc): { x: number; y: number } {
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const eixo = (a: number, ta: number, p: number, tp: number, v: number, tv: number, T: number) => {
    const min = Math.min(0, a, p), max = Math.max(T, a + ta, p + tp);
    return v < min ? min - v : v + tv > max ? Math.max(max - v - tv, min - v) : 0;
  };
  return { x: eixo(antes.x, antes.w, m.x, m.w, novo.x, novo.w, W), y: eixo(antes.y, antes.h, m.y, m.h, novo.y, novo.h, H) };
}
const andar = (c: Camada, v: { x: number; y: number }): Camada => (v.x || v.y ? { ...c, x: c.x + v.x, y: c.y + v.y } : c);

const DO_PRECO = new Set(['Cifrão', 'Preço', 'Centavos', 'Base da unidade', 'Placa da unidade', 'Unidade', 'Por', 'Brilho do preço', 'Selo', 'Texto do desconto', 'Desconto', 'Preço final',
  'De', 'Cifrão antigo', 'Preço antigo', 'Centavos antigos', 'Risco do preço antigo', 'Placa do preço antigo', 'Texto do de', 'Preço de', 'Risco do preço']);
/** a Oferta Relâmpago é desenhada peça por peça: cada elemento da tela corresponde a um grupo de peças dela */
const NA_RELAMPAGO: [string[], (nome: string) => boolean][] = [
  [['Produto'], (n) => /^Produto( [23])?$/.test(n)],
  [['Preço'], (n) => DO_PRECO.has(n)],
  [['Nome do produto'], (n) => n === 'Nome do produto'],
  [['Logo do estabelecimento'], (n) => n === 'Logo da loja'],
  [['Logo do palco', 'Logo do início'], (n) => n === 'Logo da promoção'],
];

function naRelampago(camadas: Camada[], mud: Map<string, Mudanca>, formato: FormatoDoc): Camada[] {
  return NA_RELAMPAGO.reduce((lista, [nomes, dela]) => {
    const m = nomes.map((n) => mud.get(n)).find(Boolean);
    const grupo = m ? lista.filter((c) => dela(c.nome)) : [];
    if (!m || !grupo.length) return lista;
    const eixo = grupo.find((c) => c.nome === nomes[0]) ?? grupo[0];
    const cx = eixo.x + eixo.w / 2, cy = eixo.y + eixo.h / 2;
    const v = volta(eixo, mexer(eixo, m, cx, cy), m, formato);
    return lista.map((c) => (dela(c.nome) ? { ...andar(mexer(c, m, cx, cy), v), ...(c.acompanhaProdutoLargo ? { acompanhaProdutoLargo: false } : {}) } as Camada : c));
  }, camadas);
}

/** no encarte a página tem um lugar para cada produto: o tamanho vale igual e o passo é proporcional ao lugar dele */
function noEncarte(camadas: Camada[], padrao: Camada[], doProduto: (i: number) => Map<string, Mudanca>, formato: FormatoDoc): Camada[] {
  return camadas.map((c) => {
    if (c.nome === 'Logo do estabelecimento') { const m = doProduto(0).get(c.nome); return m ? mexer(c, m) : c; }
    const [, nome, n] = /^(Produto|Preço|Nome do produto) (\d+)$/.exec(c.nome) ?? [];
    const m = nome ? doProduto(Number(n) - 1).get(nome) : undefined, b = padrao.find((x) => x.nome === nome);
    if (!m || !b) return c;
    const novo = mexer(c, m, undefined, undefined, Math.min(1, c.w / b.w));
    return andar(novo, volta(c, novo, { ...m, x: 0, y: 0, w: 0, h: 0 }, formato));
  });
}

/**
 * `montar` faz o vídeo do modelo; `palco` faz o mesmo vídeo só com o arranjo da tela (o que a pessoa vê ao arrastar).
 * As duas versões do palco, com e sem as medidas dela, dizem quanto cada elemento mudou.
 */
export function comMedidasDaPessoa(opcoes: OpcoesDoPalco, formato: FormatoDoc, jeito: 'normal' | 'encarte' | 'relampago', montar: (o: OpcoesDoPalco) => ProjetoDeVideo, palco: (o: OpcoesDoPalco) => ProjetoDeVideo): ProjetoDeVideo {
  const limpos = semMedidas(opcoes.ajustes, formato);
  if (!limpos) return montar(opcoes);
  const sem = { ...opcoes, ajustes: limpos }, p = montar(sem);
  const padrao = palco(sem).clipes, dela = palco(opcoes).clipes;
  const camadasDe = (lista: ProjetoDeVideo['clipes'], i: number) => lista[i]?.documento?.camadas ?? [];
  const mudou = (i: number) => mudancas(camadasDe(padrao, i), camadasDe(dela, i));
  const fim = p.clipes.length - 1, temAbertura = padrao[0]?.nome === 'Abertura' ? 1 : 0;
  return { ...p, clipes: p.clipes.map((c, i) => {
    if (!c.documento) return c;
    const cena = c.nome === 'Abertura' ? padrao.findIndex((x) => x.nome === c.nome) : c.nome === 'Fechamento' ? padrao.length - 1 : padrao.length === p.clipes.length ? i : padrao.findIndex((x) => x.nome === c.nome);
    const camadas = c.documento.camadas;
    if (jeito === 'encarte' && i > 0 && i < fim) return { ...c, documento: { ...c.documento, camadas: noEncarte(camadas, camadasDe(padrao, temAbertura), (n) => mudou(n + temAbertura), formato) } };
    if (cena < 0) return c;
    const mud = mudou(cena);
    if (!mud.size) return c;
    if (jeito === 'relampago') return { ...c, documento: { ...c.documento, camadas: naRelampago(camadas, mud, formato) } };
    const vistos = new Set<string>();
    // as peças do preço voltam juntas, para o balão não se desmontar
    const numero = camadas.find((k) => k.nome === 'Preço'), mp = mud.get('Preço');
    const voltaDoPreco = numero && mp ? volta(numero, mexer(numero, mp), mp, formato) : null;
    return { ...c, documento: { ...c.documento, camadas: camadas.map((k) => {
      const m = mud.get(k.nome);
      if (!m || vistos.has(k.nome)) return k;
      vistos.add(k.nome);
      const feito = mexer(k, m), novo = andar(feito, voltaDoPreco && DO_PRECO.has(k.nome) ? voltaDoPreco : volta(k, feito, m, formato));
      // o nome que anda colado no produto fica onde a pessoa pôs
      if (novo.acompanhaProdutoLargo && (m.dx || m.dy)) return { ...novo, acompanhaProdutoLargo: false } as Camada;
      return (novo as { acimaDoProduto?: boolean }).acimaDoProduto && (m.dx || m.dy) ? { ...novo, x: m.x, y: m.y, acimaDoProduto: false } as Camada : novo;
    }) } };
  }) };
}
