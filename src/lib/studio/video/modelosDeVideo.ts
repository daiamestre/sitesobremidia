// F-427/F-438: MODELOS DE VÍDEO PARA REDES E ANÚNCIOS, por SEGMENTO (o cliente escolhe o segmento, depois o modelo).
// Estilo e ritmo das referências do dono (corte com clarão, logo chegando de longe, faixas correndo, palco redondo, balão de
// preço e final que repete a abertura). SÓ entram: logos 3D e fundos que o DONO mandou e recortes sem fundo do catálogo.
// Nunca foto de banco, logo feita pelo sistema, fundo de fogo ou marca de concorrente. Tudo é editável no editor.
import { texto, imagem, forma, type Camada } from '../documento';
import type { Animacao } from '../animacao';
import { trilhaDoSegmento, type SomNoVideo } from '../impacto';
import { fraseDeLetras, seloDoPreco, type SegmentoDoStudio } from '../palco';
import { idNovo, inicios, novoClipe, projetoVazio, type Clipe, type ProjetoDeVideo, type Sobreposicao, type TipoDeTransicao } from './linha';

export type IdDoModelo = 'carrossel-impacto' | 'cortes-rapidos' | 'vitrine';
export interface ModeloDeVideo { id: IdDoModelo; nome: string; descricao: string; formato: '9:16' }

export const MODELOS_DE_VIDEO: ModeloDeVideo[] = [
  { id: 'carrossel-impacto', nome: 'Carrossel Impacto', descricao: 'Abertura com a logo chegando de longe, uma oferta por cena no palco, balão de preço, faixas correndo e chamada no fim.', formato: '9:16' },
  { id: 'cortes-rapidos', nome: 'Cortes rápidos', descricao: 'Cortes de 2 segundos, frases grandes e muita energia. Bom para reels e anúncios.', formato: '9:16' },
  { id: 'vitrine', nome: 'Vitrine', descricao: 'Mais calmo: a frase da loja, as vantagens uma a uma e a sua marca. Bom para apresentar o negócio.', formato: '9:16' },
];

interface Arte { src: string; w: number; h: number }
interface ProdutoDeExemplo extends Arte { nome: string; preco: number; unidade: string }
export interface SegmentoDeVideo {
  id: string; nome: string; fundo: 'alerta' | 'neon' | 'saude'; trilha?: SegmentoDoStudio;
  logos: Arte[]; produtos: ProdutoDeExemplo[];
  frase: string; vantagens: string[]; chamada: string; aviso?: string;
}
const l = (arquivo: string, w: number, h: number): Arte => ({ src: `/studio/logos/promocao/${arquivo}`, w, h });
const r = (arquivo: string, w: number, h: number, nome: string, preco: number, unidade = 'UN'): ProdutoDeExemplo => ({ src: `/studio/recortes/${arquivo}.webp`, w, h, nome, preco, unidade });

/** `piso`: onde o produto apoia no palco · `tema`: cor do contorno das letras · `faixa`: cor das faixas que correm */
const FUNDOS = {
  alerta: { src: '/studio/palco/alerta-de-oferta-v-st.webp', piso: 1432, tema: '#c40f24', faixa: '#fde615', letraFaixa: '#111111' },
  neon: { src: '/studio/palco/palco-neon-vermelho-v-st.webp', piso: 1508, tema: '#c40f24', faixa: '#e3262e', letraFaixa: '#ffffff' },
  saude: { src: '/studio/palco/saude-em-oferta-v-st.webp', piso: 1452, tema: '#0a6b36', faixa: '#fde615', letraFaixa: '#0a4d28' },
} as const;

