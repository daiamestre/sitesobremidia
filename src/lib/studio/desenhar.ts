// SOBRE MÍDIA STUDIO — desenha um documento de camadas num canvas 2D (F-221). O mesmo código pinta a miniatura do
// catálogo, a prévia do editor e o PNG final (1920×1080 / 1080×1920): o que o usuário vê é o que vai para a tela.
import { carregarFonteStudio, fonteCanvas } from './fontes';
import { arranjoDoBalao, type Medir } from './balao';
import {
  TAMANHO_DOC, fontesDo, imagensDo, linhasComEscala, linhasDoTexto,
  type Camada, type CamadaForma, type CamadaImagem, type CamadaItens, type CamadaRedes, type CamadaSelo, type CamadaTexto, type CamadaVaga, type Degrade, type Documento, type RedeSocial, type Relevo3D,
} from './documento';
import { estiloTexto3D, prepararTexto3D, texto3DPronto } from './texto3d';
import { duracaoDoVideo, estadoNoTempo } from './animacao';
import { logoParaImagem } from './logo3d';
import { desenharEfeito, prepararEfeitos } from './efeitosReais';
import { finalizarRecorte, semFundoNoNavegador } from '../tabloide/recorte';
import { caixaDoLink, linkSemTransformacao, pedeSemFundo } from '../tabloide/fotoPorLink';
import { aplicarEfeitosDeTela, desenharConcretoQuebrando, desenharLuzesDoFundo } from './efeitosDeTela';
import { aplicarCamera, desenharChamas, desenharEstrelas, desenharExplosaoAtras, desenharExplosaoFrente, desenharFogoNaLogo, desenharQuebraAtras, desenharQuebraFrente, indiceDoFundo, instanteDoImpacto, tremorDoImpacto } from './efeitosDeImpacto';

export type Imagens = Map<string, HTMLImageElement>;

/** F-353: os efeitos de fogo do FUNDO e do PREÇO (nomes das camadas em EFEITOS_DO_PALCO) — o dono proibiu */
export const FOGO_PROIBIDO = new Set(['Brasas (efeito)', 'Fogo no chão (efeito)', 'Explosão do preço (efeito)']);

/**
 * F-351 (ordem do dono: "não quero fundo nos produtos"): a foto do produto que pede SEM FUNDO (link do passa-foto com s=1) e
 * chegou COM fundo — a cota grátis do mês da Cloudflare acabou e ela devolve a original — tem o fundo tirado AQUI, no aparelho,
 * antes de ir para qualquer arte (prévia, capa, palco, encarte, vídeo). Fundo liso na hora, com a MESMA inspeção do recorte da
 * nuvem (finalizarRecorte): recorte reprovado não é usado. O resultado fica guardado no aparelho (Cache Storage).
 */
const GUARDA_SEM_FUNDO = 'sm-produto-sem-fundo-v2'; // v2 (F-359): refaz os recortes guardados com a 2ª passada do produto branco
async function recorteGuardado(src: string): Promise<Blob | null> {
  try { const c = await caches.open(GUARDA_SEM_FUNDO); const r = await c.match(src); return r ? await r.blob() : null; } catch { return null; }
}
async function guardarRecorte(src: string, png: Blob) {
  try { const c = await caches.open(GUARDA_SEM_FUNDO); await c.put(src, new Response(png, { headers: { 'Content-Type': 'image/png' } })); } catch { /* sem guarda: refaz na próxima */ }
}
const imagemDoBlob = (png: Blob) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = URL.createObjectURL(png); });
/** a foto tem fundo de verdade? (borda opaca — a recortada tem a borda transparente) */
function temFundo(img: HTMLImageElement): boolean {
  try {
    const lado = 64, k = lado / Math.max(img.naturalWidth, img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); if (!x) return false;
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    let opacos = 0, total = 0;
    const ver = (px: number, py: number) => { total++; if (d[(py * w + px) * 4 + 3] > 240) opacos++; };
    for (let px = 0; px < w; px++) { ver(px, 0); ver(px, h - 1); }
    for (let py = 0; py < h; py++) { ver(0, py); ver(w - 1, py); }
    return opacos / total > 0.6;
  } catch { return false; }
}
// um recorte por vez: o tablet/celular não trava com vários produtos chegando juntos
let filaDeRecortes: Promise<unknown> = Promise.resolve();
export async function produtoSemFundo(src: string, img: HTMLImageElement, forcar = false): Promise<HTMLImageElement> {
  // forcar (F-359): é a camada de um PRODUTO — produto NUNCA tem fundo (ordem do dono), venha a foto de onde vier
  if (!(forcar || pedeSemFundo(src)) || !temFundo(img)) return img;
  const guardado = await recorteGuardado(src);
  if (guardado) return (await imagemDoBlob(guardado)) ?? img;
  const vez = filaDeRecortes.then(async () => {
    const original = linkSemTransformacao(src);
    const bruto = await semFundoNoNavegador(original, 1400, caixaDoLink(src));
    if (!bruto) return null;
    const { png } = await finalizarRecorte(original, bruto);
    return png;
  }).catch(() => null);
  filaDeRecortes = vez;
  const png = await vez;
  if (!png) return img;
  void guardarRecorte(src, png);
  return (await imagemDoBlob(png)) ?? img;
}

const cache = new Map<string, Promise<HTMLImageElement | null>>();
export function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  let p = cache.get(src);
  if (p) return p;
  // F-351: produto que pediu "sem fundo" e chegou com fundo: o fundo sai aqui, antes de qualquer arte
  if (pedeSemFundo(src)) {
    p = carregarImagemSimples(src).then((i) => (i ? produtoSemFundo(src, i) : null));
    cache.set(src, p);
    void p.then((i) => { if (!i) cache.delete(src); });
    return p;
  }
  return carregarImagemSimples(src);
}

/** F-359: as camadas de produto ("Produto", "Produto 2"…) do palco, do encarte e do vídeo */
export const ehCamadaDeProduto = (nome: string) => /^Produto( \d+)?$/.test(nome);
/**
 * F-359 (dono, 24/11/2026, bravo: "não admito produto com fundo branco, nem nas capas nem na criação"): a foto de PRODUTO
 * que chega com fundo (borda opaca) — PNG da marca com fundo branco, link sem o pedido "sem fundo", foto da loja — tem o
 * fundo tirado aqui, antes de qualquer arte, com a mesma inspeção do recorte da nuvem.
 */
const cacheDoProduto = new Map<string, Promise<HTMLImageElement | null>>();
export function carregarImagemDoProduto(src: string): Promise<HTMLImageElement | null> {
  let p = cacheDoProduto.get(src);
  if (p) return p;
  p = carregarImagem(src).then((i) => (i ? produtoSemFundo(src, i, true) : null));
  cacheDoProduto.set(src, p);
  void p.then((i) => { if (!i) cacheDoProduto.delete(src); });
  return p;
}

/** F-483: SVG de cenário (marcado `data-fixo`) vira foto pronta uma vez só: redesenhar o vetor a cada quadro derruba o navegador */
async function fixarDesenho(i: HTMLImageElement | null): Promise<HTMLImageElement | null> {
  if (!i) return null;
  try {
    const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
    c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
    c.width = c.height = 0;
    if (!b) return i;
    return await new Promise((ok) => { const f = new Image(); f.onload = () => ok(f); f.onerror = () => ok(i); f.src = URL.createObjectURL(b); });
  } catch { return i; }
}
const cacheSimples = new Map<string, Promise<HTMLImageElement | null>>();
function carregarImagemSimples(src: string): Promise<HTMLImageElement | null> {
  const cache = cacheSimples;
  let p = cache.get(src);
  // F-317: logo 3D de campanha desenhado na hora (o documento guarda a receita, não um arquivo)
  if (!p && src.startsWith('logo3d:')) {
    p = (async () => { try { const cfg = JSON.parse(decodeURIComponent(src.slice(7))); return await logoParaImagem(cfg); } catch { return null; } })();
    cache.set(src, p);
    return p;
  }
  if (!p) {
    p = new Promise((ok) => {
      const externa = /^https?:/.test(src) && !src.startsWith(location.origin);
      const i = new Image();
      if (externa) i.crossOrigin = 'anonymous';
      i.onload = () => (src.startsWith('data:image/svg') && src.slice(0, 200).includes('data-fixo') ? void fixarDesenho(i).then(ok) : ok(i));
      let tentou = false;
      i.onerror = () => {
        // F-243: se a foto já foi exibida como <img> comum, o navegador guarda a cópia sem a permissão (CORS) que a arte
        // exige e o produto saía sem foto; pedir por outro endereço escapa dessa cópia guardada
        if (externa && !tentou) { tentou = true; i.src = `${src}${src.includes('?') ? '&' : '?'}arte=1`; return; }
        cache.delete(src); ok(null);
      };
      i.src = src;
    });
    cache.set(src, p);
  }
  return p;
}

/** Espera fontes e fotos do documento. F-524: `aoChegar` recebe o mapa a cada foto que chega, para a prévia não ficar vazia por causa de uma só. */
export async function prepararDocumento(d: Documento, aoChegar?: (parcial: Imagens) => void): Promise<Imagens> {
  await Promise.all(fontesDo(d).map(carregarFonteStudio));
  const mapa: Imagens = new Map();
  // F-359: foto de camada de PRODUTO sempre sem fundo (as outras imagens — fundo, logo, ícones — como vieram)
  const deProduto = new Set(d.camadas.filter((c) => c.tipo === 'imagem' && ehCamadaDeProduto(c.nome)).map((c) => (c as { src: string }).src));
  await Promise.all([...imagensDo(d).map(async (s) => { const i = await (deProduto.has(s) ? carregarImagemDoProduto(s) : carregarImagem(s)); if (i) { mapa.set(s, i); aoChegar?.(mapa); } }), prepararEfeitos(d),
    // F-371: pré-renderiza os textos com MODELO 3D salvo (Three.js) — a imagem fica no cache e o desenho (síncrono) só a copia
    ...d.camadas.filter((c): c is CamadaTexto => c.tipo === 'texto' && !!(c as CamadaTexto).estilo3d).map((c) => prepararTexto3D(linhasDoTexto(c), c.estilo3d!, c.w, c.h, c.opcoesLetras))]);
  pecasDoProdutoLargo(d, mapa);
  nomeAcimaDoProduto(d, mapa);
  return mapa;
}

