// Capas do dia: os modelos que aparecem dentro das TVs dos posts diários.
// Regra do dono (20/12/2026): só fundos e logos 3D que ELE enviou. Nunca as logos feitas
// pelo sistema ("ofertas padaria", "ofertas farmácia", "ofertas açougue").
// Produtos: só recortes sem fundo do catálogo.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const RECORTES = 'https://pub-560b3bffe687403695c61035c8c8f7a7.r2.dev/catalogo/recortes';
const LOGOS = 'public/studio/logos/promocao';
const PALCO = 'public/studio/palco';

// chave: [nome, recorte, preço de exemplo]
export const PRODUTOS = {
  arroz: ["Arroz Camil 5kg", `${RECORTES}/cfeca14f55fb0c38.png`, '26,90'],
  feijao: ["Feijão Camil 1kg", `${RECORTES}/5360430757cacd79.png`, '7,49'],
  coca: ["Coca-Cola 2L", `${RECORTES}/0cdf10ada779710c.png`, '9,99'],
  oleo: ["Óleo Liza 900ml", `${RECORTES}/459c582b6ab04cc2.png`, '7,99'],
  cafe: ["Café Pilão 500g", `${RECORTES}/58af14e60cb00e9b.png`, '24,90'],
  acucar: ["Açúcar União 1kg", `${RECORTES}/c7de109d972283f3.png`, '4,79'],
  macarrao: ["Espaguete Renata 500g", `${RECORTES}/c7ccfdc672b8edde.png`, '4,49'],
  nescau: ["Nescau 400g", `${RECORTES}/f226a832d772f292.png`, '9,49'],
  leite: ["Leite Italac 1L", `${RECORTES}/53f5281bfd526eac.png`, '5,49'],
  requeijao: ["Requeijão Itambé 200g", `${RECORTES}/f2f12d0223405e80.png`, '7,99'],
  margarina: ["Margarina Qualy 500g", `${RECORTES}/25a947b1e4c6fd8a.png`, '8,99'],
  biscoito: ["Biscoito Maria 400g", `${RECORTES}/82bf2506d58ab820.png`, '5,99'],
  heineken: ["Cerveja Heineken", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcovabra.vteximg.com.br%2Farquivos%2Fids%2F550472%2F61041.jpg&s=1&c=276,3,228,774", '6,49'],
  brahma: ["Cerveja Brahma", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcovabra.vteximg.com.br%2Farquivos%2Fids%2F556430%2F88510.jpg&s=1&c=274,1,231,778", '3,99'],
  vinho: ["Vinho Casillero 750ml", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F415387%2FVinhoChilenoCasilleroDDiabloCarn1.jpg&s=1&c=419,0,361,1200", '49,90'],
  whisky: ["Whisky Black & White", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F388919%2FWhiskyBlackWhite1l1.jpg&s=1&c=414,0,372,1200", '79,90'],
  whisky2: ["Whisky Johnnie Walker Black", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F388764%2FWhiskyJohnnieWalkerBlackLabel1l1.jpg&s=1&c=444,19,331,1134", '159,90'],
  fralda2: ["Fralda Babysec Premium", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F1260003%2F3.png&s=1&c=40,161,911,705", '39,90'],
  vitc: ["Vitamina C Sundown", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F1400225%2F72290---sundown-vitamina-c-pure-500mg-divina-100-tabletes-1.jpg.jpg&s=1&c=302,27,598,1144", '29,90'],
  solar2: ["Protetor Cenoura & Bronze", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F1057330%2Fprotetor-solar-cenoura-bronze-locao-ativos-da-cenoura-e-vitamina-fps30-200ml-principal.png&s=1&c=391,99,419,997", '34,90'],
  dental: ["Creme Dental Colgate Total", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F1237463%2F6ae105c03f323b7ce2eb3f04_1.jpg&s=1&c=194,509,1012,382", '8,99'],
  dental2: ["Creme Dental Sensodyne", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F214989%2F222488.jpg&s=1&c=8,307,992,345", '16,90'],
  shampoo: ["Shampoo Fructis", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F653547%2F429155---shampoo-fructis-reidratacao-72-horas-400ml.jpg&s=1&c=306,22,382,956", '17,90'],
  shampoo2: ["Shampoo Coala", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F763660%2F770639---Shampoo-Coala-Beauty-Natural-Hidratante-300ml-1.jpg&s=1&c=370,23,258,953", '12,90'],
  perfume: ["Perfume Platinum", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fflora.com.br%2Fstorage%2F2019%2F12%2FPlatinum-frasco-caixa.png", '89,90'],
  perfume2: ["Perfume Luna Amore", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fflora.com.br%2Fstorage%2F2020%2F01%2FLuna-Amore-frasco-caixa.png", '99,90'],
  batom: ["Batom Maybelline Matte", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F1125661%2F0041554496918_1.png&s=1&c=299,45,403,910", '44,90'],
  batom2: ["Batom Vizzela", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcdn.shopify.com%2Fs%2Ffiles%2F1%2F0744%2F9201%2F8941%2Ffiles%2FLipstick_Delicada_caixa_1378ff96-1830-4f4e-bac7-fbc68f1bf5c4.jpg&s=1&c=491,358,220,521", '32,90'],
  hidrat: ["Hidratante Flor de Ypê", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fmuffatosupermercados.vteximg.com.br%2Farquivos%2Fids%2F424705%2F7896098908211--1-.jpg&s=1&c=295,5,410,989", '14,90'],
  esmalte: ["Esmalte Risqué", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fpaguemenos.vteximg.com.br%2Farquivos%2Fids%2F786437%2F7891182030915_1.jpg&s=1&c=334,19,332,963", '5,99'],
  pedigree: ["Ração Marrobone", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariaspacheco.vteximg.com.br%2Farquivos%2Fids%2F752161%2F9046499---pedigree-marrobone.jpg&s=1", '89,90'],
  racao2: ["Ração Golden", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fdrogariasp.vteximg.com.br%2Farquivos%2Fids%2F2211619%2FRacao-Premier-Golden-Formula-Mini-Bits-para-Caes-Adultos-Frango-e-Arroz-15kg.png&s=1&c=216,13,569,980", '149,90'],
  whiskas: ["Ração Whiskas 1kg", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fcovabra.vteximg.com.br%2Farquivos%2Fids%2F561333%2F9300.jpg&s=1&c=159,3,461,775", '24,90'],
  whiskas2: ["Whiskas", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fsavegnagoio.vteximg.com.br%2Farquivos%2Fids%2F353491%2FAlimentoGatosCastradosWhiskasPeixe1.jpg&s=1&c=191,0,617,1000", '3,49'],
  picanha2: ["Picanha Masterboi Fatiada", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fwww.masterboi.com.br%2Fmedia%2Fuploads%2F2025%2F04%2Fpicanha-fatiada-.webp&c=102,28,298,456", '69,90'],
  linguica2: ["Linguiça Pif Paf", "https://sobremidia-tabloide-ia.sobremidia.workers.dev/foto?u=https%3A%2F%2Fwww.pifpaf.com.br%2Fwp-content%2Fuploads%2F2024%2F11%2F00-043.841-LINGUICA-TIPO-CALABRESA-500G.png&c=213,28,766,1132", '21,90'],
};

export const SEGMENTOS = [
  { nome: 'donos de mercado', produtos: ['arroz', 'feijao', 'coca', 'oleo', 'cafe', 'acucar', 'macarrao', 'nescau'] },
  { nome: 'donos de farmácia', produtos: ['vitc', 'solar2', 'dental', 'fralda2', 'shampoo', 'dental2', 'hidrat', 'shampoo2'] },
  { nome: 'donos de adega', produtos: ['vinho', 'heineken', 'whisky2', 'brahma', 'whisky', 'coca'] },
  { nome: 'donos de padaria', produtos: ['cafe', 'leite', 'requeijao', 'margarina', 'biscoito', 'nescau'] },
  { nome: 'donos de pet shop', logos: ['preco-baixo-pet'], produtos: ['racao2', 'pedigree', 'whiskas', 'whiskas2'] },
  { nome: 'donos de loja de beleza e perfumaria', produtos: ['perfume', 'batom', 'esmalte', 'perfume2', 'hidrat', 'batom2', 'shampoo'] },
  { nome: 'donos de açougue', logos: ['festival-acougue', 'ofertao-da-carne', 'semana-do-acougue', 'ofertas-do-acougue'], produtos: ['picanha2', 'linguica2', 'heineken', 'coca'] },
  { nome: 'donos de qualquer comércio', produtos: ['coca', 'perfume2', 'racao2', 'vitc', 'picanha2', 'vinho', 'fralda2', 'esmalte'] },
];

// tipo = o que aparece nas TVs. 9 assuntos x 8 segmentos: o par só se repete depois de 72 dias.
export const ASSUNTOS = [
  { tipo: 'palco', texto: 'criar o vídeo de ofertas da TV em poucos toques, passo a passo' },
  { tipo: 'cartaz', texto: 'criar cartazes de oferta do seu segmento, prontos para imprimir ou mostrar na TV' },
  { tipo: 'palco', texto: 'palco de ofertas: o produto entra no palco com a logo, o nome e o preço, para qualquer segmento' },
  { tipo: 'encarte', texto: 'montar o encarte de ofertas com vários produtos e preços, sem precisar de designer' },
  { tipo: 'palco', texto: 'a foto do produto entra sozinha, já sem fundo, é só escrever o nome' },
  { tipo: 'palco', texto: 'o vídeo já sai com locutor e música' },
  { tipo: 'encarte', texto: 'trocar as ofertas da loja pelo celular e atualizar todas as TVs' },
  { tipo: 'palco', texto: 'a TV da loja vendendo sozinha o dia inteiro' },
  { tipo: 'cartaz', texto: 'o mesmo produto vira cartaz, encarte e vídeo, tudo no mesmo sistema' },
];

// Fundos do dono. topo = altura do tampo do palco (fração da tela); claro = cor do balão de preço.
const FUNDOS = [
  { id: 'alerta-de-oferta', topo: 0.735, balao: 'amarelo' },
  { id: 'palco-neon-vermelho', topo: 0.77, balao: 'amarelo' },
  { id: 'ofertas-fogo-vermelho', topo: 0.73, balao: 'amarelo' },
];
const FUNDOS_NATAL = [
  { id: 'natal-luzes-azul', topo: 0.73, balao: 'vermelho' },
  { id: 'natal-verde-dourado', topo: 0.75, balao: 'vermelho' },
];
const FUNDOS_BLACK = [{ id: 'black-friday-fita', topo: 0.74, balao: 'amarelo' }];

const LOGOS_GERAIS = ['mega-oferta-azul', 'show-de-ofertas', 'melhor-preco-da-cidade', 'mega-oferta-vermelha', 'saldao-de-ofertas', 'super-ofertas', 'ofertas-da-semana-verde', 'mega-oferta-verde',
  'sempre-o-menor-preco', 'show-de-ofertas-luzes', 'oferta-do-dia', 'operacao-detona-preco', 'mega-oferta-roxa', 'preco-baixo-e-aqui', 'semana-das-ofertas', 'venha-economizar-de-verdade', 'ofertas-do-dia-carrinho', 'dia-de-economizar-muito'];
const LOGOS_NATAL = ['natal-de-ofertas-coroa', 'mega-natal-de-ofertas-vermelho', 'dezembro-arrasador', 'ofertas-de-natal-dourado', 'natal-de-ofertas-gorro', 'mega-natal-de-ofertas-verde', 'saldao-de-natal', 'ofertas-natalinas', 'natal-de-ofertas-guirlanda', 'presentes-de-natal'];
const LOGOS_ANO_NOVO = ['saldao-de-ano-novo', 'ofertas-de-ano-novo-letreiro-vermelho', 'liquida-ano-novo-dourado', 'ofertas-de-fim-de-ano', 'ano-novo-de-ofertas', 'ofertas-fim-de-ano-baloes'];
const LOGOS_BLACK = ['mes-da-black-friday', 'black-friday-azul', 'black-friday-raios', 'black-friday-megafone', 'semana-black-friday-prata', 'black-friday-redonda'];

const intercalar = (a, b) => { const r = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) r.push(a[i]); if (b[i]) r.push(b[i]); } return r; };
const girar = (l, n) => l.map((_, i) => l[(i + n) % l.length]);

function epoca() {
  const d = new Date(Date.now() - 3 * 36e5); const md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  if (md >= 1125 && md <= 1225) return { logos: LOGOS_NATAL, fundos: FUNDOS_NATAL };
  if (md >= 1226 || md <= 105) return { logos: LOGOS_ANO_NOVO, fundos: [] };
  if (md >= 1101 && md < 1125) return { logos: LOGOS_BLACK, fundos: FUNDOS_BLACK };
  return { logos: [], fundos: [] };
}

const b64 = (f) => `data:image/${f.endsWith('.webp') ? 'webp' : f.endsWith('.ttf') ? 'ttf' : 'png'};base64,${fs.readFileSync(f).toString('base64')}`;
async function baixar(u) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(30000) });
      if (r.ok) return `data:${r.headers.get('content-type') || 'image/png'};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
    } catch { /* tenta de novo */ }
    await new Promise((k) => setTimeout(k, 1500));
  }
  return null;
}

const ESTILO = `*{box-sizing:border-box;margin:0}html,body{background:transparent}body{width:1080px;height:1920px;position:relative;overflow:hidden;font-family:'Capa','Segoe UI',Arial,sans-serif;font-weight:900}
.c{position:absolute;inset:0}.x{position:absolute;display:flex;align-items:center;justify-content:center}
.nome{background:#fff;color:#14181f;border-radius:22px;padding:14px 34px;text-align:center;line-height:1.08;box-shadow:0 10px 26px #0007}
.balao{border-radius:46px;display:flex;align-items:center;gap:26px;padding:16px 44px;line-height:.9;box-shadow:0 16px 34px #0008}
.amarelo{background:linear-gradient(#ffe84a,#ffc400);color:#c4000f;border:7px solid #fff}.vermelho{background:linear-gradient(#f3202c,#b3000c);color:#fff;border:7px solid #ffd21f}
.por{font-size:34px;line-height:1.05;text-align:left}.v{font-size:150px;letter-spacing:-4px;white-space:nowrap}.v sup{font-size:.5em;vertical-align:top;position:relative;top:.08em;letter-spacing:0}`;
const preco = (p) => { const [r, c] = p.split(','); return `${r}<sup>,${c}</sup>`; };
const balao = (p, cor, extra = '') => `<div class="balao ${cor}" style="${extra}"><div class="por">POR<br>APENAS<br>R$</div><div class="v">${preco(p)}</div></div>`;

// Cada camada é um PNG transparente do tamanho da tela; pulso = centro do movimento.
function camadas(tipo, f, logo, itens) {
  const topo = Math.round(f.topo * 1920);
  const logoY = tipo === 'palco' ? 340 : 285; const logoH = tipo === 'palco' ? 580 : 500;
  const camLogo = { html: `<div class="x" style="left:70px;width:940px;top:${logoY - logoH / 2}px;height:${logoH}px"><img src="${logo}" style="max-width:100%;max-height:100%;filter:drop-shadow(0 12px 22px #0009)"></div>`, cx: 540, cy: logoY, mov: 'logo' };
  if (tipo === 'palco') {
    const [nome, img, p] = itens[0];
    return [
      { html: `<div class="x" style="left:250px;top:${topo - 34}px;width:580px;height:68px;background:radial-gradient(closest-side,#000b,#0000)"></div>`, mov: 'fixo' },
      { html: `<div class="x" style="left:160px;top:640px;width:760px;height:${topo - 640}px;align-items:flex-end"><img src="${img}" style="width:100%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 8px 12px #0007)"></div>`, mov: 'flutua' },
      camLogo,
      { html: `<div class="x" style="left:60px;width:960px;top:1500px"><div class="nome" data-cabe="900" style="font-size:60px;white-space:nowrap">${nome}</div></div>`, mov: 'fixo' },
      { html: `<div class="x" style="left:60px;width:960px;top:1620px">${balao(p, f.balao)}</div>`, cx: 540, cy: 1725, mov: 'preco' },
    ];
  }
  if (tipo === 'cartaz') {
    const [nome, img, p] = itens[0];
    return [
      { html: `<div class="x" style="left:60px;top:560px;width:960px;height:1270px;background:#fff;border-radius:44px;box-shadow:0 24px 60px #000a"></div>
<div class="x" style="left:60px;width:960px;top:1130px"><div data-cabe="880" style="font-size:78px;color:#14181f;white-space:nowrap">${nome}</div></div>
<div class="x" style="left:100px;width:880px;top:1250px;height:8px;background:#d90016"></div>`, mov: 'fixo' },
      { html: `<div class="x" style="left:140px;top:610px;width:800px;height:500px"><img src="${img}" style="width:100%;height:100%;object-fit:contain"></div>`, mov: 'flutua' },
      camLogo,
      { html: `<div class="x" style="left:60px;width:960px;top:1290px;color:#d90016;gap:24px;height:500px"><div style="font-size:64px;line-height:1.05">POR<br>R$</div><div class="v" data-cabe="730" style="font-size:380px;letter-spacing:-14px;line-height:1">${preco(p)}</div></div>`, cx: 540, cy: 1540, mov: 'preco' },
    ];
  }
  const cel = itens.slice(0, 6).map(([nome, img, p], i) => {
    const l = 60 + (i % 2) * 490; const t = 560 + Math.floor(i / 2) * 440;
    return { caixa: `<div class="x" style="left:${l}px;top:${t}px;width:470px;height:420px;background:#fff;border-radius:34px;box-shadow:0 14px 30px #0008"></div>
<div class="x" style="left:${l}px;width:470px;top:${t + 14}px"><div data-cabe="430" style="font-size:38px;color:#14181f;white-space:nowrap">${nome}</div></div>`,
    foto: `<div class="x" style="left:${l + 20}px;top:${t + 72}px;width:430px;height:220px"><img src="${img}" style="width:100%;height:100%;object-fit:contain"></div>`,
    preco: `<div class="x" style="left:${l}px;width:470px;top:${t + 300}px"><div style="background:#d90016;color:#ffe84a;border-radius:24px;padding:8px 26px 10px;font-size:84px;line-height:1;white-space:nowrap;letter-spacing:-2px"><span style="font-size:34px;letter-spacing:0">R$ </span>${preco(p).replace('<sup>', '<sup style="font-size:.5em;vertical-align:top;position:relative;top:.06em">')}</div></div>` };
  });
  return [
    { html: cel.map((c) => c.caixa).join(''), mov: 'fixo' }, { html: cel.map((c) => c.foto).join(''), mov: 'flutua' },
    camLogo, { html: cel.map((c) => c.preco).join(''), mov: 'fixo' },
  ];
}

/** Cria as capas do dia em PASTA (capa-N.jpg e capa-N.mp4, 720x1280, 6 s em laço). Devolve os caminhos sem extensão. */
export async function criarCapas(seg, { DIA = 0, PASTA, rodar, tipo = 'palco', quantas = 8 }) {
  const lista = JSON.parse(fs.readFileSync(`${LOGOS}/lista.json`, 'utf8')); const itens = Array.isArray(lista) ? lista : (lista.itens || lista.logos);
  const arquivo = new Map(itens.map((l) => [l.id, l.arquivo]));
  const ep = epoca();
  const doSegmento = [...(seg.logos || []), ...girar(LOGOS_GERAIS, DIA * 5)];
  const logos = (ep.logos.length ? intercalar(girar(ep.logos, DIA * 3), doSegmento) : doSegmento).filter((id) => arquivo.has(id));
  const fundos = ep.fundos.length ? intercalar(girar(FUNDOS, DIA), girar(ep.fundos, DIA)) : girar(FUNDOS, DIA);

  const fotos = new Map();
  await Promise.all(seg.produtos.map(async (k) => { const d = await baixar(PRODUTOS[k][1]); if (d) fotos.set(k, d); }));
  const chaves = seg.produtos.filter((k) => fotos.has(k));
  if (!chaves.length) throw new Error('Nenhum recorte de produto abriu.');

  const nav = await chromium.launch(); const saidas = []; const gravando = new Set();
  try {
    const pg = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
    // Tira a sobra transparente em volta do recorte, para o produto pisar no palco.
    for (const k of chaves) {
      fotos.set(k, await pg.evaluate(async (src) => {
        const im = new Image(); im.src = src; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, e = 0, g = 0;
        for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (d[(j * c.width + i) * 4 + 3] > 40) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > g) g = j; }
        if (e <= a || g <= b) return src;
        const o = document.createElement('canvas'); o.width = e - a + 1; o.height = g - b + 1; o.getContext('2d').drawImage(c, -a, -b); return o.toDataURL('image/png');
      }, fotos.get(k)));
    }
    const fonte = 'public/studio/fontes/Fredoka.ttf'; const face = fs.existsSync(fonte) ? `@font-face{font-family:Capa;font-weight:300 900;src:url(${b64(fonte)})}` : '';
    for (let n = 0; n < quantas; n++) {
      const f = fundos[n % fundos.length]; const logo = b64(`${LOGOS}/${arquivo.get(logos[n % logos.length])}`);
      const t = tipo !== 'palco' && n % 3 !== 2 ? tipo : 'palco'; // duas do assunto, uma de palco
      const it = girar(chaves, n + DIA).map((k) => [PRODUTOS[k][0], fotos.get(k), PRODUTOS[k][2]]);
      const cams = camadas(t, f, logo, t === 'encarte' ? Array.from({ length: Math.min(6, it.length >= 6 ? 6 : 4) }, (_, i) => it[i % it.length]) : it);
      const base = path.join(PASTA, `capa-${n + 1}`); const pngs = [];
      for (const [i, c] of cams.entries()) {
        await pg.setContent(`<style>${face}${ESTILO}</style><div class="c">${c.html}</div>`, { waitUntil: 'load' });
        await pg.evaluate(async () => {
          await document.fonts.ready;
          for (const e of document.querySelectorAll('[data-cabe]')) { const max = Number(e.dataset.cabe); let t = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > max && t > 18) { t -= 2; e.style.fontSize = `${t}px`; } }
        });
        pngs.push(`${base}-${i}.png`); await pg.screenshot({ path: pngs[i], omitBackground: true });
      }
      // 6 s com movimentos de 2 s e 3 s: o fim encosta no começo, sem salto.
      const filtros = ['[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[b0]'];
      cams.forEach((c, i) => {
        let fonteDe = `${i + 1}:v`; let pos = '0:0';
        if (c.mov === 'logo' || c.mov === 'preco') {
          const [amp, per] = c.mov === 'logo' ? [0.022, 3] : [0.035, 2];
          const k = `(1+${amp}*sin(2*PI*t/${per}))`; filtros.push(`[${i + 1}:v]scale=w='1080*${k}':h='1920*${k}':eval=frame[s${i}]`); fonteDe = `s${i}`;
          pos = `x='${c.cx}*(1-w/1080)':y='${c.cy}*(1-h/1920)'`;
        } else if (c.mov === 'flutua') pos = `x=0:y='-9+9*cos(2*PI*t/3)'`;
        filtros.push(`[b${i}][${fonteDe}]overlay=${pos}[b${i + 1}]`);
      });
      filtros.push(`[b${cams.length}]scale=720:1280,format=yuv420p[v]`);
      const ent = [`${PALCO}/${f.id}-v-st.webp`, ...pngs].flatMap((a) => ['-loop', '1', '-framerate', '30', '-t', '6', '-i', a]);
      const gravar = async () => {
      await rodar('ffmpeg', ['-y', '-v', 'error', ...ent, '-filter_complex', filtros.join(';'), '-map', '[v]', '-t', '6', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', `${base}.mp4`]);
      await rodar('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.mp4`, '-frames:v', '1', '-q:v', '2', `${base}.jpg`]);
      pngs.forEach((p) => fs.rmSync(p, { force: true }));
      };
      saidas.push(path.resolve(base).replace(/\\/g, '/'));
      const g = gravar().finally(() => gravando.delete(g)); gravando.add(g);
      if (gravando.size >= 2) await Promise.race(gravando); // duas gravações por vez
    }
    await Promise.all(gravando);
  } finally { await nav.close(); }
  return saidas;
}