export const SEGMENTOS_DE_VIDEO: SegmentoDeVideo[] = [
  {
    id: 'mercado', nome: 'Mercado e supermercado', fundo: 'alerta', trilha: 'mercado',
    logos: [l('super-ofertas-4d2f5eae.png', 1270, 1239), l('sempre-o-menor-preco-5bacc346.png', 1266, 1242)],
    produtos: [
      r('arroz', 388, 600, 'Arroz 5 kg', 24.90),
      r('cafe', 363, 600, 'Café 500 g', 14.90),
      r('oleo', 160, 600, 'Óleo de soja', 6.90),
      r('leite', 361, 600, 'Leite 1 L', 4.90),
    ],
    frase: 'OFERTAS\nIMPERDÍVEIS', vantagens: ['PREÇO BAIXO', 'TODO DIA', 'CESTA CHEIA'], chamada: 'ENCHA O CARRINHO\nGASTANDO MENOS',
  },
  {
    id: 'acougue', nome: 'Açougue', fundo: 'alerta', trilha: 'acougue',
    logos: [l('ofertao-da-carne-7f1c0a06.png', 1536, 1024), l('festival-acougue-40230890.png', 1536, 1024)],
    produtos: [
      r('picanha', 298, 456, 'Picanha', 59.90, 'KG'),
      r('costela', 458, 474, 'Costela', 29.90, 'KG'),
      r('alcatra', 353, 600, 'Alcatra', 44.90, 'KG'),
      r('linguica', 406, 600, 'Linguiça', 19.90, 'KG'),
    ],
    frase: 'CARNE FRESCA\nTODO DIA', vantagens: ['CARNE FRESCA', 'CORTE NA HORA', 'PREÇO BAIXO'], chamada: 'O CHURRASCO\nCOMEÇA AQUI',
  },
  {
    id: 'hortifruti', nome: 'Quitanda e hortifrúti', fundo: 'alerta', trilha: 'hortifruti',
    logos: [l('feirinha-do-hortifruti-verde-amarelo-00827ea7.png', 1774, 887)],
    produtos: [
      r('suco-laranja', 184, 600, 'Suco de laranja', 9.90),
      r('suco-laranja-2', 188, 600, 'Suco natural', 8.90),
      r('suco-laranja-3', 202, 600, 'Suco integral', 12.90),
    ],
    frase: 'TUDO FRESQUINHO\nPRA VOCÊ', vantagens: ['FRESQUINHO', 'DIRETO DA ROÇA', 'PREÇO DE FEIRA'], chamada: 'A FEIRA COMPLETA\nESTÁ AQUI',
  },
  {
    id: 'farmacia', nome: 'Farmácia e drogaria', fundo: 'saude', trilha: 'farmacia',
    logos: [l('melhor-preco-da-cidade-53e5ded2.png', 1536, 1024), l('mega-oferta-verde-02cdfc26.png', 1230, 1278)],
    produtos: [
      r('hidrat', 228, 600, 'Hidratante', 19.90),
      r('shampoo', 219, 600, 'Shampoo', 16.90),
      r('dental', 600, 205, 'Creme dental', 5.90),
      r('fralda', 600, 456, 'Fralda', 39.90),
    ],
    frase: 'CUIDE DE VOCÊ\nPAGANDO MENOS', vantagens: ['HIGIENE', 'BELEZA', 'BEM-ESTAR'], chamada: 'SAÚDE E ECONOMIA\nNO MESMO LUGAR', aviso: 'Imagens ilustrativas · Ofertas válidas enquanto durarem os estoques.',
  },
  {
    id: 'padaria', nome: 'Padaria e confeitaria', fundo: 'alerta', trilha: 'padaria',
    logos: [l('oferta-do-dia-c4332d5c.png', 1536, 1024), l('show-de-ofertas-4af6fa6b.png', 1462, 1076)],
    produtos: [
      r('pao', 184, 600, 'Pão de hambúrguer', 8.90),
      r('bolo', 259, 600, 'Bolo com chocolate', 18.90),
      r('bolo-chocolate', 506, 600, 'Bolo de laranja', 24.90),
      r('panetone', 597, 600, 'Panetone', 19.90),
    ],
    frase: 'QUENTINHO\nTODA HORA', vantagens: ['FEITO NA HORA', 'TODO DIA', 'QUENTINHO'], chamada: 'O CAFÉ DA MANHÃ\nCOMEÇA AQUI',
  },
  {
    id: 'lanches', nome: 'Lanches, pizza e sorvete', fundo: 'neon', trilha: 'padaria',
    logos: [l('oferta-do-dia-c4332d5c.png', 1536, 1024), l('show-de-ofertas-4af6fa6b.png', 1462, 1076)],
    produtos: [
      r('hamburguer', 542, 297, 'Hambúrguer', 19.90),
      r('pizza', 481, 543, 'Pizza', 39.90),
      r('sorvete-pote', 600, 411, 'Sorvete', 24.90),
      r('sorvete-cone', 239, 600, 'Casquinha', 6.90),
    ],
    frase: 'BATEU A FOME?\nPEÇA AGORA', vantagens: ['FEITO NA HORA', 'BEM RECHEADO', 'ENTREGA RÁPIDA'], chamada: 'PEÇA JÁ\nO SEU',
  },
  {
    id: 'adega', nome: 'Adega e bebidas', fundo: 'neon', trilha: 'adega',
    logos: [l('mega-oferta-roxa-09956610.png', 1273, 1236), l('show-de-ofertas-4af6fa6b.png', 1462, 1076)],
    produtos: [
      r('heineken', 152, 600, 'Cerveja long neck', 7.90),
      r('brahma', 153, 600, 'Cerveja', 5.90),
      r('whisky', 160, 600, 'Whisky', 99.90),
      r('vinho', 155, 600, 'Vinho tinto', 34.90),
    ],
    frase: 'SUA BEBIDA\nGELADA AQUI', vantagens: ['SEMPRE GELADA', 'GRANDES MARCAS', 'PREÇO BAIXO'], chamada: 'O FIM DE SEMANA\nCOMEÇA AQUI', aviso: 'Beba com moderação. Venda proibida para menores de 18 anos.',
  },
  {
    id: 'suplementos', nome: 'Suplementos e academia', fundo: 'neon', trilha: 'suplementos',
    logos: [l('mega-oferta-vermelha-0fd2baf7.png', 1284, 1225), l('operacao-detona-preco-315e4507.png', 1207, 1303)],
    produtos: [
      r('whey', 348, 600, 'Whey protein', 99.90),
      r('creatina', 497, 600, 'Creatina', 59.90),
      r('whey-2', 381, 600, 'Whey concentrado', 89.90),
      r('barrinha', 526, 600, 'Barra de proteína', 8.90),
    ],
    frase: 'MAIS FORÇA\nPRO SEU TREINO', vantagens: ['MAIS ENERGIA', 'MAIS FOCO', 'PREÇO BAIXO'], chamada: 'SEU TREINO\nMERECE MAIS',
  },
  {
    id: 'pet', nome: 'Pet shop', fundo: 'alerta', trilha: 'pet',
    logos: [l('preco-baixo-pet-f875896e.png', 1536, 1024)],
    produtos: [
      r('racao', 334, 600, 'Ração', 89.90),
      r('pedigree', 474, 600, 'Ração para cães', 69.90),
      r('whiskas', 344, 600, 'Ração para gatos', 59.90),
    ],
    frase: 'SEU PET\nMERECE O MELHOR', vantagens: ['RAÇÃO', 'CUIDADO', 'CARINHO'], chamada: 'TUDO PRO SEU PET\nEM UM SÓ LUGAR',
  },
  {
    id: 'beleza', nome: 'Beleza e perfumaria', fundo: 'neon', trilha: 'beleza',
    logos: [l('semana-das-ofertas-fc0948f5.png', 1536, 1024), l('mega-oferta-roxa-09956610.png', 1273, 1236)],
    produtos: [
      r('perfume', 484, 458, 'Perfume', 99.90),
      r('batom', 247, 600, 'Batom', 19.90),
      r('esmalte', 184, 600, 'Esmalte', 5.90),
      r('shampoo', 219, 600, 'Shampoo', 16.90),
    ],
    frase: 'FIQUE AINDA\nMAIS LINDA', vantagens: ['PERFUMES', 'MAQUIAGEM', 'CABELOS'], chamada: 'A SUA BELEZA\nCOMEÇA AQUI',
  },
  {
    id: 'moda', nome: 'Moda, calçados e ótica', fundo: 'neon', trilha: 'moda',
    logos: [l('saldao-de-ofertas-068df05f.png', 1269, 1240), l('mega-oferta-vermelha-0fd2baf7.png', 1284, 1225)],
    produtos: [],
    frase: 'RENOVE O SEU\nVISUAL', vantagens: ['NOVA COLEÇÃO', 'TODOS OS TAMANHOS', 'PARCELE SUA COMPRA'], chamada: 'VENHA PROVAR\nHOJE MESMO',
  },
  {
    id: 'eletronicos', nome: 'Eletrônicos e celulares', fundo: 'neon', trilha: 'eletronicos',
    logos: [l('mega-oferta-azul-18e44190.png', 1271, 1237), l('operacao-detona-preco-315e4507.png', 1207, 1303)],
    produtos: [],
    frase: 'TECNOLOGIA\nCOM PREÇO BAIXO', vantagens: ['CELULARES', 'ACESSÓRIOS', 'ASSISTÊNCIA'], chamada: 'TROQUE O SEU\nAPARELHO HOJE',
  },
  {
    id: 'servicos', nome: 'Serviços e qualquer outro negócio', fundo: 'neon', trilha: undefined,
    logos: [l('melhor-preco-da-cidade-53e5ded2.png', 1536, 1024), l('inauguracao-nova-loja-aa776352.png', 1225, 1284)],
    produtos: [],
    frase: 'O QUE VOCÊ PRECISA\nESTÁ AQUI', vantagens: ['ATENDIMENTO RÁPIDO', 'QUALIDADE', 'PREÇO JUSTO'], chamada: 'FALE COM A GENTE\nHOJE MESMO',
  },
  {
    id: 'sobre-midia', nome: 'Sobre Mídia: cartazes, encartes e TV', fundo: 'neon', trilha: 'eletronicos',
    logos: [l('super-ofertas-4d2f5eae.png', 1270, 1239), l('feirinha-do-hortifruti-verde-amarelo-00827ea7.png', 1774, 887), l('ofertao-da-carne-7f1c0a06.png', 1536, 1024), l('preco-baixo-pet-f875896e.png', 1536, 1024)],
    produtos: [],
    frase: 'CRIE O CARTAZ\nDA SUA LOJA', vantagens: ['CARTAZES', 'ENCARTES', 'VÍDEOS E TV'], chamada: 'PALCO DE OFERTAS\nPRONTO EM MINUTOS',
  },
];