/** F-361: onde o desenho VISÍVEL começa e termina numa foto (frações [topo, base, esquerda, direita]), sem a margem transparente */
const faixaVisivel = new WeakMap<HTMLImageElement, [number, number, number, number]>();
function visivelDaFoto(img: HTMLImageElement): [number, number, number, number] {
  const g = faixaVisivel.get(img);
  if (g) return g;
  let r: [number, number, number, number] = [0, 1, 0, 1];
  try {
    const lado = 128, k = lado / Math.max(img.naturalWidth, img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (x) {
      x.drawImage(img, 0, 0, w, h);
      const dd = x.getImageData(0, 0, w, h).data;
      const tem = (px: number, py: number) => dd[(py * w + px) * 4 + 3] > 40;
      const linhaTem = (py: number) => { for (let px = 0; px < w; px++) if (tem(px, py)) return true; return false; };
      const colunaTem = (px: number) => { for (let py = 0; py < h; py++) if (tem(px, py)) return true; return false; };
      let t = 0; while (t < h && !linhaTem(t)) t++;
      let b = h - 1; while (b > t && !linhaTem(b)) b--;
      let l = 0; while (l < w && !colunaTem(l)) l++;
      let d = w - 1; while (d > l && !colunaTem(d)) d--;
      if (t < h && l < w) r = [t / h, (b + 1) / h, l / w, (d + 1) / w];
    }
  } catch { /* foto sem permissão de leitura: usa a foto inteira */ }
  faixaVisivel.set(img, r);
  return r;
}

/**
 * F-362 (dono, 25/11/2026: "os produtos têm de ter um tamanho padrão e proporção padrão; produto com imagem pequena e
 * produto com imagem grande ficam no tamanho de um produto normal"): todo PRODUTO (palco e encartes) é desenhado pelo seu
 * desenho VISÍVEL (sem a margem transparente da foto) e com a MESMA ÁREA visível — uma fração fixa da caixa dele — sem nunca
 * passar da caixa. Assim um produto baixo e largo (bolo), um alto (garrafa, caixa de som) e um quadrado ocupam o mesmo espaço.
 * O pé continua no tampo (focoY) e o zoom do cliente continua valendo por cima.
 */
export const AREA_PADRAO_DO_PRODUTO = 0.42;
/** F-489: quem limita o tamanho é a LARGURA e o produto ficou baixo na caixa (caixa de creme dental, bandeja) */
const produtoLargo = (c: CamadaImagem, vw: number, vh: number, s: number) =>
  !!c.larguraVisivelMax && c.larguraVisivelMax < c.w && s >= (c.larguraVisivelMax / vw) * 0.999 && vh * s < c.h * 0.6;
/**
 * F-489: nos modelos de vídeo em pé, com produto baixo e largo, o NOME desce até perto dele e a ESTRELA da Oferta Relâmpago
 * sobe para não cobrir a caixa. A conta parte do topo real da foto, então repetir não acumula.
 */
export function pecasDoProdutoLargo(d: Documento, mapa: Imagens) {
  const juntas = d.camadas.filter((c) => c.acompanhaProdutoLargo && c.visivel !== false);
  const produto = juntas.length ? d.camadas.find((c): c is CamadaImagem => c.tipo === 'imagem' && c.nome === 'Produto' && c.visivel !== false) : undefined;
  const img = produto && mapa.get(produto.src);
  if (!produto || !img?.naturalWidth || !img.naturalHeight) return;
  const [t, b, l, r] = visivelDaFoto(img), [, y, , dh] = geometriaDaImagem(produto, img);
  if (!produtoLargo(produto, (r - l) * img.naturalWidth, (b - t) * img.naturalHeight, dh / img.naturalHeight)) return;
  const topo = y + dh * t;
  const nome = juntas.find((c) => c.nome === 'Nome do produto');
  if (nome) nome.y = Math.max(nome.y, topo - nome.h * 1.4);
  const estrela = juntas.find((c) => c.nome === 'Selo');
  if (estrela) { const sobe = Math.max(0, estrela.y + estrela.h * 0.86 - topo); for (const c of juntas) if (c !== nome) c.y -= sobe; }
}
/** onde a foto é desenhada dentro da caixa da camada (coordenadas da arte): [x, y, largura, altura] */
export function geometriaDaImagem(c: CamadaImagem, img: HTMLImageElement): [number, number, number, number] {
  const nw = img.naturalWidth, nh = img.naturalHeight;
  if (c.ajuste === 'conter' && ehCamadaDeProduto(c.nome)) {
    const [t, b, l, r] = visivelDaFoto(img);
    const vw = Math.max(1, (r - l) * nw), vh = Math.max(1, (b - t) * nh);
    const s = Math.min(Math.min(c.w, c.larguraVisivelMax ?? Infinity) / vw, c.h / vh, Math.sqrt((AREA_PADRAO_DO_PRODUTO * c.w * c.h) / (vw * vh))) * Math.max(1, c.zoom);
    const x = c.x + (c.w - vw * s) * (c.focoX / 100) - l * nw * s;
    // F-489: produto baixo e largo (quem limita é a largura) desce para o meio da caixa, perto do preço, em vez de ficar no alto
    const baixo = produtoLargo(c, vw, vh, s);
    const y = c.y + (c.h - vh * s) * ((baixo ? Math.max(c.focoY, 50) : c.focoY) / 100) - t * nh * s;
    return [x, y, nw * s, nh * s];
  }
  const s = (c.ajuste === 'conter' ? Math.min : Math.max)(c.w / nw, c.h / nh) * Math.max(1, c.zoom);
  return [c.x + (c.w - nw * s) * (c.focoX / 100), c.y + (c.h - nh * s) * (c.focoY / 100), nw * s, nh * s];
}
/** F-361: topo e base REAIS (na arte) do que está visível numa camada de imagem */
function limitesDaImagem(c: CamadaImagem, img: HTMLImageElement): [number, number] {
  const [, y0, , dh] = geometriaDaImagem(c, img);
  const [t, b] = visivelDaFoto(img);
  // sem o recorte da caixa (produto e logo soltos, F-240) a foto não é cortada; com ele, nada passa da caixa
  return [Math.max(c.ajuste === 'conter' ? -Infinity : c.y, y0 + dh * t), Math.min(c.ajuste === 'conter' ? Infinity : c.y + c.h, y0 + dh * b)];
}
const baseDoNome = new WeakMap<CamadaTexto, { y: number; h: number; tamanho: number }>();
/**
 * F-361 (dono, 24–25/11/2026: "o nome do produto fica SEMPRE ACIMA do produto, nunca por cima, a uma distância mínima, e
 * acompanha o produto"): o NOME marcado pelo palco (`acimaDoProduto`, que sai se o cliente arrastar o nome à mão) fica colado
 * no TOPO REAL da foto do produto (sem a margem transparente). Produto baixo → o nome desce; produto alto → o nome sobe, até
 * o fim da logo. Se não couber entre a logo e o produto, o nome diminui (até 60%) em vez de ficar por cima. A conta parte
 * sempre da posição original (chamar de novo não acumula).
 */
export function nomeAcimaDoProduto(d: Documento, mapa: Imagens) {
  const nome = d.camadas.find((c): c is CamadaTexto => c.tipo === 'texto' && c.nome === 'Nome do produto' && !!c.acimaDoProduto && c.visivel !== false);
  if (!nome) return;
  const produtos = d.camadas.filter((c): c is CamadaImagem => c.tipo === 'imagem' && ehCamadaDeProduto(c.nome) && c.visivel !== false && c.w > 0 && c.h > 0);
  const base = baseDoNome.get(nome) ?? { y: nome.y, h: nome.h, tamanho: nome.tamanho };
  baseDoNome.set(nome, base);
  let topo = Infinity, fundo = -Infinity, esquerda = Infinity, direita = -Infinity;
  for (const p of produtos) {
    const img = mapa.get(p.src);
    if (!img?.naturalWidth || !img.naturalHeight) continue;
    const [t, b] = limitesDaImagem(p, img);
    topo = Math.min(topo, t); fundo = Math.max(fundo, b);
    esquerda = Math.min(esquerda, p.x); direita = Math.max(direita, p.x + p.w);
  }
  if (!Number.isFinite(topo)) return;
  // só quando o nome fica EM CIMA do produto (em pé); deitado, o nome fica ao lado e não muda. "Em cima" = o meio do nome
  // acima do MEIO do produto (o produto aumentado pelo cliente pode subir além do nome e o nome tem de subir junto)
  const cruza = Math.min(nome.x + nome.w, direita) - Math.max(nome.x, esquerda);
  if (cruza < Math.min(nome.w, direita - esquerda) * 0.3 || base.y + base.h / 2 > (topo + fundo) / 2) return;
  // limite de cima: o fim da LOGO — a logo do palco (mesmo transparente: aí a logo é a pintada no fundo, na mesma caixa),
  // a logo editável em peças ("Logo – base", "Logo – faixa", "Logo – frase", "Logo no círculo") e a logo do cliente
  let limite = 0;
  for (const l of d.camadas) {
    if (!/^Logo( |$)|^Sua logo$/.test(l.nome) || l.visivel === false) continue;
    if (l.y + l.h / 2 > base.y + base.h) continue; // só a logo que fica ACIMA do nome
    if (Math.min(nome.x + nome.w, l.x + l.w) - Math.max(nome.x, l.x) <= 0) continue; // e na mesma coluna (deitado, a logo fica ao lado)
    // logo transparente (a pintada no fundo é a MESMA arte, na mesma caixa): mede o que aparece dela, não a caixa inteira
    const img = l.tipo === 'imagem' ? mapa.get(l.src) : undefined;
    limite = Math.max(limite, l.tipo === 'imagem' && img?.naturalWidth ? limitesDaImagem(l, img)[1] : l.y + l.h);
  }
  limite += 8;
  // F-362 (dono, 25/11/2026: "o nome está muito perto do produto, quero uma distância média"): 40% da altura do nome, 30 a 72 px
  const folga = Math.min(72, Math.max(30, base.h * 0.4));
  let k = 1, y = topo - folga - base.h;
  if (y < limite) {
    // cabe se diminuir até 60%? diminui. Se nem assim (o cliente aumentou o produto até a logo), mantém o tamanho logo abaixo da logo
    const cabe = (topo - folga - limite) / base.h;
    k = cabe >= 0.6 ? cabe : 1;
    y = cabe >= 0.6 ? topo - folga - base.h * k : limite;
  }
  // o nome nunca encosta no BALÃO de preço que fica na mesma linha (ao lado do produto): desce só até logo acima dele
  for (const s of d.camadas) {
    if (s.tipo !== 'selo' || s.visivel === false) continue;
    const lado = Math.min(nome.x + nome.w, s.x + s.w) - Math.max(nome.x, s.x);
    if (lado <= 0 || s.y < base.y + base.h) continue; // balão acima do nome original não limita
    y = Math.max(limite, Math.min(y, s.y - 8 - base.h * k));
  }
  nome.tamanho = base.tamanho * k;
  nome.h = base.h * k;
  nome.y = y;
}

function preenchimento(ctx: CanvasRenderingContext2D, cor: string, degrade: Degrade | null | undefined, w: number, h: number): string | CanvasGradient {
  if (!degrade) return cor;
  const a = (degrade.angulo * Math.PI) / 180;
  const r = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
  const g = ctx.createLinearGradient(-Math.cos(a) * r, -Math.sin(a) * r, Math.cos(a) * r, Math.sin(a) * r);
  g.addColorStop(0, degrade.de);
  if (degrade.meio) g.addColorStop(0.5, degrade.meio);
  g.addColorStop(1, degrade.para);
  return g;
}

function sombra(ctx: CanvasRenderingContext2D, c: Camada, escala: number) {
  if (!c.sombra) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; return; }
  ctx.shadowColor = c.sombra.cor;
  ctx.shadowBlur = c.sombra.desfoque * escala;
  ctx.shadowOffsetX = c.sombra.dx * escala;
  ctx.shadowOffsetY = c.sombra.dy * escala;
}

