// SOBRE MÍDIA STUDIO — ENCARTES OFICIAIS (F-240): fundos prontos do dono (arte dele) na pasta "Encartes de Mercado".
// O sistema só organiza o que o cliente põe: os produtos se dividem entre as colunas do fundo (no Mega Oferta, lado
// vermelho e lado azul, alternando), a logo do cliente vai no lugar do "SUA LOGO AQUI" e o rodapé recebe telefone e
// endereço. O resultado é uma arte de camadas do Studio (abre no editor, anima, vira vídeo e vai para as telas).
// Fundo novo do dono = uma entrada em ENCARTES_OFICIAIS + as imagens em public/studio/encartes-oficiais/.
import { OPCOES_DE_FORMATO, TAMANHO_DOC, forma, imagem, larguraDoTexto, redesSociais, texto, vagaDaLogo, type Camada, type CamadaTexto, type Documento, type FormatoArte, type FormatoDoc } from './documento';
import { AVISO_DE_REMEDIO, ESTILOS_DE_BALAO, avisoLegal, etiquetaDePreco, nomeDoProduto, type Caixa, type CoresDaEtiqueta, type SegmentoDoStudio } from './palco';
import { LOGO_MEGA_OFERTA, LOGO_OFERTAS_DE_FARMACIA, LOGO_SEMANA_DO_FRANGO, logoPadraoDoSegmento, type LogoDaPasta } from './logos';
import { LOGOS_DE_PROMOCAO } from './logosDePromocao';
import { SEGMENTOS_DE_OFERTA, idDaArte, pastaDeEncartesDe } from './segmentosDeOferta';
import { camadasDaLogoDoSegmento, ehSegmentoComLogoEditavel, type SegmentoComLogo } from './logoEditavel';
import { COMPOSICOES_DOS_ENCARTES, type AreaDaComposicao, type FormatoDaComposicao } from './composicoesDosSegmentos';
import { MAX_DE_PRODUTOS, QUANTIDADE_PADRAO, dividirPorCotas, planejarAreas, quantidadeCompleta, type GradeDaArea } from './gradeInteligente';
import type { ProdutoTabloide } from '@/lib/tabloide/parseProdutos';

/** Logo (ou foto) do cliente. `recortada` = PNG sem fundo, logo redonda ou vetor: fica solta, como a logo "MEGA OFERTA". */
export interface LogoDoCliente { url: string; largura: number; altura: number; recortada: boolean }
export interface DadosDoEncarte {
  /** F-489: põe todos os produtos, mesmo sem fechar a grade (vídeo) */
  todos?: boolean; logo?: LogoDoCliente | null; telefone?: string; endereco?: string; /** F-244: quantos produtos o cliente quer mostrar (padrão 16) */ quantos?: number; /** F-248: logo do encarte escolhida na pasta Logos (padrão: a logo oficial dele) */ logoDoEncarte?: LogoDaPasta | null }

export interface ColunaDoEncarte extends Caixa {
  etiqueta: CoresDaEtiqueta; sombraNome: string;
  /** F-243: sobre fundo claro (cartão amarelo) o nome e a placa mudam de cor para continuar legíveis */
  corNome?: string; corPlaca?: string; bordaPlaca?: string;
  /** F-430: espessura da borda do cartão (Feirinha: moldura dourada grossa, como na referência do dono) */
  larguraBorda?: number;
  /** F-430: cartão sempre em pé (foto em cima, nome e preço embaixo), mesmo quando a célula é um pouco mais larga */
  vertical?: boolean;
}
/** O desenho de UM formato do encarte (em pé ou deitado), em pixels do documento. */
export interface LayoutDoEncarte {
  /** fundo com a caixa "SUA LOGO AQUI" (sem logo) e sem ela (com a logo do cliente) */
  fundo: string; fundoLimpo: string;
  /** F-248: onde fica a logo do encarte (ela é uma camada: o fundo não tem mais título gravado) */
  titulo: Caixa;
  /** colunas de produtos; os produtos alternam entre elas */
  colunas: ColunaDoEncarte[];
  logo: Caixa;
  rodape: Caixa;
  /** formato preferido de cada cartão de produto (largura ÷ altura): em pé, cartões deitados; deitado, cartões em pé */
  cartao: number;
  /** F-259: faixa do aviso obrigatório (remédios) */
  aviso?: Caixa;
  /** F-278: onde nasce a linha das redes sociais (elemento próprio; o fundo não tem mais os ícones) */
  redes?: Caixa;
}
export interface EncarteOficial {
  id: string; nome: string;
  /** F-240: o mesmo encarte em pé (9:16) e deitado (16:9), cada um com o fundo do dono; F-246: e os formatos adaptados */
  formatos: Partial<Record<FormatoArte, LayoutDoEncarte>>;
  /** F-248: a logo padrão do encarte */
  logoPadrao: LogoDaPasta;
  corTelefone: string; corEndereco: string;
  /** F-245: sombra nos contatos quando eles ficam sobre o fundo azul */
  sombraContato?: boolean;
  /** F-259: de que pasta é o encarte (padrão: mercado) */
  segmento?: SegmentoDoStudio;
  /** F-259: aviso obrigatório (farmácia: "a persistirem os sintomas…"), escrito na faixa `aviso` do layout */
  aviso?: string;
  /** F-278: cor do detalhe dos ícones de redes (f do Facebook, play do YouTube) */
  corRedes?: string;
  /** F-296: a cor do encarte (fundo do documento e do vídeo, e a cor do flash/luz/brilho nas trocas) */
  corTema?: string;
  /** F-430: encarte Feirinha do Hortifrúti — grade 4×4 única, logo grande no topo, faixa, placa, oval e rodapé fixos */
  feirinha?: true;
  /** F-431: Roleta de Ofertas (logo na roleta, logo no peito da boneca, data, frase no papel rasgado e rodapé em 3 partes) */
  roleta?: true;
  /** F-432: Açougue — Qualidade em Cada Corte (logo na placa de madeira, logo no avental, cartão da data e rodapé em 3 partes) */
  acougue?: true;
}

export const PASTA_ENCARTES_OFICIAIS = 'encartes-de-mercado';
/** F-259: a pasta dos encartes de farmácia */
export const PASTA_ENCARTES_FARMACIA = 'encartes-de-farmacia';
/** F-259: pasta, nome e segmento de cada tipo de encarte */
export const PASTAS_DE_ENCARTE: Record<SegmentoDoStudio, { chave: string; nome: string; segmento: string }> = {
  mercado: { chave: PASTA_ENCARTES_OFICIAIS, nome: 'Encartes de Mercado', segmento: 'supermercados' },
  farmacia: { chave: PASTA_ENCARTES_FARMACIA, nome: 'Encartes de Farmácia', segmento: 'farmacias' },
  // F-277: um tipo de encarte por segmento
  ...Object.fromEntries(SEGMENTOS_DE_OFERTA.map((sg) => [sg.id, { chave: pastaDeEncartesDe(sg.id), nome: `Encartes de ${sg.nome}`, segmento: sg.segmentoDoCatalogo }])),
} as Record<SegmentoDoStudio, { chave: string; nome: string; segmento: string }>;

const VERMELHO = { etiqueta: ESTILOS_DE_BALAO['placa-amarela'], sombraNome: 'rgba(70,0,6,.7)' };
const AZUL = { etiqueta: ESTILOS_DE_BALAO['placa-vermelha'], sombraNome: 'rgba(0,10,70,.7)' };
// F-243: fundo azul-claro e cartão amarelo (nome escuro) da Semana do Frango; F-245: balão oval da referência do dono
const AZUL_CLARO = { etiqueta: ESTILOS_DE_BALAO['oval-vermelho'], sombraNome: 'rgba(0,30,90,.75)', corPlaca: 'rgba(0,40,120,.22)', bordaPlaca: 'rgba(255,255,255,.4)' };
// F-259: farmácia — lado verde com placa amarela e lado azul com placa vermelha (os mesmos balões do Mega Oferta)
const VERDE = { etiqueta: ESTILOS_DE_BALAO['placa-amarela'], sombraNome: 'rgba(0,50,20,.75)' };
// F-429: cartão BRANCO (pedido do dono) sobre o fundo cheio de frutas do A4 do hortifrúti
const CARTAO_BRANCO = { etiqueta: ESTILOS_DE_BALAO['oval-vermelho'], sombraNome: 'transparent', corNome: '#1a3d12', corPlaca: 'rgba(255,255,255,.96)', bordaPlaca: 'rgba(44,154,39,.55)' };
// F-430: cartão BRANCO com moldura DOURADA grossa e preço na faixa vermelha (referência do dono)
const CARTAO_DOURADO = { etiqueta: ESTILOS_DE_BALAO['placa-vermelha'], sombraNome: 'transparent', corNome: '#1a3d12', corPlaca: '#ffffff', bordaPlaca: '#f5c518', larguraBorda: 6, vertical: true };
const CARTAO_ROLETA = { etiqueta: ESTILOS_DE_BALAO['oval-vermelho'], sombraNome: 'transparent', corNome: '#8a0010', corPlaca: '#ffffff', bordaPlaca: '#e3141f', larguraBorda: 3, vertical: true };
const CARTAO_AMARELO = { etiqueta: ESTILOS_DE_BALAO['oval-vermelho'], sombraNome: 'transparent', corNome: '#6e0010', corPlaca: 'rgba(255,255,255,.5)', bordaPlaca: 'rgba(255,255,255,.75)' };