/** os modelos que servem para o segmento (sem recorte no catálogo, o Carrossel usa as logos e o cliente põe a foto dele) */
export const modelosDoSegmento = (seg: string): ModeloDeVideo[] => (SEGMENTOS_DE_VIDEO.some((s) => s.id === seg) ? MODELOS_DE_VIDEO : []);

const W = 1080, H = 1920;
const AMARELO = '#ffd21f';
const SOMBRA = { cor: 'rgba(0,0,0,.6)', desfoque: 26, dx: 0, dy: 12 };
const CLARAO = 0.4;

type Cena = { nome: string; d: number; t: TipoDeTransicao; zoom?: number; camadas: (de: number, ate: number) => Sobreposicao[]; sons: { som: SomNoVideo['som']; em: number }[] };

const sob = (c: Camada, de: number, ate: number, animacao: Animacao): Sobreposicao => ({ ...c, de, ate, animacao } as Sobreposicao);
const some: Animacao['saida'] = { tipo: 'sumir', duracao: 0.15 };

/** a imagem inteira dentro da caixa, centrada em `cx`; `base` = onde ela apoia (ou `meio` = centro na altura) */
function encaixar(nome: string, a: Arte, cx: number, o: { base?: number; meio?: number; maxW: number; maxH: number }): Camada {
  const k = Math.min(o.maxW / a.w, o.maxH / a.h), w = Math.round(a.w * k), h = Math.round(a.h * k);
  return imagem(nome, a.src, Math.round(cx - w / 2), Math.round(o.base != null ? o.base - h : (o.meio ?? H / 2) - h / 2), w, h, { ajuste: 'conter', sombra: SOMBRA });
}

