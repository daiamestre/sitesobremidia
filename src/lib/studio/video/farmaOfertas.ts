import type { QuadroDeMovimento } from '../animacao';
import { forma, imagem, selo as seloDoPreco, TAMANHO_DOC, texto, type Camada, type FormatoDoc } from '../documento';
import { nomeDoProduto, projetoDoCarrossel, type OpcoesDoPalco, type ProdutoNoPalco } from '../palco';
import { balaoEscolhido, lugarDoBalao, roupaDoBalao } from './balaoDaPessoa';
import { inicios, type ProjetoDeVideo } from './linha';
import { AVISO_NA_FITA } from './textosDoVideo';

/**
 * F-534 (pedido do dono, 02/01/2027): o modelo de imagem Farma Ofertas em vídeo. A composição é a da arte aprovada; só trocam
 * o produto e o preço. Movimento calmo: o produto desliza, o painel do preço sai de trás dele e a fita corre embaixo.
 */
export const ID_FARMA_OFERTAS = 'video-farma-ofertas';
const AMARELO = '#ffe000';
/** as cores do cenário (parede + tampas): a placa do preço, a fita e as letras dela acompanham; a logo da campanha é sempre a mesma */
const CORES: Record<string, { placa: string; fita: string; letra: string }> = {
  '': { placa: '#06248c', fita: '#ffe000', letra: '#06248c' },
  verde: { placa: '#06248c', fita: '#ffffff', letra: '#00582e' },
  'verde-amarelo': { placa: '#00562d', fita: '#ffe000', letra: '#00562d' },
  vermelho: { placa: '#06248c', fita: '#ffffff', letra: '#a3000f' },
  vinho: { placa: '#06248c', fita: '#f4be3c', letra: '#4a0019' },
  'branco-verde': { placa: '#00703a', fita: '#00703a', letra: '#ffffff' },
  'branco-vermelho': { placa: '#b80c1a', fita: '#b80c1a', letra: '#ffffff' },
  'azul-claro': { placa: '#06248c', fita: '#ffffff', letra: '#06248c' },
};
const ARTE = '/studio/palco/farma-ofertas';
/** F-535 (pedido do dono): as opções de cor do modelo, na ordem em que aparecem; a primeira é a original */
export const CORES_DA_FARMA_OFERTAS = [
  { id: '', nome: 'Amarelo e azul' }, { id: 'verde', nome: 'Verde e branco' }, { id: 'verde-amarelo', nome: 'Amarelo e verde' },
  { id: 'vermelho', nome: 'Vermelho e branco' }, { id: 'vinho', nome: 'Vinho e dourado' }, { id: 'branco-verde', nome: 'Branco e verde' },
  { id: 'branco-vermelho', nome: 'Branco e vermelho' }, { id: 'azul-claro', nome: 'Azul-claro e branco' },
] as const;
export const srcDaCorFarma = (id: string, formato: FormatoDoc) => `${ARTE}${id ? `-${id}` : ''}-${formato === '9:16' ? 'v' : 'h'}-st.webp`;
/** a cor do cenário pelo src do fundo; null = o fundo não é deste modelo */
export const corFarmaDoSrc = (src?: string | null): string | null => {
  const m = /\/farma-ofertas(?:-(.+?))?-[vh](?:-st)?\.webp/.exec(src ?? ''); return m ? m[1] ?? '' : null;
};
const F = 1 / 30;
/**
 * F-534 (dono, 02/01/2027): a entrada usa a curva aprovada da Oferta Relâmpago (medida quadro a quadro): corre com borrão na
 * direção do movimento e freia em 6 quadros, sem quicar. PARA = o instante em que o produto para; a logo avança nesse quadro.
 */
const FREADA = [1, 0.62, 0.34, 0.15, 0.05, 0.012, 0];
const PARA = (FREADA.length - 1) * F;
/** de longe até o lugar; `de` é a distância em px */
const chega = (de: number, t0 = 0): QuadroDeMovimento[] => [
  ...(t0 > 0 ? [{ t: 0, dx: de, a: 0 }, { t: t0 - 0.001, dx: de, a: 0 }] : []),
  ...FREADA.map((v, i) => ({ t: +(t0 + i * F).toFixed(4), dx: de * v, a: 1, bx: Math.abs(de) * (i < FREADA.length - 1 ? v - FREADA[i + 1] : 0) * 0.55 })),
];
/** o contrário: arranca e sai da tela no último quadro da cena */
const parte = (ate: number): QuadroDeMovimento[] => [...FREADA].reverse().map((v, i, l) => ({ t: +((i - l.length + 1) * F).toFixed(4), dx: ate * v, bx: Math.abs(ate) * (i ? v - l[i - 1] : 0) * 0.55 }));