/** F-296: estilo da área de produtos: fundo claro = nome escuro sem sombra; fundo escuro = nome branco com sombra */
function colunaDaArea(a: AreaDaComposicao): ColunaDoEncarte {
  const etiqueta = ESTILOS_DE_BALAO[a.balao as keyof typeof ESTILOS_DE_BALAO] ?? ESTILOS_DE_BALAO['placa-vermelha'];
  const caixa = { x: a.x, y: a.y, w: a.w, h: a.h };
  return a.tom === 'claro'
    ? { ...caixa, etiqueta, sombraNome: 'transparent', corNome: a.corNome ?? '#1a1a1a', corPlaca: 'rgba(255,255,255,.55)', bordaPlaca: 'rgba(0,0,0,.12)' }
    : { ...caixa, etiqueta, sombraNome: 'rgba(0,0,0,.7)', ...(a.corNome ? { corNome: a.corNome } : {}) };
}
function layoutDaComposicao(id: string, f: 'v' | 'h', L: FormatoDaComposicao): LayoutDoEncarte {
  return {
    fundo: `/studio/encartes-oficiais/${id}-${f}-st-limpo.webp`, fundoLimpo: `/studio/encartes-oficiais/${id}-${f}-st-limpo.webp`,
    titulo: L.titulo, colunas: L.areas.map(colunaDaArea), logo: L.logo, redes: L.redes, rodape: L.rodape, cartao: L.cartao, ...(L.aviso ? { aviso: L.aviso } : {}),
  };
}
/** F-296: o modelo COMPLEMENTAR de um segmento, montado da composição dele */
function encarteDaComposicao(seg: SegmentoComLogo, nome: string, logoPadrao: LogoDaPasta, aviso?: string): EncarteOficial {
  const c = COMPOSICOES_DOS_ENCARTES[seg];
  return {
    id: c.id, nome, segmento: seg, ...(aviso ? { aviso } : {}),
    formatos: { '9:16': layoutDaComposicao(c.id, 'v', c.v), '16:9': layoutDaComposicao(c.id, 'h', c.h) },
    logoPadrao, corTelefone: c.corTelefone, corEndereco: c.corEndereco, corRedes: c.corRedes, corTema: c.corTema,
    ...(c.sombraContato ? { sombraContato: true } : {}),
  };
}