function caminho(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  const raio = Math.max(0, Math.min(r, w / 2, h / 2));
  if (raio && 'roundRect' in ctx) (ctx as CanvasRenderingContext2D & { roundRect: (...a: number[]) => void }).roundRect(x, y, w, h, raio);
  else ctx.rect(x, y, w, h);
}

/** F-535 (dono): etiqueta sem cordão — triângulo à esquerda com um furo que deixa ver o fundo; o resto é o retângulo arredondado */
function caminhoDaEtiqueta(ctx: CanvasRenderingContext2D, w: number, h: number, r: number, ponta: number) {
  const x = -w / 2, y = -h / 2, p = Math.min(ponta, w / 2), k = Math.min(r, p / 2, h / 4);
  ctx.beginPath();
  ctx.moveTo(x + p / 2, y + h / 4);
  ctx.arcTo(x + p, y, x + w, y, k); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x + p, y + h, r);
  ctx.arcTo(x + p, y + h, x, 0, k); ctx.arcTo(x, 0, x + p, y, k * 0.6); ctx.closePath();
  const f = p * 0.13, fx = x + p * 0.62;
  ctx.moveTo(fx + f, 0); ctx.arc(fx, 0, f, 0, Math.PI * 2);
}

function desenharForma(ctx: CanvasRenderingContext2D, c: CamadaForma) {
  if (c.inclinacao) ctx.transform(1, 0, Math.tan((c.inclinacao * Math.PI) / 180), 1, 0, 0);
  ctx.fillStyle = preenchimento(ctx, c.cor, c.degrade, c.w, c.h);
  if (c.forma === 'etiqueta') caminhoDaEtiqueta(ctx, c.w, c.h, c.raio, c.ponta ?? c.h * 0.35);
  else if (c.forma === 'elipse') { ctx.beginPath(); ctx.ellipse(0, 0, c.w / 2, c.h / 2, 0, 0, Math.PI * 2); } else caminho(ctx, -c.w / 2, -c.h / 2, c.w, c.h, c.raio);
  ctx.fill(c.forma === 'etiqueta' ? 'evenodd' : 'nonzero');
  if (c.borda?.largura) { ctx.lineWidth = c.borda.largura; ctx.strokeStyle = c.borda.cor; ctx.stroke(); }
}

/** F-526: na prévia ao vivo a foto grande (ex.: 1080×1920) é reduzida UMA vez; antes era reduzida de novo a cada quadro e travava. */
let LEVE = false;
const REDUZIDAS = new WeakMap<object, Map<number, HTMLCanvasElement>>();
/** Largura da cópia: degraus de 1,25×, para o zoom não criar uma cópia por quadro; null = a original já serve. */
export function larguraReduzida(naTela: number, original: number): number | null {
  if (!(naTela > 0) || !(original > 0)) return null;
  const l = Math.ceil(64 * 1.25 ** Math.max(0, Math.ceil(Math.log(naTela / 64) / Math.log(1.25) - 1e-6)));
  return l * 1.3 < original ? l : null;
}
function fotoNoTamanho(ctx: CanvasRenderingContext2D, img: HTMLImageElement, dw: number): CanvasImageSource {
  const m = ctx.getTransform();
  const l = larguraReduzida(Math.abs(dw) * Math.hypot(m.a, m.b), img.naturalWidth);
  if (!l) return img;
  let copias = REDUZIDAS.get(img);
  if (!copias) REDUZIDAS.set(img, copias = new Map());
  let tela = copias.get(l);
  if (!tela) {
    tela = document.createElement('canvas');
    tela.width = l; tela.height = Math.max(1, Math.round((l * img.naturalHeight) / img.naturalWidth));
    const g = tela.getContext('2d');
    if (!g) return img;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, tela.width, tela.height);
    copias.set(l, tela);
    if (copias.size > 6) copias.delete(copias.keys().next().value as number);
  }
  return tela;
}

function desenharImagem(ctx: CanvasRenderingContext2D, c: CamadaImagem, img: HTMLImageElement | undefined, e: number) {
  // F-240: imagem recortada (logo PNG sem fundo, produto) com sombra: a sombra segue o contorno, sem caixa atrás
  const recorte = c.ajuste === 'conter' && !!c.sombra && c.zoom <= 1;
  if (c.sombra && !recorte) { ctx.fillStyle = '#000'; caminho(ctx, -c.w / 2, -c.h / 2, c.w, c.h, c.raio); ctx.fill(); }
  if (!recorte) {
    ctx.shadowColor = 'transparent';
    caminho(ctx, -c.w / 2, -c.h / 2, c.w, c.h, c.raio);
    ctx.clip();
  }
  if (!img && ehCamadaDeProduto(c.nome)) return; // F-524: produto ainda carregando não vira caixa clara
  if (!img) { ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); return; }
  // F-362: produto no tamanho padrão (pelo desenho visível); as outras imagens como sempre
  const [gx, gy, dw, dh] = geometriaDaImagem(c, img);
  const dx = gx - c.x - c.w / 2;
  const dy = gy - c.y - c.h / 2;
  const filtros = [c.brilho !== 100 && `brightness(${c.brilho}%)`, c.contraste !== 100 && `contrast(${c.contraste}%)`, c.saturacao !== 100 && `saturate(${c.saturacao}%)`, !!c.matiz && `hue-rotate(${c.matiz}deg)`, c.desfoque > 0 && `blur(${c.desfoque * e}px)`].filter(Boolean).join(' ');
  if (filtros) ctx.filter = filtros;
  const foto = LEVE ? fotoNoTamanho(ctx, img, dw) : img;
  if (c.espelhar) { ctx.scale(-1, 1); ctx.drawImage(foto, -dx - dw, dy, dw, dh); } else ctx.drawImage(foto, dx, dy, dw, dh);
  ctx.filter = 'none';
}

function comEspacamento(ctx: CanvasRenderingContext2D, px: number) {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in c) c.letterSpacing = `${px}px`;
}