/** a frase com as letras 3D aprovadas pelo dono (mesma função do Palco de Ofertas) */
const letras = (nome: string, t: string, s: SegmentoDeVideo, y: number, h: number, arredondada = false): Camada =>
  fraseDeLetras(nome, t, { x: 70, y, w: W - 140, h }, { w: W, h: H }, FUNDOS[s.fundo].tema, { modeloDeTexto: arredondada ? 'letras-arredondadas' : 'oferta-amarela', corTexto1: null, bordaTexto1: null, corTexto2: null, bordaTexto2: null, fonteDoTexto: null });

const pilula = (t: string, y: number, tamanho = 60, cor = AMARELO, corTexto = '#111111') =>
  texto('Vantagem', t, 130, y, W - 260, { fonte: 'anton', tamanho, maiusculas: true, alinhamento: 'center', cor: corTexto, fundo: { cor, raio: 40, margem: 26, cheio: true }, sombra: SOMBRA });

/** as faixas que correm nos cantos, como no palco vermelho do dono */
function faixas(s: SegmentoDeVideo, de: number, ate: number): Sobreposicao[] {
  const f = FUNDOS[s.fundo];
  const linhas = [{ de: [-60, 80], ate: [560, -56], esp: 84 }, { de: [-60, 1645], ate: [340, 1940], esp: 92 }, { de: [680, 1961], ate: [1140, 1655], esp: 92 }];
  return linhas.map((n, i) => {
    const comp = Math.hypot(n.ate[0] - n.de[0], n.ate[1] - n.de[1]);
    const cx = (n.de[0] + n.ate[0]) / 2, cy = (n.de[1] + n.ate[1]) / 2;
    const rot = (Math.atan2(n.ate[1] - n.de[1], n.ate[0] - n.de[0]) * 180) / Math.PI;
    const c = { ...texto(`Faixa ${i + 1}`, s.vantagens.join(' • '), cx - comp / 2, cy - n.esp / 2, comp, { fonte: 'poppins', peso: 800, tamanho: Math.round(n.esp * 0.56), cor: f.letraFaixa, maiusculas: true, alinhamento: 'left' }), h: n.esp, rot, letreiro: { velocidade: 110, fundo: f.faixa, sentido: 'direita' as const } } as Camada;
    return { ...c, de, ate } as Sobreposicao;
  });
}