const BASES: EncarteOficial[] = [
  {
    id: 'mega-oferta-bicolor', nome: 'Mega Oferta – vermelho e azul',
    formatos: {
      // 1080×1920: a curva entre o vermelho e o azul passa entre x 513 e 581; o rodapé amarelo começa em 1693
      '9:16': {
        fundo: '/studio/encartes-oficiais/mega-oferta-bicolor-v-st.webp',
        fundoLimpo: '/studio/encartes-oficiais/mega-oferta-bicolor-v-st-limpo.webp',
        titulo: { x: 14, y: 20, w: 640, h: 476 },
        colunas: [
          { x: 26, y: 505, w: 468, h: 1160, ...VERMELHO }, // lado vermelho (abaixo da logo MEGA OFERTA)
          { x: 602, y: 455, w: 454, h: 1210, ...AZUL }, // lado azul (abaixo dos ícones)
        ],
        logo: { x: 650, y: 66, w: 386, h: 290 },
        redes: { x: 660, y: 368, w: 376, h: 84 },
        rodape: { x: 40, y: 1700, w: 1000, h: 210 },
        cartao: 1,
      },
      // 1920×1080: a curva passa entre x 907 e 983; o rodapé amarelo começa em 954
      '16:9': {
        fundo: '/studio/encartes-oficiais/mega-oferta-bicolor-h-st.webp',
        fundoLimpo: '/studio/encartes-oficiais/mega-oferta-bicolor-h-st-limpo.webp',
        titulo: { x: 150, y: 10, w: 730, h: 456 },
        colunas: [
          { x: 30, y: 468, w: 848, h: 474, ...VERMELHO },
          { x: 1012, y: 380, w: 878, h: 562, ...AZUL },
        ],
        logo: { x: 1125, y: 40, w: 400, h: 252 },
        redes: { x: 1140, y: 302, w: 370, h: 76 },
        rodape: { x: 40, y: 960, w: 1840, h: 112 },
        cartao: 0.8,
      },
    },
    logoPadrao: LOGO_MEGA_OFERTA,
    corTelefone: '#c4001d', corEndereco: '#0b2a8f', corTema: '#1e3fd0',
  },
  {
    id: 'semana-do-frango', nome: 'Semana do Frango – azul e amarelo',
    formatos: {
      // 1080×1920: o cartão amarelo vai de y 606 a 1468, com a beira esquerda indo de x 726 (y 700) a 592 (y 1400);
      // moedas: em cima à esquerda até y 635, à direita até y 643 e embaixo à direita a partir de y 1578
      '9:16': {
        fundo: '/studio/encartes-oficiais/semana-do-frango-v-st.webp',
        fundoLimpo: '/studio/encartes-oficiais/semana-do-frango-v-st-limpo.webp',
        titulo: { x: 110, y: 40, w: 640, h: 486 },
        colunas: [
          { x: 24, y: 645, w: 552, h: 1140, ...AZUL_CLARO },
          { x: 745, y: 660, w: 319, h: 780, ...CARTAO_AMARELO },
        ],
        logo: { x: 804, y: 322, w: 156, h: 136 },
        redes: { x: 762, y: 468, w: 240, h: 60 },
        rodape: { x: 24, y: 1798, w: 776, h: 104 },
        cartao: 1,
      },
      // 1920×1080: o cartão amarelo começa em y 290, com a beira esquerda indo de x 1234 a 1083; moedas à direita até
      // y 367 e a partir de y 827
      '16:9': {
        fundo: '/studio/encartes-oficiais/semana-do-frango-h-st.webp',
        fundoLimpo: '/studio/encartes-oficiais/semana-do-frango-h-st-limpo.webp',
        titulo: { x: 268, y: 14, w: 700, h: 490 },
        colunas: [
          { x: 30, y: 545, w: 1035, h: 425, ...AZUL_CLARO },
          { x: 1245, y: 375, w: 655, h: 445, ...CARTAO_AMARELO },
        ],
        logo: { x: 1366, y: 74, w: 214, h: 164 },
        redes: { x: 1336, y: 248, w: 274, h: 62 },
        rodape: { x: 30, y: 985, w: 1040, h: 86 },
        cartao: 0.8,
      },
    },
    logoPadrao: LOGO_SEMANA_DO_FRANGO,
    corTelefone: '#ffffff', corEndereco: '#ffffff', sombraContato: true, corTema: '#1e88e5',
  },
  {
    // F-259: o encarte de FARMÁCIA, com a mesma divisão do Mega Oferta (arte em scripts/studio/gerar-farmacia.mjs): lado
    // verde e lado azul, rodapé branco para os contatos e a faixa verde do aviso obrigatório dos remédios embaixo
    id: 'saude-em-oferta', nome: 'Ofertas de Farmácia – verde e azul', segmento: 'farmacia', aviso: AVISO_DE_REMEDIO,
    formatos: {
      // 1080×1920: a curva passa entre x 520 e 590; o rodapé branco vai de 1700 a 1860 e a faixa do aviso de 1860 a 1920
      '9:16': {
        fundo: '/studio/encartes-oficiais/saude-em-oferta-v-st.webp',
        fundoLimpo: '/studio/encartes-oficiais/saude-em-oferta-v-st-limpo.webp',
        titulo: { x: 14, y: 20, w: 640, h: 476 },
        colunas: [
          { x: 26, y: 505, w: 468, h: 1160, ...VERDE },
          { x: 610, y: 455, w: 446, h: 1210, ...AZUL },
        ],
        logo: { x: 650, y: 66, w: 386, h: 290 },
        redes: { x: 660, y: 368, w: 376, h: 84 },
        rodape: { x: 40, y: 1712, w: 1000, h: 140 },
        aviso: { x: 30, y: 1866, w: 1020, h: 48 },
        cartao: 1,
      },
      // 1920×1080: a curva passa entre x 935 e 1000; o rodapé branco vai de 966 a 1040 e a faixa do aviso de 1040 a 1080
      '16:9': {
        fundo: '/studio/encartes-oficiais/saude-em-oferta-h-st.webp',
        fundoLimpo: '/studio/encartes-oficiais/saude-em-oferta-h-st-limpo.webp',
        titulo: { x: 150, y: 10, w: 730, h: 456 },
        colunas: [
          { x: 30, y: 468, w: 848, h: 474, ...VERDE },
          { x: 1022, y: 380, w: 868, h: 562, ...AZUL },
        ],
        logo: { x: 1125, y: 40, w: 400, h: 252 },
        redes: { x: 1140, y: 302, w: 370, h: 76 },
        rodape: { x: 40, y: 970, w: 1840, h: 66 },
        aviso: { x: 30, y: 1044, w: 1860, h: 34 },
        cartao: 0.8,
      },
    },
    logoPadrao: LOGO_OFERTAS_DE_FARMACIA,
    corTelefone: '#078a46', corEndereco: '#0b2a8f', corTema: '#0a9a50',
  },
  // F-277: um encarte por segmento (arte em scripts/studio/gerar-segmentos.mjs), com a mesma divisão do Mega Oferta e da farmácia:
  // área A (esquerda, placa amarela) e área B (direita, placa vermelha), rodapé branco dos contatos e, na adega, a faixa do aviso
  ...SEGMENTOS_DE_OFERTA.map((sg): EncarteOficial => {
    const id = idDaArte(sg.id), A = { etiqueta: ESTILOS_DE_BALAO['placa-amarela'], sombraNome: 'rgba(0,0,0,.6)' };
    return {
      id, nome: `Ofertas – ${sg.nome}`, segmento: sg.id, ...(sg.aviso ? { aviso: sg.aviso } : {}),
      formatos: {
        '9:16': {
          fundo: `/studio/encartes-oficiais/${id}-v-st-limpo.webp`, fundoLimpo: `/studio/encartes-oficiais/${id}-v-st-limpo.webp`,
          titulo: { x: 14, y: 20, w: 640, h: 476 },
          colunas: [{ x: 26, y: 505, w: 468, h: 1160, ...A }, { x: 610, y: 455, w: 446, h: 1210, ...AZUL }],
          logo: { x: 650, y: 66, w: 386, h: 290 }, redes: { x: 660, y: 368, w: 376, h: 84 },
          rodape: sg.aviso ? { x: 40, y: 1712, w: 1000, h: 140 } : { x: 40, y: 1712, w: 1000, h: 190 },
          ...(sg.aviso ? { aviso: { x: 30, y: 1866, w: 1020, h: 48 } } : {}),
          cartao: 1,
        },
        '16:9': {
          fundo: `/studio/encartes-oficiais/${id}-h-st-limpo.webp`, fundoLimpo: `/studio/encartes-oficiais/${id}-h-st-limpo.webp`,
          titulo: { x: 150, y: 10, w: 730, h: 456 },
          colunas: [{ x: 30, y: 468, w: 848, h: 474, ...A }, { x: 1022, y: 380, w: 868, h: 562, ...AZUL }],
          logo: { x: 1125, y: 40, w: 400, h: 252 }, redes: { x: 1140, y: 302, w: 370, h: 76 },
          rodape: sg.aviso ? { x: 40, y: 970, w: 1840, h: 66 } : { x: 40, y: 968, w: 1840, h: 104 },
          ...(sg.aviso ? { aviso: { x: 30, y: 1044, w: 1860, h: 34 } } : {}),
          cartao: 0.8,
        },
      },
      logoPadrao: logoPadraoDoSegmento(sg.id),
      corTelefone: sg.corTelefone, corEndereco: sg.corEndereco, corRedes: sg.corRedes, corTema: sg.corBotao,
    };
  }),
  // F-429/F-430 (fundo e referência do dono): Feirinha do Hortifrúti em A4, A4 deitado, 16:9 e 9:16 (nada esticado).
  // F-430: a LOGO é o destaque (grande, no topo, sobre a madeira); grade única 4×4 de cartões dourados num painel claro;
  // faixa "QUALIDADE FRESQUINHA", texto na placa roxa e no oval branco, e rodapé roxo SEMPRE presente (endereço, WhatsApp, ACEITAMOS).
  {
    id: 'feirinha-do-hortifruti-a4', nome: 'Feirinha do Hortifrúti', segmento: 'hortifruti', feirinha: true,
    formatos: {
      'a4': {
        fundo: '/studio/encartes-oficiais/feirinha-do-hortifruti-a4.webp', fundoLimpo: '/studio/encartes-oficiais/feirinha-do-hortifruti-a4.webp',
        titulo: { x: 240, y: 30, w: 760, h: 380 },
        colunas: [{ x: 58, y: 606, w: 1124, h: 880, ...CARTAO_DOURADO }],
        logo: { x: 1030, y: 300, w: 190, h: 150 },
        redes: { x: 30, y: 420, w: 250, h: 60 },
        rodape: { x: 0, y: 1624, w: 1240, h: 130 },
        cartao: 1.15,
      },
      'a4-h': {
        fundo: '/studio/encartes-oficiais/feirinha-do-hortifruti-a4-h.webp', fundoLimpo: '/studio/encartes-oficiais/feirinha-do-hortifruti-a4-h.webp',
        titulo: { x: 20, y: 320, w: 650, h: 325 },
        colunas: [{ x: 705, y: 216, w: 1020, h: 892, ...CARTAO_DOURADO }],
        logo: { x: 195, y: 690, w: 300, h: 220 },
        redes: { x: 95, y: 960, w: 500, h: 70 },
        rodape: { x: 0, y: 1140, w: 1754, h: 100 },
        cartao: 1.15,
      },
      '16:9': {
        fundo: '/studio/encartes-oficiais/feirinha-do-hortifruti-16x9.webp', fundoLimpo: '/studio/encartes-oficiais/feirinha-do-hortifruti-16x9.webp',
        titulo: { x: 120, y: 395, w: 780, h: 390 },
        colunas: [{ x: 1025, y: 40, w: 860, h: 925, ...CARTAO_DOURADO }],
        logo: { x: 110, y: 805, w: 280, h: 170 },
        redes: { x: 460, y: 860, w: 420, h: 70 },
        rodape: { x: 0, y: 990, w: 1920, h: 90 },
        cartao: 0.95,
      },
      '9:16': {
        fundo: '/studio/encartes-oficiais/feirinha-do-hortifruti-9x16.webp', fundoLimpo: '/studio/encartes-oficiais/feirinha-do-hortifruti-9x16.webp',
        titulo: { x: 215, y: 30, w: 650, h: 325 },
        colunas: [{ x: 45, y: 506, w: 990, h: 1030, ...CARTAO_DOURADO }],
        logo: { x: 875, y: 290, w: 185, h: 185 },
        redes: { x: 20, y: 345, w: 200, h: 56 },
        rodape: { x: 0, y: 1776, w: 1080, h: 144 },
        cartao: 0.95,
      },
    },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-feirinha-do-hortifruti-verde-amarelo') ?? logoPadraoDoSegmento('hortifruti'),
    corTelefone: '#ffffff', corEndereco: '#ffe9a8', sombraContato: true, corRedes: '#4b1a9c', corTema: '#2c9a27',
  },
  // F-431 (fundo e pedido do dono): Roleta de Ofertas — mercado. Na roleta vai QUALQUER logo (camada trocável; padrão: logo de mercado);
  // no peito da boneca, a logo do cliente; no cartão vermelho, a data da promoção; no papel rasgado, uma frase livre; produtos e balões
  // no cartão branco; rodapé branco em 3 partes: endereço, contato e formas de pagamento. Fundo só nos tamanhos que não deformam.
  {
    id: 'roleta-de-ofertas', nome: 'Roleta de Ofertas', segmento: 'mercado', roleta: true,
    formatos: {
      'a4': {
        fundo: '/studio/encartes-oficiais/roleta-de-ofertas-a4.webp', fundoLimpo: '/studio/encartes-oficiais/roleta-de-ofertas-a4.webp',
        titulo: { x: 367, y: 69, w: 517, h: 413 }, redes: { x: 459, y: 491, w: 321, h: 55 },
        colunas: [{ x: 54, y: 612, w: 1132, h: 948, ...CARTAO_ROLETA }],
        logo: { x: 206, y: 302, w: 34, h: 34 },
        rodape: { x: 24, y: 1634, w: 1192, h: 76 },
        cartao: 1,
      },
      '9:16': {
        fundo: '/studio/encartes-oficiais/roleta-de-ofertas-9x16.webp', fundoLimpo: '/studio/encartes-oficiais/roleta-de-ofertas-9x16.webp',
        titulo: { x: 352, y: 163, w: 400, h: 300 }, redes: { x: 30, y: 488, w: 270, h: 44 },
        colunas: [{ x: 46, y: 566, w: 988, h: 1152, ...CARTAO_ROLETA }],
        logo: { x: 197, y: 294, w: 25, h: 25 },
        rodape: { x: 34, y: 1794, w: 1012, h: 56 },
        cartao: 0.9,
      },
      '16:9': {
        fundo: '/studio/encartes-oficiais/roleta-de-ofertas-16x9.webp', fundoLimpo: '/studio/encartes-oficiais/roleta-de-ofertas-16x9.webp',
        titulo: { x: 51, y: 570, w: 310, h: 230 }, redes: { x: 30, y: 1000, w: 370, h: 56 },
        colunas: [{ x: 572, y: 78, w: 1306, h: 852, ...CARTAO_ROLETA }],
        logo: { x: 231, y: 319, w: 33, h: 33 },
        rodape: { x: 432, y: 994, w: 1450, h: 48 },
        cartao: 0.8,
      },
      '4:5': {
        fundo: '/studio/encartes-oficiais/roleta-de-ofertas-4x5.webp', fundoLimpo: '/studio/encartes-oficiais/roleta-de-ofertas-4x5.webp',
        titulo: { x: 320, y: 60, w: 450, h: 360 }, redes: { x: 400, y: 428, w: 280, h: 48 },
        colunas: [{ x: 47, y: 533, w: 986, h: 648, ...CARTAO_ROLETA }],
        logo: { x: 179, y: 263, w: 30, h: 30 },
        rodape: { x: 21, y: 1246, w: 1038, h: 66 },
        cartao: 0.8,
      },
    },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-dia-de-economizar-muito') ?? LOGO_MEGA_OFERTA,
    corTelefone: '#8a0010', corEndereco: '#8a0010', corTema: '#c8102e',
  },
  // F-432 (fundo e pedido do dono): Açougue. O título da placa saiu (fica a madeira vazia para QUALQUER logo, camada trocável);
  // no avental, a logo do cliente; cartão vermelho de borda amarela para a data; produtos no cartão branco; rodapé em 3 partes.
  {
    id: 'acougue-qualidade-em-cada-corte', nome: 'Açougue – Qualidade em Cada Corte', segmento: 'acougue', acougue: true,
    formatos: {
      'a4': {
        fundo: '/studio/encartes-oficiais/acougue-qualidade-a4.webp', fundoLimpo: '/studio/encartes-oficiais/acougue-qualidade-a4.webp',
        titulo: { x: 576, y: 70, w: 611, h: 376 }, redes: { x: 420, y: 1707, w: 400, h: 42 },
        colunas: [{ x: 58, y: 790, w: 1124, h: 715, ...CARTAO_ROLETA }],
        logo: { x: 189, y: 452, w: 130, h: 130 },
        rodape: { x: 58, y: 1580, w: 1124, h: 100 },
        cartao: 1,
      },
      // 9:16 (stories): fundo próprio do dono (941×1672), só escala uniforme para 1080×1920.
      '9:16': {
        fundo: '/studio/encartes-oficiais/acougue-qualidade-9x16.webp', fundoLimpo: '/studio/encartes-oficiais/acougue-qualidade-9x16.webp',
        titulo: { x: 482, y: 86, w: 574, h: 408 }, redes: { x: 340, y: 1840, w: 400, h: 42 },
        colunas: [{ x: 56, y: 866, w: 968, h: 734, ...CARTAO_ROLETA }],
        logo: { x: 195, y: 407, w: 150, h: 150 },
        rodape: { x: 56, y: 1686, w: 968, h: 112 },
        cartao: 1,
      },
      // 16:9 (TV): fundo próprio do dono (1672×941), só escala uniforme para 1920×1080. Sem caixa de rodapé no fundo:
      // data, produtos e rodapé ficam dentro do cartão branco; redes no balcão de madeira.
      '16:9': {
        fundo: '/studio/encartes-oficiais/acougue-qualidade-16x9.webp', fundoLimpo: '/studio/encartes-oficiais/acougue-qualidade-16x9.webp',
        titulo: { x: 286, y: 112, w: 566, h: 560 }, redes: { x: 1188, y: 1002, w: 400, h: 44 },
        colunas: [{ x: 902, y: 200, w: 972, h: 628, ...CARTAO_ROLETA }],
        logo: { x: 138, y: 540, w: 120, h: 120 },
        rodape: { x: 902, y: 840, w: 972, h: 92 },
        cartao: 1,
      },
    },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-ofertao-da-carne') ?? logoPadraoDoSegmento('acougue'),
    corTelefone: '#8a0010', corEndereco: '#8a0010', corTema: '#b3000f',
  },
  // F-296 (pedido do dono): MODELOS COMPLEMENTARES — mais um modelo por segmento, com composição própria (os de cima ficam como eram)
  encarteDaComposicao('farmacia', 'Ofertas de Farmácia – vitrine clínica', LOGO_OFERTAS_DE_FARMACIA, AVISO_DE_REMEDIO),
  ...SEGMENTOS_DE_OFERTA.map((sg) => encarteDaComposicao(sg.id, `Ofertas – ${sg.nome} (modelo 2)`, logoPadraoDoSegmento(sg.id), sg.aviso)),
];
/**
 * F-246 — o MESMO encarte nos outros tamanhos: título, logo e rodapé só mudam de escala (por igual); apenas a faixa de fundo
 * entre y1 e y2 da arte de origem ajusta a altura. São as faixas de scripts/studio/adaptar-encartes.mjs, que gera as imagens.
 */
