// F-438/F-439: CRIAR VÍDEO POR SEGMENTO (o cliente escolhe o segmento, depois o palco ou o encarte).
// REGRA DO DONO (20/12/2026): nada de modelo de apresentação novo. O vídeo usa SÓ os PALCOS DE OFERTAS e os ENCARTES que já
// existem no Studio, no formato dos vídeos das referências (abertura e fim com frase 3D editável, troca com impacto e música).
// O nome do produto continua na regra do palco: sempre em cima do produto, a uma distância média, com a letra padrão.
// Nunca foto de banco, logo feita pelo sistema ou marca de concorrente.
import { efeitoReal, imagem, TAMANHO_DOC, type Camada, type FormatoDoc } from '../documento';
import { coreografia, duracaoDoVideo, temAnimacao, type TipoDeAnimacao } from '../animacao';
import { capaDoEncarte, capaDoPalco, type CapaEmVideo } from '../capasEmVideo';
import { documentoDoEncarteOficial, encartesDoSegmento, formatosDoEncarte } from '../encartesOficiais';
import type { LogoDaPasta } from '../logos';
import { LOGOS_DE_PROMOCAO } from '../logosDePromocao';
import { DURACAO_DA_SUBIDA, SONS, type ImpactoDoPalco, type SomNoVideo } from '../impacto';
import { EFEITOS_DO_PALCO, fundosDoSegmento, projetoDoCarrossel, type EstiloDeBalao, type MovimentoDoPalco, type OpcoesDoPalco, type ProdutoNoPalco, type SegmentoDoStudio } from '../palco';
import type { EfeitoDeTela } from '../efeitosDeTela';
import { duracaoDoClipe, inicios, transicaoEntre, type ProjetoDeVideo, type TipoDeTransicao } from './linha';

export interface ModeloDeVideo { id: string; nome: string; descricao: string; formato: '9:16'; tipo: 'palco' | 'encarte' | 'estilo'; capa: CapaEmVideo | null;
  /** F-442: quantos produtos o modelo usa (sem: todos) e se o meio é um encarte animado */
  produtos?: number; comEncarte?: boolean }

interface Arte { src: string; w: number; h: number }
interface ProdutoDeExemplo extends Arte { nome: string; preco: number; unidade: string }
export interface SegmentoDeVideo {
  id: string; nome: string; trilha?: SegmentoDoStudio;
  logos: Arte[]; produtos: ProdutoDeExemplo[];
  frase: string; vantagens: string[]; chamada: string; aviso?: string;
}
const l = (arquivo: string, w: number, h: number): Arte => ({ src: `/studio/logos/promocao/${arquivo}`, w, h });
const r = (arquivo: string, w: number, h: number, nome: string, preco: number, unidade = 'UN'): ProdutoDeExemplo => ({ src: `/studio/recortes/${arquivo}.webp`, w, h, nome, preco, unidade });

export const SEGMENTOS_DE_VIDEO: SegmentoDeVideo[] = [
  {
    id: 'mercado', nome: 'Mercado e supermercado', trilha: 'mercado',
    logos: [l('super-ofertas-4d2f5eae.png', 1270, 1239), l('sempre-o-menor-preco-5bacc346.png', 1266, 1242)],
    produtos: [
      r('arroz', 388, 600, 'Arroz Camil 5 kg', 24.90),
      r('cafe', 363, 600, 'Café Pilão 500 g', 14.90),
      r('oleo', 160, 600, 'Óleo de soja Liza 1 L', 6.90),
      r('leite', 361, 600, 'Leite integral Italac 1 L', 4.90),
    ],
    frase: 'OFERTAS\nIMPERDÍVEIS', vantagens: ['PREÇO BAIXO', 'TODO DIA', 'CESTA CHEIA'], chamada: 'ENCHA O CARRINHO\nGASTANDO MENOS',
  },
  {
    id: 'acougue', nome: 'Açougue', trilha: 'acougue',
    logos: [l('ofertao-da-carne-7f1c0a06.png', 1536, 1024), l('festival-acougue-40230890.png', 1536, 1024)],
    produtos: [
      r('picanha', 298, 456, 'Picanha fatiada Masterboi', 59.90, 'KG'),
      r('costela', 458, 474, 'Costela', 29.90, 'KG'),
      r('alcatra', 353, 600, 'Alcatra', 44.90, 'KG'),
      r('linguica', 406, 600, 'Linguiça calabresa Pif Paf', 19.90, 'KG'),
    ],
    frase: 'CARNE FRESCA\nTODO DIA', vantagens: ['CARNE FRESCA', 'CORTE NA HORA', 'PREÇO BAIXO'], chamada: 'O CHURRASCO\nCOMEÇA AQUI',
  },
  {
    id: 'hortifruti', nome: 'Quitanda e hortifrúti', trilha: 'hortifruti',
    logos: [l('feirinha-do-hortifruti-verde-amarelo-00827ea7.png', 1774, 887)],
    produtos: [
      r('suco-laranja', 184, 600, 'Suco de laranja The Natural One 900 ml', 9.90),
      r('suco-laranja-2', 188, 600, 'Suco de laranja Del Valle', 8.90),
      r('suco-laranja-3', 202, 600, 'Suco de laranja Momento 900 ml', 12.90),
    ],
    frase: 'TUDO FRESQUINHO\nPRA VOCÊ', vantagens: ['FRESQUINHO', 'DIRETO DA ROÇA', 'PREÇO DE FEIRA'], chamada: 'A FEIRA COMPLETA\nESTÁ AQUI',
  },
  {
    id: 'farmacia', nome: 'Farmácia e drogaria', trilha: 'farmacia',
    logos: [l('melhor-preco-da-cidade-53e5ded2.png', 1536, 1024), l('mega-oferta-verde-02cdfc26.png', 1230, 1278)],
    produtos: [
      r('hidrat', 228, 600, 'Hidratante Flor de Ypê 400 ml', 19.90),
      r('shampoo', 219, 600, 'Shampoo Fructis 400 ml', 16.90),
      r('dental', 600, 205, 'Creme dental Colgate Total', 5.90),
      r('fralda', 600, 456, 'Fralda Babysec Premium XG', 39.90),
    ],
    frase: 'CUIDE DE VOCÊ\nPAGANDO MENOS', vantagens: ['HIGIENE', 'BELEZA', 'BEM-ESTAR'], chamada: 'SAÚDE E ECONOMIA\nNO MESMO LUGAR', aviso: 'Imagens ilustrativas · Ofertas válidas enquanto durarem os estoques.',
  },
  {
    id: 'padaria', nome: 'Padaria e confeitaria', trilha: 'padaria',
    logos: [l('oferta-do-dia-c4332d5c.png', 1536, 1024), l('show-de-ofertas-4af6fa6b.png', 1462, 1076)],
    produtos: [
      r('pao', 184, 600, 'Pão de hambúrguer Pullman', 8.90),
      r('bolo', 259, 600, 'Bolo Bauducco com chocolate', 18.90),
      r('bolo-chocolate', 506, 600, 'Bolo de laranja Seven Boys 280 g', 24.90),
      r('panetone', 597, 600, 'Panetone Casa Suíça 500 g', 19.90),
    ],
    frase: 'QUENTINHO\nTODA HORA', vantagens: ['FEITO NA HORA', 'TODO DIA', 'QUENTINHO'], chamada: 'O CAFÉ DA MANHÃ\nCOMEÇA AQUI',
  },
  {
    id: 'lanches', nome: 'Lanches, pizza e sorvete', trilha: 'padaria',
    logos: [l('oferta-do-dia-c4332d5c.png', 1536, 1024), l('show-de-ofertas-4af6fa6b.png', 1462, 1076)],
    produtos: [
      r('hamburguer', 542, 297, 'Hambúrguer bovino Pif Paf 672 g', 19.90),
      r('pizza', 481, 543, 'Pizza de frango Pif Paf', 39.90),
      r('sorvete-pote', 600, 411, 'Sorvete Kibon Cremosíssimo', 24.90),
      r('sorvete-cone', 239, 600, 'Cornetto morango', 6.90),
    ],
    frase: 'BATEU A FOME?\nPEÇA AGORA', vantagens: ['FEITO NA HORA', 'BEM RECHEADO', 'ENTREGA RÁPIDA'], chamada: 'PEÇA JÁ\nO SEU',
  },
  {
    id: 'adega', nome: 'Adega e bebidas', trilha: 'adega',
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
    id: 'suplementos', nome: 'Suplementos e academia', trilha: 'suplementos',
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
    id: 'pet', nome: 'Pet shop', trilha: 'pet',
    logos: [l('preco-baixo-pet-f875896e.png', 1536, 1024)],
    produtos: [
      r('racao', 334, 600, 'Ração', 89.90),
      r('pedigree', 474, 600, 'Ração para cães', 69.90),
      r('whiskas', 344, 600, 'Ração para gatos', 59.90),
    ],
    frase: 'SEU PET\nMERECE O MELHOR', vantagens: ['RAÇÃO', 'CUIDADO', 'CARINHO'], chamada: 'TUDO PRO SEU PET\nEM UM SÓ LUGAR',
  },
  {
    id: 'beleza', nome: 'Beleza e perfumaria', trilha: 'beleza',
    logos: [l('semana-das-ofertas-fc0948f5.png', 1536, 1024), l('mega-oferta-roxa-09956610.png', 1273, 1236)],
    produtos: [
      r('perfume', 484, 458, 'Perfume', 99.90),
      r('batom', 247, 600, 'Batom', 19.90),
      r('esmalte', 184, 600, 'Esmalte', 5.90),
      r('shampoo', 219, 600, 'Shampoo Fructis 400 ml', 16.90),
    ],
    frase: 'FIQUE AINDA\nMAIS LINDA', vantagens: ['PERFUMES', 'MAQUIAGEM', 'CABELOS'], chamada: 'A SUA BELEZA\nCOMEÇA AQUI',
  },
  {
    id: 'moda', nome: 'Moda, calçados e ótica', trilha: 'moda',
    logos: [l('saldao-de-ofertas-068df05f.png', 1269, 1240), l('mega-oferta-vermelha-0fd2baf7.png', 1284, 1225)],
    produtos: [],
    frase: 'RENOVE O SEU\nVISUAL', vantagens: ['NOVA COLEÇÃO', 'TODOS OS TAMANHOS', 'PARCELE SUA COMPRA'], chamada: 'VENHA PROVAR\nHOJE MESMO',
  },
  {
    id: 'eletronicos', nome: 'Eletrônicos e celulares', trilha: 'eletronicos',
    logos: [l('mega-oferta-azul-18e44190.png', 1271, 1237), l('operacao-detona-preco-315e4507.png', 1207, 1303)],
    produtos: [],
    frase: 'TECNOLOGIA\nCOM PREÇO BAIXO', vantagens: ['CELULARES', 'ACESSÓRIOS', 'ASSISTÊNCIA'], chamada: 'TROQUE O SEU\nAPARELHO HOJE',
  },
  {
    id: 'construcao', nome: 'Material de construção e ferragens', trilha: undefined,
    logos: [l('saldao-de-ofertas-068df05f.png', 1269, 1240), l('operacao-detona-preco-315e4507.png', 1207, 1303)],
    produtos: [],
    frase: 'TUDO PARA A SUA\nOBRA', vantagens: ['ENTREGA RÁPIDA', 'MATERIAL DE QUALIDADE', 'PARCELE SUA COMPRA'], chamada: 'CONSTRUA COM\nA GENTE HOJE',
  },
  {
    id: 'moveis', nome: 'Móveis e eletrodomésticos', trilha: undefined,
    logos: [l('mega-oferta-vermelha-0fd2baf7.png', 1284, 1225), l('saldao-de-ofertas-068df05f.png', 1269, 1240)],
    produtos: [],
    frase: 'SUA CASA NOVA\nCOM PREÇO BAIXO', vantagens: ['ENTREGA E MONTAGEM', 'PARCELE SEM JUROS', 'PRONTA ENTREGA'], chamada: 'VENHA ESCOLHER\nO SEU HOJE',
  },
  {
    id: 'servicos', nome: 'Serviços e qualquer outro negócio', trilha: undefined,
    logos: [l('melhor-preco-da-cidade-53e5ded2.png', 1536, 1024), l('inauguracao-nova-loja-aa776352.png', 1225, 1284)],
    produtos: [],
    frase: 'O QUE VOCÊ PRECISA\nESTÁ AQUI', vantagens: ['ATENDIMENTO RÁPIDO', 'QUALIDADE', 'PREÇO JUSTO'], chamada: 'FALE COM A GENTE\nHOJE MESMO',
  },
  {
    id: 'sobre-midia', nome: 'Sobre Mídia: cartazes, encartes e TV', trilha: 'eletronicos',
    logos: [l('super-ofertas-4d2f5eae.png', 1270, 1239), l('feirinha-do-hortifruti-verde-amarelo-00827ea7.png', 1774, 887), l('ofertao-da-carne-7f1c0a06.png', 1536, 1024), l('preco-baixo-pet-f875896e.png', 1536, 1024)],
    produtos: [],
    frase: 'CRIE O CARTAZ\nDA SUA LOJA', vantagens: ['CARTAZES', 'ENCARTES', 'VÍDEOS E TV'], chamada: 'PALCO DE OFERTAS\nPRONTO EM MINUTOS',
  },
];

