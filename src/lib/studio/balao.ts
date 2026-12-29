// SOBRE MÍDIA STUDIO — ARRANJO DO BALÃO DE PREÇO (F-247/F-249). REGRA DO DONO, obrigatória em todo o sistema: texto e valor
// organizados e CENTRALIZADOS dentro do balão. Todo balão (redondo, oval ou placa) é UM objeto e passa por esta conta: não
// existe texto de preço posicionado à mão. Ela não desenha nada: recebe como medir a letra e devolve onde cada texto fica,
// com a origem no CENTRO do balão — por isso o teste regraBaloesCentralizados.test.ts confere a regra sem depender de tela.

/** F-353: 'estrela' = a estrela OFERTA!!! com o preço num oval (vídeo de referência do dono) */
export type FormatoDoBalao = 'circulo' | 'oval' | 'placa' | 'estrela' | 'etiqueta';
export interface TextosDoBalao { w: number; h: number; formato?: FormatoDoBalao; topo: string; moeda?: string | null; valor: string; sufixo: string; base: string; /** selo antigo, com o texto um pouco maior */ classico?: boolean; /** F-445: jeito do concorrente — R$ pequeno em cima, inteiro gigante e esticado, centavos em cima à direita e a unidade embaixo deles */ empilhado?: boolean }
/** largura e altura da letra (acima e abaixo da linha de base) */
export interface MedidaDeTexto { largura: number; sobe: number; desce: number }
export type Medir = (texto: string, tamanho: number, fonte: 'valor' | 'detalhe') => MedidaDeTexto;
export interface PecaDoBalao { texto: string; tamanho: number; x: number; y: number; w: number; /** F-445: esticar na altura (a partir da linha de base) */ alto?: number }
export interface ArranjoDoBalao { moeda: PecaDoBalao | null; valor: PecaDoBalao; sufixo: PecaDoBalao | null; topo: PecaDoBalao | null; base: PecaDoBalao | null; centroDoConjunto: number }

/** F-445: balão do concorrente (modelo de fogo): R$ centralizado em cima do inteiro, inteiro gigante (mais alto que o raio),
 * ",99" na altura do topo do inteiro, à direita, e a unidade (750G, KG, UND) embaixo dos centavos. Tudo centralizado no balão. */
function arranjoEmpilhado(c: TextosDoBalao, medir: Medir): ArranjoDoBalao {
  const r = Math.min(c.w, c.h) / 2;
  const K = 1.42;
  let tv = r * 1.6;
  const medidas = () => {
    const tMoeda = tv * 0.17, tSufixo = tv * 0.46, vao = tv * 0.035;
    const moeda = c.moeda ? medir(c.moeda, tMoeda, 'valor') : null;
    const valor = medir(c.valor, tv, 'valor');
    const sufixo = c.sufixo ? medir(c.sufixo, tSufixo, 'valor') : null;
    // unidade comprida ("a unidade") encolhe até a largura dos centavos: não empurra o preço para fora do balão
    let tBase = tv * 0.22;
    let base = c.base ? medir(c.base, tBase, 'valor') : null;
    if (base && sufixo && base.largura > sufixo.largura) { tBase *= sufixo.largura / base.largura; base = medir(c.base!, tBase, 'valor'); }
    const col = Math.max(sufixo?.largura ?? 0, base?.largura ?? 0);
    const alturaInteiro = valor.sobe * K;
    const gap = moeda ? tv * 0.05 : 0;
    return { tMoeda, tSufixo, tBase, vao, moeda, valor, sufixo, base, col, alturaInteiro, gap, total: valor.largura + (col ? vao + col : 0), alto: (moeda ? moeda.sobe + gap : 0) + alturaInteiro };
  };
  let m = medidas();
  while ((m.total > 2 * r * 0.84 || m.alto > 2 * r * 0.86) && tv > r * 0.2) { tv *= 0.96; m = medidas(); }
  const x0 = -m.total / 2;
  const topo = -m.alto / 2;
  const topoInteiro = topo + (m.moeda ? m.moeda.sobe + m.gap : 0);
  const linhaBase = topoInteiro + m.alturaInteiro;
  const valor: PecaDoBalao = { texto: c.valor, tamanho: tv, x: x0, y: linhaBase, w: m.valor.largura, alto: K };
  const moeda = m.moeda ? { texto: c.moeda!, tamanho: m.tMoeda, x: x0 + m.valor.largura / 2 - m.moeda.largura / 2, y: topo + m.moeda.sobe, w: m.moeda.largura } : null;
  const xc = x0 + m.valor.largura + m.vao;
  const sufixo = m.sufixo ? { texto: c.sufixo, tamanho: m.tSufixo, x: xc + (m.col - m.sufixo.largura) / 2, y: topoInteiro + m.alturaInteiro * 0.1 + m.sufixo.sobe, w: m.sufixo.largura } : null;
  const base = m.base ? { texto: c.base, tamanho: m.tBase, x: xc + (m.col - m.base.largura) / 2, y: topoInteiro + m.alturaInteiro * 0.9, w: m.base.largura } : null;
  return { moeda, valor, sufixo, topo: null, base, centroDoConjunto: 0 };
}