const ADAPTACOES: Record<string, Partial<Record<FormatoArte, [FormatoDoc, number, number]>>> = {
  'mega-oferta-bicolor': { a4: ['9:16', 500, 1690], a3: ['9:16', 500, 1690], '4:5': ['9:16', 500, 1690], 'a4-h': ['16:9', 470, 945], '1:1': ['16:9', 470, 945] },
  'semana-do-frango': { a4: ['9:16', 650, 1570], a3: ['9:16', 650, 1570], '4:5': ['16:9', 540, 820], 'a4-h': ['16:9', 540, 820], '1:1': ['16:9', 540, 820] },
  'saude-em-oferta': { a4: ['9:16', 500, 1690], a3: ['9:16', 500, 1690], '4:5': ['9:16', 500, 1690], 'a4-h': ['16:9', 470, 945], '1:1': ['16:9', 470, 945] },
  ...Object.fromEntries(SEGMENTOS_DE_OFERTA.map((sg) => [idDaArte(sg.id), { a4: ['9:16', 500, 1690], a3: ['9:16', 500, 1690], '4:5': ['9:16', 500, 1690], 'a4-h': ['16:9', 470, 945], '1:1': ['16:9', 470, 945] }])),
  // F-296: cada modelo complementar estica a faixa da composição dele
  ...Object.fromEntries(Object.values(COMPOSICOES_DOS_ENCARTES).map((c) => [c.id, { a4: ['9:16', ...c.v.faixa], a3: ['9:16', ...c.v.faixa], '4:5': ['9:16', ...c.v.faixa], 'a4-h': ['16:9', ...c.h.faixa], '1:1': ['16:9', ...c.h.faixa] }])),
};
const SUFIXO: Partial<Record<FormatoArte, string>> = { '1:1': '1x1', '4:5': '4x5', a4: 'a4', 'a4-h': 'a4-h', a3: 'a3' };
function adaptarLayout(id: string, base: LayoutDoEncarte, de: FormatoDoc, y1: number, y2: number, alvo: FormatoArte): LayoutDoEncarte {
  const { w: W0, h: H0 } = TAMANHO_DOC[de];
  const { w: W, h: H } = TAMANHO_DOC[alvo];
  const s = W / W0;
  const k = (H - y1 * s - (H0 - y2) * s) / (y2 - y1);
  const y = (v: number) => (v <= y1 ? v * s : v <= y2 ? y1 * s + (v - y1) * k : H - (H0 - v) * s);
  const caixa = <T extends Caixa>(b: T): T => ({ ...b, x: b.x * s, y: y(b.y), w: b.w * s, h: y(b.y + b.h) - y(b.y) });
  return {
    fundo: `/studio/encartes-oficiais/${id}-${SUFIXO[alvo]}.webp`, fundoLimpo: `/studio/encartes-oficiais/${id}-${SUFIXO[alvo]}-limpo.webp`,
    titulo: caixa(base.titulo), colunas: base.colunas.map(caixa), logo: caixa(base.logo), rodape: caixa(base.rodape), cartao: base.cartao,
    ...(base.aviso ? { aviso: caixa(base.aviso) } : {}),
    ...(base.redes ? { redes: caixa(base.redes) } : {}),
  };
}
/** Todo fundo oficial sai nos 7 tamanhos: fundo novo do dono = uma entrada em BASES e outra em ADAPTACOES. */
export const ENCARTES_OFICIAIS: EncarteOficial[] = BASES.map((e) => ({
  ...e,
  formatos: {
    ...e.formatos,
    ...Object.fromEntries(Object.entries(ADAPTACOES[e.id] ?? {}).map(([alvo, [de, y1, y2]]) => [alvo, adaptarLayout(e.id, e.formatos[de]!, de, y1, y2, alvo as FormatoArte)])),
  },
}));
/** F-296: os modelos complementares (galeria de modelos de cada segmento) */
// a Feirinha (F-430) também tem a sua própria divisão: um painel só, 4×4 com 16 produtos
export const ehModeloComplementar = (e: Pick<EncarteOficial, 'id'> & { feirinha?: true; roleta?: true; acougue?: true }) => !!e.feirinha || !!e.roleta || !!e.acougue || Object.values(COMPOSICOES_DOS_ENCARTES).some((c) => c.id === e.id);
/** F-259: os encartes de uma pasta (mercado ou farmácia) */
export const encartesDoSegmento = (s: SegmentoDoStudio) => ENCARTES_OFICIAIS.filter((e) => (e.segmento ?? 'mercado') === s);
export const encarteOficialPorId = (id: string | null | undefined) => ENCARTES_OFICIAIS.find((e) => e.id === id) ?? null;
export const formatosDoEncarte = (e: EncarteOficial) => (['9:16', '16:9', '1:1', '4:5', 'a4', 'a4-h', 'a3'] as FormatoArte[]).filter((f) => e.formatos[f]);
/**
 * F-429 (dono): antes de editar, o cliente escolhe PARA QUE é o encarte — impressão (A4) ou stories/telas e redes.
 * Só aparece no encarte que tem tamanho de imprimir; cada uso lista só os seus tamanhos.
 */