function desenharTexto(ctx: CanvasRenderingContext2D, c: CamadaTexto) {
  // F-371: MODELO 3D salvo (Three.js). Já pré-renderizado em prepararDocumento: só copia a imagem na caixa.
  // Se ainda não estiver pronto (ou em Node, sem WebGL), segue o texto normal — nunca fica em branco.
  if (c.estilo3d && c.w > 0 && c.h > 0) {
    const pronto = texto3DPronto(linhasDoTexto(c), c.estilo3d, c.w, c.h, c.opcoesLetras);
    if (pronto) { ctx.drawImage(pronto, -c.w / 2, -c.h / 2, c.w, c.h); return; }
    // F-382: modelo de letras do dono (ex.: "Oferta amarela") no navegador — nunca mostra o texto branco comum no lugar;
    // prepara as letras e desenha assim que ficarem prontas (o próximo quadro já pega do cache).
    if (typeof document !== 'undefined' && estiloTexto3D(c.estilo3d)) {
      void prepararTexto3D(linhasDoTexto(c), c.estilo3d, c.w, c.h, c.opcoesLetras).catch(() => undefined);
      return;
    }
  }
  // F-288: texto que encolhe para caber na largura da caixa
  if (c.caber && c.w > 0) {
    // F-290: mede a linha INTEIRA (sem deixar quebrar): "DA PADARIA" encolhe e fica numa linha só, nunca vira "DA / PADARIA"
    const inteiras = (c.maiusculas ? c.texto.toLocaleUpperCase('pt-BR') : c.texto).split('\n');
    // F-369: cada linha pode ter um tamanho (escalaLinhas); mede cada uma NA SUA escala
    const escI = c.escalaLinhas && c.escalaLinhas.length === inteiras.length ? c.escalaLinhas : null;
    const maior = Math.max(1, ...inteiras.map((l, i) => {
      const s = c.tamanho * (escI ? escI[i] : 1);
      ctx.font = fonteCanvas(c.fonte, s, c.peso, c.italico);
      comEspacamento(ctx, c.espacamento * s);
      return ctx.measureText(l).width;
    }));
    if (maior > c.w * 0.98) c = { ...c, tamanho: Math.max(6, (c.tamanho * c.w * 0.98) / maior) };
  }
  // F-369: nome grande em cima, chamada menor embaixo — a escala vale por PARÁGRAFO e já vem expandida para cada linha quebrada
  const { linhas, escalas: esc, cores } = linhasComEscala(c);
  const tamDe = (i: number) => c.tamanho * (esc ? esc[i] : 1);
  const lhs = linhas.map((_, i) => tamDe(i) * c.entrelinha);
  ctx.textBaseline = 'middle';
  ctx.textAlign = c.alinhamento;
  const larguras = linhas.map((l, i) => {
    ctx.font = fonteCanvas(c.fonte, tamDe(i), c.peso, c.italico);
    comEspacamento(ctx, c.espacamento * tamDe(i));
    return ctx.measureText(l).width;
  });
  const m = c.fundo?.margem ?? 0;
  const topo = -c.h / 2;
  const xLinha = c.alinhamento === 'left' ? -c.w / 2 + m : c.alinhamento === 'right' ? c.w / 2 - m : 0;
  if (c.fundo) {
    const largura = c.fundo.cheio ? c.w : Math.min(c.w, Math.max(...larguras) + 2 * m);
    const x0 = c.fundo.cheio ? -c.w / 2 : c.alinhamento === 'left' ? -c.w / 2 : c.alinhamento === 'right' ? c.w / 2 - largura : -largura / 2;
    ctx.fillStyle = c.fundo.cor;
    caminho(ctx, x0, topo, largura, c.h, c.fundo.raio);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    if (c.fundo.borda?.largura) { ctx.lineWidth = c.fundo.borda.largura; ctx.strokeStyle = c.fundo.borda.cor; ctx.stroke(); }
  }
  const fill = preenchimento(ctx, c.cor, c.degrade, c.w, c.h);
  const inicio = topo + (c.fundo ? m * 0.55 : 0);
  let acum = 0;
  linhas.forEach((l, i) => {
    const size = tamDe(i);
    ctx.font = fonteCanvas(c.fonte, size, c.peso, c.italico);
    comEspacamento(ctx, c.espacamento * size);
    // F-242: cada linha fica com as LETRAS no meio da sua faixa (pela altura real da maiúscula, não pela caixa da fonte)
    const altoDaLetra = ctx.measureText('H').actualBoundingBoxAscent;
    ctx.textBaseline = altoDaLetra > 0 ? 'alphabetic' : 'middle';
    // F-360 (dono, 25/11): o texto MAIÚSCULO não tem descida; desce 12% da altura da letra para centralizar no miolo do botão cheio
    const ajuste = altoDaLetra > 0 ? altoDaLetra / 2 + (c.fundo?.cheio ? altoDaLetra * 0.12 : 0) : 0;
    const y = inicio + acum + lhs[i] / 2 + ajuste;
    acum += lhs[i];
    // F-370: letra 3D de verdade (profundidade + brilho + borda). A cor da face vem da linha, senão do estilo salvo.
    if (c.relevo3d) {
      const corLinha = cores?.[i] ?? (typeof fill === 'string' ? fill : c.cor);
      desenhar3D(ctx, l, xLinha, y, size, corLinha, c.relevo3d);
      return;
    }
    if (c.contorno?.largura) {
      const s = ctx.shadowColor; ctx.shadowColor = 'transparent';
      ctx.lineJoin = 'round'; ctx.lineWidth = c.contorno.largura * (size / c.tamanho) * 2; ctx.strokeStyle = c.contorno.cor; ctx.strokeText(l, xLinha, y);
      ctx.shadowColor = s;
    }
    ctx.fillStyle = cores?.[i] ?? (c.corUltimaLinha && i === linhas.length - 1 && linhas.length > 1 ? c.corUltimaLinha : fill);
    ctx.fillText(l, xLinha, y);
  });
  comEspacamento(ctx, 0);
}