const rodape = (s: SegmentoDeVideo, de: number, ate: number): Sobreposicao[] => (s.aviso
  ? [sob(texto('Aviso', s.aviso, 230, 1800, W - 460, { fonte: 'poppins', peso: 600, tamanho: 26, cor: '#ffffff', alinhamento: 'center', contorno: { cor: 'rgba(0,0,0,.55)', largura: 4 } }), de, ate, { tipo: 'surgir', atraso: 0, duracao: 0.3 })]
  : []);

/** abertura: a logo de ofertas chega gigante e a frase estoura embaixo */
const abertura = (s: SegmentoDeVideo, d = 3): Cena => ({
  nome: 'Abertura', d, t: 'flash', zoom: 1.1,
  camadas: (de, ate) => [
    sob(encaixar('Logo de ofertas', s.logos[0], W / 2, { meio: 620, maxW: 900, maxH: 760 }), de, ate, { tipo: 'chegar-gigante', atraso: 0.05, duracao: 0.6, depois: 'pulsar', saida: some }),
    sob(letras('Frase', s.frase, s, 1060, 320), de + 0.6, ate, { tipo: 'martelo', atraso: 0, duracao: 0.5, depois: 'respirar', saida: some }),
  ],
  sons: [{ som: 'sirene', em: 0 }, { som: 'impacto', em: 0.55 }, { som: 'concreto', em: 1.05 }],
});

/** uma oferta no palco: logo em cima, nome em letras 3D, produto apoiado no palco e o balão de preço */
const oferta = (s: SegmentoDeVideo, p: ProdutoDeExemplo, i: number, d: number, t: TipoDeTransicao): Cena => ({
  nome: p.nome, d, t,
  camadas: (de, ate) => {
    const piso = FUNDOS[s.fundo].piso, preco = seloDoPreco({ preco: p.preco, precoDe: null, unidade: p.unidade }, 620, piso - 330, 390);
    return [
      sob(encaixar('Logo de ofertas', s.logos[i % s.logos.length], W / 2, { meio: 300, maxW: 620, maxH: 330 }), de, ate, { tipo: 'surgir', atraso: 0, duracao: 0.3, depois: 'flutuar', saida: some }),
      sob(letras('Nome do produto', p.nome, s, 500, 170), de + 0.2, ate, { tipo: i % 2 ? 'mola-direita' : 'mola-esquerda', atraso: 0, duracao: 0.5, saida: some }),
      // caixa larga com o pé no piso: o tamanho padrão do produto (F-362) decide a escala, e a foto que o cliente trocar também apoia
      sob(imagem('Produto', p.src, 40, 700, 800, piso - 700, { ajuste: 'conter', focoY: 100, sombra: SOMBRA }), de, ate, { tipo: 'cair-do-ceu', atraso: 0.1, duracao: 0.55, saida: some }),
      ...(preco ? [sob(preco, de + 0.7, ate, { tipo: 'estourar', atraso: 0, duracao: 0.4, depois: 'pulsar', saida: some })] : []),
    ];
  },
  sons: [{ som: 'whoosh', em: 0 }, { som: 'impacto', em: 0.55 }, { som: 'caixa', em: 0.9 }],
});