export type UsoDoEncarte = 'impressao' | 'telas';
export const ehFormatoDeImprimir = (f: FormatoArte) => f === 'a4' || f === 'a4-h' || f === 'a3';
export const temEscolhaDeUso = (e: EncarteOficial) => formatosDoEncarte(e).some(ehFormatoDeImprimir) && formatosDoEncarte(e).some((f) => !ehFormatoDeImprimir(f));
export function opcoesDoUso(e: EncarteOficial, uso: UsoDoEncarte | null) {
  const formatos = formatosDoEncarte(e);
  const serve = (f: FormatoArte) => formatos.includes(f) && (!uso || !temEscolhaDeUso(e) || ehFormatoDeImprimir(f) === (uso === 'impressao'));
  return OPCOES_DE_FORMATO.map((g) => ({ ...g, itens: g.itens.filter((o) => serve(o.formato)) })).filter((g) => g.itens.length > 0);
}
/** A opção que já vem marcada em cada uso: impressão → A4 em pé; telas → Totem/Story (9:16). */
export const opcaoPadraoDoUso = (e: EncarteOficial, uso: UsoDoEncarte | null) => {
  const itens = opcoesDoUso(e, uso).flatMap((g) => g.itens);
  return (itens.find((o) => o.id === (uso === 'impressao' ? 'a4' : 'totem')) ?? itens[0])?.id ?? 'totem';
};
export const layoutDoEncarte = (e: EncarteOficial, formato?: FormatoArte): LayoutDoEncarte => e.formatos[formato ?? formatosDoEncarte(e)[0]] ?? e.formatos[formatosDoEncarte(e)[0]]!;

type Ani = NonNullable<Camada['animacao']>;
const ani = (tipo: Ani['tipo'], atraso: number, duracao = 0.6, depois: Ani['depois'] = null): Ani => ({ tipo, atraso, duracao, depois });
type Produto = Pick<ProdutoTabloide, 'nome' | 'preco' | 'precoDe' | 'unidade' | 'imagem'>;

/** Um produto na sua célula: placa translúcida, foto inteira, nome em branco e etiqueta de preço sem nada sobre o valor. */
function celula(p: Produto, b: Caixa, col: ColunaDoEncarte, n: number, atraso: number): Camada[] {
  const out: Camada[] = [];
  const pad = Math.max(10, Math.round(Math.min(b.w, b.h) * 0.05));
  const nomear = (c: Camada) => ({ ...c, nome: `${c.nome} ${n}` });
  out.push({ ...forma('Placa', b.x, b.y, b.w, b.h, { cor: col.corPlaca ?? 'rgba(255,255,255,.10)', raio: Math.round(Math.min(b.w, b.h) * 0.08), borda: { cor: col.bordaPlaca ?? 'rgba(255,255,255,.28)', largura: col.larguraBorda ?? 2 } }), nome: `Placa ${n}`, animacao: ani('surgir', atraso, 0.5) });
  const vertical = col.vertical ?? b.h >= b.w * 0.8;
  const oval = col.etiqueta.formato === 'oval'; // o balão oval precisa de mais altura e não estica até a largura toda
  let foto: Caixa, nomeB: Caixa, preco: Caixa;
  if (vertical) {
    // F-433 (dono: "produtos estão sendo mostrados pequenos"): margem, nome e balão mais justos para a foto ganhar altura.
    const pv = Math.max(6, Math.round(Math.min(b.w, b.h) * 0.03));
    const th = oval ? Math.min(b.h * 0.21, b.w * 0.34) : Math.min(b.h * 0.17, b.w * 0.27), nh = Math.min(b.h * 0.13, b.w * 0.26);
    foto = { x: b.x + pv, y: b.y + pv, w: b.w - 2 * pv, h: b.h - 2 * pv - th - nh - pv * 0.6 };
    nomeB = { x: b.x + pv, y: foto.y + foto.h + pv * 0.3, w: b.w - 2 * pv, h: nh };
    const tw = Math.min(b.w - 2 * pv, th * (oval ? 2.3 : 3.4));
    preco = { x: b.x + (b.w - tw) / 2, y: b.y + b.h - pv - th, w: tw, h: th };
  } else {
    const fw = Math.min(b.h - 2 * pad, b.w * 0.48);
    foto = { x: b.x + pad, y: b.y + pad, w: fw, h: b.h - 2 * pad };
    const rx = foto.x + fw + pad, rw = b.x + b.w - pad - rx;
    nomeB = { x: rx, y: b.y + pad, w: rw, h: (b.h - 2 * pad) * 0.48 };
    const th = oval ? Math.min((b.h - 2 * pad) * 0.52, rw * 0.46) : Math.min((b.h - 2 * pad) * 0.46, rw * 0.42);
    const tw = oval ? Math.min(rw, th * 2.2) : rw;
    preco = { x: rx + (rw - tw) / 2, y: b.y + b.h - pad - th, w: tw, h: th };
  }
  out.push({ ...imagem(`Produto ${n}`, p.imagem?.url ?? '', foto.x, foto.y, foto.w, foto.h, { ajuste: 'conter', focoX: 50, focoY: vertical ? 100 : 50, sombra: null }), animacao: ani('zoom', atraso + 0.15, 0.55) });
  const nome = nomeDoProduto(p.nome, { ...nomeB, alinhamento: vertical ? 'center' : 'left' });
  out.push({ ...nome, nome: `Nome do produto ${n}`, ...(col.corNome ? { cor: col.corNome } : {}), sombra: col.corNome ? null : { cor: col.sombraNome, desfoque: 10, dx: 0, dy: 4 }, animacao: ani('subir', atraso + 0.3, 0.5) } as Camada);
  out.push(...etiquetaDePreco(preco, p, col.etiqueta).map((c) => ({ ...nomear(c), animacao: ani('zoom', atraso + 0.45, 0.5) })));
  return out;
}

/** Os produtos de UMA área numa grade completa, preenchendo toda a área: poucos produtos ficam grandes; muitos, menores. */
function produtosDaColuna(ps: Produto[], col: ColunaDoEncarte, g: GradeDaArea, numero: () => number, atraso0: number): Camada[] {
  const gap = 16;
  const cw = (col.w - gap * (g.cols - 1)) / g.cols;
  const ch = (col.h - gap * (g.rows - 1)) / g.rows;
  return ps.flatMap((p, i) => celula(p, { x: col.x + (i % g.cols) * (cw + gap), y: col.y + Math.floor(i / g.cols) * (ch + gap), w: cw, h: ch }, col, numero(), atraso0 + i * 0.25));
}