const freia = (p: number) => 1 - Math.pow(1 - p, 3);
const suave = (p: number) => p * p * (3 - 2 * p);
/** um trecho de movimento com a curva pedida, em passos curtos (os quadros do motor são ligados em linha reta) */
function trecho(t0: number, dur: number, de: Omit<QuadroDeMovimento, 't'>, para: Omit<QuadroDeMovimento, 't'>, curva = freia): QuadroDeMovimento[] {
  const neutro = (k: string) => (k === 's' || k === 'a' ? 1 : 0), chaves = [...new Set([...Object.keys(de), ...Object.keys(para)])] as Exclude<keyof QuadroDeMovimento, 't'>[];
  return Array.from({ length: 13 }, (_, i) => {
    const q: QuadroDeMovimento = { t: +(t0 + (dur * i) / 12).toFixed(4) };
    for (const k of chaves) { const a = de[k] ?? neutro(k), b = para[k] ?? neutro(k); q[k] = a + (b - a) * curva(i / 12); }
    return q;
  });
}
const mover = (c: Camada, quadros: QuadroDeMovimento[], quadrosDoFim?: QuadroDeMovimento[]): Camada => ({ ...c, animacao: { tipo: 'pulsar', atraso: 9999, duracao: 1, quadros, ...(quadrosDoFim ? { quadrosDoFim } : {}) } });

const dia = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
export function textoDaFita(hoje = new Date()): string {
  const fim = new Date(hoje); fim.setDate(fim.getDate() + 7);
  return `OFERTAS VÁLIDAS DE ${dia(hoje)} A ${dia(fim)} OU ENQUANTO DURAREM OS ESTOQUES`;
}

/** largura das letras da Poppins pesada, em relação ao tamanho */
const larguraDe = (s: string) => [...s].reduce((t, c) => t + (({ '1': 0.387, ',': 0.314, '7': 0.523, ' ': 0.27 } as Record<string, number>)[c] ?? (/\d/.test(c) ? 0.65 : /[ilIjtfr.]/.test(c) ? 0.4 : /[mwMW]/.test(c) ? 0.95 : 0.64)), 0);
function emLinhas(s: string, max: number): string[] {
  const out: string[] = [];
  for (const p of s.trim().replace(/(\d) (?=[a-zA-Z]{1,3}\b)/g, '$1\u00a0').split(' ')) {
    const u = out.length - 1;
    if (u >= 0 && larguraDe(`${out[u]} ${p}`) <= max) out[u] += ` ${p}`; else out.push(p);
  }
  return out;
}