/** cena de frase (segmentos sem recorte no catálogo e cortes rápidos) */
const recado = (s: SegmentoDeVideo, t: string, i: number, d: number, tr: TipoDeTransicao): Cena => ({
  nome: t.replace('\n', ' '), d, t: tr,
  camadas: (de, ate) => [
    sob(encaixar('Logo de ofertas', s.logos[i % s.logos.length], W / 2, { meio: 560, maxW: 780, maxH: 560 }), de, ate, { tipo: i % 2 ? 'mola-direita' : 'mola-esquerda', atraso: 0, duracao: 0.5, depois: 'flutuar', saida: some }),
    sob(letras('Frase', t, s, 960, 340, i % 2 === 1), de + 0.25, ate, { tipo: 'chegar-gigante', atraso: 0, duracao: 0.45, depois: 'respirar', saida: some }),
  ],
  sons: [{ som: 'whoosh', em: 0 }, { som: 'impacto', em: 0.6 }],
});

/** final: repete a abertura com a chamada e o nome da loja (o cliente troca pelo dele ou põe a logo) */
const final = (s: SegmentoDeVideo, d = 3.6): Cena => ({
  nome: 'Chamada final', d, t: 'flash', zoom: 1.1,
  camadas: (de, ate) => [
    sob(encaixar('Logo de ofertas', s.logos[0], W / 2, { meio: 480, maxW: 760, maxH: 560 }), de, ate, { tipo: 'chegar-gigante', atraso: 0.05, duracao: 0.5, depois: 'flutuar' }),
    sob(letras('Chamada', s.chamada, s, 830, 300), de + 0.5, ate, { tipo: 'martelo', atraso: 0, duracao: 0.5, depois: 'respirar' }),
    ...(s.id === 'sobre-midia'
      ? [sob(imagem('Logo Sobre Mídia', '/logo-3d-white.png', 190, 1010, 700, 700, { ajuste: 'conter', sombra: SOMBRA }), de + 0.9, ate, { tipo: 'zoom-de-longe', atraso: 0, duracao: 0.5, depois: 'flutuar' })]
      : [sob(forma('Placa da loja', 170, 1215, W - 340, 180, { forma: 'retangulo', cor: '#ffffff', raio: 40, sombra: SOMBRA }), de + 0.9, ate, { tipo: 'zoom-de-longe', atraso: 0, duracao: 0.4 }),
        sob(texto('Nome da loja', 'NOME DA SUA LOJA', 200, 1272, W - 400, { fonte: 'anton', tamanho: 78, caber: true, maiusculas: true, alinhamento: 'center', cor: FUNDOS[s.fundo].tema }), de + 1, ate, { tipo: 'surgir', atraso: 0, duracao: 0.3 })]),
  ],
  sons: [{ som: 'subida', em: 0 }, { som: 'impacto', em: 0.5 }, { som: 'brilho', em: 1 }],
});

const vantagens = (s: SegmentoDeVideo, d: number): Cena => ({
  nome: 'Vantagens', d, t: 'desfocar',
  camadas: (de, ate) => [
    sob(letras('Frase', s.frase, s, 330, 320, true), de, ate, { tipo: 'subir', atraso: 0.1, duracao: 0.5, depois: 'respirar', saida: some }),
    ...s.vantagens.map((v, i) => sob(pilula(v, 830 + i * 165), de + 0.6 + i * 0.5, ate, { tipo: i % 2 ? 'direita' : 'esquerda', atraso: 0, duracao: 0.4, saida: some })),
  ],
  sons: [{ som: 'whoosh', em: 0 }, ...s.vantagens.map((_, i) => ({ som: 'brilho' as const, em: 0.6 + i * 0.5 }))],
});