/** A logo do cliente: recortada (PNG sem fundo, redonda, vetor) fica solta com sombra; com fundo, vai num cartão. */
function camadasDaLogo(l: LogoDoCliente, b: Caixa): Camada[] {
  const s = Math.min(b.w / l.largura, b.h / l.altura);
  const w = l.largura * s, h = l.altura * s;
  const x = b.x + (b.w - w) / 2, y = b.y + (b.h - h) / 2;
  if (l.recortada) return [{ ...imagem('Sua logo', l.url, b.x, b.y, b.w, b.h, { ajuste: 'conter', sombra: { cor: 'rgba(0,0,0,.45)', desfoque: 26, dx: 0, dy: 12 } }), animacao: ani('zoom', 0.1, 0.6) }];
  const m = 12, raio = Math.round(Math.min(w, h) * 0.12);
  const iw = w - 2 * m, ih = h - 2 * m;
  return [
    { ...forma('Sua logo — cartão', x, y, w, h, { cor: '#ffffff', raio: raio + m, borda: { cor: '#ffd21f', largura: 5 }, sombra: { cor: 'rgba(0,0,0,.4)', desfoque: 24, dx: 0, dy: 10 } }), animacao: ani('zoom', 0.1, 0.6) },
    { ...imagem('Sua logo', l.url, x + m, y + m, iw, ih, { raio }), animacao: ani('zoom', 0.1, 0.6) },
  ];
}

const ICONE_FONE = '/studio/encartes-oficiais/icone-whatsapp.svg';
const ICONE_LOCAL = '/studio/encartes-oficiais/icone-local.svg';
/**
 * F-245 — contatos como na referência do dono: ícone verde com o telefone e ícone de localização com o endereço, centralizados
 * na faixa: lado a lado quando ela é baixa e um embaixo do outro quando é alta. O endereço usa até 2 linhas.
 */
// ───── F-430: Feirinha do Hortifrúti fiel à referência do dono ─────
// Caixas medidas nos fundos de cada formato (placa roxa e oval branco já desenhados no fundo; nada é esticado).
interface FixosDaFeirinha { placa: Caixa; oval: Caixa; faixa: Caixa; painel: Caixa }
const FEIRINHA: Partial<Record<FormatoArte, FixosDaFeirinha>> = {
  'a4': { placa: { x: 23, y: 117, w: 280, h: 263 }, oval: { x: 955, y: 117, w: 263, h: 172 }, faixa: { x: 300, y: 432, w: 640, h: 140 }, painel: { x: 40, y: 588, w: 1160, h: 916 } },
  'a4-h': { placa: { x: 16, y: 55, w: 199, h: 203 }, oval: { x: 653, y: 45, w: 218, h: 140 }, faixa: { x: 232, y: 120, w: 405, h: 180 }, painel: { x: 690, y: 198, w: 1050, h: 926 } },
  '16:9': { placa: { x: 21, y: 43, w: 273, h: 252 }, oval: { x: 759, y: 47, w: 239, h: 149 }, faixa: { x: 318, y: 140, w: 415, h: 170 }, painel: { x: 1010, y: 24, w: 890, h: 956 } },
  '9:16': { placa: { x: 17, y: 85, w: 260, h: 235 }, oval: { x: 828, y: 111, w: 239, h: 162 }, faixa: { x: 230, y: 362, w: 620, h: 116 }, painel: { x: 30, y: 490, w: 1020, h: 1062 } },
};
const SOMBRA_FEIRINHA = { cor: 'rgba(0,0,0,.45)', desfoque: 8, dx: 0, dy: 3 };
/** Maior tamanho de letra em que as linhas cabem na caixa (largura e altura), já contando a escala de cada linha. */
function tamanhoQueCabe(linhas: string[], escalas: number[], fonte: string, peso: number, w: number, h: number, entrelinha: number): number {
  const larg = Math.max(...linhas.map((l, i) => larguraDoTexto(l, fonte, 100, peso) * (escalas[i] ?? 1))) / 100;
  const alt = escalas.reduce((a, b) => a + b, 0) * entrelinha;
  return Math.max(10, Math.floor(Math.min(w / larg, h / alt)));
}
/** Texto centrado (horizontal e vertical) numa caixa, no maior tamanho que cabe. */
function textoCentrado(nome: string, linhas: string[], cx: number, cy: number, w: number, h: number, o: Partial<CamadaTexto> & { fonte: string; peso?: number }) {
  const esc = o.escalaLinhas ?? linhas.map(() => 1), ent = o.entrelinha ?? 1.05;
  const tam = tamanhoQueCabe(linhas, esc, o.fonte, o.peso ?? 400, w, h, ent);
  const t = texto(nome, linhas.join('\n'), cx - w / 2, 0, w, { alinhamento: 'center', entrelinha: ent, tamanho: tam, ...o });
  return { ...t, y: Math.round(cy - t.h / 2) };
}
function camadasDeFundoDaFeirinha(x: FixosDaFeirinha): Camada[] {
  const { painel } = x;
  return [
    { ...forma('Painel dos produtos', painel.x, painel.y, painel.w, painel.h, { cor: 'rgba(255,250,235,.93)', raio: 30, borda: { cor: '#f5c518', largura: 5 }, sombra: { cor: 'rgba(0,0,0,.35)', desfoque: 18, dx: 0, dy: 6 } }), animacao: ani('surgir', 0.15, 0.5) },
  ];
}
/** Textos da placa roxa e do oval: vêm DEPOIS da logo grande, para nunca ficarem escondidos por ela. */
function textosDaFeirinha(x: FixosDaFeirinha): Camada[] {
  const { placa, oval } = x;
  return [
    // texto da placa roxa: centrado no corpo da placa (acima da ponta), inclinado como a placa
    { ...textoCentrado('Texto da placa', ['Qualidade', 'e preço baixo', 'é aqui!'], placa.x + placa.w * 0.48, placa.y + placa.h * 0.44, placa.w * 0.74, placa.h * 0.58,
      { fonte: 'poppins', peso: 900, cor: '#ffffff', corUltimaLinha: '#ffd21f', escalaLinhas: [1, 1, 1.15], sombra: SOMBRA_FEIRINHA }), rot: -6, animacao: ani('zoom', 0.05, 0.5) },
    // texto do oval branco: exatamente no centro do oval
    { ...textoCentrado('Texto do oval', ['SACOLÃO', 'FRESQUINHO'], oval.x + oval.w / 2, oval.y + oval.h / 2, oval.w * 0.8, oval.h * 0.72,
      { fonte: 'anton', cor: '#2c9a27', coresLinhas: ['#2c9a27', '#5b21b6'], escalaLinhas: [1.15, 0.85] }), animacao: ani('zoom', 0.1, 0.5) },
  ];
}
function faixaDeMadeira(r: Caixa): Camada[] {
  return [
    { ...forma('Faixa de madeira', r.x, r.y, r.w, r.h, { cor: 'rgba(96,52,16,.9)', raio: Math.round(r.h * 0.18), borda: { cor: '#f5c518', largura: 4 }, sombra: { cor: 'rgba(0,0,0,.4)', desfoque: 12, dx: 0, dy: 4 } }), animacao: ani('surgir', 0.2, 0.5) },
    { ...textoCentrado('Faixa de madeira — texto', ['QUALIDADE FRESQUINHA', 'TODOS OS DIAS PRA VOCÊ!'], r.x + r.w / 2, r.y + r.h / 2, r.w * 0.9, r.h * 0.8,
      { fonte: 'anton', cor: '#ffffff', coresLinhas: ['#ffffff', '#ffd21f'], escalaLinhas: [1, 0.82], sombra: SOMBRA_FEIRINHA }), animacao: ani('subir', 0.25, 0.5) },
  ];
}
/** Rodapé roxo SEMPRE presente: endereço, WhatsApp e formas de pagamento (sem dados reais inventados). */
function rodapeDaFeirinha(r: Caixa, d: DadosDoEncarte): Camada[] {
  // preenchido: camadas com os nomes de sempre (Telefone, Endereço); vazio: modelo de exemplo, editável
  const endDado = d.endereco?.trim(), telDado = d.telefone?.trim();
  const end = endDado || 'Seu endereço aqui';
  const tel = telDado || '(00) 00000-0000';
  const cy = r.y + r.h / 2, ic = Math.round(r.h * 0.44), vao = Math.round(ic * 0.25), m = Math.round(r.w * 0.02);
  const out: Camada[] = [{ ...forma('Rodapé', r.x, r.y, r.w, r.h, { cor: '#4b1a9c', borda: { cor: '#f5c518', largura: 4 } }), animacao: ani('subir', 0.35, 0.5) }];
  const zona = (ini: number, fim: number) => ({ x: r.x + r.w * ini, w: r.w * (fim - ini) });
  // F-434: o endereço nunca fica maior que o telefone (no máximo 85% do tamanho dele)
  const tamTel = tamanhoQueCabe([tel], [1], 'anton', 400, zona(0.01, 0.3).w - ic - vao, r.h * 0.5, 1.05);
  const contato = (z: { x: number; w: number }, icone: string, nomeIcone: string, nome: string, t: string, fonte: string, peso: number, atraso: number, teto = Infinity) => {
    const wt = z.w - ic - vao;
    const tx0 = textoCentrado(nome, [t], 0, cy, wt, r.h * 0.5, { fonte, peso, cor: '#ffffff', alinhamento: 'left', caber: true, sombra: SOMBRA_FEIRINHA });
    const tx = tx0.tamanho > teto ? textoCentrado(nome, [t], 0, cy, wt, r.h * 0.5, { fonte, peso, cor: '#ffffff', alinhamento: 'left', caber: true, sombra: SOMBRA_FEIRINHA, tamanho: Math.floor(teto) }) : tx0;
    const largReal = Math.min(wt, larguraDoTexto(t, fonte, tx.tamanho, peso) + 8);
    const x0 = z.x + (z.w - (ic + vao + largReal)) / 2;
    out.push({ ...imagem(nomeIcone, icone, x0, cy - ic / 2, ic, ic, { ajuste: 'conter' }), animacao: ani('zoom', atraso, 0.5) },
      { ...tx, x: Math.round(x0 + ic + vao), w: Math.round(largReal), animacao: ani('subir', atraso, 0.5) });
  };
  // telefone à esquerda e endereço ao lado, como nos demais encartes
  contato(zona(0.01, 0.3), ICONE_FONE, telDado ? 'Ícone do telefone' : 'Rodapé — ícone do WhatsApp', telDado ? 'Telefone' : 'Rodapé — telefone', tel, 'anton', 400, 0.45);
  contato(zona(0.3, 0.66), ICONE_LOCAL, endDado ? 'Ícone do endereço' : 'Rodapé — ícone do endereço', endDado ? 'Endereço' : 'Rodapé — endereço', end, 'poppins', 800, 0.5, tamTel * 0.85);
  const z = zona(0.67, 0.99), my = Math.round(r.h * 0.14);
  out.push({ ...forma('Rodapé — caixa de pagamento', z.x, r.y + my, z.w - m / 2, r.h - 2 * my, { cor: 'rgba(255,255,255,.14)', raio: 14, borda: { cor: '#f5c518', largura: 3 } }), animacao: ani('surgir', 0.55, 0.5) },
    { ...textoCentrado('Rodapé — aceitamos', ['ACEITAMOS:', 'VISA · elo · Mastercard · pix'], z.x + (z.w - m / 2) / 2, cy, (z.w - m / 2) * 0.9, (r.h - 2 * my) * 0.82,
      { fonte: 'poppins', peso: 800, cor: '#ffffff', coresLinhas: ['#ffd21f', '#ffffff'], escalaLinhas: [0.85, 1] }), animacao: ani('subir', 0.6, 0.5) });
  return out;
}