const FORMATO: FormatoDoc = '9:16';
const daPasta = (s: SegmentoDeVideo): SegmentoDoStudio => s.trilha ?? 'mercado';
const acharSegmento = (seg: string) => SEGMENTOS_DE_VIDEO.find((s) => s.id === seg);

// F-442 (pedido do dono, 21/12/2026): OS MODELOS DE VÍDEO DE IMPACTO, estudados quadro a quadro nos vídeos de oferta que mais chamam
// atenção (@ofertasexpress.videos e os do robô dos concorrentes). Copia só o JEITO de editar: a logo ENTRANDO com peso (martelo,
// caindo do céu, chegando gigante), o IMPACTO REAL tomando a tela inteira bem no corte (fogo, vidro, onda de choque, explosão de
// cinema, confete), o estrondo em cada troca e o texto 3D. As peças são SÓ as do dono: logos de promoção da pasta, palcos/fundos,
// encartes e recortes do catálogo. Nunca a marca, a música ou a mídia deles.
export type TrocaDeImpacto = 'fogo' | 'cacos' | 'energia' | 'cinema' | 'explosao' | 'confete';
/** a filmagem que COBRE a tela no corte: o pico (s, na filmagem) cai exatamente no meio da troca, e a filmagem segue na cena nova */
interface ReceitaDaTroca { /** F-450: troca sem filmagem (o modelo monta a sua) */ semFilmagem?: boolean; /** F-462: só nas trocas de produto (o fechamento segue o dissolver) */ soProdutos?: boolean; efeito: string; pico: number; /** a filmagem começa deste segundo (pula o começo fraco) e quanto esticar para o alto */ desde?: number; esticado?: number; velocidade: number; escala: number; mistura?: 'chave' | 'screen' | 'lighter'; /** F-447: um véu de fogo na TELA TODA, mesclado (screen) por cima dos produtos, com esta opacidade */ brilho?: number; tipo: TipoDeTransicao; nome: string; /** F-445: o fogo nasce no chão e sobe (a caixa é a tela inteira) */ alto?: number; subida?: number; vida?: number; densa?: number; ancora?: 'baixo' }
export const TROCAS_DE_IMPACTO: Record<TrocaDeImpacto, ReceitaDaTroca> = {
  // F-445 (referência v24): o fogo NASCE EMBAIXO e sobe cobrindo o produto que sai; o novo surge no fogo, no MESMO fundo (sem zoom de tela)
  // quadro a quadro (v24, brilho medido): as labaredas sobem ~0,25 s antes do meio da troca e cobrem a tela no pico (0,15 s antes do
  // meio), o produto novo surge dentro delas e o fogo some ~0,3 s depois do meio (a filmagem deitada é ESTICADA para o alto, nítida, e começa do trecho forte)
  fogo: { efeito: 'parede-de-fogo', pico: 1.52, desde: 0.88, velocidade: 1.6, escala: 1, mistura: 'chave', tipo: 'dissolver', nome: 'Fogo subindo na troca', ancora: 'baixo', alto: 1.4, esticado: 2.2, subida: 0.15, vida: 0.7, densa: 2, brilho: 1.3 },
  cacos: { efeito: 'vidro-estilhacos', pico: 0.5, velocidade: 1, escala: 1.8, tipo: 'dissolver', nome: 'Troca de concreto', semFilmagem: true },
  energia: { efeito: 'onda-de-energia', pico: 0.5, velocidade: 2.2, escala: 2.4, mistura: 'lighter', tipo: 'deslizar-cima', nome: 'Onda de choque' },
  cinema: { efeito: 'explosao-cogumelo', pico: 2, velocidade: 2.6, escala: 1.6, tipo: 'dissolver', nome: 'Explosão de cinema' },
  explosao: { efeito: 'explosao-fogo', pico: 1.5, velocidade: 2.4, escala: 1.45, tipo: 'dissolver', nome: 'Explosão' },
  confete: { efeito: 'confete', pico: 0.6, velocidade: 1, escala: 1.25, tipo: 'desfocar', nome: 'Chuva de confete' },
};
export interface EstiloDoConcorrente {
  id: string; nome: string; descricao: string;
  /** a logo de campanha que abre o vídeo (ids da pasta de promoção, em ordem de preferência; por segmento quando houver) */
  logos: string[]; logosDoSegmento?: Partial<Record<string, string[]>>;
  /** como a logo ENTRA (no mesmo tempo da batida: os sons e os efeitos da quebra continuam no ponto) */
  entradaDaLogo: TipoDeAnimacao;
  /** o palco preferido (pelo nome ou id); sem achar, o primeiro do segmento */
  fundo?: RegExp; segundos: number; balao: EstiloDeBalao; troca: TrocaDeImpacto;
  impacto: ImpactoDoPalco; produtos: number; comEncarte?: boolean;
  /** F-445: a frase da abertura na amostra (a que a pessoa escreve continua a dela) */ frase?: string;
}
const ACOUGUE = ['promocao-sexta-da-carne-brasa', 'promocao-ofertao-da-carne', 'promocao-semana-do-acougue', 'promocao-festival-acougue'];
const HORTI = ['promocao-feirinha-do-hortifruti-verde-amarelo'];
export const ESTILOS_DOS_CONCORRENTES: EstiloDoConcorrente[] = [
  {
    id: 'video-explosao-de-fogo', nome: 'Queima de Estoque', descricao: 'A logo chega com explosão curta que vira fumaça e pisca; a sua logo cai e chacoalha a tela com faíscas; a frase prata bate e o fogo sobe trazendo cada produto girando',
    logos: ['promocao-operacao-detona-preco', 'promocao-saldao-de-ofertas', 'promocao-show-de-ofertas'],
    logosDoSegmento: { acougue: ACOUGUE, hortifruti: HORTI }, entradaDaLogo: 'martelo',
    fundo: /fogo|black|preto|escuro|noite/i, segundos: 3.5, balao: 'placa-dourada', troca: 'fogo', produtos: 5,
    impacto: { modeloDeTexto: 'prata-3d', fonteDoTexto: 'letras-quadradas', queda: true, reais: true, camera: true, fim: 'loja' }, frase: 'É DESCONTO\nPRA VALER!',
  },
  {
    id: 'video-vidro-quebrando', nome: 'Concreto quebrando', descricao: 'A logo chega gigante, diminui e bate quebrando a parede de concreto; a bola de fogo vira um anel de fumaça; a cada produto a logo passa gigante na frente da tela e o produto entra com impacto e etiqueta de preço',
    logos: ['promocao-esquenta-black-friday-preta', 'promocao-preco-baixo-e-aqui', 'promocao-super-ofertas'],
    logosDoSegmento: { acougue: ['promocao-quarta-das-carnes', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'martelo',
    fundo: /black|preto|escuro|noite|fogo|vermelho/i, segundos: 3.5, balao: 'placa-vermelha', troca: 'cacos', produtos: 5,
    impacto: { modeloDeTexto: 'oferta-amarela', queda: true, reais: true, camera: true },
  },
  {
    id: 'video-onda-de-choque', nome: 'Onda de choque', descricao: 'A frase vem de longe com raio e sirene, depois a logo cai balançando com onda de energia; cada produto sobe na onda',
    logos: ['promocao-fim-de-semana-de-ofertas', 'promocao-fecha-mes', 'promocao-mega-oferta-azul'],
    logosDoSegmento: { acougue: ['promocao-sabado-da-carne', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'cair-do-ceu',
    fundo: /alerta|sirene|azul/i, segundos: 2, balao: 'placa-amarela', troca: 'energia', produtos: 6,
    impacto: { modeloDeTexto: 'prata-3d', queda: true, sirene: true, reais: true, camera: true },
  },
  {
    id: 'video-explosao-de-cinema', nome: 'Explosão de cinema', descricao: 'A frase chega gigante com explosão de cinema e fumaça, depois a logo bate com bola de fogo; a explosão abre cada oferta',
    logos: ['promocao-melhor-preco-da-cidade', 'promocao-sempre-o-menor-preco', 'promocao-oferta-do-dia'],
    logosDoSegmento: { acougue: ['promocao-sexta-da-carne-touro', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'martelo',
    fundo: /fogo|escuro|preto/i, segundos: 3.5, balao: 'oval-vermelho', troca: 'cinema', produtos: 4,
    impacto: { modeloDeTexto: 'ouro-vermelho-3d', queda: true, reais: true, camera: true, explosao: true },
  },
  {
    id: 'video-encarte-explosivo', nome: 'Encarte explosivo', descricao: 'A logo encolhe na tela e a frase sobe; o encarte do segmento com todos os preços entra e sai por explosão de fogo',
    logos: ['promocao-ofertas-da-semana-verde', 'promocao-oferta-do-dia'],
    logosDoSegmento: { acougue: ['promocao-ofertas-do-acougue', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'chegar-gigante',
    segundos: 2, balao: 'placa-vermelha', troca: 'explosao', produtos: 8, comEncarte: true,
    impacto: { modeloDeTexto: 'prata-3d', queda: true, reais: true, camera: true },
  },
  {
    id: 'video-festa-de-ofertas', nome: 'Festa de ofertas', descricao: 'A logo sobe flutuando, a frase quica e cai confete; cada produto entra num giro desfocado com confete, sem fogo (ótimo para hortifrúti)',
    logos: ['promocao-dia-de-economizar-muito', 'promocao-ofertas-do-dia-verde', 'promocao-show-de-ofertas-luzes'],
    logosDoSegmento: { acougue: ['promocao-domingo-da-carne', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'subir',
    fundo: /verde|natal|luzes/i, segundos: 2.5, balao: 'placa-verde', troca: 'confete', produtos: 5,
    impacto: { modeloDeTexto: 'letras-arredondadas', queda: true, reais: true },
  },
];

/**
 * O CORTE COM IMPACTO REAL: em cada troca, a filmagem cobre a tela inteira e o seu pico cai bem no meio da troca — metade dela
 * na cena que sai, o resto na cena que entra (a mesma filmagem, no mesmo instante: não pula). A duração das trocas não muda,
 * então os sons de whoosh, queda e preço continuam no ponto; cada corte ganha o estrondo.
 */
/** `respeitar` (F-444, Palco): a troca que a pessoa mudou à mão fica a dela — o efeito do modelo só entra onde a troca é a do modelo */
export function comTrocasDeImpacto(p: ProjetoDeVideo, troca: TrocaDeImpacto, formato: FormatoDoc = FORMATO, respeitar = false): ProjetoDeVideo {
  const r = TROCAS_DE_IMPACTO[troca];
  const daPessoa = (t?: { tipo: string } | null) => respeitar && t?.tipo !== r.tipo;
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const w = Math.round(W * r.escala), h = Math.round(H * r.escala), x = Math.round((W - w) / 2), y = Math.round((H - h) / 2);
  const pico = (r.pico - (r.desde ?? 0)) / r.velocidade;
  // `alto`: a caixa cresce para CIMA a partir do chão (o fogo da filmagem cobre a tela toda); `subida`: a camada que sai sobe do chão
  const [ya, ha] = r.alto ? [H - Math.round(H * r.alto), Math.round(H * r.alto)] : [y, h];
  const camada = (k: number, lado: 'sai' | 'entra', inicio: number) => ({ ...efeitoReal(`${r.nome} (efeito)`, r.efeito, r.alto ? 0 : x, ya, r.alto ? W : w, ha, { inicio, velocidade: r.velocidade, mistura: r.mistura ?? 'chave', ...(r.densa ? { densa: r.densa } : {}), ...(r.esticado ? { esticado: r.esticado } : {}), ...(r.desde ? { desde: r.desde } : {}), ...(r.ancora ? { ancora: r.ancora, duracao: r.vida ?? 1.6 } : {}) }), id: `troca-${troca}-${k}-${lado}`,
    ...(r.subida && lado === 'sai' ? { animacao: { tipo: 'subir' as const, atraso: Math.max(0, inicio), duracao: r.subida, depois: null } } : {}) });
  const clipes = p.clipes.map((c) => ({ ...c, documento: c.documento ? { ...c.documento, camadas: [...c.documento.camadas] } : c.documento }));
  const extras: SomNoVideo[] = [];
  for (let k = 0; k < clipes.length - 1; k++) {
    const a = clipes[k], b = clipes[k + 1];
    if (!a.documento || !b.documento || !a.transicao || a.transicao.tipo === 'corte' || daPessoa(a.transicao)) continue;
    if (r.soProdutos && !b.documento.camadas.some((x) => x.nome === 'Produto')) continue;
    a.transicao = { ...a.transicao, tipo: r.tipo };
    if (r.semFilmagem) continue;
    const ov = transicaoEntre(clipes, k), durA = duracaoDoClipe(a);
    const X = Math.min(pico, durA - 0.2);
    a.documento!.camadas.push(camada(k, 'sai', +(durA - ov / 2 - X).toFixed(3)));
    b.documento!.camadas.push(camada(k, 'entra', +(ov / 2 - X).toFixed(3)));
    // F-447 (v24): o fogo do concorrente cobre a TELA TODA e mescla nos produtos (eles aparecem laranja por trás): o véu vai por cima de tudo
    // (brilho acima de 1 = duas passadas somadas: no v24 a tela fica ESTOURADA de amarelo no meio da troca)
    if (r.brilho) for (const [doc, lado, ini] of [[a.documento!, 'sai', durA - ov / 2 - X], [b.documento!, 'entra', ov / 2 - X]] as const)
      for (let i = 0, falta = r.brilho; falta > 0.01; i++, falta -= 1)
        doc.camadas.push({ ...efeitoReal(`${r.nome} (véu)`, r.efeito, 0, 0, W, H, { inicio: +ini.toFixed(3), velocidade: r.velocidade, mistura: 'lighter', ...(r.desde ? { desde: r.desde } : {}), ...(r.vida ? { duracao: r.vida + 0.15 } : {}), ...(i ? { espelhar: true } : {}) }), id: `troca-${troca}-${k}-${lado}-veu${i || ''}`, opacidade: Math.min(1, falta) });
  }
  const ini = inicios(clipes);
  for (let k = 0; !r.semFilmagem && k < clipes.length - 1; k++) {
    if (!clipes[k].documento || !clipes[k + 1].documento || clipes[k].transicao?.tipo === 'corte' || daPessoa(clipes[k].transicao)) continue;
    extras.push({ som: 'impacto', em: +(ini[k + 1] + transicaoEntre(clipes, k) / 2 - 0.04).toFixed(3), volume: SONS.impacto.volume * 0.7 });
  }
  return { ...p, clipes, sons: p.sons ? [...p.sons, ...extras].sort((m, n) => m.em - n.em) : p.sons };
}

/**
 * F-446: a TROCA DE CENA PADRÃO dos concorrentes (clarão + puxão da tela + tremor + embaçado que volta ao foco) em cada troca de
 * produto: o efeito cai no meio da troca, no clipe que entra. Serve a qualquer modelo; a troca que a pessoa fez em corte seco fica seca.
 */
/** F-462 (dono): GUARDADA, fora do modelo 2 (o dono voltou às trocas de antes). A chacoalha longa (cena zonza ~1,5 s, sai para baixo, corte seco) nas trocas de produto do modelo 2 */
export const TROCA_CHACOALHA = 0.9;
export const CORTE_DA_CHACOALHA = +(TROCA_CHACOALHA * 0.69).toFixed(3);
/** liga a chacoalha em cada troca que leva a um produto e estica as cenas para cada uma manter o mesmo tempo visível */
export function comChacoalhaNaTroca(clipes: ProjetoDeVideo['clipes']): ProjetoDeVideo['clipes'] {
  const out = clipes.map((c) => ({ ...c }));
  const ov0 = out.map((_, k) => (k < out.length - 1 ? transicaoEntre(out, k) : 0));
  const extra = out.map(() => 0);
  for (let k = 0; k < out.length - 1; k++) {
    const a = out[k], b = out[k + 1];
    if (!a.documento || !b.documento || !a.transicao || a.transicao.tipo === 'corte') continue;
    if (!b.documento.camadas.some((x) => x.nome === 'Produto')) { a.transicao = { ...a.transicao, tipo: 'dissolver' }; continue; }
    a.transicao = { ...a.transicao, tipo: 'chacoalha-longa', duracao: TROCA_CHACOALHA };
    extra[k] += TROCA_CHACOALHA - ov0[k];
    extra[k + 1] += CORTE_DA_CHACOALHA;
  }
  return out.map((c, k) => {
    if (!extra[k] || c.tipo === 'video') return c;
    const d = +(duracaoDoClipe(c) + extra[k]).toFixed(3);
    return { ...c, duracao: d, ...(c.documento?.video ? { documento: { ...c.documento, video: { ...c.documento.video, duracao: d } } } : {}) };
  });
}
/** F-462: leva cada som/fala para a mesma cena nos tempos novos (o que vinha depois do começo da cena espera o corte da chacoalha) */
function remapearTempos<T extends { em: number }>(lista: T[], antes: ProjetoDeVideo['clipes'], depois: ProjetoDeVideo['clipes']): T[] {
  const i0 = inicios(antes), i1 = inicios(depois);
  return lista.map((s) => {
    let j = 0;
    for (let k = 1; k < i0.length; k++) if (i0[k] <= s.em + 0.13) j = k;
    if (!j) return s;
    const espera = depois[j - 1]?.transicao?.tipo === 'chacoalha-longa' && s.em >= i0[j] + 0.05 ? CORTE_DA_CHACOALHA - 0.15 : 0;
    const d = i1[j] - i0[j] + espera;
    return d ? { ...s, em: +(s.em + d).toFixed(3) } : s;
  });
}
export function comTrocasDeTela(clipes: ProjetoDeVideo['clipes'], dur = 0.6, forca = 1, semClarao = false, modo: 'fogo' | 'imersao' = 'fogo'): ProjetoDeVideo['clipes'] {
  return clipes.map((c, k) => {
    if (k === 0 || !c.documento || clipes[k - 1].transicao?.tipo === 'corte') return c;
    const em = +Math.max(0, transicaoEntre(clipes, k - 1) / 2 - 0.02).toFixed(3);
    // F-446: no fogo a troca é só o puxão e o tremor (sem clarão nem embaçado: a referência não fica branca)
    // F-451 (concreto, v18): a troca é uma IMERSÃO — o fundo e os elementos são puxados para trás (zoom com rastro), sem chacoalhar nem esticar
    const tela: EfeitoDeTela[] = [...(c.documento.efeitos?.tela ?? []), ...(modo === 'imersao'
      ? [{ efeito: 'imersao' as const, em: +Math.max(0, em - 0.1).toFixed(3), dur: 0.45, forca }]
      : semClarao
      ? [{ efeito: 'puxar' as const, em: em + 0.03, dur: 0.14, forca: 0.35 * forca, direcao: (k % 2 ? 'baixo' : 'cima') as 'baixo' | 'cima' }, { efeito: 'chacoalhar' as const, em: em + 0.17, dur: 0.12, forca: 0.9 * forca }]
      : [{ efeito: 'troca-de-impacto' as const, em, dur, forca, direcao: (k % 2 ? 'baixo' : 'cima') as 'baixo' | 'cima' }])];
    return { ...c, documento: { ...c.documento, efeitos: { ...(c.documento.efeitos ?? {}), tela } } };
  }).map((c, k, todos) => {
    // F-445 (fogo, v24 ~8 s e ~11 s): o ar fica QUENTE e turvo na troca, no fim de uma cena e no começo da outra
    if (!semClarao || modo === 'imersao' || !c.documento) return c;
    const extra: EfeitoDeTela[] = [];
    if (k > 0 && clipes[k - 1].transicao?.tipo !== 'corte') extra.push({ efeito: 'calor', em: 0, dur: 0.8, forca: forca });
    const prox = todos[k + 1];
    if (prox && c.transicao?.tipo !== 'corte') { const tr = transicaoEntre(todos, k); extra.push({ efeito: 'calor', em: +Math.max(0, duracaoDoClipe(c) - tr - 0.35).toFixed(3), dur: +(tr + 0.35).toFixed(3), forca }); }
    if (!extra.length) return c;
    return { ...c, documento: { ...c.documento, efeitos: { ...(c.documento.efeitos ?? {}), tela: [...(c.documento.efeitos?.tela ?? []), ...extra] } } };
  });
}
/** a logo do início entra do jeito do modelo, no MESMO tempo do martelo (a batida, a quebra e o estrondo não saem do lugar) */
function comEntradaDaLogo(p: ProjetoDeVideo, entrada: TipoDeAnimacao): ProjetoDeVideo {
  return { ...p, clipes: p.clipes.map((c, i) => (i !== 0 || !c.documento ? c : {
    ...c, documento: { ...c.documento, camadas: c.documento.camadas.map((x) => (x.nome === 'Logo do início' && x.animacao ? { ...x, animacao: { ...x.animacao, tipo: entrada } } : x)) },
  })) };
}
/**
 * F-443 (comparação lado a lado com as referências): cada modelo tem a SUA abertura, fiel ao vídeo que o inspirou. Antes, os 6
 * abriam igual (a quebra de vidro padrão do palco). Aqui sai o que não é do estilo e entram as filmagens reais do estilo:
 * fogo = clarão + anel de fogo + fumaça cobrindo a tela; vidro = a tela racha e estilhaça com fumaça; onda = a frase vem de longe
 * e DEPOIS a logo cai balançando com a onda de energia; cinema = a frase gigante com a explosão-cogumelo e fumaça, depois a logo
 * bate com bola de fogo; encarte = a logo já na tela encolhendo e a frase subindo (o fogo toma a tela no corte); festa = a logo
 * sobe, a frase quica e o confete cai, sem fogo nem vidro. Os sons da batida acompanham os novos tempos.
 */
function comAberturaDoEstilo(p: ProjetoDeVideo, estilo: TrocaDeImpacto, formato: FormatoDoc = FORMATO, logoDoCliente?: string | null, logoNaTroca?: 'loja' | 'promocao'): ProjetoDeVideo {
  const c0 = p.clipes[0]; const d = c0?.documento; if (!d) return p;
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const EF = EFEITOS_DO_PALCO;
  const genericos = new Set<string>([EF.cacos, EF.cacosVoando, EF.fumaca, EF.fogoLogo, EF.chamasLogo]);
  const fica = new Set<string>();
  const camadas = d.camadas.filter((x) => !genericos.has(x.nome) || fica.has(x.nome));
  const iLogo = camadas.findIndex((x) => x.nome === 'Logo do início');
  const iFrase = camadas.findIndex((x) => x.nome === 'Frase da abertura');
  if (iLogo < 0) return p;
  const logo = camadas[iLogo];
  const frase = iFrase >= 0 ? camadas[iFrase] : null;
  const ani = (tipo: TipoDeAnimacao, atraso: number, duracao: number, depois: TipoDeAnimacao | null = null) => ({ tipo, atraso, duracao, depois });
  // a parte VISÍVEL da logo (entra inteira na caixa, proporção ~1,4 : 1) — os efeitos seguem a logo
  const vw = Math.min(logo.w, logo.h * 1.4), vh = vw / 1.4;
  const cx = logo.x + logo.w / 2, cy = logo.y + logo.h / 2;
  const fx = frase ? frase.x + frase.w / 2 : W / 2, fy = frase ? frase.y + frase.h / 2 : H * 0.6;
  /** filmagem 16:9 centrada num ponto, com a largura dada */
  const no = (nome: string, efeito: string, x: number, y: number, w: number, o: Parameters<typeof efeitoReal>[6]) =>
    ({ ...efeitoReal(nome, efeito, Math.round(x - w / 2), Math.round(y - (w * 9 / 16) / 2), Math.round(w), Math.round(w * 9 / 16), o), id: nome });
  /** filmagem cobrindo a tela inteira (altura da tela, largura 16:9) */
  const tela = (nome: string, efeito: string, o: Parameters<typeof efeitoReal>[6], k = 1.05) => no(nome, efeito, W / 2, H / 2, H * k * 16 / 9, o);
  const atras: Camada[] = []; const frente: Camada[] = []; const atrasDaFrase: Camada[] = [];
  let novaLogo = logo; let novaFrase = frase; let batidaDaFrase: number | null = null;
  /** F-445: batidas com subida+estrondo (vazio = a da logo); camadas que entram acima da logo */
  const tBatidas: number[] = []; const extrasNaFrente: Camada[] = []; let duracaoMinima0 = 0;
  /** batidas que chegam de lado (whoosh + estrondo, sem a subida longa) */
  const tDeLado: number[] = [];
  /** F-446: efeitos de tela padrão do clipe da abertura (chacoalhar, puxar, embaçar, zonza, clarão) */
  const telaDaAbertura: EfeitoDeTela[] = [];
  const tLogo = (l: Camada) => (l.animacao ? l.animacao.atraso + l.animacao.duracao : 0.68);
  if (estilo === 'fogo') {
    // F-446 (referência v24, QUADRO A QUADRO): 0,10 s corte com clarão e a logo da promoção chega batendo (martelo) aos 0,33 s:
    // explosão curta, a tela embaça, é puxada para baixo e para cima e fica zonza; brasas no ar o tempo todo. 2,83 s clarão e a
    // logo do CLIENTE surge gigante e bate aos 3,07 s: a tela chacoalha forte com borrão e é puxada para cima. 3,70 s os dois
    // carrinhos (no lugar das luvas: um EM CIMA, de cabeça para baixo, e um EMBAIXO) vêm socando e se chocam no meio aos 3,87 s
    // com clarão e faíscas; voltam para fora e a frase prata aparece aos 4,0 s. Os efeitos de tela são os padrão (efeitosDeTela).
    const sai = logoDoCliente ? 2.75 : null;
    // a logo chega batendo e, parada, a luz dela FALHA (pisca quadro a quadro) como na referência (1,3 s a 2,2 s)
    novaLogo = { ...logo, animacao: { ...ani('martelo', 0, 0.33, 'piscar-luz'), ...(sai ? { saida: { tipo: 'aumentar' as const, duracao: 0.08, em: sai } } : {}) } };
    tBatidas.push(0.33);
    // referência quadro a quadro: 0,38 s bolinha clara → 0,45 s bola clara do tamanho da logo → 0,55 s ANEL de fogo em volta da
    // logo (ela continua à vista) → 0,65–0,9 s fumaça cinza → 1,1 s tela limpa
    // 0,38 s uma bola de fogo clara nasce NO MEIO da logo e cresce até cobri-la (0,58 s); 0,6 s ela vira um ANEL de fumaça
    // cinza que se espalha em círculo em volta da logo (a logo reaparece no meio) e some aos ~1,1 s
    // F-447: efeito próprio (scripts/studio/efeitos/explosao-em-anel.py): bolinha clara no meio da logo → bola de fogo → ANEL de
    // fogo que vira fumaça cinza se espalhando em círculo em volta da logo (ela fica à vista no furo) → some aos ~1,1 s
    frente.push(no('Explosão em anel ao redor da logo (efeito)', 'explosao-em-anel', cx, cy, H * 1.78, { inicio: 0.37 }));
    atrasDaFrase.push(tela('Faíscas no ar (efeito)', 'brasas', { inicio: 0, velocidade: 1.2, repetir: true, mistura: 'lighter', opacidade: 0.85 }, 1.05));
    telaDaAbertura.push(
      { efeito: 'clarao', em: 0.1, dur: 0.12 }, { efeito: 'embacar-e-focar', em: 0.1, dur: 0.2, forca: 0.6 },
      { efeito: 'embacar-e-focar', em: 0.3, dur: 0.08, forca: 0.4 }, { efeito: 'chacoalhar', em: 0.33, dur: 0.3 },
      { efeito: 'puxar', em: 0.37, dur: 0.1, direcao: 'baixo', forca: 0.6 }, { efeito: 'puxar', em: 0.47, dur: 0.1, direcao: 'cima', forca: 0.5 },
      { efeito: 'tela-zonza', em: 0.55, dur: 0.4, forca: 0.35 },
    );
    if (logoDoCliente) {
      const lw = W * 0.78, lh = H * 0.3;
      const cliente = { ...logo, id: 'logo-do-cliente-na-abertura', nome: 'Sua logo na abertura', src: logoDoCliente, x: Math.round((W - lw) / 2), y: Math.round(H * 0.3 - lh / 2), w: Math.round(lw), h: Math.round(lh), animacao: ani('martelo', 2.83, 0.36, 'respirar') } as Camada;
      extrasNaFrente.push(cliente);
      const tc = 3.19; tBatidas.push(tc);
      // referência quadro a quadro: 2,66–2,83 s o FUNDO e a logo da promoção são puxados e ESTICADOS de lado, NÍTIDOS (sem
      // borrão, sem zoom, sem clarão); 2,83 s corte para a logo do cliente GIGANTE, que encolhe e bate aos 3,19 s só com um
      // chacoalhão (nada de borrão ou rastro por cima dela)
      telaDaAbertura.push(
        { efeito: 'esticar', em: 2.66, dur: 0.17, direcao: 'direita', forca: 1 },
        { efeito: 'chacoalhar', em: tc, dur: 0.32, forca: 1.2 },
      );
    }
    // os carrinhos do dono (vetorizados) no lugar das luvas: GIGANTES, um vem de cima (de cabeça para baixo) e o outro de baixo,
    // socando; as bordas se encontram no meio da tela, recuam com o tranco e voltam por onde vieram
    const tCarros = logoDoCliente ? 3.87 : 1.6, dSoco = 0.22;
    // a frente do carrinho (para-choque) fica à DIREITA na imagem: o de cima gira 90° (frente para baixo) e o de baixo -90°
    // (frente para cima) — batem FRENTE COM FRENTE no meio da tela, em pé como as luvas da referência
    const cw = H * 0.48, ch = cw * 992 / 1536, junta = cw * 0.05;
    const carrinho = (lado: 'cima' | 'baixo') => ({ ...imagem(`Carrinho da batida (${lado})`, '/studio/efeitos/carrinho-batida.webp',
      Math.round((W - cw) / 2), Math.round((lado === 'cima' ? H / 2 - cw / 2 + junta : H / 2 + cw / 2 - junta) - ch / 2), Math.round(cw), Math.round(ch),
      { brilho: 125, contraste: 115, animacao: { ...ani(lado === 'cima' ? 'socar-de-cima' : 'socar-de-baixo', tCarros - dSoco, dSoco), saida: { tipo: lado === 'cima' ? 'subir' : 'descer', duracao: 0.3, em: tCarros + 0.2 } } }),
      rot: lado === 'cima' ? 90 : -90, id: `carrinho-batida-${lado}` }); // frente com frente: alça para fora, bico do cesto no meio
    extrasNaFrente.push(carrinho('cima'), carrinho('baixo'));
    tDeLado.push(tCarros);
    frente.push(no('Clarão da batida dos carrinhos (efeito)', 'clarao-impacto', W / 2, H / 2, W * 1.0, { inicio: tCarros - 0.06, velocidade: 1.4, duracao: 0.3, mistura: 'screen', opacidade: 0.85 }));
    telaDaAbertura.push(
      { efeito: 'troca-de-impacto', em: tCarros - 0.04, dur: 0.34, forca: 0.5 },
      { efeito: 'puxar', em: tCarros + 0.03, dur: 0.08, direcao: 'baixo', forca: 0.6 }, { efeito: 'puxar', em: tCarros + 0.1, dur: 0.08, direcao: 'cima', forca: 0.6 },
    );
    // a frase prata aparece com os carrinhos saindo (por cima deles, nada a cobre)
    // na referência a frase fica um pouco mais alta (centro a ~55% da tela) e à vista até o fogo cobrir aos ~5,9 s
    if (frase) novaFrase = { ...frase, w: Math.round(frase.w * 0.95), x: Math.round(frase.x + frase.w * 0.025), y: Math.round(H * 0.555 - frase.h / 2), animacao: ani('chegar-gigante', tCarros + 0.06, 0.15, 'pulsar') };
    batidaDaFrase = tCarros + 0.21;
    // a abertura cresce até o tempo da referência (a troca para os produtos é aos ~5,8 s)
    if (logoDoCliente) duracaoMinima0 = 6.15;
    // F-447: no pico das labaredas (~5,85 s) a referência vira uma massa de fogo DENSA e clara sobre a frase: explosão real por cima,
    // começando do trecho já aberto da filmagem (pula o cogumelo pequeno) e no tamanho da tela
    if (logoDoCliente) frente.push(no('Explosão de fogo no pico das labaredas (efeito)', 'explosao-fogo', W / 2, H * 0.5, W * 2.3, { inicio: 5.79, desde: 1.25, velocidade: 1.2, duracao: 0.45, mistura: 'clara', densa: 2 }));
  } else if (estilo === 'cacos') {
    // F-451 (dono, v18): versão LIMPA, sem fogo. A logo SURGE cobrindo a tela, encolhe e BATE no fundo aos 0,3 s; o concreto estoura
    // POR TRÁS dela (uma vez só) e enche o vídeo; um anel acende e apaga e só fica a fumaça em círculo espalhando pela tela toda.
    // Depois tudo segue o mesmo jogo: cada objeto vem da tela cheia, encolhe até o seu lugar e bate.
    // F-452 (dono, 2ª revisão): a logo da promoção vem da tela cheia, encolhe e BATE quebrando a parede por trás; no impacto abre a
    // BOLA DE FOGO que vira um ANEL DE FUMAÇA em volta dela e enche o vídeo. A logo FICA; a frase entra embaixo dela só com impacto
    // (sem fogo nem fumaça) e as duas ficam juntas. Troca de cena e a logo do estabelecimento repete o mesmo jogo (fogo → anel de fumaça).
    // F-453 (dono): fogo e fumaça DE VERDADE (filmagens reais), nada feito por código. No impacto a bola de fogo real abre POR TRÁS
    // da logo, a fumaça cinza real forma um ANEL em volta dela e uma fumaça leve enche o vídeo e some. A logo fica sempre por cima.
    // F-456 (dono: "quero a que já foi criada no outro modelo"): a logo do ESTABELECIMENTO usa a MESMA explosão aprovada do
    // modelo 1 (explosao-em-anel), no mesmo padrão: por cima da logo, 0,04 s depois da batida, do tamanho de H × 1,78.
    const explosaoGrandeDaLoja = (x: number, y: number, t: number) => {
      // F-462: anel de fogo 3D do Blender (scripts/studio/efeitos/fogo-3d-anel.py), laranja, com a logo no furo do anel
      frente.push({ ...no('Anel de fogo 3D ao redor da logo (efeito 3D)', 'fogo-3d-anel', x, y, H * 1.3, { inicio: t + 0.02, mistura: 'alfa' }), id: `fogo-3d-anel-${Math.round(t * 100)}` });
    };
    const tb = 0.3, tf = 2.0, ts = frase || logoDoCliente ? (frase ? 3.7 : 2.6) : null;
    const kL = Math.min(1, (H * (frase ? 0.36 : 0.44)) / logo.h, (W * 0.9) / logo.w);
    const lw0 = Math.round(logo.w * kL), lh0 = Math.round(logo.h * kL);
    const lcy = frase ? H * 0.34 : cy;
    const saidaAb = logoDoCliente && ts != null ? { saida: { tipo: 'aumentar' as const, duracao: 0.15, em: ts } } : {};
    novaLogo = { ...logo, w: lw0, h: lh0, x: Math.round(W / 2 - lw0 / 2), y: Math.round(lcy - lh0 / 2), animacao: { ...ani('martelo', 0, tb, 'respirar'), origem: { cx: W / 2, cy: lcy, escala: 4.2, rastro: 1 }, ...saidaAb } };
    tBatidas.push(tb);
    // F-455 (dono): na logo Black Friday o efeito é o CONCRETO quebrando em pedaços 3D (sem bola de fogo).
    // F-458 (dono: "ultra realista, feito no Blender"): a parede de concreto 3D de verdade (scripts/studio/efeitos/parede-explodindo.py)
    // explode POR TRÁS da logo na batida; vídeo com transparência própria (mistura 'alfa'), cobre a tela toda.
    // F-461 (dono): depois da batida a parede quebra e os pedaços maiores vêm PARA A FRENTE da logo (concreto-voando, 3D do Blender).
    const paredeExplodindo = (y: number, t: number) => {
      const k = Math.round(t * 100);
      atras.push({ ...no('Parede de concreto explodindo (efeito 3D)', 'parede-explodindo', W / 2, y, H * 1.78, { inicio: t - 0.12, mistura: 'alfa' }), id: `parede-explodindo-${k}` });
      frente.push({ ...no('Concreto voando para a frente da logo (efeito 3D)', 'concreto-voando', W / 2, y, H * 1.78, { inicio: t + 0.02, mistura: 'alfa' }), id: `concreto-voando-${k}` });
    };
    paredeExplodindo(lcy, tb);
    // F-457 (dono): a logo Black Friday também bate com o fogo + fumaça em círculo (mesma explosão da logo da loja).
    explosaoGrandeDaLoja(W / 2, lcy, tb);
    if (frase) {
      const kF = Math.min(1, (W * 0.88) / frase.w), fw0 = Math.round(frase.w * kF), fh0 = Math.round(frase.h * kF);
      const fy0 = Math.min(H * 0.8 - fh0, lcy + lh0 / 2 + H * 0.03);
      novaFrase = { ...frase, w: fw0, h: fh0, x: Math.round(W / 2 - fw0 / 2), y: Math.round(fy0), animacao: { ...ani('martelo', tf - 0.26, 0.26, 'pulsar'), origem: { cx: W / 2, cy: H / 2, escala: 4.5, rastro: 1 }, ...saidaAb } };
      batidaDaFrase = tf;
      telaDaAbertura.push({ efeito: 'soco-de-zoom', em: tf, dur: 0.16, forca: 0.25 });
    }
    if (logoDoCliente && ts != null) {
      telaDaAbertura.push({ efeito: 'imersao', em: ts - 0.1, dur: 0.45 });
      const lw = W * 0.78, lh = H * 0.3, tc = ts + 0.32;
      paredeExplodindo(H * 0.45, tc);
      explosaoGrandeDaLoja(W / 2, H * 0.45, tc);
      extrasNaFrente.push({ ...logo, id: 'logo-do-cliente-na-abertura', nome: 'Sua logo na abertura', src: logoDoCliente, x: Math.round((W - lw) / 2), y: Math.round(H * 0.45 - lh / 2), w: Math.round(lw), h: Math.round(lh), animacao: { ...ani('martelo', ts + 0.02, tc - ts - 0.02, 'respirar'), origem: { cx: W / 2, cy: H * 0.45, escala: 4.2, rastro: 1 } } } as Camada);
      tBatidas.push(tc);
      duracaoMinima0 = tc + 2.1;
    } else if (frase) duracaoMinima0 = tf + 1.6;
  } else if (estilo === 'energia') {
    if (frase) novaFrase = { ...frase, animacao: ani('zoom-de-longe', 0.25, 0.55, 'pulsar') };
    batidaDaFrase = 0.8;
    novaLogo = { ...logo, animacao: ani('cair-do-ceu', 1.35, 0.55, 'balancar') };
    const ti = tLogo(novaLogo);
    atras.push(no('Onda de energia da logo (efeito)', 'onda-de-energia', cx, cy, Math.max(W * 1.5, vw * 2.6), { inicio: ti - 0.1, velocidade: 1.8, mistura: 'lighter' }));
    atrasDaFrase.push(no('Raio da frase (efeito)', 'raio', fx, fy, W * 1.3, { inicio: 0.2, velocidade: 1.6, mistura: 'lighter', opacidade: 0.75, animacao: { ...ani('surgir', 0.2, 0.1), saida: { tipo: 'sumir', duracao: 0.3 } } }));
  } else if (estilo === 'cinema') {
    if (frase) novaFrase = { ...frase, animacao: ani('chegar-gigante', 0.1, 0.4, 'pulsar') };
    batidaDaFrase = 0.5;
    atrasDaFrase.push(no('Explosão da frase (efeito)', 'explosao-cogumelo', fx, fy - (frase?.h ?? 0) * 0.15, W * 1.4, { inicio: 0.3, velocidade: 1.8 }));
    novaLogo = { ...logo, animacao: ani('martelo', 1.45, 0.5, 'respirar') };
    const ti = tLogo(novaLogo);
    frente.push(tela('Fumaça sobre a frase (efeito)', 'fumaca-subindo', { inicio: 0.5, velocidade: 2.4, opacidade: 1 }, 1.1));
    atras.push(no('Clarão da batida (efeito)', 'explosao-pequena', cx, cy, Math.max(W, vw * 2), { inicio: ti - 0.12, velocidade: 1.7, mistura: 'lighter' }));
    atras.push(no('Bola de fogo da logo (efeito)', 'bola-de-fogo', cx, cy, Math.max(W * 1.1, vw * 2.2), { inicio: ti - 0.05, velocidade: 1.8 }));
  } else if (estilo === 'explosao') {
    novaLogo = { ...logo, animacao: ani('chegar-gigante', 0, 0.45, 'respirar') };
    if (frase) novaFrase = { ...frase, animacao: ani('subir', 0.55, 0.4, 'pulsar') };
    batidaDaFrase = 0.95;
    atras.push(no('Clarão da batida (efeito)', 'explosao-pequena', cx, cy, Math.max(W, vw * 2), { inicio: 0.3, velocidade: 1.8, mistura: 'lighter' }));
  } else if (estilo === 'confete') {
    novaLogo = { ...logo, animacao: ani('subir', 0.05, 0.5, 'flutuar') };
    if (frase) novaFrase = { ...frase, animacao: ani('quicar', 0.65, 0.55, 'pulsar') };
    frente.push(tela('Confete da abertura (efeito)', 'confete', { inicio: 0.1, velocidade: 1.3 }, 1));
  }
  // monta na ordem: o que é de trás da frase, a frase, o de trás da logo, a logo, e o que cobre a tela por último
  const resto = camadas.filter((x) => x !== logo && x !== frase);
  const iFundo = Math.max(0, resto.findIndex((x) => x.nome === 'Fundo oficial')) + 1;
  const novas: Camada[] = [...resto.slice(0, iFundo), ...atrasDaFrase, ...(novaFrase ? [novaFrase] : []), ...atras, novaLogo, ...resto.slice(iFundo).filter((x) => !((estilo === 'fogo' || estilo === 'cacos') && (x.nome === 'Botão' || (logoDoCliente && x.nome === 'Logo do estabelecimento')))), ...extrasNaFrente, ...frente];
  // a abertura que cresce empurra o resto (sons e falas depois dela) pelo mesmo tanto
  const dAntes = duracaoDoClipe(c0), mais = Math.max(0, +(duracaoMinima0 - dAntes).toFixed(3));
  const fimAntes = inicios(p.clipes)[1] ?? dAntes, corte = fimAntes - 0.6;
  const clipes0 = p.clipes.map((c, k) => (k !== 0 ? c : { ...c, ...(mais ? { duracao: dAntes + mais } : {}), documento: { ...d, ...(mais && d.video ? { video: { ...d.video, duracao: dAntes + mais } } : {}), camadas: novas, efeitos: { ...(d.efeitos ?? {}), quebra: false, quebraReal: false, ...(estilo === 'fogo' || estilo === 'cacos' ? { tremor: estilo === 'fogo', camera: true, fogo: false } : {}), ...(telaDaAbertura.length ? { tela: [...(d.efeitos?.tela ?? []), ...telaDaAbertura] } : {}) } } }));
  const srcDaTroca = logoNaTroca === 'loja' && logoDoCliente ? logoDoCliente : (logo.tipo === 'imagem' ? logo.src : null);
  const clipes = estilo === 'fogo' ? comTrocasDeTela(comProdutosEmFogo(clipes0, formato, logoDoCliente), 0.75, 1, true)
    : estilo === 'cacos' ? comTrocasDeTela(comProdutosNoConcreto(comLogoNaTroca(clipes0, srcDaTroca, formato), formato, logoDoCliente), 0.75, 1, true, 'imersao') : clipes0;
  // os sons da abertura seguem os novos tempos: a subida termina seca na batida da logo; a frase que chega primeiro tem o seu estrondo
  const audios0 = mais ? p.audios.map((a) => (a.em >= corte ? { ...a, em: +(a.em + mais).toFixed(3) } : a)) : p.audios;
  const audios = audios0;
  if (!p.sons) return { ...p, clipes, audios };
  const fim0 = inicios(clipes)[1] ?? duracaoDoClipe(clipes[0]);
  const sons0 = p.sons.map((s) => (mais && s.em >= corte ? { ...s, em: +(s.em + mais).toFixed(3) } : s));
  const sons = sons0.filter((s) => !(s.em < fim0 - 0.05 && (s.som === 'subida' || s.som === 'impacto' || s.som === 'concreto')));
  const ti = tLogo(novaLogo);
  if (estilo !== 'confete') for (const b of tBatidas.length ? tBatidas : [ti]) {
    sons.push({ som: 'subida', em: Math.max(0, b - DURACAO_DA_SUBIDA) });
    sons.push({ som: 'impacto', em: Math.max(0, b - 0.03), volume: SONS.impacto.volume * 1.15 });
  } else sons.push({ som: 'brilho', em: 0.55 });
  for (const b of tDeLado) {
    sons.push({ som: 'whoosh', em: Math.max(0, b - 0.32), volume: SONS.whoosh.volume * 1.4 });
    sons.push({ som: 'impacto', em: Math.max(0, b - 0.03), volume: SONS.impacto.volume * 1.2 });
  }
  if (batidaDaFrase !== null) sons.push({ som: estilo === 'explosao' ? 'concreto' : 'impacto', em: batidaDaFrase - 0.05 });
  if (estilo === 'cacos') {
    // F-451: UM só estouro de concreto (a logo batendo no fundo); nas cenas, cada objeto que vem da tela cheia e bate tem o seu estrondo
    sons.push({ som: 'concreto', em: 0.27 });
    const ini = inicios(clipes);
    clipes.forEach((c, k) => {
      if (k === 0) return;
      const ts = [...new Set((c.documento?.camadas ?? []).filter((x) => x.animacao?.tipo === 'martelo').map((x) => +(ini[k] + x.animacao!.atraso + x.animacao!.duracao).toFixed(2)))].sort((a, b) => a - b);
      ts.forEach((t, i) => {
        if (i === 0) sons.push({ som: 'whoosh', em: +Math.max(0, t - 0.3).toFixed(3), volume: SONS.whoosh.volume * 1.2 });
        sons.push({ som: 'impacto', em: +Math.max(0, t - 0.03).toFixed(3), volume: SONS.impacto.volume * (i === 0 ? 1.15 : 0.8) });
      });
    });
  }
  return { ...p, clipes, audios, sons: sons.sort((a, b) => a.em - b.em) };
}
/**
 * F-445: os produtos do modelo de fogo entram GIRANDO no mesmo fundo e nunca ficam parados: brasas no ar o tempo todo e o fogo
 * baixo vivo no pé da tela. (O produto que a pessoa mexeu à mão continua o dela: só a entrada de mola vira giro.)
 */
/** F-445: a unidade do balão sai do nome quando o preço não tem ("Arroz 5 kg" → 5KG, "Leite 1 L" → 1L); sem nada, UND */
export function unidadeDoNome(nome: string): string {
  const m = /(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|un|und|pct|pacote)\b/i.exec(nome || '');
  return m ? `${m[1]}${m[2]}`.toUpperCase() : 'UND';
}
function comProdutosEmFogo(clipes: ProjetoDeVideo['clipes'], formato: FormatoDoc, logoDoCliente: string | null = null): ProjetoDeVideo['clipes'] {
  const { w: W, h: H } = TAMANHO_DOC[formato];
  return clipes.map((c, k) => {
    if (k === 0 || !c.documento || !c.documento.camadas.some((x) => x.nome === 'Produto')) return c;
    const camadas = c.documento.camadas.map((x) => (x.nome === 'Produto' && x.animacao && /^mola-/.test(x.animacao.tipo) ? { ...x, animacao: { ...x.animacao, tipo: 'girar' as TipoDeAnimacao, atraso: Math.min(0.06, x.animacao.atraso), duracao: 0.42 } } : x));
    // (v24: o produto já está inteiro dentro do fogo ~0,2 s depois do meio da troca — antes entrava pequeno e tarde)
    const iFundo = camadas.findIndex((x) => x.nome === 'Fundo oficial') + 1;
    // F-446 (referência v24): logo do palco menor no alto, nome em cima, 3 produtos GRANDES (um na frente e um de cada lado)
    // girando ATRÁS do balão de preço REDONDO (preto, aro vermelho, R$ branco, preço amarelo, unidade embaixo)
    const prod = camadas.find((x) => x.nome === 'Produto');
    let arrumadas: Camada[] = camadas;
    if (prod && prod.tipo === 'imagem') {
      // F-445 (v24 medido): os 3 COLADOS na mesma linha e do mesmo tamanho; os de trás só aparecem um pouco de cada lado
      // a caixa do palco não tem a proporção da foto (a foto entra 'conter'): a caixa é a área medida no v24
      // F-447: todas são camadas de PRODUTO (o desenho limita cada foto a 42% da área da caixa e corta a margem transparente):
      // a caixa é maior (1,6 × 1,15) para o pacote sair do tamanho medido no v24 — antes a da frente ficava pequena e as dos lados grandes
      // F-448 (dono: "criar um padrão de apresentação dos produtos"): o TOPO de toda foto fica na mesma linha, logo abaixo do nome
      // (focoY 0): produto pequeno (leite) sobe e aparece inteiro; produto alto (óleo) tem altura máxima de 46% da tela, para o rótulo
      // e a marca ficarem ACIMA do balão. A área da caixa é a mesma de antes (pacote do tamanho medido no v24), só mais larga.
      const fh = Math.round(H * 0.46), fw = Math.round((W * 0.5 * 1.6 * H * 0.45 * 1.15) / fh), topo = Math.round(H * 0.335);
      const lado = (nome: string, lado: -1 | 1, atraso: number): Camada => ({ ...prod, id: `${prod.id}-${nome.replace(' ', '')}`, nome, focoX: 50, focoY: 0, w: Math.round(fw * 0.95), h: Math.round(fh * 0.95), x: Math.round(W / 2 + lado * W * 0.14 - fw * 0.475), y: Math.round(topo + fh * 0.02), animacao: prod.animacao ? { ...prod.animacao, atraso: prod.animacao.atraso + atraso } : prod.animacao });
      const frente: Camada = { ...prod, focoX: 50, focoY: 0, w: fw, h: fh, x: Math.round(W / 2 - fw / 2), y: topo };
      const d = Math.round(Math.min(W * 0.41, H * 0.26));
      const nomeTxt = camadas.find((x) => x.nome === 'Nome do produto');
      const unidade = unidadeDoNome(nomeTxt && nomeTxt.tipo === 'texto' ? nomeTxt.texto : '');
      const lista: Camada[] = [];
      let nomeFinal: Camada | null = null;
      for (const x of camadas) {
        if (x.nome === 'Produto') { lista.push(lado('Produto 2', -1, 0.08), lado('Produto 3', 1, 0.16), frente); continue; }
        if (x.nome === 'Preço') continue;
        if (x.nome === 'Logo do palco') { const e = Math.min(1, (H * 0.2) / x.h); lista.push({ ...x, w: Math.round(x.w * e), h: Math.round(x.h * e), x: Math.round(W / 2 - (x.w * e) / 2), y: Math.round(H * 0.012) }); continue; }
        // (v24: o nome fica ACIMA dos produtos, em letra pequena numa linha, e por cima de tudo — antes ficava escondido atrás dos pacotes)
        if (x.nome === 'Nome do produto' && x.tipo === 'texto') { nomeFinal = { ...x, acimaDoProduto: false, tamanho: Math.round(H * 0.028), h: Math.round(H * 0.05), w: Math.round(W * 0.9), x: Math.round(W * 0.05), y: Math.round(H * 0.3 - H * 0.025) }; continue; }
        if (x.nome === 'Botão') { lista.push({ ...x, y: Math.round(H * 0.875) }); continue; }
        lista.push(x);
      }
      const preco = camadas.find((x) => x.nome === 'Preço');
      if (preco && preco.tipo === 'selo') {
        const redondo: Camada = { ...preco, x: Math.round(W / 2 - d / 2), y: Math.round(H * 0.735 - d / 2), w: d, h: d, formato: 'circulo', realista: false, cor: '#0b0b0b', corFim: undefined, borda: '#e3141f', aroFora: undefined, empilhado: true, corSufixo: '#ffffff', aroDentro: '#ff2b2b',
          topo: '', moeda: preco.moeda || 'R$', corMoeda: '#ffffff', corValor: '#ffd21f', corTexto: '#ffffff', corTopo: undefined, contornoValor: undefined, fonte: 'anton', base: preco.base || unidade, ...(preco.animacao ? { animacao: { ...preco.animacao, atraso: Math.min(0.22, preco.animacao.atraso) } } : {}),
          sombra: { cor: 'rgba(0,0,0,.55)', desfoque: 30, dx: 0, dy: 12 } };
        const iFrente = lista.indexOf(frente);
        lista.splice(iFrente + 1, 0, redondo);
      }
      if (nomeFinal) lista.splice(lista.indexOf(frente) + 2, 0, nomeFinal);
      // F-445: a logo do ESTABELECIMENTO no canto de cima à direita, como nos outros modelos (F-448: um pouco maior, pedido do dono)
      if (logoDoCliente && !lista.some((x) => x.nome === 'Logo do estabelecimento')) {
        const lw = Math.round(W * 0.22), lh = Math.round(H * 0.11);
        lista.push({ ...imagem('Logo do estabelecimento', logoDoCliente, Math.round(W * 0.975 - lw), Math.round(H * 0.02), lw, lh, { ajuste: 'conter' }), id: `logo-loja-${k}`, animacao: { tipo: 'zoom', atraso: 0.3, duracao: 0.5, depois: null } });
      }
      arrumadas = lista;
    }
    const vivo: Camada[] = [
      { ...efeitoReal('Faíscas no ar (efeito)', 'brasas', 0, 0, W, H, { inicio: 0, velocidade: 1.3, repetir: true, mistura: 'lighter', opacidade: 0.8 }), id: `faiscas-${k}` },
      { ...efeitoReal('Fogo baixo no pé (efeito)', 'fogo-subindo', 0, Math.round(H * 0.72), W, Math.round(H * 0.28), { inicio: 0, velocidade: 1, repetir: true, mistura: 'lighter', ancora: 'baixo', opacidade: 0.75 }), id: `fogo-baixo-${k}` },
    ];
    return { ...c, documento: { ...c.documento, camadas: [...arrumadas.slice(0, iFundo), ...vivo, ...arrumadas.slice(iFundo)] } };
  });
}
/**
 * F-451 (referência v18, dono): a cada troca ENTRE PRODUTOS a cena é puxada para o fundo (imersão) e a logo (a do estabelecimento
 * ou a da promoção, o usuário escolhe) vem da TELA CHEIA, encolhe e BATE no centro, segura e vai embora para o fundo; aí os objetos
 * da cena nova entram um a um (comProdutosNoConcreto). Sem quebra de parede (ela só acontece uma vez, na abertura), sem chacoalhar,
 * sem esticar. A 1ª troca (abertura → 1º produto) não repete logo nenhuma: a abertura já mostrou as duas.
 */
export function comLogoNaTroca(clipes: ProjetoDeVideo['clipes'], src: string | null, formato: FormatoDoc = FORMATO): ProjetoDeVideo['clipes'] {
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const out = clipes.map((c) => ({ ...c, documento: c.documento ? { ...c.documento, camadas: [...c.documento.camadas], efeitos: { ...(c.documento.efeitos ?? {}), tela: [...(c.documento.efeitos?.tela ?? [])] } } : c.documento }));
  const lw = Math.round(W * 0.8), lh = Math.round(H * 0.3), lx = Math.round((W - lw) / 2), ly = Math.round(H * 0.45 - lh / 2);
  for (let k = 0; k < out.length - 1; k++) {
    const a = out[k], b = out[k + 1];
    if (!a.documento || !b.documento || !a.transicao || a.transicao.tipo === 'corte') continue;
    a.transicao = { ...a.transicao, tipo: 'dissolver' };
    if (!src || k + 1 === out.length - 1) continue; // nunca no encerramento
    const ov = transicaoEntre(out, k), atraso = +(ov / 2).toFixed(3), dur = 0.28, sai = +(atraso + dur + 0.5).toFixed(3);
    b.documento.camadas.push({ ...imagem('Logo passando na troca', src, lx, ly, lw, lh, { ajuste: 'conter' }), id: `logo-na-troca-entra-${k}`,
      animacao: { tipo: 'martelo', atraso, duracao: dur, depois: 'respirar', origem: { cx: W / 2, cy: H / 2, escala: 5, rastro: 1 }, saida: { tipo: 'diminuir', duracao: 0.22, em: sai } } });
  }
  return out;
}

/**
 * F-451 (referência v18): a cena de cada produto do modelo do concreto — logo da promoção no alto à esquerda, logo do estabelecimento
 * no alto à direita, o nome em letra pequena, UM produto grande no centro e a ETIQUETA de preço embaixo, por cima do produto.
 * Cada objeto entra EM SEQUÊNCIA vindo da tela cheia (centro) e encolhendo até o seu lugar, e BATE (soco curto de zoom + som).
 * Cena limpa: sem fogo, faíscas nem brilho vermelho.
 */
export function comProdutosNoConcreto(clipes: ProjetoDeVideo['clipes'], formato: FormatoDoc = FORMATO, logoDoCliente: string | null = null): ProjetoDeVideo['clipes'] {
  const { w: W, h: H } = TAMANHO_DOC[formato];
  return clipes.map((c, k) => {
    if (k === 0 || !c.documento || !c.documento.camadas.some((x) => x.nome === 'Produto')) return c;
    const camadas = c.documento.camadas;
    const nomeTxt = camadas.find((x) => x.nome === 'Nome do produto');
    const unidade = unidadeDoNome(nomeTxt && nomeTxt.tipo === 'texto' ? nomeTxt.texto : '');
    // a cena começa depois que a logo da troca vai embora (ou logo no início, na 1ª cena)
    const troca = camadas.find((x) => x.id?.startsWith('logo-na-troca-entra'))?.animacao?.saida;
    const base = troca?.em != null ? +(troca.em + troca.duracao - 0.05).toFixed(3) : clipes[k - 1]?.transicao?.tipo === 'chacoalha-longa' ? CORTE_DA_CHACOALHA : 0.15;
    const tempos: number[] = [];
    const bate = (x: { w: number; h: number }, atraso: number, dur: number, depois: TipoDeAnimacao | null) => {
      const e = Math.min(7, Math.max(2.4, 1.35 * Math.min(W / x.w, H / x.h)));
      tempos.push(+(atraso + dur).toFixed(3));
      return { tipo: 'martelo' as const, atraso: +atraso.toFixed(3), duracao: dur, depois, origem: { cx: W / 2, cy: H / 2, escala: +e.toFixed(2), rastro: 1 } };
    };
    const lista: Camada[] = [];
    for (const x of camadas) {
      if (x.nome === 'Produto' && x.tipo === 'imagem') {
        // F-452 (dono): igual ao modelo aprovado do fogo — 3 unidades juntas (uma na frente, duas dos lados), entrando com impacto
        const fh = Math.round(H * 0.44), fw = Math.round((W * 0.5 * 1.6 * H * 0.45 * 1.15) / fh), topo = Math.round(H * 0.27);
        const ani0 = bate({ w: W * 0.8, h: fh }, base, 0.3, 'respirar');
        const lado = (nome: string, l: -1 | 1): Camada => ({ ...x, id: `${x.id}-${nome.replace(' ', '')}`, nome, focoX: 50, focoY: 0, w: Math.round(fw * 0.95), h: Math.round(fh * 0.95), x: Math.round(W / 2 + l * W * 0.14 - fw * 0.475), y: Math.round(topo + fh * 0.02), animacao: { ...ani0, origem: { ...ani0.origem, cx: W / 2 + l * W * 0.14 } } });
        lista.push(lado('Produto 2', -1), lado('Produto 3', 1), { ...x, focoX: 50, focoY: 0, w: fw, h: fh, x: Math.round(W / 2 - fw / 2), y: topo, animacao: ani0 });
        continue;
      }
      if (x.nome === 'Logo do palco') { const e = Math.min(1, (H * 0.13) / x.h), w = Math.round(x.w * e), h = Math.round(x.h * e); lista.push({ ...x, w, h, x: Math.round(W * 0.03), y: Math.round(H * 0.02), animacao: { tipo: 'respirar' as const, atraso: 0, duracao: 0.4, depois: null } }); continue; }
      if (x.nome === 'Nome do produto' && x.tipo === 'texto') { const w = Math.round(W * 0.9), h = Math.round(H * 0.055); lista.push({ ...x, acimaDoProduto: false, tamanho: Math.round(H * 0.03), h, w, x: Math.round(W * 0.05), y: Math.round(H * 0.2), animacao: { tipo: 'surgir' as const, atraso: +(base + 0.2).toFixed(3), duracao: 0.2, depois: null } }); continue; }
      if (x.nome === 'Preço' && x.tipo === 'selo') {
        const w = Math.round(W * 0.66), h = Math.round(W * 0.3);
        lista.push({ ...x, x: Math.round(W / 2 - w / 2), y: Math.round(H * 0.73), w, h, formato: 'etiqueta', realista: false, cor: '#0d0d0d', corFim: undefined, borda: undefined, aroFora: undefined, aroDentro: undefined, empilhado: false,
          topo: 'POR APENAS:', moeda: x.moeda || 'R$', corMoeda: '#ffffff', corValor: '#ffd21f', corTexto: '#ffffff', corTopo: '#ffffff', corSufixo: '#ffffff', contornoValor: undefined, fonte: 'anton', base: x.base || unidade,
          animacao: bate({ w, h }, base + 0.22, 0.24, 'pulsar'), sombra: { cor: 'rgba(0,0,0,.55)', desfoque: 26, dx: 0, dy: 12 } });
        continue;
      }
      if (x.nome === 'Botão') { lista.push({ ...x, y: Math.round(H * 0.9) }); continue; }
      lista.push(x);
    }
    if (logoDoCliente && !lista.some((x) => x.nome === 'Logo do estabelecimento')) {
      const lw = Math.round(W * 0.24), lh = Math.round(H * 0.12);
      lista.push({ ...imagem('Logo do estabelecimento', logoDoCliente, Math.round(W * 0.97 - lw), Math.round(H * 0.02), lw, lh, { ajuste: 'conter' }), id: `logo-loja-${k}`, animacao: { tipo: 'respirar' as const, atraso: 0, duracao: 0.4, depois: null } });
    }
    // cada objeto que bate dá um soco curto na tela (sem chacoalhar)
    const tela = [...(c.documento.efeitos?.tela ?? []), ...[...new Set(tempos)].map((t, i) => ({ efeito: 'soco-de-zoom' as const, em: t, dur: 0.16, forca: i === 0 ? 0.3 : 0.18 }))];
    return { ...c, documento: { ...c.documento, camadas: lista, efeitos: { ...(c.documento.efeitos ?? {}), tela } } };
  });
}

const logoDaPromocao = (id: string): LogoDaPasta | null => {
  const l = LOGOS_DE_PROMOCAO.find((x) => x.id === id);
  return l ? { id: l.id, nome: l.nome, url: l.url, largura: l.largura, altura: l.altura } : null;
};
/** a logo de campanha do estilo no segmento (só da pasta do dono); sem nenhuma, a logo do próprio segmento */
export const logoDoEstilo = (e: EstiloDoConcorrente, s: SegmentoDeVideo): LogoDaPasta =>
  (e.logosDoSegmento?.[s.id] ?? e.logos).map(logoDaPromocao).find((x): x is LogoDaPasta => !!x) ?? logoDoSegmento(s);
const fundoDoEstilo = (e: EstiloDoConcorrente, pasta: SegmentoDoStudio) => {
  const fundos = fundosDoSegmento(pasta);
  return (e.fundo && fundos.find((f) => e.fundo!.test(`${f.id} ${f.nome}`))) || fundos[0];
};
const encarteDoEstilo = (pasta: SegmentoDoStudio) => encartesDoSegmento(pasta).find((x) => (formatosDoEncarte(x) as string[]).includes(FORMATO));

/** os palcos e os encartes EM PÉ que o segmento já tem no Studio (segmento desconhecido: nenhum) */
export function modelosDoSegmento(seg: string): ModeloDeVideo[] {
  const s = acharSegmento(seg); if (!s) return [];
  const pasta = daPasta(s);
  return [
    // F-442: primeiro os modelos de impacto, montados com os palcos e logos do próprio segmento
    ...ESTILOS_DOS_CONCORRENTES.map((e): ModeloDeVideo => {
      const comEncarte = !!e.comEncarte && !!encarteDoEstilo(pasta);
      return { id: e.id, nome: e.nome, descricao: e.descricao, formato: '9:16', tipo: 'estilo', capa: capaDoPalco(fundoDoEstilo(e, pasta), pasta), produtos: comEncarte ? undefined : e.produtos, comEncarte };
    }),
    ...fundosDoSegmento(pasta).map((f): ModeloDeVideo => ({ id: `palco-${f.id}`, nome: f.nome, descricao: 'Palco de ofertas: um produto por cena', formato: '9:16', tipo: 'palco', capa: capaDoPalco(f, pasta) })),
    ...encartesDoSegmento(pasta).filter((e) => (formatosDoEncarte(e) as string[]).includes(FORMATO))
      .map((e): ModeloDeVideo => ({ id: `encarte-${e.id}`, nome: e.nome, descricao: 'Encarte animado com os produtos', formato: '9:16', tipo: 'encarte', capa: capaDoEncarte(e.id) })),
  ];
}

const doExemplo = (p: ProdutoDeExemplo): ProdutoNoPalco => ({ nome: p.nome, preco: p.preco, precoDe: null, unidade: p.unidade, imagem: { url: p.src, fonte: 'MARCA', recortada: true } });

/** segmento sem exemplo e catálogo fora do ar: um produto em branco para o usuário trocar (nunca foto de fora) */
const SEM_EXEMPLO: ProdutoNoPalco = { nome: 'Seu produto', preco: 9.99, precoDe: null, unidade: null, imagem: null };

const logoDoSegmento = (s: SegmentoDeVideo): LogoDaPasta => {
  const arte = s.logos[0];
  return { id: `promocao-${arte.src.split('/').pop()!.replace(/\.\w+$/, '')}`, nome: 'Logo da promoção', url: arte.src, largura: arte.w, altura: arte.h };
};
type EncarteDoStudio = ReturnType<typeof encartesDoSegmento>[number];
const documentoAnimado = (encarte: EncarteDoStudio, lista: ProdutoNoPalco[], logo: LogoDaPasta, formato: FormatoDoc) => {
  const base = documentoDoEncarteOficial(encarte, lista.map((p, i) => ({ id: `exemplo-${i}`, obs: null, ...p })), { logoDoEncarte: logo }, formato);
  return temAnimacao(base) ? base : coreografia(base);
};

/** O encarte que já existe no Studio, com a logo do dono, em qualquer tamanho que ele tenha (A4, A4 deitado, 4:5, 1:1, TV…). */
export function documentoDoEncarte(id: string, seg: string, produtos: ProdutoNoPalco[], formato: FormatoDoc) {
  const s = acharSegmento(seg); const encarte = s && encartesDoSegmento(daPasta(s)).find((e) => `encarte-${e.id}` === id);
  if (!s || !encarte) throw new Error(`Encarte ${id} não existe em ${seg}`);
  if (!(formatosDoEncarte(encarte) as string[]).includes(formato)) throw new Error(`${encarte.nome} não tem o tamanho ${formato}`);
  return documentoAnimado(encarte, produtos, logoDoSegmento(s), formato);
}
/** os tamanhos de um encarte do segmento */
export const tamanhosDoEncarte = (id: string, seg: string): FormatoDoc[] => {
  const s = acharSegmento(seg); const e = s && encartesDoSegmento(daPasta(s)).find((x) => `encarte-${x.id}` === id);
  return e ? [...formatosDoEncarte(e)] as FormatoDoc[] : [];
};

/** Monta o vídeo pronto para editar. `produtos`: os do catálogo do sistema, quando o segmento não tem exemplo fixo. */
export function projetoDoModeloDeVideo(id: string, seg: string, produtos?: ProdutoNoPalco[]): ProjetoDeVideo {
  const s = acharSegmento(seg) ?? SEGMENTOS_DE_VIDEO[0]; const pasta = daPasta(s);
  const lista = produtos?.length ? produtos : s.produtos.length ? s.produtos.map(doExemplo) : [SEM_EXEMPLO];
  const estilo = ESTILOS_DOS_CONCORRENTES.find((e) => e.id === id);
  const logo = estilo ? logoDoEstilo(estilo, s) : logoDoSegmento(s);
  const fundos = fundosDoSegmento(pasta);
  const fundo = estilo ? fundoDoEstilo(estilo, pasta) : fundos.find((f) => `palco-${f.id}` === id) ?? fundos[0];
  const opcoes: OpcoesDoPalco = estilo ? {
    fundo, textoBotao: fundo.botoes[0], logoDoPalco: logo, segundos: estilo.segundos,
    movimento: { transicao: TROCAS_DE_IMPACTO[estilo.troca].tipo, balao: estilo.balao, impacto: { ...estilo.impacto, textoAbertura: estilo.frase ?? s.frase, textoFechamento: s.chamada } },
  } : {
    fundo, textoBotao: fundo.botoes[0], logoDoPalco: logo, segundos: 3,
    movimento: { impacto: { modeloDeTexto: 'oferta-amarela', textoAbertura: s.frase, textoFechamento: s.chamada } },
  };
  const encarte = estilo ? (estilo.comEncarte ? encarteDoEstilo(pasta) : undefined) : encartesDoSegmento(pasta).find((e) => `encarte-${e.id}` === id);
  const p = montarNoEstilo(estilo ?? null, encarte, estilo && !encarte ? lista.slice(0, estilo.produtos) : lista, FORMATO, opcoes, logo);
  // F-449: o vídeo sai igual ao modelo escolhido: o usuário troca fundo, logos, produtos e balões, mas não o estilo nem as transições
  return { ...p, estiloTravado: estilo?.nome ?? encarte?.nome ?? fundo.nome };
}

/** monta o vídeo: o palco com os produtos e, no modelo com encarte, o encarte inteiro no meio; por fim o jeito do modelo */
function montarNoEstilo(estilo: EstiloDoConcorrente | null, encarte: EncarteDoStudio | undefined, lista: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, logo: LogoDaPasta | null, respeitar = false): ProjetoDeVideo {
  // F-445: a logo do cliente que cai na abertura do fogo = a logo do estabelecimento; na amostra, a da Sobre Mídia no lugar
  const logoDoCliente = opcoes.logoDaLoja?.url ?? (respeitar ? null : '/logo-3d.png');
  const doEstilo = (p: ProjetoDeVideo) => (estilo ? comTrocasDeImpacto(comAberturaDoEstilo(comEntradaDaLogo(p, estilo.entradaDaLogo), estilo.troca, formato, logoDoCliente, opcoes.logoNaTroca), estilo.troca, formato, respeitar) : p);
  if (!encarte || !logo || !lista.length) return doEstilo(projetoDoCarrossel(lista, formato, opcoes));

  // encarte: a abertura, o fim, a música e os tempos são os do palco; no meio entra o encarte inteiro
  const doc = documentoAnimado(encarte, lista, logo, formato);
  const projeto = projetoDoCarrossel([lista[0]], formato, { ...opcoes, segundos: Math.min(6, duracaoDoVideo(doc)) + 2 });
  const meio = projeto.clipes.findIndex((c, i) => i > 0 && i < projeto.clipes.length - 1 && !!c.documento);
  const onde = meio < 0 ? projeto.clipes.findIndex((c) => !!c.documento) : meio;
  const t0 = inicios(projeto.clipes)[onde]; const t1 = inicios(projeto.clipes)[onde + 1] ?? Infinity;
  return doEstilo({
    ...projeto,
    clipes: projeto.clipes.map((c, i) => (i === onde ? { ...c, nome: encarte.nome, documento: doc } : c)),
    // os sons de queda e brilho eram do produto sozinho: no meio do encarte não há o que cair
    sons: projeto.sons?.filter((x) => x.em < t0 + 0.3 || x.em >= t1 - 0.3),
  });
}

/**
 * F-444 (pedido do dono): os modelos de vídeo na etapa "Modelos de vídeos" do Palco de Ofertas. Cada um tem um nome e um
 * vídeo de amostra gravado pelo motor do sistema (public/studio/amostras/<id>.mp4 + .jpg). Ao escolher, o vídeo da pessoa
 * (os produtos, o fundo e a logo DELA) sai no jeito do modelo: a entrada da logo, a abertura, as trocas e o balão.
 */
export const estiloDoModelo = (id?: string | null) => ESTILOS_DOS_CONCORRENTES.find((e) => e.id === id) ?? null;
export const amostraDoModelo = (id: string) => ({ video: `/studio/amostras/${id}.mp4`, poster: `/studio/amostras/${id}.jpg` });
/** os efeitos que cada modelo decide (o resto do impacto — trilha, sons, frases, ajustes — continua o da pessoa) */
const CHAVES_DO_MODELO = [...new Set(ESTILOS_DOS_CONCORRENTES.flatMap((e) => Object.keys(e.impacto)))] as (keyof ImpactoDoPalco)[];
/** o movimento no jeito do modelo; `antes` = como estava no Impacto Animado (para voltar a ele) */
export function movimentoDoModelo(id: string | null, atual: MovimentoDoPalco, antes: MovimentoDoPalco): MovimentoDoPalco {
  const e = estiloDoModelo(id);
  const impacto: ImpactoDoPalco = { ...(atual.impacto ?? {}) };
  for (const k of CHAVES_DO_MODELO) delete impacto[k];
  if (!e) {
    for (const k of CHAVES_DO_MODELO) if (antes.impacto?.[k] !== undefined) (impacto as Record<string, unknown>)[k] = antes.impacto[k];
    return { ...atual, transicao: antes.transicao, transicoes: antes.transicoes, balao: antes.balao, impacto };
  }
  return { ...atual, transicao: TROCAS_DE_IMPACTO[e.troca].tipo, transicoes: undefined, balao: e.balao, impacto: { ...impacto, ...e.impacto } };
}
/** o vídeo do palco no modelo escolhido (sem modelo: o Impacto Animado de sempre) */
export function projetoNoModelo(id: string | null, produtos: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, pasta: SegmentoDoStudio): ProjetoDeVideo {
  const e = estiloDoModelo(id);
  if (!e) return projetoDoCarrossel(produtos, formato, opcoes);
  const encarte = e.comEncarte ? encartesDoSegmento(pasta).find((x) => (formatosDoEncarte(x) as string[]).includes(formato)) : undefined;
  // tudo o que a pessoa editou no passo a passo (logo dela, logo do estabelecimento, textos, fundo, balão, trocas, trilha,
  // locução, ajustes de cada elemento) vai junto: o modelo só decide o jeito da abertura e dos efeitos
  // F-449: as trocas de cena são sempre as do modelo (a pessoa não muda o estilo nem as transições)
  const movimento = { ...opcoes.movimento, transicao: TROCAS_DE_IMPACTO[e.troca].tipo, transicoes: undefined };
  const p = montarNoEstilo(e, encarte, produtos, formato, { ...opcoes, movimento, segundos: opcoes.segundos ?? e.segundos }, opcoes.logoDoPalco ?? null, true);
  return { ...p, estiloTravado: e.nome };
}