export function projetoFarmaOfertas(produtos: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, logoDaLoja: string | null): ProjetoDeVideo {
  const base = projetoDoCarrossel(produtos, formato, opcoes);
  const { w: W, h: H } = TAMANHO_DOC[formato];
  /** na TV deitada a campanha fica à esquerda e o produto com o preço à direita; U = a medida das letras e da placa do preço */
  const tv = formato === '16:9', U = tv ? W * 0.754 : W, onda_ = tv ? H * 1.5 : H;
  const srcDoFundo = (base.clipes.find((c) => c.documento)?.documento?.camadas.find((c) => c.nome === 'Fundo oficial') as { src?: string } | undefined)?.src ?? '';
  const corDoCenario = corFarmaDoSrc(srcDoFundo) ?? '';
  const { placa: AZUL, fita: FITA, letra: LETRA } = CORES[corDoCenario] ?? CORES[''];
  const PECA = `${ARTE}${corDoCenario ? `-${corDoCenario}` : ''}${tv ? '-h' : ''}`;
  const altoDaFita = Math.round(H * (tv ? 0.052 : 0.04)), yFita = H - altoDaFita;
  const logo = opcoes.logoDoPalco ?? opcoes.fundo?.logoPadrao ?? null;
  const balao = balaoEscolhido(opcoes.movimento?.balao, opcoes.movimento?.balaoDaPessoa ? null : 'painel-azul');
  const trocouBalao = !!balao && opcoes.movimento?.balao !== 'painel-azul';

  // o fundo da pessoa (se trocou) entra inteiro; no nosso, a luz passa na parede por trás do palco
  /** a parede e a tampa de cima andam JUNTAS, devagar, pelo tempo do vídeo (não pula na troca); o palco fica parado (dono, 02/01/2027) */
  const passeio = (em: number, dur: number): QuadroDeMovimento[] => Array.from({ length: Math.ceil(dur / 0.1) + 1 }, (_, i) => {
    const t = Math.min(dur, i * 0.1), v = (s: number) => Math.sin(((em + t) * 2 * Math.PI) / s);
    return { t: +t.toFixed(3), s: 1.085 + 0.035 * v(5), dx: W * 0.022 * v(7), dy: H * 0.008 * v(6) };
  });
  const cenario = (doc: Camada[], em: number, dur: number): { tras: Camada[]; nosso: boolean } => {
    const f = doc.find((c) => c.nome === 'Fundo oficial' && c.tipo === 'imagem') as Extract<Camada, { tipo: 'imagem' }> | undefined;
    const nosso = !f || f.src.includes(ARTE);
    const fundo = f ? { ...f, src: nosso ? `${PECA}-parede.webp` : f.src, animacao: null } : imagem('Fundo oficial', `${PECA}-parede.webp`, 0, 0, W, H);
    if (!nosso) return { tras: [fundo], nosso };
    const luz = mover({ ...imagem('Luz da parede (efeito)', `${ARTE}-luz.webp`, 0, 0, W, H), opacidade: 0.8 }, trecho(0.3, 2.6, { dx: -W * 1.25 }, { dx: W * 1.25 }, suave));
    return { tras: [mover(fundo, passeio(em, dur)), luz, { ...imagem('Palco (efeito)', `${PECA}-palco.webp`, 0, 0, W, H) }], nosso };
  };
  /**
   * Comprimidos e porcentagens (dono, 02/01/2027): discretos. Dois desfocados nos cantos, que chegam "jogados" e girando, e um comprimido
   * que entra e sai JUNTO com o produto. Ficam logo depois do cenário: nunca cobrem a logo, o produto, o preço nem a logo da loja.
   */
  const pecas3d = (k: number, em: number, dur: number, entrada: number, fim: boolean): Camada[] => {
    const azulada = corDoCenario === 'azul-claro', verde = corDoCenario === 'verde';
    // nos cantos a peça fica sobre a tampa ou o palco: a cor dela é sempre outra, para não sumir
    const claras = azulada || verde || corDoCenario === 'vermelho', canto = claras || corDoCenario === 'vinho' ? 'porcento-azul' : 'porcento-ouro';
    const doCanto = corDoCenario.endsWith('vermelho') && !claras ? ['azul', 'verde'] : corDoCenario.includes('verde') ? ['vermelha', 'azul'] : ['vermelha', 'verde'];
    // [peça, foco, x e y do centro em pé, tamanho, x e y na TV, tamanho, giro parado, de onde é jogada (cantos)]
    const lista: [string, '' | '-d1' | '-d2', number, number, number, number, number, number, number, [number, number] | null][] = [
      // dono: só estas três. Uma bem grande embaixo à esquerda, a porcentagem em cima à esquerda e o comprimido à direita
      [`capsula-${doCanto[k % 2]}`, '-d2', 0.06, 0.9, 0.36, 0.035, 0.85, 0.185, 172 + k * 22, [-1, 0.5]],
      [canto, '-d2', 0.075, 0.046, 0.2, 0.05, 0.07, 0.105, -12 + k * 9, [-1, -0.6]],
      ['comprimido', '-d1', 0.935, 0.73, 0.16, 0.962, 0.69, 0.08, k * 40, null],
    ];
    return lista.map(([peca, foco, vx, vy, vt, hx, hy, ht, giro, jogada], i) => {
      const lado = W * (tv ? ht : vt), cx = W * (tv ? hx : vx), cy = H * (tv ? hy : vy), t0 = entrada + (jogada ? 0.06 + i * 0.07 : (i - 2) * F), gasta = jogada ? 0.5 : PARA;
      const n = Math.ceil(dur * 30), quadros: QuadroDeMovimento[] = Array.from({ length: n + 1 }, (_, q) => {
        const x = (dur * q) / n, T = em + x + i * 1.9, onda = (s: number) => Math.sin((T * 2 * Math.PI) / s), u = Math.min(1, Math.max(0, (x - t0) / gasta));
        const solta = { dx: lado * 0.07 * onda(4.6 + i * 0.3), dy: lado * 0.13 * onda(3.7 + i * 0.35), r: giro + 9 * onda(5.3 + i * 0.4) };
        const falta = Math.pow(1 - u, 3), vel = u > 0 && u < 1 ? Math.pow(1 - u, 2) : 0;
        if (jogada) return { t: +x.toFixed(4), a: x < t0 ? 0 : 1, s: 1 + 0.35 * falta, dx: solta.dx + jogada[0] * lado * 1.1 * falta, dy: solta.dy + jogada[1] * lado * 1.1 * falta, r: solta.r - 150 * falta, bx: lado * 0.1 * vel };
        return { t: +x.toFixed(4), a: x < t0 ? 0 : 1, dx: solta.dx + W * 0.95 * falta, dy: solta.dy, r: solta.r - 70 * falta, bx: W * 0.06 * vel };
      });
      const sai: QuadroDeMovimento[] | undefined = fim ? undefined : jogada
        ? [0, 1, 2, 3, 4, 5, 6].map((q) => { const p = Math.pow(q / 6, 2); return { t: +((q - 6) * F).toFixed(4), dx: jogada[0] * lado * 1.1 * p, dy: jogada[1] * lado * 1.1 * p, bx: lado * 0.1 * (q / 6) }; })
        : parte(-W * 1.05);
      return mover(imagem('Peça flutuando (efeito)', `/studio/palco/farma-peca-${peca}${foco}.webp`, cx - lado / 2, cy - lado / 2, lado, lado), quadros, sai);
    });
  };
  const campanha = (quadros: QuadroDeMovimento[], nome = 'Logo do palco'): Camada[] => (logo ? [mover(imagem(nome, logo.url, ...(tv ? [W * 0.05, H * 0.2, W * 0.4, H * 0.42] as const : [W * 0.08, H * 0.135, W * 0.84, H * 0.262] as const), { ajuste: 'conter', focoY: 100 }), quadros)] : []);
  /**
   * Dono (02/01/2027): as logos flutuam o tempo todo, pelo tempo do VÍDEO (não param nem pulam quando a cena troca), e o avanço
   * para perto da tela acontece SÓ na troca de produto, no instante em que ele para (`pulso`). `de` = quando a entrada terminou.
   */
  const flutua = (em: number, dur: number, o: { de?: number; pulso?: number; forca?: number; fase?: number } = {}): QuadroDeMovimento[] => {
    const { de = 0, pulso, forca = 1, fase = 0 } = o, n = Math.ceil((dur - de) * 30);
    return Array.from({ length: n + 1 }, (_, i) => {
      const x = de + ((dur - de) * i) / n, T = em + x + fase, k = forca * (de ? suave(Math.min(1, (x - de) / 0.8)) : 1);
      const u = pulso == null ? -1 : x - pulso, p = u <= 0 || u >= 0.96 ? 0 : u < 0.3 ? freia(u / 0.3) : u < 0.34 ? 1 : 1 - suave((u - 0.34) / 0.62);
      const onda = (s: number) => Math.sin((T * 2 * Math.PI) / s);
      return { t: +x.toFixed(4), s: 1 + 0.22 * p + 0.012 * k * onda(4.4), dx: W * 0.007 * k * onda(5.2), dy: onda_ * (0.0075 * k * onda(3.4) * (1 - p) - 0.004 * p), r: 1.3 * k * onda(4.8) * (1 - p) };
    });
  };
  /** entra vindo de perto da câmera, borrada, e assenta */
  const LOGO_ENTRA: QuadroDeMovimento[] = [{ t: 0, a: 0, s: 2.1, b: 16 }, ...[2.1, 1.66, 1.36, 1.17, 1.07, 1.02, 1].map((s, i) => ({ t: 0.1 + i * F, s, a: Math.min(1, 0.4 + i * 0.3), b: [16, 11, 7, 3, 1, 0, 0][i] }))];
  const LOGO_ASSENTOU = 0.1 + 7 * F;
  const noAlto = opcoes.movimento?.lugarDaLoja === 'cima';
  const loja = (quadros: QuadroDeMovimento[]): Camada[] => (logoDaLoja ? [mover(imagem('Logo do estabelecimento', logoDaLoja, ...(tv ? [W * 0.785, H * (noAlto ? 0.012 : 0.805), W * 0.2, H * (noAlto ? 0.1 : 0.13)] as const : [W * 0.665, H * (noAlto ? 0.012 : 0.862), W * 0.315, H * (noAlto ? 0.082 : 0.088)] as const), { ajuste: 'conter' }), quadros)] : []);
  const fita = (fase: number): Camada[] => [
    forma('Borda da fita (efeito)', 0, yFita - 6, W, 6, { cor: LETRA }),
    { ...texto('Letreiro', `${textoDaFita()}  •  ${AVISO_NA_FITA}  •`, 0, yFita, W, { peso: 500, tamanho: Math.round(altoDaFita * 0.5), cor: LETRA, letreiro: { velocidade: W * (tv ? 0.1 : 0.15), fundo: FITA, fase } }), h: altoDaFita },
  ];

  const cenaDoProduto = (p: ProdutoNoPalco, dur: number): Camada[] => {
    const pe = H * (tv ? 0.8 : 0.805);
    const entra = chega(W * 0.95), sai = parte(-W * 1.05);
    const caixa = tv ? { x: W * 0.372, y: H * 0.17, w: W * 0.3, h: pe - H * 0.17 } : { x: -W * 0.063, y: H * 0.435, w: W * 0.63, h: pe - H * 0.435 };
    const out: Camada[] = [];
    // ---- F-535 (dono): etiqueta azul inteira ao lado do produto, triângulo com furo à esquerda, sem cordão; nome em cima, preço embaixo ----
    const ponta = U * 0.085;
    const px = tv ? { x: W * 0.68, w: W * 0.292 } : { x: W * 0.575, w: W * 0.397 }, tx = tv ? { x: W * 0.743, w: W * 0.214 } : { x: W * 0.655, w: W * 0.3 };
    // abre no mesmo tempo da logo, saindo de trás do produto; na troca vai embora junto com ele
    const abre = [{ t: 0, dx: -U * 0.16, a: 0 }, { t: PARA + 0.05, dx: -U * 0.16, a: 0 }, ...FREADA.map((v, i) => ({ t: +(PARA + 0.06 + i * F * 1.3).toFixed(4), dx: -U * 0.16 * v, a: Math.min(1, 0.35 + i * 0.33), bx: U * 0.16 * (i < FREADA.length - 1 ? v - FREADA[i + 1] : 0) * 0.55 }))];
    const fecha = sai;
    const preco = p.preco != null ? p.preco.toFixed(2).split('.') : null;
    const unidade = p.unidade && p.unidade !== 'UN' ? p.unidade : '';
    const de = p.precoDe != null && p.preco != null && p.precoDe > p.preco ? p.precoDe.toFixed(2).replace('.', ',') : null;
    if (trocouBalao && preco) {
      const onde = lugarDoBalao(tv ? { x: W * 0.705, y: H * 0.37, w: W * 0.28, h: H * 0.27 } : { x: tx.x - W * 0.01, y: H * 0.54, w: W * 0.37, h: H * 0.13 }, balao!.formato, balao!.placa);
      out.push(mover({ ...seloDoPreco(onde.x, onde.y, onde.h, { topo: de ? `DE ${de}` : balao!.chamada ?? '', moeda: 'R$', valor: preco[0], sufixo: `,${preco[1]}`, base: unidade }), ...roupaDoBalao(balao!), ...onde, nome: 'Preço' } as Camada,
        [{ t: 0, s: 0.6, a: 0 }, { t: PARA + 0.05, s: 0.6, a: 0 }, ...trecho(PARA + 0.06, 0.25, { s: 0.6, a: 0 }, { s: 1, a: 1 })], fecha));
      out.push(mover(nomeDoProduto(p.nome, { ...(tv ? { x: W * 0.705, y: H * 0.2, w: W * 0.28, h: H * 0.14 } : { x: W * 0.07, y: H * 0.405, w: W * 0.86, h: H * 0.07 }), alinhamento: 'center' }), entra, sai));
    } else {
      let tam = U * 0.035, linhas = emLinhas(p.nome, tx.w / tam);
      while (((linhas.length > 2 && tam > U * 0.028) || linhas.length > 3 || linhas.some((l) => larguraDe(l) * tam > tx.w)) && tam > U * 0.022) { tam *= 0.95; linhas = emLinhas(p.nome, tx.w / tam); }
      const hNome = linhas.length * tam * 1.14, hDe = de ? U * 0.034 : 0, hPreco = preco ? U * 0.098 : 0, hUn = unidade ? U * 0.03 : 0;
      const folga = U * 0.024, alto = Math.max(U * 0.194, hNome + hDe + hPreco + hUn + folga * 2), y0 = H * (tv ? 0.47 : 0.595) - alto / 2;
      const t = (nome: string, s: string, x: number, y: number, w: number, o: Parameters<typeof texto>[5]) => texto(nome, s, Math.round(x), Math.round(y), Math.round(w), { italico: true, entrelinha: 1.14, ...o });
      const pecas: Camada[] = [forma('Placa do preço final', Math.round(px.x), Math.round(y0), Math.round(px.w), Math.round(alto), { forma: 'etiqueta', ponta, cor: AZUL, raio: Math.round(U * 0.042), sombra: { cor: 'rgba(60,30,0,.35)', desfoque: 22, dx: 0, dy: 8 } })];
      let y = y0 + (alto - hNome - hDe - hPreco - hUn) / 2;
      pecas.push(t('Nome do produto', linhas.join('\n'), tx.x, y, tx.w, { peso: 800, tamanho: tam, alinhamento: 'center' })); y += hNome;
      if (de) { pecas.push(t('Preço antigo', `DE R$ ${de}`, tx.x, y + U * 0.004, tx.w, { peso: 700, tamanho: U * 0.026, alinhamento: 'center', cor: '#d5defa' })); y += hDe; }
      if (preco) {
        let k = 1; const larguras = () => { const g = U * 0.1 * k, m = U * 0.05 * k, c = U * 0.056 * k; return { g, m, c, r: larguraDe('R$') * m + U * 0.006, i: larguraDe(preco[0]) * g, d: larguraDe(`,${preco[1]}`) * c }; };
        while (larguras().r + larguras().i + larguras().d > tx.w && k > 0.5) k -= 0.04;
        const q = larguras(), x0 = tx.x + (tx.w - q.r - q.i - q.d) / 2, pe_ = y + hPreco * 0.93;
        // o texto é desenhado a partir do topo da linha: a base da letra fica a ~0,92 do tamanho
        const naBase = (tamanho: number) => pe_ - tamanho * 0.92;
        pecas.push(
          t('Cifrão', 'R$', x0 - U * 0.1, naBase(q.m), q.r + U * 0.1 - U * 0.006, { peso: 800, tamanho: q.m, cor: AMARELO, alinhamento: 'right' }),
          t('Preço', preco[0], x0 + q.r - U * 0.01, naBase(q.g), q.i + U * 0.02, { peso: 800, tamanho: q.g, cor: AMARELO, alinhamento: 'center' }),
          t('Centavos', `,${preco[1]}`, x0 + q.r + q.i, naBase(q.g) + (q.g - q.c) * 0.2, q.d + U * 0.1, { peso: 800, tamanho: q.c, cor: AMARELO }),
        );
        y += hPreco;
      }
      if (unidade) pecas.push(t('Unidade', unidade, tx.x, y, tx.w, { peso: 700, tamanho: U * 0.024, alinhamento: 'center' }));
      out.push(...pecas.map((c) => mover(c, abre, fecha)));
      if (de) { const c = pecas.find((x) => x.nome === 'Preço antigo')!, lw = larguraDe(`DE R$ ${de}`) * U * 0.026 * 0.95; out.push(mover(forma('Risco do preço antigo', Math.round(tx.x + (tx.w - lw) / 2), Math.round(c.y + c.h * 0.5), Math.round(lw), 4, { cor: '#ff4b4b' }), abre, fecha)); }
    }
    // REGRA do dono (02/01/2027): o produto fica SEMPRE na frente do balão de preço, por isso ele é a última camada da cena
    if (p.imagem?.url) out.push(
      mover(imagem('Sombra do produto (efeito)', `${ARTE}-sombra.webp`, ...(tv ? [W * 0.497, pe - H * 0.028, W * 0.22, H * 0.052] as const : [W * 0.14, pe - H * 0.019, W * 0.5, H * 0.036] as const)), entra, sai),
      mover({ ...imagem('Produto', p.imagem.url, caixa.x, caixa.y, caixa.w, caixa.h, { ajuste: 'conter', focoX: 100, focoY: 100 }), larguraVisivelMax: W * (tv ? 0.235 : 0.53) }, entra, sai),
    );
    void dur;
    return out;
  };

  const antes = inicios(base.clipes);
  let feito = 0, n = 0, t = 0;
  const clipes = base.clipes.map((c, j) => {
    if (!c.documento) { t += c.duracao; return c; }
    const abre = c.nome === 'Abertura', fecha = c.nome === 'Fechamento', d = c.duracao, doc = c.documento.camadas;
    const { tras } = cenario(doc, t, d);
    const daPessoa = opcoes.ajustes?.[formato] ?? {};
    const novas = doc.filter((x) => x.nome in daPessoa && typeof (daPessoa[x.nome] as Partial<Camada>).tipo === 'string');
    let meio: Camada[];
    if (abre || fecha) {
      const frase = doc.filter((x) => x.nome === (abre ? 'Frase da abertura' : 'Frase do fechamento'));
      const entraFrase = [{ t: 0, a: 0, dy: H * 0.03 }, ...trecho(abre ? 0.75 : 0.45, 0.6, { a: 0, dy: H * 0.03 }, { a: 1, dy: 0 })];
      const logoNoFim = fecha && logoDaLoja ? [mover(imagem('Logo do estabelecimento', logoDaLoja, ...(tv ? [W * 0.56, H * 0.46, W * 0.34, H * 0.31] as const : [W * 0.2, H * 0.6, W * 0.6, H * 0.2] as const), { ajuste: 'conter', focoY: 100 }), [...chega(W * 0.95), ...flutua(t, d, { de: PARA + F, fase: 1.3 })])] : [];
      meio = [
        ...(abre ? campanha([...LOGO_ENTRA, ...flutua(t, d, { de: LOGO_ASSENTOU })], 'Logo do início') : campanha(flutua(t, d))), ...logoNoFim,
        ...frase.map((x) => mover({ ...x, ...(tv ? { x: W * 0.5, y: H * (fecha && logoDaLoja ? 0.17 : 0.24), w: W * 0.46, h: H * (fecha && logoDaLoja ? 0.25 : 0.38) } : { x: W * 0.07, y: H * (fecha && logoDaLoja ? 0.425 : 0.5), w: W * 0.86, h: H * (fecha && logoDaLoja ? 0.15 : 0.25) }) } as Camada, entraFrase, abre ? trecho(-0.4, 0.35, { a: 1 }, { a: 0, dy: -H * 0.02 }, suave) : undefined)),
        ...(abre ? loja([...chega(W * 0.45, 0.45), ...flutua(t, d, { de: 0.45 + PARA + F, forca: 0.7, fase: 1.3 })]) : []),
      ];
    } else meio = [...campanha(flutua(t, d, { pulso: PARA })), ...cenaDoProduto(produtos[feito++ % produtos.length], d), ...loja(flutua(t, d, { forca: 0.7, fase: 1.3 }))];
    const camadas = [...tras, ...pecas3d(j, t, d, abre ? 0.55 : 0, fecha), ...meio, ...novas, ...fita(t)].map((x) => ({ ...x, id: `farma-${j}-${n++}` }));
    t += d;
    return { ...c, transicao: { tipo: 'corte' as const, duracao: 0 }, documento: { ...c.documento, video: { ...c.documento.video, duracao: d }, efeitos: undefined, camadas } };
  });
  // sem sobreposição nas trocas, cada cena começa um pouco depois: as falas e os sons acompanham a cena deles
  const depois = inicios(clipes);
  const noLugar = <T extends { em: number }>(x: T): T => { let k = antes.length - 1; while (k > 0 && antes[k] > x.em + 0.15) k--; return { ...x, em: Math.max(0, +(x.em + depois[k] - antes[k]).toFixed(3)) }; };
  return {
    ...base, fundo: '#f2b800', clipes,
    audios: base.audios.map((a) => (a.repetir ? a : noLugar(a))),
    ...(base.sons ? { sons: [
      ...base.sons.filter((s) => s.som === 'brilho').map(noLugar),
      // um vento leve acompanhando a varrida, sem batida
      ...clipes.flatMap((c, k) => (k && c.documento ? [{ som: 'whoosh' as const, em: Math.max(0, +(depois[k] - 0.2).toFixed(3)), volume: 0.35 }] : [])),
    ] } : {}),
  };
}