// ───── F-431: Roleta de Ofertas ─────
// Caixas medidas no fundo de cada formato: miolo do cartão vermelho (data) e papel rasgado (frase, inclinado como o papel).
const ROLETA: Partial<Record<FormatoArte, { data: Caixa; papel: Caixa }>> = {
  'a4': { data: { x: 48, y: 421, w: 266, h: 121 }, papel: { x: 1000, y: 266, w: 206, h: 128 } },
  '9:16': { data: { x: 46, y: 394, w: 244, h: 80 }, papel: { x: 851, y: 258, w: 200, h: 136 } },
  '16:9': { data: { x: 56, y: 838, w: 272, h: 120 }, papel: { x: 276, y: 385, w: 240, h: 160 } },
  '4:5': { data: { x: 42, y: 367, w: 232, h: 105 }, papel: { x: 871, y: 232, w: 179, h: 112 } },
};
function textosDaRoleta(x: { data: Caixa; papel: Caixa }): Camada[] {
  const { data, papel } = x;
  return [
    { ...textoCentrado('Data da promoção', ['OFERTAS VÁLIDAS', 'DE 00/00 A 00/00'], data.x + data.w / 2, data.y + data.h / 2, data.w * 0.9, data.h * 0.78,
      { fonte: 'anton', cor: '#ffffff', coresLinhas: ['#ffffff', '#ffd21f'], escalaLinhas: [0.85, 1] }), animacao: ani('zoom', 0.1, 0.5) },
    { ...textoCentrado('Frase do papel', ['Qualidade e', 'preço baixo', 'é aqui!'], papel.x + papel.w / 2, papel.y + papel.h / 2, papel.w * 0.82, papel.h * 0.8,
      { fonte: 'poppins', peso: 900, cor: '#1a1a1a', corUltimaLinha: '#c8102e', escalaLinhas: [1, 1, 1.1] }), rot: -15, animacao: ani('zoom', 0.15, 0.5) },
  ];
}
// ───── F-432: Açougue ─────
// O fundo não traz cartão de data: o cartão (vermelho, borda amarela, como nos outros encartes) é uma camada sobre a borda do cartão branco.
const ACOUGUE: Partial<Record<FormatoArte, { data: Caixa }>> = {
  'a4': { data: { x: 410, y: 668, w: 420, h: 104 } },
  '9:16': { data: { x: 330, y: 756, w: 420, h: 96 } },
  '16:9': { data: { x: 1178, y: 100, w: 420, h: 88 } },
};
function cartaoDaData(data: Caixa): Camada[] {
  return [
    { ...forma('Cartão da data', data.x, data.y, data.w, data.h, { cor: '#c8102e', raio: 18, borda: { cor: '#ffd21f', largura: 5 } }), animacao: ani('zoom', 0.05, 0.5) },
    { ...textoCentrado('Data da promoção', ['OFERTAS VÁLIDAS', 'DE 00/00 A 00/00'], data.x + data.w / 2, data.y + data.h / 2, data.w * 0.86, data.h * 0.74,
      { fonte: 'anton', cor: '#ffffff', coresLinhas: ['#ffffff', '#ffd21f'], escalaLinhas: [0.85, 1] }), animacao: ani('zoom', 0.1, 0.5) },
  ];
}
/** Rodapé branco do fundo em 3 partes editáveis: endereço, contato e formas de pagamento (sem dados inventados). */
function rodapeDaRoleta(r: Caixa, d: DadosDoEncarte): Camada[] {
  const endDado = d.endereco?.trim(), telDado = d.telefone?.trim();
  const end = endDado || 'Seu endereço aqui', tel = telDado || '(00) 00000-0000';
  const cor = '#8a0010', cy = r.y + r.h / 2, ic = Math.round(r.h * 0.58), vao = Math.round(ic * 0.25);
  const out: Camada[] = [];
  const zona = (ini: number, fim: number) => ({ x: r.x + r.w * ini, w: r.w * (fim - ini) });
  // F-434: endereço e pagamento nunca ficam maiores que o telefone (no máximo 85% do tamanho dele)
  const tamTel = tamanhoQueCabe([tel], [1], 'anton', 400, zona(0.42, 0.68).w * 0.94 - ic - vao, r.h * 0.5, 1.05);
  const parte = (z: { x: number; w: number }, icone: string | null, nomeIcone: string, nome: string, t: string, fonte: string, peso: number, atraso: number, teto = Infinity) => {
    const larg = icone ? ic + vao : 0, wt = z.w * 0.94 - larg;
    const tx0 = textoCentrado(nome, [t], 0, cy, wt, r.h * 0.5, { fonte, peso, cor, alinhamento: 'left', caber: true });
    const tx = tx0.tamanho > teto ? textoCentrado(nome, [t], 0, cy, wt, r.h * 0.5, { fonte, peso, cor, alinhamento: 'left', caber: true, tamanho: Math.floor(teto) }) : tx0;
    const largReal = Math.min(wt, larguraDoTexto(t, fonte, tx.tamanho, peso) + 8);
    const x0 = z.x + (z.w - (larg + largReal)) / 2;
    if (icone) out.push({ ...imagem(nomeIcone, icone, x0, cy - ic / 2, ic, ic, { ajuste: 'conter' }), animacao: ani('zoom', atraso, 0.5) });
    out.push({ ...tx, x: Math.round(x0 + larg), w: Math.round(largReal), animacao: ani('subir', atraso, 0.5) });
  };
  const divisoria = (fr: number) => {
    const x = r.x + r.w * fr, h = Math.round(r.h * 0.6);
    out.push({ ...forma('Rodapé — divisória', x - 1, cy - h / 2, 3, h, { cor: '#e3141f' }), animacao: ani('surgir', 0.5, 0.4) });
  };
  // 1º endereço, 2º contato, 3º formas de pagamento
  parte(zona(0, 0.42), ICONE_LOCAL, endDado ? 'Ícone do endereço' : 'Rodapé — ícone do endereço', endDado ? 'Endereço' : 'Rodapé — endereço', end, 'poppins', 800, 0.45, tamTel * 0.85);
  divisoria(0.42);
  parte(zona(0.42, 0.68), ICONE_FONE, telDado ? 'Ícone do telefone' : 'Rodapé — ícone do WhatsApp', telDado ? 'Telefone' : 'Rodapé — telefone', tel, 'anton', 400, 0.5);
  divisoria(0.68);
  parte(zona(0.68, 1), null, '', 'Rodapé — formas de pagamento', 'Aceitamos: Pix · Cartões · Dinheiro', 'poppins', 800, 0.55, tamTel * 0.85);
  return out;
}