/** F-239: balão de preço realista — volume (degradê radial), aro dourado, brilho em cima; R$ + valor + centavos centralizados. */
function clarear(hex: string, f: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const canal = (v: number) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f));
  return `rgb(${canal(n >> 16)}, ${canal((n >> 8) & 255)}, ${canal(n & 255)})`;
}
/** borda do volume: escurece puxando para o laranja (amarelo não fica esverdeado) */
function quente(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgb(${Math.round((n >> 16) * 0.98)}, ${Math.round(((n >> 8) & 255) * 0.8)}, ${Math.round((n & 255) * 0.35)})`;
}
/**
 * F-370 (dono, 30/11/2026): desenha UMA linha em 3D de verdade — sombra no chão, extrusão (várias cópias deslocadas que viram
 * a lateral da letra), borda grossa e face com brilho metálico (claro no topo → cor → escuro embaixo). Serve para qualquer
 * texto digitado: a cor da FACE entra pronta; lateral e borda saem dela sozinhas quando o estilo não as define.
 */
function desenhar3D(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, size: number, face: string, r: Relevo3D) {
  const prof = Math.max(2, size * (r.profundidade || 0.16));
  const ang = ((r.anguloLuz ?? 90) * Math.PI) / 180;
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const lado = r.lado ?? clarear(face, -0.55);
  const borda = r.borda === null ? null : (r.borda ?? clarear(face, -0.8));
  const sS = ctx.shadowColor, sB = ctx.shadowBlur, sX = ctx.shadowOffsetX, sY = ctx.shadowOffsetY;
  // sombra no chão (uma vez, por baixo de tudo)
  ctx.shadowColor = `rgba(0,0,0,${r.sombra ?? 0.45})`; ctx.shadowBlur = size * 0.12; ctx.shadowOffsetX = size * 0.02; ctx.shadowOffsetY = prof + size * 0.08;
  ctx.fillStyle = borda ?? lado; ctx.fillText(texto, x, y);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  // extrusão: do fundo para a frente, escurecendo a lateral no fundo (dá volume)
  const passos = Math.max(2, Math.round(prof));
  for (let k = passos; k >= 1; k--) {
    const t = k / passos;
    ctx.fillStyle = clarear(lado, -0.3 * t);
    ctx.fillText(texto, x + dx * k, y + dy * k);
  }
  // borda grossa na face (lê bem em cima de qualquer fundo)
  if (borda) {
    const lw = size * (r.bordaLargura ?? 0.09);
    if (lw > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = borda; ctx.strokeText(texto, x, y); }
  }
  // face com degradê simples ou brilho metálico
  if (r.faceDegrade) {
    const g = ctx.createLinearGradient(0, y - size * 0.74, 0, y + size * 0.04);
    g.addColorStop(0, r.faceDegrade.de); g.addColorStop(1, r.faceDegrade.para);
    ctx.fillStyle = g;
  } else if (r.brilho) {
    const g = ctx.createLinearGradient(0, y - size * 0.72, 0, y + size * 0.12);
    g.addColorStop(0, clarear(face, 0.62)); g.addColorStop(0.42, clarear(face, 0.1));
    g.addColorStop(0.5, face); g.addColorStop(0.62, clarear(face, -0.08)); g.addColorStop(1, clarear(face, -0.28));
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = face;
  }
  ctx.fillText(texto, x, y);
  ctx.shadowColor = sS; ctx.shadowBlur = sB; ctx.shadowOffsetX = sX; ctx.shadowOffsetY = sY;
}
function desenharSeloRealista(ctx: CanvasRenderingContext2D, c: CamadaSelo) {
  const r = Math.min(c.w, c.h) / 2;
  const g = ctx.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.05, 0, 0, r);
  // F-242: amarelo limpo (sem puxar para o laranja/esverdeado): claro no reflexo, a cor no meio, dourado na borda
  g.addColorStop(0, clarear(c.cor, 0.45)); g.addColorStop(0.55, c.cor); g.addColorStop(1, quente(c.cor));
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.shadowColor = 'transparent';
  // aro: branco por fora, dourado escuro por dentro
  const aro = r * 0.06;
  ctx.lineWidth = aro; ctx.strokeStyle = c.borda; ctx.beginPath(); ctx.arc(0, 0, r - aro / 2, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = r * 0.018; ctx.strokeStyle = clarear(c.cor, -0.4); ctx.beginPath(); ctx.arc(0, 0, r - aro - r * 0.01, 0, Math.PI * 2); ctx.stroke();
  // brilho em cima (reflexo)
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r - aro, 0, Math.PI * 2); ctx.clip();
  const b = ctx.createLinearGradient(0, -r, 0, -r * 0.1);
  b.addColorStop(0, 'rgba(255,255,255,.55)'); b.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(0, -r * 0.52, r * 0.78, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  textosDoSelo(ctx, c, true);
}

/** REGRA (F-247/F-249): os textos de TODO balão saem de arranjoDoBalao, centralizados pela medida real da letra. */
function textosDoSelo(ctx: CanvasRenderingContext2D, c: CamadaSelo, relevo: boolean) {
  const medir: Medir = (txt, tam, f) => {
    ctx.font = f === 'valor' ? fonteCanvas(c.fonte, tam) : fonteCanvas('poppins', tam, 800);
    const m = ctx.measureText(txt);
    return { largura: m.width, sobe: m.actualBoundingBoxAscent || tam * 0.75, desce: m.actualBoundingBoxDescent || 0 };
  };
  const r = Math.min(c.w, c.h) / 2;
  const arr = arranjoDoBalao({ ...c, classico: !c.realista && (c.formato ?? 'circulo') === 'circulo' }, medir);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const corValor = c.corValor || c.corTexto;
  const contorno = c.contornoValor?.largura ? c.contornoValor : null;
  const valor = (p: { texto: string; tamanho: number; x: number; y: number; alto?: number } | null, cor: string) => {
    if (!p) return;
    ctx.font = fonteCanvas(c.fonte, p.tamanho);
    ctx.save(); ctx.translate(p.x, p.y); if (p.alto && p.alto !== 1) ctx.scale(1, p.alto);
    if (contorno) { ctx.lineJoin = 'round'; ctx.lineWidth = contorno.largura * (r / 100); ctx.strokeStyle = contorno.cor; ctx.strokeText(p.texto, 0, 0); }
    if (relevo && !contorno) { ctx.shadowColor = clarear(c.corTexto, -0.45); ctx.shadowOffsetY = r * 0.025; }
    if (c.empilhado) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = r * 0.03; ctx.shadowOffsetY = r * 0.015; }
    ctx.fillStyle = cor; ctx.fillText(p.texto, 0, 0);
    ctx.restore();
    ctx.shadowColor = 'transparent'; ctx.shadowOffsetY = 0; ctx.shadowBlur = 0;
  };
  valor(arr.moeda, c.corMoeda || corValor); valor(arr.valor, corValor); valor(arr.sufixo, c.corSufixo || corValor);
  if (c.empilhado) { valor(arr.base, c.corTexto); valor(arr.topo, c.corTopo || c.corTexto); return; }
  const detalhe = (p: { texto: string; tamanho: number; x: number; y: number } | null, cor: string) => {
    if (!p) return;
    ctx.font = fonteCanvas('poppins', p.tamanho, 800);
    // F-353: na estrela o OFERTA!!! tem contorno branco (lê bem em cima das pontas)
    if (c.formato === 'estrela') { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, p.tamanho * 0.22); ctx.strokeStyle = '#ffffff'; ctx.strokeText(p.texto, p.x, p.y); }
    ctx.fillStyle = cor; ctx.fillText(p.texto, p.x, p.y);
  };
  detalhe(arr.topo, c.corTopo || c.corTexto); detalhe(arr.base, c.corTexto);
}

/** F-249: balão oval ou placa, de um objeto só: aro externo, corpo com degradê e borda. */
function desenharBalaoReto(ctx: CanvasRenderingContext2D, c: CamadaSelo) {
  const oval = c.formato === 'oval';
  const contorno = (w: number, h: number) => { ctx.beginPath(); if (oval) ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); else caminho(ctx, -w / 2, -h / 2, w, h, h * 0.22); };
  const aro = c.aroFora ? Math.max(3, c.h * 0.04) : 0;
  if (c.aroFora) { contorno(c.w, c.h); ctx.fillStyle = c.aroFora; ctx.fill(); ctx.shadowColor = 'transparent'; }
  const w = c.w - 2 * aro, h = c.h - 2 * aro;
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, c.cor); g.addColorStop(1, c.corFim || c.cor);
  contorno(w, h); ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(3, c.h * 0.05); ctx.strokeStyle = c.borda; contorno(w, h); ctx.stroke();
  textosDoSelo(ctx, c, false);
}

/**
 * F-353 (vídeo de referência do dono): a ESTRELA "OFERTA!!!" — estrela de pontas com borda, e o preço num OVAL no meio dela.
 * Os textos saem de arranjoDoBalao (formato 'estrela'), centralizados como em todo balão; o oval acompanha a linha do valor.
 */
function desenharBalaoEstrela(ctx: CanvasRenderingContext2D, c: CamadaSelo) {
  const rx = c.w / 2, ry = c.h / 2, pontas = 18;
  ctx.beginPath();
  for (let k = 0; k < pontas * 2; k++) {
    const a = (k / (pontas * 2)) * Math.PI * 2 - Math.PI / 2;
    const f = k % 2 ? 0.8 : 1;
    const x = Math.cos(a) * rx * f, y = Math.sin(a) * ry * f;
    if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = c.aroFora || c.cor; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, Math.min(c.w, c.h) * 0.03); ctx.strokeStyle = c.borda; ctx.stroke();
  // o oval do preço, na altura do valor (a mesma conta dos textos)
  const medir: Medir = (txt, tam, f) => { ctx.font = f === 'valor' ? fonteCanvas(c.fonte, tam) : fonteCanvas('poppins', tam, 800); const m = ctx.measureText(txt); return { largura: m.width, sobe: m.actualBoundingBoxAscent || tam * 0.75, desce: m.actualBoundingBoxDescent || 0 }; };
  const arr = arranjoDoBalao(c, medir);
  const cy = arr.valor.y - arr.valor.tamanho * 0.36;
  const ow = c.w * 0.74, oh = Math.min(c.h * 0.5, arr.valor.tamanho * 1.3);
  ctx.beginPath(); ctx.ellipse(0, cy, ow / 2 + Math.max(3, c.h * 0.02), oh / 2 + Math.max(3, c.h * 0.02), 0, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  const g = ctx.createLinearGradient(0, cy - oh / 2, 0, cy + oh / 2);
  g.addColorStop(0, c.cor); g.addColorStop(1, c.corFim || c.cor);
  ctx.beginPath(); ctx.ellipse(0, cy, ow / 2, oh / 2, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(4, c.h * 0.035); ctx.strokeStyle = c.borda; ctx.stroke();
  textosDoSelo(ctx, c, false);
}

/**
 * F-451 (referência v18): o preço em ETIQUETA — etiqueta preta arredondada com a ponta à esquerda, furo com ilhós de metal e o
 * cordão dourado saindo dele; "POR APENAS:" pequeno em branco, o inteiro GIGANTE em amarelo, os centavos brancos no alto à
 * direita e a unidade embaixo dos centavos. Levemente inclinada, com volume (degradê, brilho em cima e sombra).
 */
function desenharPrecoSolto(ctx: CanvasRenderingContext2D, c: CamadaSelo) {
  const bruto = (c.valor || '').trim(), fonte = c.fonte || 'anton', moeda = c.moeda ?? 'R$', base = (c.base || '').toUpperCase();
  const [inteiro, cent] = bruto.includes(',') ? [bruto.split(',')[0], ',' + bruto.split(',')[1]] : [bruto, c.sufixo || ''];
  const mede = (f: string, t: string) => { ctx.font = f; return ctx.measureText(t).width; };
  ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const medidas = (ti: number) => { const tc = ti * 0.46, tm = ti * 0.24, tb = ti * 0.2, ar = ti * 0.05;
    const lm = moeda ? mede(fonteCanvas(fonte, tm), moeda) + ar : 0, li = mede(fonteCanvas(fonte, ti), inteiro);
    const ld = Math.max(mede(fonteCanvas(fonte, tc), cent), base ? mede(fonteCanvas(fonte, tb), base) : 0); return { tc, tm, tb, ar, lm, li, tot: lm + li + ar + ld }; };
  // o grupo inteiro (R$, inteiro, centavos e unidade) encolhe junto: nada passa da placa
  let ti = c.h * 1.12, m = medidas(ti); if (m.tot > c.w) { ti *= c.w / m.tot; m = medidas(ti); }
  ctx.font = fonteCanvas(fonte, ti); const q = ctx.measureText(inteiro), alto = q.actualBoundingBoxAscent || ti * 0.75;
  const x = -m.tot / 2, yb = alto / 2, xc = x + m.lm + m.li + m.ar;
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = ti * 0.03; ctx.shadowOffsetY = ti * 0.02;
  ctx.fillStyle = c.corValor || '#ffffff'; ctx.fillText(inteiro, x + m.lm, yb);
  const noAlto = (f: string, t: string, px: number, cor: string) => { ctx.font = f; const a = ctx.measureText(t.replace(',', '') || t).actualBoundingBoxAscent; ctx.fillStyle = cor; ctx.fillText(t, px, yb - alto + a); };
  if (moeda) noAlto(fonteCanvas(fonte, m.tm), moeda, x, c.corMoeda || '#ffffff');
  if (cent) noAlto(fonteCanvas(fonte, m.tc), cent, xc, c.corSufixo || '#ffffff');
  if (base) { ctx.font = fonteCanvas(fonte, m.tb); ctx.fillStyle = c.corTexto || '#ffffff'; ctx.fillText(base, xc + m.ar, yb); }
  ctx.restore();
}
function desenharBalaoEtiqueta(ctx: CanvasRenderingContext2D, c: CamadaSelo) {
  // F-463: sem cor = só os números, para o preço assentar numa placa que já é o desenho (placa de Natal)
  if (c.cor === 'rgba(0,0,0,0)') { desenharPrecoSolto(ctx, c); return; }
  const w = c.w, h = c.h, x0 = -w / 2, y0 = -h / 2, ponta = h * 0.42, r = h * 0.14;
  ctx.save();
  ctx.rotate(-0.05);
  // corpo da etiqueta
  ctx.beginPath();
  ctx.moveTo(x0, 0);
  ctx.lineTo(x0 + ponta, y0);
  ctx.lineTo(x0 + w - r, y0); ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  ctx.lineTo(x0 + w, y0 + h - r); ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  ctx.lineTo(x0 + ponta, y0 + h);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, '#2a2a2a'); g.addColorStop(0.45, c.cor || '#111'); g.addColorStop(1, '#000');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(2, h * 0.018); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.stroke();
  // brilho em cima
  ctx.save(); ctx.clip();
  const b = ctx.createLinearGradient(0, y0, 0, y0 + h * 0.45);
  b.addColorStop(0, 'rgba(255,255,255,.16)'); b.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = b; ctx.fillRect(x0, y0, w, h * 0.45);
  ctx.restore();
  // furo com ilhós e o cordão dourado
  const fx = x0 + ponta * 0.55, fr = h * 0.075;
  ctx.beginPath(); ctx.moveTo(fx, 0);
  ctx.bezierCurveTo(fx - h * 0.35, -h * 0.25, fx - h * 0.55, -h * 0.75, fx - h * 0.35, -h * 1.05);
  ctx.lineWidth = Math.max(2, h * 0.02); ctx.strokeStyle = '#d9a63a'; ctx.stroke();
  const m = ctx.createRadialGradient(fx - fr * 0.3, -fr * 0.3, fr * 0.2, fx, 0, fr * 1.5);
  m.addColorStop(0, '#f4f4f4'); m.addColorStop(0.6, '#9a9a9a'); m.addColorStop(1, '#4a4a4a');
  ctx.beginPath(); ctx.arc(fx, 0, fr * 1.5, 0, Math.PI * 2); ctx.fillStyle = m; ctx.fill();
  ctx.beginPath(); ctx.arc(fx, 0, fr * 0.8, 0, Math.PI * 2); ctx.fillStyle = '#050505'; ctx.fill();
  // textos
  const bruto = (c.valor || '').trim();
  const [inteiro, cent] = bruto.includes(',') ? [bruto.split(',')[0], ',' + bruto.split(',')[1]] : [bruto, c.sufixo || ''];
  const xa = x0 + ponta + w * 0.02, larg = w - ponta - w * 0.06;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const topo = (c.topo || 'POR APENAS:').toUpperCase();
  const tt = h * 0.15; ctx.font = fonteCanvas('poppins', tt, 800);
  ctx.fillStyle = c.corTopo || '#ffffff'; ctx.fillText(topo, xa, y0 + h * 0.22);
  // inteiro gigante + centavos à direita, o grupo centralizado na área útil
  let ti = h * 0.66; ctx.font = fonteCanvas(c.fonte || 'anton', ti);
  const tc = h * 0.3; let li = ctx.measureText(inteiro).width;
  ctx.font = fonteCanvas(c.fonte || 'anton', tc); const lc = ctx.measureText(cent).width;
  const ml = (c.moeda ?? 'R$') ? h * 0.15 : 0; ctx.font = fonteCanvas('poppins', ml || 1, 800); const lm = ml ? ctx.measureText(c.moeda ?? 'R$').width + h * 0.03 : 0;
  const tot = lm + li + h * 0.03 + lc;
  if (tot > larg) { const e = larg / tot; ti *= e; li *= e; }
  const gx = xa + Math.max(0, (larg - (lm + li + h * 0.03 + lc)) / 2), yb = y0 + h * 0.9;
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = h * 0.03; ctx.shadowOffsetY = h * 0.015;
  if (ml) { ctx.font = fonteCanvas('poppins', ml, 800); ctx.fillStyle = c.corMoeda || '#ffffff'; ctx.fillText(c.moeda ?? 'R$', gx, yb - ti * 0.62); }
  ctx.font = fonteCanvas(c.fonte || 'anton', ti); ctx.fillStyle = c.corValor || '#ffd21f'; ctx.fillText(inteiro, gx + lm, yb);
  const xc = gx + lm + li + h * 0.03;
  ctx.font = fonteCanvas(c.fonte || 'anton', tc); ctx.fillStyle = c.corSufixo || '#ffffff'; ctx.fillText(cent, xc, yb - ti * 0.62);
  if (c.base) { ctx.font = fonteCanvas('poppins', h * 0.11, 800); ctx.fillStyle = c.corTexto || '#ffffff'; ctx.fillText(c.base.toUpperCase(), xc, yb - ti * 0.2); }
  ctx.restore();
}

function desenharSelo(ctx: CanvasRenderingContext2D, c: CamadaSelo, placa?: CanvasImageSource) {
  // F-487: balão com imagem (placa de Natal): a placa ocupa a caixa e o preço assenta na parte lisa dela
  if (c.placa) {
    if (placa) ctx.drawImage(placa, -c.w / 2, -c.h / 2, c.w, c.h);
    ctx.shadowColor = 'transparent';
    desenharPrecoSolto(ctx, { ...c, w: c.w * 0.75, h: c.h * 0.35 });
    return;
  }
  if (c.formato === 'etiqueta') { desenharBalaoEtiqueta(ctx, c); return; }
  if (c.formato === 'estrela') { desenharBalaoEstrela(ctx, c); return; }
  if (c.formato === 'oval' || c.formato === 'placa') { desenharBalaoReto(ctx, c); return; }
  if (c.realista) { desenharSeloRealista(ctx, c); return; }
  const r = Math.min(c.w, c.h) / 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = c.cor; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = r * 0.055; ctx.strokeStyle = c.borda; ctx.beginPath(); ctx.arc(0, 0, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
  // F-445: aro fino de dentro (balão do concorrente: preto com aro vermelho escuro e um fio vermelho por dentro)
  if (c.aroDentro) { ctx.lineWidth = r * 0.018; ctx.strokeStyle = c.aroDentro; ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke(); }
  textosDoSelo(ctx, c, false);
}

/** F-249: faixa com o texto passando sem parar. Sem tempo (imagem parada), mostra a faixa com o texto no começo. */
function desenharLetreiro(ctx: CanvasRenderingContext2D, c: CamadaTexto, tempo: number) {
  const l = c.letreiro!;
  ctx.fillStyle = l.fundo;
  ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
  ctx.shadowColor = 'transparent';
  ctx.save();
  ctx.beginPath(); ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.clip();
  ctx.font = fonteCanvas(c.fonte, c.tamanho, c.peso, c.italico);
  const txt = c.maiusculas ? c.texto.toUpperCase() : c.texto;
  const periodo = ctx.measureText(txt).width + c.tamanho * 2;
  const alto = ctx.measureText('H').actualBoundingBoxAscent || c.tamanho * 0.7;
  ctx.fillStyle = c.cor; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const passo = (((tempo + (l.fase ?? 0)) * l.velocidade) % periodo + periodo) % periodo;
  // pedido do dono: o texto pode passar para a DIREITA (o olho lê melhor a faixa do Alerta de Oferta)
  const inicio = l.sentido === 'direita' ? -c.w / 2 - periodo + passo : -c.w / 2 - passo;
  for (let x = inicio; x < c.w / 2; x += periodo) ctx.fillText(txt, x, alto / 2);
  ctx.restore();
}

function desenharItens(ctx: CanvasRenderingContext2D, c: CamadaItens) {
  const t = c.tamanho;
  ctx.font = fonteCanvas(c.fonte, t, 700);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  let x = -c.w / 2, y = -c.h / 2 + t * 0.725;
  for (const item of c.itens) {
    const r = t * 0.72;
    ctx.lineWidth = t * 0.13; ctx.strokeStyle = c.destaque;
    ctx.beginPath(); ctx.arc(x + r, y, r - ctx.lineWidth / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = t * 0.14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x + r * 0.55, y + r * 0.02); ctx.lineTo(x + r * 0.88, y + r * 0.34); ctx.lineTo(x + r * 1.46, y - r * 0.32); ctx.stroke();
    ctx.fillStyle = c.cor;
    ctx.fillText(item, x + r * 2 + t * 0.35, y);
    if (c.vertical) y += t * 1.75; else x += r * 2 + t * 0.35 + ctx.measureText(item).width + t * 1.1;
  }
}

/** F-278: "SUA LOGO AQUI": quadrado pontilhado com o texto em 3 linhas, centralizado */
function desenharVaga(ctx: CanvasRenderingContext2D, c: CamadaVaga) {
  const r = Math.min(c.w, c.h) * 0.08, lw = Math.max(2, Math.min(c.w, c.h) * 0.014);
  ctx.save();
  caminho(ctx, -c.w / 2 + lw / 2, -c.h / 2 + lw / 2, c.w - lw, c.h - lw, r);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
  ctx.setLineDash([lw * 4, lw * 3]); ctx.lineWidth = lw; ctx.strokeStyle = c.cor; ctx.stroke();
  ctx.restore();
  const linhas = c.texto.split(/s+/).filter(Boolean);
  const t = Math.min(c.h * 0.78 / Math.max(1, linhas.length), c.w * 0.8 / Math.max(...linhas.map((l) => l.length * 0.5), 1));
  ctx.font = fonteCanvas('anton', t, 400); ctx.fillStyle = c.cor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  linhas.forEach((l, i) => ctx.fillText(l, 0, (i - (linhas.length - 1) / 2) * t * 1.02));
}

/** F-278: um ícone de rede social (branco, com o detalhe na cor de destaque), centro (0,0) e lado t */
function iconeDaRede(ctx: CanvasRenderingContext2D, rede: RedeSocial, t: number, cor: string, destaque: string) {
  const h = t / 2;
  ctx.lineWidth = t * 0.1; ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (rede === 'instagram') {
    caminho(ctx, -h, -h, t, t, t * 0.28); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, t * 0.22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(t * 0.27, -t * 0.27, t * 0.05, 0, Math.PI * 2); ctx.fill();
  } else if (rede === 'facebook') {
    caminho(ctx, -h, -h, t, t, t * 0.18); ctx.fill();
    ctx.fillStyle = destaque; ctx.font = fonteCanvas('poppins', t * 0.85, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('f', t * 0.08, t * 0.08);
  } else if (rede === 'youtube') {
    caminho(ctx, -t * 0.65, -t * 0.4, t * 1.3, t * 0.8, t * 0.22); ctx.fill();
    ctx.fillStyle = destaque; ctx.beginPath(); ctx.moveTo(-t * 0.14, -t * 0.2); ctx.lineTo(t * 0.22, 0); ctx.lineTo(-t * 0.14, t * 0.2); ctx.closePath(); ctx.fill();
  } else if (rede === 'loja') {
    ctx.beginPath(); ctx.moveTo(-h, -h * 0.8); ctx.lineTo(-h * 0.62, -h * 0.8); ctx.lineTo(-h * 0.3, h * 0.35); ctx.lineTo(h * 0.75, h * 0.35); ctx.lineTo(h, -h * 0.45); ctx.lineTo(-h * 0.5, -h * 0.45); ctx.stroke();
    for (const x of [-h * 0.2, h * 0.6]) { ctx.beginPath(); ctx.arc(x, h * 0.75, t * 0.08, 0, Math.PI * 2); ctx.fill(); }
  } else if (rede === 'tiktok') {
    ctx.lineWidth = t * 0.16;
    ctx.beginPath(); ctx.moveTo(t * 0.05, -h); ctx.lineTo(t * 0.05, h * 0.45); ctx.stroke();
    ctx.beginPath(); ctx.arc(-t * 0.13, h * 0.45, t * 0.18, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(t * 0.05, -h); ctx.quadraticCurveTo(t * 0.12, -h * 0.4, h, -h * 0.35); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, -t * 0.04, h * 0.88, Math.PI * 0.72, Math.PI * 2.62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-h * 0.62, h * 0.55); ctx.lineTo(-h * 0.9, h * 0.95); ctx.lineTo(-h * 0.35, h * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -t * 0.04, h * 0.38, 0, Math.PI * 2); ctx.fill();
  }
}

/** F-278: a linha das redes sociais: ícones lado a lado, centralizados, e o nome de cada rede embaixo do ícone */
function desenharRedes(ctx: CanvasRenderingContext2D, c: CamadaRedes) {
  const n = c.redes.length;
  if (!n) return;
  const comNome = c.redes.some((r) => r.nome.trim());
  const casa = c.w / n;
  const t = Math.min(comNome ? c.h * 0.58 : c.h * 0.9, casa * 0.62);
  const tNome = Math.min(c.h * 0.24, casa * 0.17);
  const yIcone = comNome ? -c.h / 2 + t / 2 + c.h * 0.03 : 0;
  c.redes.forEach((r, i) => {
    const x = -c.w / 2 + casa * (i + 0.5);
    ctx.save(); ctx.translate(x, yIcone); iconeDaRede(ctx, r.rede, t, c.cor, c.destaque); ctx.restore();
    if (r.nome.trim()) {
      ctx.font = fonteCanvas(c.fonte, tNome, 800); ctx.fillStyle = c.cor; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      let nome = r.nome.trim();
      while (nome.length > 3 && ctx.measureText(nome).width > casa * 0.96) nome = `${nome.slice(0, -2)}…`;
      ctx.fillText(nome, x, yIcone + t / 2 + c.h * 0.06);
    }
  });
}

/** Pinta uma camada (com a animação no instante `tempo`, se houver). Usado pela arte e pelo editor de vídeo (F-227). */
/** o desenho do elemento em si, já com a origem no centro dele (sem posição, giro nem animação de movimento) */
function desenharConteudo(ctx: CanvasRenderingContext2D, c: Camada, imgs: Imagens, escala: number, a: ReturnType<typeof estadoNoTempo> | null, tempo?: number, total = 8) {
  // F-319: o efeito real (filmagem) — sem sombra, no modo de mistura dele
  if (c.tipo === 'efeito') { desenharEfeito(ctx, c, tempo, total); return; }
  sombra(ctx, c, escala);
  if (c.tipo === 'forma') desenharForma(ctx, c);
  else if (c.tipo === 'imagem') desenharImagem(ctx, a && a.zoom !== 1 ? { ...c, zoom: Math.max(1, c.zoom) * a.zoom } : c, imgs.get(c.src), escala);
  else if (c.tipo === 'texto' && c.letreiro) desenharLetreiro(ctx, c, tempo ?? 0);
  else if (c.tipo === 'texto') desenharTexto(ctx, a?.letras != null ? { ...c, texto: c.texto.slice(0, a.letras) } : c);
  else if (c.tipo === 'selo') desenharSelo(ctx, c, c.placa ? imgs.get(c.placa) : undefined);
  else if (c.tipo === 'vaga') desenharVaga(ctx, c);
  else if (c.tipo === 'redes') desenharRedes(ctx, c);
  else desenharItens(ctx, c);
}

/**
 * F-290 — MOVIMENTO LISO (regra do dono: nada de pular quadro): na prévia animada cada elemento é desenhado UMA vez numa
 * imagem guardada (com sombra, contorno e filtros) e, a cada quadro, só essa imagem é movida, aumentada, girada e esmaecida.
 * Antes a tela inteira era redesenhada 60 vezes por segundo (textos 3D, sombras, fotos com filtro) e o tablet pulava quadros:
 * o balão "pulsando" saltava. Fica de fora só o que muda por dentro (letreiro, máquina de escrever, panorâmica na foto).
 */
const SPRITES = new Map<string, { tela: HTMLCanvasElement; m: number }>();
function spriteDaCamada(c: Camada, imgs: Imagens, escala: number): { tela: HTMLCanvasElement; m: number } | null {
  const { animacao: _a, x: _x, y: _y, rot: _r, opacidade: _o, id: _i, ...forma } = c as Camada & Record<string, unknown>;
  const src = (c as { src?: string }).src;
  const chave = `${escala.toFixed(4)}|${src && imgs.get(src) ? 1 : 0}|${JSON.stringify(forma)}`;
  const achado = SPRITES.get(chave);
  if (achado) { SPRITES.delete(chave); SPRITES.set(chave, achado); return achado; }
  const extraSombra = c.sombra ? c.sombra.desfoque * 2 + Math.abs(c.sombra.dx) + Math.abs(c.sombra.dy) : 0;
  const m = Math.ceil((c.tipo === 'imagem' || c.tipo === 'forma' ? 6 : Math.min(500, Math.max(c.w, c.h) * 0.45)) + extraSombra);
  const W = c.w + 2 * m, H = c.h + 2 * m;
  const lw = Math.ceil(W * escala), lh = Math.ceil(H * escala);
  if (lw < 1 || lh < 1 || lw * lh > 9e6) return null;
  const tela = document.createElement('canvas');
  tela.width = lw; tela.height = lh;
  const g = tela.getContext('2d');
  if (!g) return null;
  g.setTransform(escala, 0, 0, escala, 0, 0);
  g.translate(W / 2, H / 2);
  desenharConteudo(g, c, imgs, escala, null);
  const s = { tela, m };
  SPRITES.set(chave, s);
  if (SPRITES.size > 160) SPRITES.delete(SPRITES.keys().next().value as string);
  return s;
}

export function desenharCamada(ctx: CanvasRenderingContext2D, c: Camada, imgs: Imagens, escala: number, tempo?: number, total = 8, rapido = false) {
  if (!c.visivel || c.opacidade <= 0) return;
  const a = tempo === undefined ? null : estadoNoTempo(c, tempo, total);
  if (a && a.alfa <= 0) return;
  ctx.save();
  ctx.globalAlpha *= c.opacidade * (a?.alfa ?? 1);
  ctx.translate(c.x + c.w / 2 + (a?.dx ?? 0), c.y + c.h / 2 + (a?.dy ?? 0));
  const giro = c.rot + (a?.rot ?? 0);
  if (giro) ctx.rotate((giro * Math.PI) / 180);
  if (a && (a.escala !== 1 || a.ex !== 1)) ctx.scale(a.escala * a.ex, a.escala);
  if (c.esticaX && c.esticaX !== 1) ctx.scale(c.esticaX, 1);
  const vivo = c.tipo === 'efeito' || (c.tipo === 'texto' && (c.letreiro || a?.letras != null)) || (a != null && a.zoom !== 1);
  // F-375 (dono: prévia embaçada): camada AMPLIADA (logo martelo gigante, respirar, zoom) usa um sprite feito no tamanho
  // ampliado — antes o sprite do tamanho normal era esticado e borrava
  const amp = a ? Math.max(1, a.escala, a.escala * a.ex) : 1;
  const sp = rapido && !vivo ? spriteDaCamada(c, imgs, escala * (amp <= 1.001 ? 1 : Math.min(4, Math.ceil(amp * 4) / 4))) : null;
  const pinta = () => {
    if (sp) {
      ctx.shadowColor = 'transparent';
      ctx.drawImage(sp.tela, -c.w / 2 - sp.m, -c.h / 2 - sp.m, c.w + 2 * sp.m, c.h + 2 * sp.m);
    } else desenharConteudo(ctx, c, imgs, escala, a, tempo, total);
  };
  // F-460 (dono, referência do concorrente): na APROXIMAÇÃO gigante o objeto deixa RASTRO de zoom — cópias maiores e
  // translúcidas atrás + um leve borrão de movimento; some antes de assentar, então o objeto para 100% nítido
  // F-483: borrão de movimento na DIREÇÃO em que o objeto corre (cópias ao longo do caminho) e borrão macio
  const bx = a?.bx ?? 0, by = a?.by ?? 0, bl = a?.borrao ?? 0, forca = Math.hypot(bx, by);
  if (forca > 2 || bl > 0.4) {
    const g = (-(giro) * Math.PI) / 180, ex = a!.escala * a!.ex || 1, ey = a!.escala || 1;
    const lx = (bx * Math.cos(g) - by * Math.sin(g)) / ex, ly = (bx * Math.sin(g) + by * Math.cos(g)) / ey;
    const n = forca > 2 ? Math.min(18, Math.max(5, Math.round(forca / 14))) : 1, alfa0 = ctx.globalAlpha;
    // a camada é pintada UMA vez, borrada UMA vez e só depois repetida: borrar letra por letra levava 10 s por quadro
    const s2 = sp ?? (vivo ? null : spriteDaCamada(c, imgs, escala));
    if (s2) {
      const raio = bl > 0.4 || n > 1 ? Math.max(0.6, (bl + (n > 1 ? forca / n / 2.4 : 0)) * escala) : 0, sobra = Math.ceil(raio * 3);
      const t2 = document.createElement('canvas');
      t2.width = s2.tela.width + 2 * sobra; t2.height = s2.tela.height + 2 * sobra;
      const g2 = t2.getContext('2d');
      if (g2) {
        if (raio) g2.filter = `blur(${raio.toFixed(1)}px)`;
        g2.drawImage(s2.tela, sobra, sobra);
        const w0 = c.w + 2 * s2.m, h0 = c.h + 2 * s2.m, mx = (sobra * w0) / s2.tela.width, my = (sobra * h0) / s2.tela.height;
        ctx.shadowColor = 'transparent';
        for (let k = 0; k < n; k++) {
          const f = n > 1 ? k / (n - 1) - 0.5 : 0;
          ctx.globalAlpha = alfa0 / (k + 1);
          ctx.drawImage(t2, -w0 / 2 - mx + lx * f, -h0 / 2 - my + ly * f, w0 + 2 * mx, h0 + 2 * my);
        }
        ctx.globalAlpha = alfa0;
        ctx.restore();
        return;
      }
    }
    if (bl > 0.4 || n > 1) ctx.filter = `blur(${Math.max(0.6, (bl + (n > 1 ? forca / n / 2.4 : 0)) * escala).toFixed(1)}px)`;
    for (let k = 0; k < n; k++) {
      const f = n > 1 ? k / (n - 1) - 0.5 : 0;
      ctx.save(); ctx.translate(lx * f, ly * f); ctx.globalAlpha = alfa0 / (k + 1); pinta(); ctx.restore();
    }
    ctx.filter = 'none'; ctx.globalAlpha = alfa0;
    ctx.restore();
    return;
  }
  const r = a?.rastro ?? 0;
  if (r > 0.02) {
    const alfa0 = ctx.globalAlpha;
    ctx.filter = `blur(${Math.max(1, Math.round(r * 5 * escala * Math.max(1, a!.escala)))}px)`;
    for (const k of [3, 2, 1]) {
      ctx.save(); ctx.globalAlpha = alfa0 * r * (0.42 - k * 0.1); const s = 1 + k * 0.09 * r; ctx.scale(s, s); pinta(); ctx.restore();
    }
    ctx.filter = `blur(${Math.max(0, Math.round(r * 3 * escala))}px)`;
    pinta();
    ctx.filter = 'none';
  } else pinta();
  ctx.restore();
}

/** Pinta o documento inteiro; `escala` = pixels do canvas por pixel do documento. Com `tempo` (segundos), aplica as animações (F-225). */
/** F-365 (dono, 30/11/2026): os DESTAQUES do vídeo — produto e nome (cena do produto) ou logo e frase (abertura/fechamento). */
const CAMADAS_DE_DESTAQUE = new Set(['Nome do produto', 'Preço', 'Logo do início', 'Logo da campanha', 'Logo da loja', 'Logo do palco', 'Frase da abertura', 'Frase do fechamento']);
const ehDestaque = (nome: string) => ehCamadaDeProduto(nome) || CAMADAS_DE_DESTAQUE.has(nome);

/** F-360/F-365 (dono): REALCE ao redor dos destaques — um LEVE desfoque (quase imperceptível) + um escurecimento SÓ no fundo
 * em volta, para separar os produtos, a logo e os textos do fundo nítido. O centro fica 100% nítido e os destaques entram
 * POR CIMA depois (nada deles é desfocado). Pintado logo após o "Fundo oficial", então só pega o fundo. */
function realceDoFundo(ctx: CanvasRenderingContext2D, d: Documento, w: number, h: number, escala: number) {
  const alvo = d.camadas.filter((c) => c.visivel !== false && c.w > 0 && c.h > 0 && ehDestaque(c.nome));
  if (!alvo.length) return;
  const x0 = Math.min(...alvo.map((c) => c.x)), y0 = Math.min(...alvo.map((c) => c.y));
  const x1 = Math.max(...alvo.map((c) => c.x + c.w)), y1 = Math.max(...alvo.map((c) => c.y + c.h));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const limpo = (Math.hypot(x1 - x0, y1 - y0) / 2) * 1.08; // raio nítido em volta dos destaques (com uma folga)
  const fora = Math.hypot(w, h) * 0.62;
  if (!(fora > limpo)) return;
  // (1) LEVE DESFOQUE só na borda: copia o fundo já pintado, desfoca e devolve com um buraco nítido no centro.
  const raio = Math.max(2, Math.round(Math.hypot(w, h) * escala * 0.006)); // ~0,6% da diagonal: sutil, quase imperceptível
  const cw = ctx.canvas.width, chh = ctx.canvas.height;
  const borrado = document.createElement('canvas'); borrado.width = cw; borrado.height = chh;
  const bx = borrado.getContext('2d');
  if (bx) {
    bx.filter = `blur(${raio}px)`;
    bx.drawImage(ctx.canvas, 0, 0);
    bx.filter = 'none';
    // abre um buraco nítido no centro (destination-out), no mesmo degradê do escurecimento
    const m = bx.createRadialGradient(cx * escala, cy * escala, limpo * escala, cx * escala, cy * escala, fora * escala);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    bx.globalCompositeOperation = 'destination-out';
    bx.fillStyle = m; bx.fillRect(0, 0, cw, chh);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(borrado, 0, 0); ctx.restore();
  }
  // (2) escurece SÓ o fundo em volta (F-360), bem sutil
  const g = ctx.createRadialGradient(cx, cy, limpo, cx, cy, fora);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)'); // sutil, quase imperceptível
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}

export function desenharDocumento(ctx: CanvasRenderingContext2D, d: Documento, imgs: Imagens, escala = 1, ocultar?: string | null, tempo?: number, rapido = false) {
  LEVE = rapido;
  const total = duracaoDoVideo(d);
  const { w, h } = TAMANHO_DOC[d.formato];
  ctx.save();
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = d.fundo; ctx.fillRect(0, 0, w, h);
  // P-34: efeitos de impacto (só com o tempo: animação e vídeo) — câmera no fundo, chamas e estrelas na frente do fundo,
  // explosão em volta do preço
  // F-353 (ordem do dono): fogo no fundo (chamas, brasas, parede de fogo) e no preço (explosão) não existem mais — nem nos
  // vídeos e projetos salvos antes
  const fx = tempo !== undefined && d.efeitos ? { ...d.efeitos, chamas: false, explosao: false } : null;
  const iFundo = fx ? indiceDoFundo(d) : -1;
  const particulas = () => { if (fx?.chamas) desenharChamas(ctx, tempo!, w, h); if (fx?.estrelas) desenharEstrelas(ctx, tempo!, w, h); };
  if (fx && iFundo < 0) particulas();
  // F-317: a câmera treme quando a logo de campanha bate no centro
  // F-445: `tremor` chacoalha a tela SEM quebrar nada (logo do cliente que cai) e a tela é empurrada para trás na batida
  if (fx?.quebra || fx?.tremor) for (const c of d.camadas) { const ti = instanteDoImpacto(c); const tr = ti != null ? tremorDoImpacto(tempo!, ti, w, h) : null; if (tr) { ctx.translate(tr.dx, tr.dy); if (fx.tremor && !fx.quebra) { const k = 1 + 0.07 * Math.pow(1 - (tempo! - ti!) / 0.55, 2); ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2); } break; } }
  const desenharPeca = (c: Camada, i: number) => {
    if (c.id === ocultar) return;
    if (c.tipo === 'efeito' && FOGO_PROIBIDO.has(c.nome)) return; // F-353: brasas, fogo no chão e explosão do preço
    // F-317: a logo que cai do céu — atrás dela as rachaduras e o fogo; na frente os blocos, a poeira e o clarão
    if (fx && (fx.quebra || fx.fogo) && instanteDoImpacto(c) != null) {
      const ti = instanteDoImpacto(c)!;
      if (fx.quebra) desenharQuebraAtras(ctx, c, tempo!, w, h, !!fx.fogo, !!fx.quebraReal);
      else if (tempo! >= ti) desenharFogoNaLogo(ctx, c, tempo!, Math.min(1, (tempo! - ti) / 0.35));
      desenharCamada(ctx, c, imgs, escala, tempo, total, rapido);
      if (fx.quebra) desenharQuebraFrente(ctx, c, tempo!, w, h, !!fx.quebraReal);
      if (i === iFundo) particulas();
      return;
    }
    if (fx?.camera && i === iFundo) { ctx.save(); aplicarCamera(ctx, tempo!, w, h); desenharCamada(ctx, c, imgs, escala, tempo, total, rapido); ctx.restore(); }
    else if (fx?.explosao && c.nome === 'Preço') {
      desenharExplosaoAtras(ctx, c, tempo!, total, d.corTema ?? '#d40c0c');
      desenharCamada(ctx, c, imgs, escala, tempo, total, rapido);
      desenharExplosaoFrente(ctx, c, tempo!, total);
    } else desenharCamada(ctx, c, imgs, escala, tempo, total, rapido);
    if (fx && i === iFundo) particulas();
    // F-451: o concreto quebra POR TRÁS de tudo (logo, frase, produtos): logo depois do fundo
    if (tempo !== undefined && i === iFundo && d.efeitos?.tela?.length) { desenharLuzesDoFundo(ctx, d.efeitos.tela, tempo); desenharConcretoQuebrando(ctx, d.efeitos.tela, tempo); }
    if (d.vinhetaProduto && c.nome === 'Fundo oficial') realceDoFundo(ctx, d, w, h, escala);
  };
  // F-502: a peça que a pessoa arrastou é desenhada no lugar novo, com todos os efeitos dela juntos
  d.camadas.forEach((c, i) => {
    if (!c.desloca) { desenharPeca(c, i); return; }
    ctx.save(); ctx.translate(c.desloca.x, c.desloca.y); desenharPeca(c, i); ctx.restore();
  });
  ctx.restore();
  // F-446: efeitos de tela padrão (chacoalhar, puxar, embaçar, zonza, clarão, troca de impacto) sobre o quadro pronto
  if (tempo !== undefined && d.efeitos?.tela?.length) aplicarEfeitosDeTela(ctx, d.efeitos.tela, tempo, LEVE);
}

/** PNG em tamanho real (1920×1080 ou 1080×1920). */
export async function documentoParaPng(d: Documento): Promise<{ png: Blob; largura: number; altura: number }> {
  const { w, h } = TAMANHO_DOC[d.formato];
  const imgs = await prepararDocumento(d);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador não consegue desenhar a arte.');
  desenharDocumento(ctx, d, imgs, 1);
  const png = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  if (!png) throw new Error('Não foi possível gerar a imagem da arte (uma foto de outro site bloqueou a exportação).');
  return { png, largura: w, altura: h };
}