/** todos os produtos juntos no palco */
const conjunto = (s: SegmentoDeVideo, d: number): Cena => ({
  nome: 'Produtos', d, t: 'dissolver',
  camadas: (de, ate) => {
    const piso = FUNDOS[s.fundo].piso, ps = s.produtos.slice(0, 3), x = [540, 270, 810];
    return [
      sob(encaixar('Logo de ofertas', s.logos[s.logos.length - 1], W / 2, { meio: 420, maxW: 800, maxH: 500 }), de, ate, { tipo: 'zoom', atraso: 0, duracao: 0.5, depois: 'flutuar', saida: some }),
      ...[1, 2, 0].filter((i) => ps[i]).map((i) => sob(encaixar(ps[i].nome, ps[i], x[i], { base: piso + (i ? 0 : 25), maxW: i ? 330 : 430, maxH: i ? 470 : 600 }), de + 0.2 + i * 0.2, ate, { tipo: 'subir', atraso: 0, duracao: 0.5, saida: some })),
    ];
  },
  sons: [{ som: 'whoosh', em: 0 }, { som: 'brilho', em: 0.6 }],
});

function cenasDo(id: IdDoModelo, s: SegmentoDeVideo): Cena[] {
  const tem = s.produtos.length > 0;
  if (id === 'carrossel-impacto') {
    const trans: TipoDeTransicao[] = ['flash', 'deslizar-esquerda', 'flash', 'deslizar-esquerda'];
    const meio = tem ? s.produtos.map((p, i) => oferta(s, p, i, 3.6, trans[i % 4])) : s.vantagens.map((v, i) => recado(s, v, i, 3, trans[i % 4]));
    return [abertura(s), ...meio, final(s)];
  }
  if (id === 'cortes-rapidos') {
    const trans: TipoDeTransicao[] = ['zoom', 'flash', 'deslizar-cima', 'girar'];
    const cenas: Cena[] = [abertura(s, 2.2)];
    for (let i = 0; i < 3; i++) {
      cenas.push(recado(s, s.vantagens[i], i, 1.9, trans[i]));
      if (s.produtos[i]) cenas.push(oferta(s, s.produtos[i], i, 2.3, trans[(i + 1) % 4]));
    }
    return [...cenas, final(s, 3)];
  }
  return [{ ...abertura(s, 3.6), t: 'dissolver' }, ...(tem ? [conjunto(s, 3.8)] : [{ ...recado(s, s.chamada, 1, 3.4, 'dissolver') }]), vantagens(s, 4), final(s, 4)];
}

/** F-438: monta o projeto do modelo no segmento escolhido (sem segmento = mercado) */
export function projetoDoModeloDeVideo(id: IdDoModelo, segmento?: string): ProjetoDeVideo {
  const s = SEGMENTOS_DE_VIDEO.find((x) => x.id === segmento) ?? SEGMENTOS_DE_VIDEO[0];
  const cenas = cenasDo(id, s), p = projetoVazio('9:16');
  p.clipes = cenas.map((c): Clipe => novoClipe('imagem', FUNDOS[s.fundo].src, c.nome, { duracao: c.d, zoomDe: 1, zoomPara: c.zoom ?? 1, transicao: { tipo: c.t, duracao: id === 'cortes-rapidos' ? 0.25 : CLARAO } }));
  const ini = inicios(p.clipes), fim = ini[ini.length - 1] + cenas[cenas.length - 1].d;
  p.sobreposicoes = [];
  p.sons = [];
  // as faixas correm o vídeo INTEIRO, atrás de tudo (não recomeçam a cada corte)
  if (id !== 'vitrine') p.sobreposicoes.push(...faixas(s, 0, fim));
  cenas.forEach((c, i) => {
    const ate = i === cenas.length - 1 ? fim : ini[i + 1] + 0.1;
    p.sobreposicoes.push(...c.camadas(ini[i], ate));
    p.sons!.push(...c.sons.map((x) => ({ som: x.som, em: ini[i] + x.em })));
  });
  p.sobreposicoes.push(...rodape(s, 0, fim));
  const t = trilhaDoSegmento(s.trilha);
  p.audios = [{ id: idNovo('a'), nome: t.nome, src: t.src, duracaoArquivo: t.dur, em: 0, inicio: 0, fim: t.dur, volume: 0.8, somEntra: 0.3, somSai: 1.5, repetir: true }];
  return p;
}