function camadasDoRodape(e: EncarteOficial, r: Caixa, d: DadosDoEncarte): Camada[] {
  const tel = d.telefone?.trim(), end = d.endereco?.trim();
  if (!tel && !end) return [];
  const emLinha = r.h < 160;
  const icone = Math.round(emLinha ? r.h * 0.62 : r.h * 0.3), vao = Math.round(icone * 0.22);
  const tTel = Math.round(emLinha ? r.h * 0.5 : r.h * 0.3);
  const sombra = e.sombraContato ? { cor: 'rgba(0,30,90,.7)', desfoque: 6, dx: 0, dy: 3 } : null;
  const wTelTexto = tel ? larguraDoTexto(tel, 'anton', tTel) + 8 : 0;
  const wTel = tel ? icone + vao + wTelTexto : 0;
  const espaco = tel && end ? Math.round(r.w * 0.04) : 0;
  // o endereço diminui até caber em 2 linhas no que sobra da faixa
  const larguraEnd = Math.max(120, (emLinha ? r.w - wTel - espaco : r.w) - icone - vao);
  let tEnd = Math.round(emLinha ? r.h * 0.3 : r.h * 0.18);
  const textoEnd = (x: number) => texto('Endereço', end ?? '', x, 0, larguraEnd, { fonte: 'poppins', peso: 800, tamanho: tEnd, maiusculas: true, alinhamento: 'left', cor: e.corEndereco, entrelinha: 1.1, sombra });
  const alturaEnd = emLinha ? r.h : r.h * 0.46;
  while (end && textoEnd(0).h > alturaEnd && tEnd > 16) tEnd -= 2;
  const wEndTexto = end ? Math.min(larguraEnd, larguraDoTexto(end.toUpperCase(), 'poppins', tEnd, 800) + 8) : 0;
  const wEnd = end ? icone + vao + wEndTexto : 0;
  const out: Camada[] = [];
  const telefone = (x: number, cy: number) => {
    const t = texto('Telefone', tel!, x + icone + vao, 0, wTelTexto, { fonte: 'anton', tamanho: tTel, alinhamento: 'left', cor: e.corTelefone, entrelinha: 1.1, sombra });
    out.push({ ...imagem('Ícone do telefone', ICONE_FONE, x, cy - icone / 2, icone, icone, { ajuste: 'conter' }), animacao: ani('zoom', 0.4, 0.5) }, { ...t, y: cy - t.h / 2, animacao: ani('subir', 0.4, 0.5) });
  };
  const endereco = (x: number, cy: number) => {
    const t = { ...textoEnd(x + icone + vao), w: wEndTexto };
    out.push({ ...imagem('Ícone do endereço', ICONE_LOCAL, x, cy - icone / 2, icone, icone, { ajuste: 'conter' }), animacao: ani('zoom', 0.55, 0.5) }, { ...t, y: cy - t.h / 2, animacao: ani('subir', 0.55, 0.5) });
  };
  if (emLinha) {
    let x = r.x + (r.w - (wTel + espaco + wEnd)) / 2;
    const cy = r.y + r.h / 2;
    if (tel) { telefone(x, cy); x += wTel + espaco; }
    if (end) endereco(x, cy);
  } else {
    const cx = r.x + r.w / 2;
    if (tel) telefone(cx - wTel / 2, end ? r.y + r.h * 0.3 : r.y + r.h / 2);
    if (end) endereco(cx - wEnd / 2, tel ? r.y + r.h * 0.74 : r.y + r.h / 2);
  }
  return out;
}

/** A arte do encarte oficial com os produtos, a logo e os contatos do cliente. */
export function documentoDoEncarteOficial(e: EncarteOficial, produtos: Produto[], d: DadosDoEncarte = {}, formato?: FormatoArte): Documento {
  const f = formato && e.formatos[formato] ? formato : formatosDoEncarte(e)[0];
  const lay = layoutDoEncarte(e, f);
  const { w: W, h: H } = TAMANHO_DOC[f];
  // F-278: o fundo não traz mais a caixa "SUA LOGO AQUI" nem os ícones: os dois são elementos que se arrastam e se editam
  const c: Camada[] = [{ ...imagem('Fundo oficial', lay.fundoLimpo, 0, 0, W, H), bloqueada: true }];
  // F-248: a logo do encarte é uma camada (troca pela pasta Logos e fica nítida em qualquer tamanho)
  const logoTitulo = d.logoDoEncarte ?? e.logoPadrao;
  const fixos = e.feirinha ? FEIRINHA[f] : undefined;
  if (fixos) c.push(...camadasDeFundoDaFeirinha(fixos));
  // F-286: nos segmentos a logo é EDITÁVEL (textos e o círculo para a logo do cliente); a logo escolhida na pasta Logos vale inteira
  // F-428: logo de promoção do dono como padrão do segmento (hortifrúti = Feirinha) vale inteira, como imagem trocável
  if (!d.logoDoEncarte && ehSegmentoComLogoEditavel(e.segmento) && !e.logoPadrao.id.startsWith('promocao-')) c.push(...camadasDaLogoDoSegmento(e.segmento, lay.titulo));
  else c.push({ ...imagem('Logo do encarte', logoTitulo.url, lay.titulo.x, lay.titulo.y, lay.titulo.w, lay.titulo.h, { ajuste: 'conter' }), animacao: ani('zoom', 0, 0.6) });
  if (fixos) c.push(...faixaDeMadeira(fixos.faixa), ...textosDaFeirinha(fixos));
  const roleta = e.roleta ? ROLETA[f] : undefined;
  if (roleta) c.push(...textosDaRoleta(roleta));
  const acougue = e.acougue ? ACOUGUE[f] : undefined;
  if (acougue) c.push(...cartaoDaData(acougue.data));
  if (d.logo) c.push(...camadasDaLogo(d.logo, lay.logo));
  else c.push({ ...vagaDaLogo(lay.logo.x, lay.logo.y, lay.logo.w, lay.logo.h), animacao: ani('zoom', 0.1, 0.6) });
  if (lay.redes) c.push({ ...redesSociais(lay.redes.x, lay.redes.y, lay.redes.w, lay.redes.h, e.corRedes ?? '#1046c8'), animacao: ani('subir', 0.2, 0.5) });
  // F-244: grade completa e inteligente para a quantidade escolhida (vale para todo fundo oficial novo)
  // F-489: no vídeo entram TODOS os produtos da pessoa (com 3, 5 ou 7, a grade completa deixava um de fora sem avisar)
  const lista = d.todos ? produtos.slice(0, MAX_DE_PRODUTOS) : produtos.slice(0, quantidadeCompleta(d.quantos ?? QUANTIDADE_PADRAO, produtos.length));
  // F-430: Feirinha = UMA grade de 4 colunas (4×4 com 16 produtos), como na referência do dono
  const plano: GradeDaArea[] = planejarAreas(lay.colunas, lista.length, lay.cartao);
  const grupos = dividirPorCotas(lista, plano.map((g) => g.n));
  let n = 0;
  grupos.forEach((ps, k) => c.push(...produtosDaColuna(ps, lay.colunas[k], plano[k], () => ++n, 0.3 + k * 0.12)));
  c.push(...(fixos ? rodapeDaFeirinha(lay.rodape, d) : e.roleta || e.acougue ? rodapeDaRoleta(lay.rodape, d) : camadasDoRodape(e, lay.rodape, d)));
  if (e.aviso && lay.aviso) c.push({ ...avisoLegal(e.aviso, lay.aviso), animacao: ani('surgir', 0.5, 0.5) });
  // F-296: o fundo do documento é a cor DESTE encarte (antes era o azul do Mega Oferta em todos)
  return { versao: 2, formato: f, fundo: e.corTema ?? '#1e3fd0', corTema: e.corTema ?? '#1e3fd0', camadas: c, video: { duracao: 8 } };
}