export function arranjoDoBalao(c: TextosDoBalao, medir: Medir): ArranjoDoBalao {
  if (c.empilhado && (c.formato ?? 'circulo') === 'circulo') return arranjoEmpilhado(c, medir);
  const formato = c.formato ?? 'circulo';
  const r = Math.min(c.w, c.h) / 2;
  // área útil de cada forma: o círculo e o oval têm menos espaço nas pontas
  const estrela = formato === 'estrela';
  // F-353: na estrela o valor fica no OVAL do meio (a ponta da estrela não serve) e o OFERTA!!! é maior, em cima do oval
  const larguraUtil = formato === 'circulo' ? 2 * r * 0.8 : c.w * (estrela ? 0.58 : formato === 'oval' ? 0.74 : 0.86);
  const alturaUtil = c.h * (formato === 'circulo' ? 0.8 : estrela ? 0.66 : formato === 'oval' ? 0.72 : 0.84);
  const tTopo = formato === 'circulo' ? r * (c.classico ? 0.2 : 0.17) : c.h * (estrela ? 0.13 : 0.16);
  const tBase = formato === 'circulo' ? r * (c.classico ? 0.2 : 0.16) : c.h * 0.14;
  const folga = formato === 'circulo' ? r * 0.085 : c.h * 0.035;
  const extra = (c.topo ? tTopo + folga : 0) + (c.base ? tBase + folga : 0);

  let tv = formato === 'circulo' ? r * 0.95 : c.h * (estrela ? 0.4 : formato === 'oval' ? 0.66 : 0.78);
  const medidas = () => {
    const tMoeda = tv * 0.32, tSufixo = tv * 0.44, vao = tv * 0.06, vaoSuf = tv * 0.02;
    const moeda = c.moeda ? medir(c.moeda, tMoeda, 'valor') : null;
    const valor = medir(c.valor, tv, 'valor');
    const sufixo = c.sufixo ? medir(c.sufixo, tSufixo, 'valor') : null;
    const wm = moeda ? moeda.largura + vao : 0, ws = sufixo ? sufixo.largura + vaoSuf : 0;
    return { tMoeda, tSufixo, moeda, valor, sufixo, wm, ws, total: wm + valor.largura + ws, alto: valor.sobe + valor.desce };
  };
  let m = medidas();
  while ((m.total > larguraUtil || m.alto + extra > alturaUtil) && tv > r * 0.2) { tv *= 0.95; m = medidas(); }

  // de/por + valor + unidade formam um bloco, e o bloco fica no meio da altura
  const desloc = ((c.topo ? tTopo + folga : 0) - (c.base ? tBase + folga : 0)) / 2;
  const topoValor = -m.alto / 2 + desloc;
  const linhaBase = topoValor + m.valor.sobe;
  let x = -m.total / 2;
  const inicio = x;
  const moeda = m.moeda ? { texto: c.moeda!, tamanho: m.tMoeda, x, y: topoValor + m.alto * 0.22 + m.moeda.sobe, w: m.moeda.largura } : null;
  x += m.wm;
  const valor = { texto: c.valor, tamanho: tv, x, y: linhaBase, w: m.valor.largura };
  x += m.valor.largura + (m.sufixo ? tv * 0.02 : 0);
  const sufixo = m.sufixo ? { texto: c.sufixo, tamanho: m.tSufixo, x, y: topoValor + m.sufixo.sobe, w: m.sufixo.largura } : null;
  const fim = sufixo ? x + sufixo.w : x;
  const linha = (texto: string, tamanho: number, centro: number): PecaDoBalao => { const t = medir(texto, tamanho, 'detalhe'); return { texto, tamanho, x: -t.largura / 2, y: centro + (t.sobe - t.desce) / 2, w: t.largura }; };
  return {
    moeda, valor, sufixo,
    topo: c.topo ? linha(c.topo, tTopo, topoValor - folga - tTopo / 2) : null,
    base: c.base ? linha(c.base, tBase, topoValor + m.alto + folga + tBase / 2) : null,
    centroDoConjunto: (inicio + fim) / 2,
  };
}
