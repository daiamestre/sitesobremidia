// F-438/F-439: CRIAR VÍDEO POR SEGMENTO (o cliente escolhe o segmento, depois o palco ou o encarte).
// REGRA DO DONO (20/12/2026): nada de modelo de apresentação novo. O vídeo usa SÓ os PALCOS DE OFERTAS e os ENCARTES que já
// existem no Studio, no formato dos vídeos das referências (abertura e fim com frase 3D editável, troca com impacto e música).
// O nome do produto continua na regra do palco: sempre em cima do produto, a uma distância média, com a letra padrão.
// Nunca foto de banco, logo feita pelo sistema ou marca de concorrente.
import { comEfeitosDoFundo } from '@/lib/studio/video/efeitosDosFundos';
import { efeitoReal, forma as camadaDeForma, imagem, TAMANHO_DOC, texto as camadaDeTexto, type Camada, type Documento, type FormatoDoc } from '../documento';
import { coreografia, duracaoDoVideo, temAnimacao, type TipoDeAnimacao } from '../animacao';
import { capaDoEncarte, capaDoPalco, capaEmVideo, chaveDaCapaDoModelo, type CapaEmVideo } from '../capasEmVideo';
import { documentoDoEncarteOficial, encartesDoSegmento, formatosDoEncarte } from '../encartesOficiais';
import type { LogoDaPasta } from '../logos';
import { LOGOS_DE_PROMOCAO } from '../logosDePromocao';
import { LOGO_FARMA_OFERTAS } from '../logos';
import { DURACAO_DA_SUBIDA, SONS, impactoResolvido, type ImpactoDoPalco, type SomNoVideo } from '../impacto';
import { avisoLegal, EFEITOS_DO_PALCO, fundoServeNoFormato, fundosDoSegmento, projetoDoCarrossel, type EstiloDeBalao, type MovimentoDoPalco, type OpcoesDoPalco, type ProdutoNoPalco, type SegmentoDoStudio } from '../palco';
import type { EfeitoDeTela } from '../efeitosDeTela';
import { duracaoDoClipe, inicios, transicaoEntre, type ProjetoDeVideo, type TipoDeTransicao } from './linha';
import { comMedidasDaPessoa } from './ajustesNoModelo';
import { comBalaoDaPessoa } from './balaoDaPessoa';
import { ID_FARMA_OFERTAS, projetoFarmaOfertas } from './farmaOfertas';
import { exemploDaRelampago, ID_OFERTA_RELAMPAGO, projetoOfertaRelampago } from './ofertaRelampago';
import { camposDeTexto, comTextosDaPessoa, TEXTOS_DA_RELAMPAGO, type CampoDeTexto } from './textosDoVideo';
import { fechamentoDoModelo, fitaDoModelo, fraseDoModelo, textoDoModelo } from './frasesDosModelos';

/** F-484: o palco já entrega o produto em 3 unidades; aqui o modelo monta as dele e só aproveita a FOTO das de trás */
const ehDeTras = (c: Camada) => /^Produto [23]$/.test(c.nome);
const fotoDeTras = (camadas: Camada[], nome: string, foto: string) => { const c = camadas.find((x) => x.nome === nome); return c?.tipo === 'imagem' && c.src ? c.src : foto; };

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
      r('dorflex-gotas', 504, 905, 'Dorflex Gotas Analgésico 20 ml', 18.90),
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
      r('bolo-chocolate', 506, 600, 'Bolo de laranja Seven Boys 280 g', 12.90),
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
export type TrocaDeImpacto = 'fogo' | 'cacos' | 'energia' | 'cinema' | 'explosao' | 'confete' | 'natal';
/** a filmagem que COBRE a tela no corte: o pico (s, na filmagem) cai exatamente no meio da troca, e a filmagem segue na cena nova */
interface ReceitaDaTroca { /** F-450: troca sem filmagem (o modelo monta a sua) */ semFilmagem?: boolean; /** F-462: só nas trocas de produto (o fechamento segue o dissolver) */ soProdutos?: boolean; efeito: string; pico: number; /** a filmagem começa deste segundo (pula o começo fraco) e quanto esticar para o alto */ desde?: number; esticado?: number; velocidade: number; escala: number; mistura?: 'chave' | 'screen' | 'lighter'; /** F-447: um véu de fogo na TELA TODA, mesclado (screen) por cima dos produtos, com esta opacidade */ brilho?: number; tipo: TipoDeTransicao; nome: string; /** F-445: o fogo nasce no chão e sobe (a caixa é a tela inteira) */ alto?: number; subida?: number; vida?: number; densa?: number; ancora?: 'baixo' }
export const TROCAS_DE_IMPACTO: Record<TrocaDeImpacto, ReceitaDaTroca> = {
  // F-445 (referência v24): o fogo NASCE EMBAIXO e sobe cobrindo o produto que sai; o novo surge no fogo, no MESMO fundo (sem zoom de tela)
  // quadro a quadro (v24, brilho medido): as labaredas sobem ~0,25 s antes do meio da troca e cobrem a tela no pico (0,15 s antes do
  // meio), o produto novo surge dentro delas e o fogo some ~0,3 s depois do meio (a filmagem deitada é ESTICADA para o alto, nítida, e começa do trecho forte)
  fogo: { efeito: 'parede-de-fogo', pico: 1.52, desde: 0.88, velocidade: 1.6, escala: 1, mistura: 'chave', tipo: 'dissolver', nome: 'Fogo subindo na troca', ancora: 'baixo', alto: 1.4, esticado: 2.2, subida: 0.15, vida: 0.7, densa: 2, brilho: 1.3 },
  cacos: { efeito: 'vidro-estilhacos', pico: 0.5, velocidade: 1, escala: 1.8, tipo: 'dissolver', nome: 'Troca de concreto', semFilmagem: true },
  // F-463 (referência r03): a cena inteira gira e sai; a nova chega gigante e torta, com estrelas douradas por trás
  natal: { efeito: 'estrelas-douradas', pico: 0.3, velocidade: 1, escala: 1.6, tipo: 'dissolver', nome: 'Troca de Natal', semFilmagem: true },
  energia: { efeito: 'onda-de-energia', pico: 0.5, velocidade: 2.2, escala: 2.4, mistura: 'lighter', tipo: 'deslizar-cima', nome: 'Onda de choque' },
  cinema: { efeito: 'explosao-cogumelo', pico: 2, velocidade: 2.6, escala: 1.6, tipo: 'dissolver', nome: 'Explosão de cinema' },
  explosao: { efeito: 'explosao-fogo', pico: 1.5, velocidade: 2.4, escala: 1.45, tipo: 'dissolver', nome: 'Explosão' },
  confete: { efeito: 'confete', pico: 0.6, velocidade: 1, escala: 1.25, tipo: 'desfocar', nome: 'Chuva de confete' },
};
/** F-467: o que a pessoa escolheu e nenhum modelo pode trocar */
export interface EscolhasDaPessoa { anterior: string | null; balao?: boolean; texto?: boolean }

export interface EstiloDoConcorrente {
  /** F-467: receita do motor (só nos vídeos criados) */
  receita?: unknown;
  id: string; nome: string; descricao: string;
  /** a logo de campanha que abre o vídeo (ids da pasta de promoção, em ordem de preferência; por segmento quando houver) */
  logos: string[]; logosDoSegmento?: Partial<Record<string, string[]>>;
  /** como a logo ENTRA (no mesmo tempo da batida: os sons e os efeitos da quebra continuam no ponto) */
  entradaDaLogo: TipoDeAnimacao;
  /** o palco preferido (pelo nome ou id); sem achar, o primeiro do segmento */
  fundo?: RegExp; segundos: number; balao: EstiloDeBalao; troca: TrocaDeImpacto;
  impacto: ImpactoDoPalco; produtos: number; comEncarte?: boolean;
  /** F-534: modelo que só existe neste segmento */
  soSegmento?: string;
  /** F-445: a frase da abertura na amostra (a que a pessoa escreve continua a dela) */ frase?: string;
}
const ACOUGUE = ['promocao-sexta-da-carne-brasa', 'promocao-ofertao-da-carne', 'promocao-semana-do-acougue', 'promocao-festival-acougue'];
const HORTI = ['promocao-feirinha-do-hortifruti-verde-amarelo'];
/** F-487 (pedido do dono): o produto fica na tela tempo de ver a animação, reconhecer o produto e ler o preço. O preço só assenta até 1,6 s
 * depois do corte e o efeito de saída come o último meio segundo: com 6 s sobram mais de 3,5 s com tudo parado e legível. */
export const SEGUNDOS_PARA_LER = 6;
export const ESTILOS_DOS_CONCORRENTES: EstiloDoConcorrente[] = [
  {
    id: 'video-explosao-de-fogo', nome: 'Queima de Estoque', descricao: 'A logo chega com explosão curta que vira fumaça e pisca; a sua logo cai e chacoalha a tela com faíscas; a frase prata bate e o fogo sobe trazendo cada produto girando',
    logos: ['promocao-operacao-detona-preco', 'promocao-saldao-de-ofertas', 'promocao-show-de-ofertas'],
    logosDoSegmento: { acougue: ACOUGUE, hortifruti: HORTI }, entradaDaLogo: 'martelo',
    fundo: /fogo|black|preto|escuro|noite/i, segundos: SEGUNDOS_PARA_LER, balao: 'placa-dourada', troca: 'fogo', produtos: 5,
    impacto: { modeloDeTexto: 'super-ouro', queda: true, reais: true, camera: true, fim: 'loja' },
  },
  {
    id: 'video-vidro-quebrando', nome: 'Concreto quebrando', descricao: 'A logo chega gigante, diminui e bate quebrando a parede de concreto; a bola de fogo vira um anel de fumaça; a cada produto a logo passa gigante na frente da tela e o produto entra com impacto e etiqueta de preço',
    logos: ['promocao-esquenta-black-friday-preta', 'promocao-preco-baixo-e-aqui', 'promocao-super-ofertas'],
    logosDoSegmento: { acougue: ['promocao-quarta-das-carnes', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'martelo',
    fundo: /black|preto|escuro|noite|fogo|vermelho/i, segundos: SEGUNDOS_PARA_LER, balao: 'placa-vermelha', troca: 'cacos', produtos: 5,
    impacto: { modeloDeTexto: 'aco-polido', queda: true, reais: true, camera: true },
  },
  {
    id: 'video-onda-de-choque', nome: 'Onda de choque', descricao: 'A frase vem de longe com raio e sirene, depois a logo cai balançando com onda de energia; cada produto sobe na onda',
    logos: ['promocao-fim-de-semana-de-ofertas', 'promocao-fecha-mes', 'promocao-mega-oferta-azul'],
    logosDoSegmento: { acougue: ['promocao-sabado-da-carne', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'cair-do-ceu',
    fundo: /alerta|sirene|azul/i, segundos: SEGUNDOS_PARA_LER, balao: 'placa-amarela', troca: 'energia', produtos: 6,
    impacto: { modeloDeTexto: 'luz-3d', queda: true, sirene: true, reais: true, camera: true },
  },
  {
    id: 'video-explosao-de-cinema', nome: 'Explosão de cinema', descricao: 'A frase chega gigante com explosão de cinema e fumaça, depois a logo bate com bola de fogo; a explosão abre cada oferta',
    logos: ['promocao-melhor-preco-da-cidade', 'promocao-sempre-o-menor-preco', 'promocao-oferta-do-dia'],
    logosDoSegmento: { acougue: ['promocao-sexta-da-carne-touro', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'martelo',
    fundo: /fogo|escuro|preto/i, segundos: SEGUNDOS_PARA_LER, balao: 'oval-vermelho', troca: 'cinema', produtos: 4,
    impacto: { modeloDeTexto: 'cinema-3d', queda: true, reais: true, camera: true, explosao: true },
  },
  {
    id: 'video-encarte-explosivo', nome: 'Encarte explosivo', descricao: 'A logo encolhe na tela e a frase sobe; o encarte do segmento com todos os preços entra e sai por explosão de fogo',
    logos: ['promocao-ofertas-da-semana-verde', 'promocao-oferta-do-dia'],
    logosDoSegmento: { acougue: ['promocao-ofertas-do-acougue', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'chegar-gigante',
    segundos: SEGUNDOS_PARA_LER, balao: 'placa-vermelha', troca: 'explosao', produtos: 8, comEncarte: true,
    impacto: { modeloDeTexto: 'bold-3d', queda: true, reais: true, camera: true },
  },
  {
    id: 'video-festa-de-ofertas', nome: 'Festa de ofertas', descricao: 'A logo sobe flutuando, a frase quica e cai confete; cada produto entra num giro desfocado com confete, sem fogo (ótimo para hortifrúti)',
    logos: ['promocao-dia-de-economizar-muito', 'promocao-ofertas-do-dia-verde', 'promocao-show-de-ofertas-luzes'],
    logosDoSegmento: { acougue: ['promocao-domingo-da-carne', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'subir',
    fundo: /neon|alerta/i, segundos: SEGUNDOS_PARA_LER, balao: 'placa-verde', troca: 'confete', produtos: 5,
    impacto: { modeloDeTexto: 'pipoca', queda: true, reais: true },
  },
  {
    // F-463 (referência r03, vídeo vermelho de Natal)
    id: 'video-natal-vermelho', nome: 'Natal vermelho', descricao: 'A logo de Natal vem gigante e estoura em estrelas douradas; a tela gira e cada produto chega grande ao lado da placa com guirlanda',
    logos: ['promocao-natal-de-ofertas-guirlanda', 'promocao-natal-de-ofertas-coroa', 'promocao-natal-de-ofertas-verde'], entradaDaLogo: 'martelo',
    fundo: /natal-vermelho/i, segundos: SEGUNDOS_PARA_LER, balao: 'placa-vermelha', troca: 'natal', produtos: 4,
    impacto: { modeloDeTexto: 'ouro-real', queda: true, reais: true },
  },
  {
    // F-483 (dono, 28/12: 4 vídeos de referência): duas cores que a pessoa escolhe, objetos reais do segmento e moedas
    id: ID_OFERTA_RELAMPAGO, nome: 'Oferta Relâmpago', descricao: 'Fundo em duas cores que você escolhe, alimentos reais do seu segmento com moedas de ouro voando, selo dourado e o preço 3D que estoura das moedas',
    logos: ['promocao-operacao-detona-preco', 'promocao-super-ofertas'],
    logosDoSegmento: { acougue: ['promocao-ofertas-do-acougue', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'martelo',
    segundos: SEGUNDOS_PARA_LER, balao: 'placa-vermelha', troca: 'energia', produtos: 4,
    impacto: { modeloDeTexto: 'bold-3d', queda: true, reais: true },
  },
  // F-534 (dono, 02/01/2027): só na farmácia, recriado da referência 12 escolhida por ele; movimento calmo, sem explosão
  {
    id: ID_FARMA_OFERTAS, nome: 'Farma Ofertas', descricao: 'Palco azul na parede amarela, o produto desliza para o lugar, o preço sai de trás dele e a fita corre embaixo',
    logos: ['oficial-farma-ofertas'], entradaDaLogo: 'zoom', soSegmento: 'farmacia', fundo: /farma-ofertas/, frase: 'SAÚDE COM PREÇO BAIXO',
    segundos: SEGUNDOS_PARA_LER, balao: 'painel-azul', troca: 'energia', produtos: 10,
    impacto: { modeloDeTexto: 'bold-3d', queda: false, reais: false, corTexto1: '#ffffff', bordaTexto1: '#06248c', corTexto2: '#ffffff', bordaTexto2: '#06248c' },
  },
];
/** F-534: os modelos que o segmento pode usar; os próprios dele vêm primeiro */
/** F-535 (dono, 02/01/2027): por enquanto a farmácia só tem estes, além do Impacto Animado. Vídeo já salvo em outro modelo continua abrindo nele. */
const SO_ESTES: Record<string, string[]> = { farmacia: ['video-farma-ofertas', 'video-oferta-relampago'] };
export const estilosDoSegmento = (seg?: string | null) => [...ESTILOS_DOS_CONCORRENTES.filter((e) => e.soSegmento && e.soSegmento === seg), ...ESTILOS_DOS_CONCORRENTES.filter((e) => !e.soSegmento)]
  .filter((e) => !SO_ESTES[seg ?? ''] || SO_ESTES[seg ?? ''].includes(e.id));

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
    // a mesma troca nos dois formatos (pedido do dono em 28/12)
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
/** F-473: em pé a troca puxa para cima e para baixo; deitado (TV) ela puxa para os lados, na proporção da tela */
const ladoDaTroca = (d: Documento, k: number): 'baixo' | 'cima' | 'direita' | 'esquerda' => {
  const { w, h } = TAMANHO_DOC[d.formato];
  return w > h ? (k % 2 ? 'direita' : 'esquerda') : k % 2 ? 'baixo' : 'cima';
};
export function comTrocasDeTela(clipes: ProjetoDeVideo['clipes'], dur = 0.6, forca = 1, semClarao = false, modo: 'fogo' | 'imersao' = 'fogo'): ProjetoDeVideo['clipes'] {
  return clipes.map((c, k) => {
    if (k === 0 || !c.documento || clipes[k - 1].transicao?.tipo === 'corte') return c;
    const em = +Math.max(0, transicaoEntre(clipes, k - 1) / 2 - 0.02).toFixed(3);
    // F-446: no fogo a troca é só o puxão e o tremor (sem clarão nem embaçado: a referência não fica branca)
    // F-451 (concreto, v18): a troca é uma IMERSÃO — o fundo e os elementos são puxados para trás (zoom com rastro), sem chacoalhar nem esticar
    const tela: EfeitoDeTela[] = [...(c.documento.efeitos?.tela ?? []), ...(modo === 'imersao'
      ? [{ efeito: 'imersao' as const, em: +Math.max(0, em - 0.1).toFixed(3), dur: 0.45, forca }]
      : semClarao
      ? [{ efeito: 'puxar' as const, em: em + 0.03, dur: 0.14, forca: 0.35 * forca, direcao: ladoDaTroca(c.documento, k) }, { efeito: 'chacoalhar' as const, em: em + 0.17, dur: 0.12, forca: 0.9 * forca }]
      : [{ efeito: 'troca-de-impacto' as const, em, dur, forca, direcao: ladoDaTroca(c.documento, k) }])];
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
  // F-468: na TV (deitado) a logo e a frase do fogo e do concreto abrem grandes e centradas; os efeitos seguem a logo. Em pé não muda.
  const naTv = W > H && (estilo === 'fogo' || estilo === 'cacos');
  const naCaixa = (c: Camada, w: number, h: number, meioY: number): Camada => ({ ...c, w: Math.round(w), h: Math.round(h), x: Math.round((W - w) / 2), y: Math.round(meioY - h / 2) });
  const logo = naTv ? naCaixa(camadas[iLogo], W * 0.5, H * 0.5, H * 0.36) : camadas[iLogo];
  const fraseBase = iFrase >= 0 ? camadas[iFrase] : null;
  const frase = naTv && fraseBase?.tipo === 'texto'
    ? { ...naCaixa(fraseBase, W * 0.8, H * 0.24, H * 0.72), tamanho: Math.round(Math.min(H * 0.1, (W * 0.6) / (Math.max(1, fraseBase.texto.length) * 0.62))) } as Camada
    : fraseBase;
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
      const lw = W * 0.78, lh = H * (naTv ? 0.42 : 0.3), ly = H * (naTv ? 0.36 : 0.3);
      const cliente = { ...logo, id: 'logo-do-cliente-na-abertura', nome: 'Sua logo na abertura', src: logoDoCliente, x: Math.round((W - lw) / 2), y: Math.round(ly - lh / 2), w: Math.round(lw), h: Math.round(lh), animacao: ani('martelo', 2.83, 0.36, 'respirar') } as Camada;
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
    // TV (deitada): os carrinhos vêm das LATERAIS, bem maiores, um da esquerda e o outro da direita (espelhado), e batem no centro
    const deLado = W > H, cw = deLado ? W * 0.78 : H * 0.48, ch = cw * 992 / 1536, junta = cw * 0.05;
    const carrinho = (primeiro: boolean) => {
      const lado = deLado ? (primeiro ? 'esquerda' : 'direita') : (primeiro ? 'cima' : 'baixo');
      const eixo = (deLado ? W : H) / 2 + (primeiro ? -1 : 1) * (cw / 2 - junta); // meio do carrinho no eixo em que ele anda
      const soco = deLado ? (primeiro ? 'socar-da-esquerda' as const : 'socar-da-direita' as const) : (primeiro ? 'socar-de-cima' as const : 'socar-de-baixo' as const);
      const volta = deLado ? (primeiro ? 'esquerda' as const : 'direita' as const) : (primeiro ? 'subir' as const : 'descer' as const);
      return { ...imagem(`Carrinho da batida (${lado})`, '/studio/efeitos/carrinho-batida.webp',
        Math.round((deLado ? eixo : W / 2) - cw / 2), Math.round((deLado ? H / 2 : eixo) - ch / 2), Math.round(cw), Math.round(ch),
        { brilho: 125, contraste: 115, espelhar: deLado && !primeiro, animacao: { ...ani(soco, tCarros - dSoco, dSoco), saida: { tipo: volta, duracao: 0.3, em: tCarros + 0.2 } } }),
        rot: deLado ? 0 : primeiro ? 90 : -90, id: `carrinho-batida-${lado}` }; // frente com frente: alça para fora, bico do cesto no meio
    };
    extrasNaFrente.push(carrinho(true), carrinho(false));
    tDeLado.push(tCarros);
    frente.push(no('Clarão da batida dos carrinhos (efeito)', 'clarao-impacto', W / 2, H / 2, W * 1.0, { inicio: tCarros - 0.06, velocidade: 1.4, duracao: 0.3, mistura: 'screen', opacidade: 0.85 }));
    telaDaAbertura.push(
      { efeito: 'troca-de-impacto', em: tCarros - 0.04, dur: 0.34, forca: 0.5 },
      { efeito: 'puxar', em: tCarros + 0.03, dur: 0.08, direcao: deLado ? 'direita' : 'baixo', forca: 0.6 }, { efeito: 'puxar', em: tCarros + 0.1, dur: 0.08, direcao: deLado ? 'esquerda' : 'cima', forca: 0.6 },
    );
    // a frase prata aparece com os carrinhos saindo (por cima deles, nada a cobre)
    // na referência a frase fica um pouco mais alta (centro a ~55% da tela) e à vista até o fogo cobrir aos ~5,9 s
    if (frase) novaFrase = { ...frase, w: Math.round(frase.w * (naTv ? 1.25 : 0.95)), x: Math.round(naTv ? (W - frase.w * 1.25) / 2 : frase.x + frase.w * 0.025), // F-529: em pé, sem a logo do cliente, a logo da promoção fica na tela até 0,60 da altura: o nome da loja vem abaixo dela
      y: !naTv && !logoDoCliente ? Math.round(H * 0.605) : Math.round(H * (naTv ? 0.74 : 0.555) - frase.h / 2), animacao: ani('chegar-gigante', tCarros + 0.06, 0.15, 'pulsar') };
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
    const kL = Math.min(1, (H * (naTv ? 0.5 : frase ? 0.36 : 0.44)) / logo.h, (W * 0.9) / logo.w);
    const lw0 = Math.round(logo.w * kL), lh0 = Math.round(logo.h * kL);
    const lcy = naTv ? cy : frase ? H * 0.34 : cy;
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
      const fy0 = Math.min(H * (naTv ? 0.95 : 0.8) - fh0, lcy + lh0 / 2 + H * 0.03);
      novaFrase = { ...frase, w: fw0, h: fh0, x: Math.round(W / 2 - fw0 / 2), y: Math.round(fy0), animacao: { ...ani('martelo', tf - 0.26, 0.26, 'pulsar'), origem: { cx: W / 2, cy: H / 2, escala: 4.5, rastro: 1 }, ...saidaAb } };
      batidaDaFrase = tf;
      telaDaAbertura.push({ efeito: 'soco-de-zoom', em: tf, dur: 0.16, forca: 0.25 });
    }
    if (logoDoCliente && ts != null) {
      telaDaAbertura.push({ efeito: 'imersao', em: ts - 0.1, dur: 0.45 });
      const lw = W * 0.78, lh = H * (naTv ? 0.42 : 0.3), tc = ts + 0.32;
      paredeExplodindo(H * 0.45, tc);
      explosaoGrandeDaLoja(W / 2, H * 0.45, tc);
      extrasNaFrente.push({ ...logo, id: 'logo-do-cliente-na-abertura', nome: 'Sua logo na abertura', src: logoDoCliente, x: Math.round((W - lw) / 2), y: Math.round(H * 0.45 - lh / 2), w: Math.round(lw), h: Math.round(lh), animacao: { ...ani('martelo', ts + 0.02, tc - ts - 0.02, 'respirar'), origem: { cx: W / 2, cy: H * 0.45, escala: 4.2, rastro: 1 } } } as Camada);
      tBatidas.push(tc);
      duracaoMinima0 = tc + 2.1;
    } else if (frase) duracaoMinima0 = tf + 1.6;
  } else if (estilo === 'energia') {
    if (frase) novaFrase = { ...frase, animacao: ani('zoom-de-longe', 0.25, 0.55, 'pulsar') };
    batidaDaFrase = 0.8;
    novaLogo = { ...logo, animacao: ani(logo.animacao?.tipo ?? 'cair-do-ceu', 1.35, 0.55, 'balancar') }; // F-534: a entrada é a do modelo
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
  } else if (estilo === 'natal') {
    // F-463 (r03): a logo de Natal vem GIGANTE, bate e estoura em estrelas douradas; a tela gira e a logo da LOJA repete o jogo
    const ts = 1.9, alvoY = H * (W > H ? 0.36 : 0.4), lw0 = Math.round(W * (W > H ? 0.6 : 0.93)), lh0 = Math.round(H * (W > H ? 0.58 : 0.52)), fw0 = Math.round(W * (W > H ? 0.8 : 0.84)), fh1 = W > H ? Math.round(H * 0.28) : frase?.h ?? 0;
    const sai = logoDoCliente ? { saida: { tipo: 'diminuir' as const, duracao: 0.14, em: ts - 0.12 } } : {};
    novaLogo = { ...logo, x: Math.round((W - lw0) / 2), y: Math.round(alvoY - lh0 / 2), w: lw0, h: lh0, animacao: { ...ani('martelo', 0.08, 0.34, 'respirar'), origem: { cx: W / 2, cy: alvoY, escala: 4.5, rastro: 1 }, ...sai } } as Camada;
    atras.push(estouroDeEstrelas('Estrelas da abertura (efeito)', 0.3, W, H, alvoY));
    tBatidas.push(0.42);
    if (frase) novaFrase = { ...frase, w: fw0, h: fh1, x: Math.round((W - fw0) / 2), y: Math.round(Math.min(H * 0.97 - fh1, alvoY + lh0 / 2 + H * 0.015)), animacao: { ...ani('martelo', 0.75, 0.24, 'pulsar'), ...sai } } as Camada;
    duracaoMinima0 = 2;
    if (logoDoCliente) {
      const lw = W * 0.92, lh = H * 0.4;
      telaDaAbertura.push({ efeito: 'giro-sair', em: ts - 0.26, dur: 0.26, forca: 1 }, { efeito: 'giro-entrar', em: ts, dur: 0.5, forca: 0.8 });
      extrasNaFrente.push(estouroDeEstrelas('Estrelas da sua logo (efeito)', ts + 0.1, W, H, alvoY));
      extrasNaFrente.push({ ...logo, id: 'logo-do-cliente-na-abertura', nome: 'Sua logo na abertura', src: logoDoCliente, x: Math.round((W - lw) / 2), y: Math.round(alvoY - lh / 2), w: Math.round(lw), h: Math.round(lh), animacao: { ...ani('martelo', ts + 0.02, 0.3, 'respirar'), origem: { cx: W / 2, cy: alvoY, escala: 4.2, rastro: 1 } } } as Camada);
      tBatidas.push(ts + 0.32); duracaoMinima0 = ts + 1.8;
    }
  } else if (estilo === 'confete') {
    novaLogo = { ...logo, animacao: ani(logo.animacao?.tipo ?? 'subir', 0.05, 0.5, 'flutuar') };
    if (frase) novaFrase = { ...frase, animacao: ani('quicar', 0.65, 0.55, 'pulsar') };
    frente.push(tela('Confete da abertura (efeito)', 'confete', { inicio: 0.1, velocidade: 1.3 }, 1));
  }
  // monta na ordem: o que é de trás da frase, a frase, o de trás da logo, a logo, e o que cobre a tela por último
  const resto = camadas.filter((_, i) => i !== iLogo && i !== iFrase); // pelo lugar: na TV a logo e a frase são cópias maiores, e a original não pode ficar atrás
  const iFundo = Math.max(0, resto.findIndex((x) => x.nome === 'Fundo oficial')) + 1;
  const novas: Camada[] = [...resto.slice(0, iFundo), ...atrasDaFrase, ...(novaFrase ? [novaFrase] : []), ...atras, novaLogo, ...resto.slice(iFundo).filter((x) => !((estilo === 'fogo' || estilo === 'cacos' || estilo === 'natal') && (x.nome === 'Botão' || (logoDoCliente && x.nome === 'Logo do estabelecimento')))), ...extrasNaFrente, ...frente];
  // a abertura que cresce empurra o resto (sons e falas depois dela) pelo mesmo tanto
  const dAntes = duracaoDoClipe(c0), mais = Math.max(0, +(duracaoMinima0 - dAntes).toFixed(3));
  const fimAntes = inicios(p.clipes)[1] ?? dAntes, corte = fimAntes - 0.6;
  const clipes0 = p.clipes.map((c, k) => (k !== 0 ? c : { ...c, ...(mais ? { duracao: dAntes + mais } : {}), documento: { ...d, ...(mais && d.video ? { video: { ...d.video, duracao: dAntes + mais } } : {}), camadas: novas, efeitos: { ...(d.efeitos ?? {}), quebra: false, quebraReal: false, ...(estilo === 'fogo' || estilo === 'cacos' || estilo === 'natal' ? { tremor: estilo === 'fogo', camera: true, fogo: false } : {}), ...(telaDaAbertura.length ? { tela: [...(d.efeitos?.tela ?? []), ...telaDaAbertura] } : {}) } } }));
  const srcDaTroca = logoNaTroca === 'loja' && logoDoCliente ? logoDoCliente : (logo.tipo === 'imagem' ? logo.src : null);
  const clipes = estilo === 'fogo' ? comTrocasDeTela(comProdutosEmFogo(clipes0, formato, logoDoCliente), 0.75, 1, true)
    : estilo === 'cacos' ? comTrocasDeTela(comProdutosNoConcreto(comLogoNaTroca(clipes0, srcDaTroca, formato), formato, logoDoCliente), 0.75, 1, true, 'imersao')
    : estilo === 'natal' ? comTrocasDeGiro(comProdutosNoNatal(clipes0, formato, logoDoCliente)) : clipes0;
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
  if (estilo === 'natal') {
    // F-463: em cada troca, o vento do giro, a batida da cena assentando e o brilho das estrelas
    const ini = inicios(clipes);
    clipes.forEach((c, k) => {
      if (k === 0 || !c.documento) return;
      sons.push({ som: 'whoosh', em: +Math.max(0, ini[k] - 0.1).toFixed(3), volume: SONS.whoosh.volume * 1.3 });
      sons.push({ som: 'impacto', em: +(ini[k] + 0.4).toFixed(3), volume: SONS.impacto.volume });
      sons.push({ som: 'brilho', em: +(ini[k] + 0.45).toFixed(3) });
    });
  }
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
    const camadas = c.documento.camadas.map((x) => (/^Produto( [23])?$/.test(x.nome) && x.animacao && /^mola-/.test(x.animacao.tipo) ? { ...x, animacao: { ...x.animacao, tipo: 'girar' as TipoDeAnimacao, atraso: Math.min(0.06, x.animacao.atraso), duracao: 0.42 } } : x));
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
      const lado = (nome: string, lado: -1 | 1, atraso: number): Camada => ({ ...prod, src: fotoDeTras(camadas, nome, prod.src), id: `${prod.id}-${nome.replace(' ', '')}`, nome, focoX: 50, focoY: 0, larguraVisivelMax: Math.round(W * 0.62), w: Math.round(fw * 0.95), h: Math.round(fh * 0.95), x: Math.round(W / 2 + lado * W * 0.14 - fw * 0.475), y: Math.round(topo + fh * 0.02), animacao: prod.animacao ? { ...prod.animacao, atraso: prod.animacao.atraso + atraso } : prod.animacao });
      const frente: Camada = { ...prod, focoX: 50, focoY: 0, larguraVisivelMax: Math.round(W * 0.66), w: fw, h: fh, x: Math.round(W / 2 - fw / 2), y: topo };
      const d = Math.round(Math.min(W * 0.41, H * 0.26));
      const nomeTxt = camadas.find((x) => x.nome === 'Nome do produto');
      const unidade = unidadeDoNome(nomeTxt && nomeTxt.tipo === 'texto' ? nomeTxt.texto : '');
      const lista: Camada[] = [];
      let nomeFinal: Camada | null = null;
      for (const x of camadas) {
        if (ehDeTras(x)) continue;
        if (x.nome === 'Produto') { lista.push(lado('Produto 2', -1, 0), lado('Produto 3', 1, 0), frente); continue; }
        if (x.nome === 'Preço') continue;
        if (x.nome === 'Logo do palco') { const e = Math.min(1, (H * 0.2) / x.h); lista.push({ ...x, w: Math.round(x.w * e), h: Math.round(x.h * e), x: Math.round(W / 2 - (x.w * e) / 2), y: Math.round(H * 0.012) }); continue; }
        // (v24: o nome fica ACIMA dos produtos, em letra pequena numa linha, e por cima de tudo — antes ficava escondido atrás dos pacotes)
        if (x.nome === 'Nome do produto' && x.tipo === 'texto') { nomeFinal = { ...x, acimaDoProduto: false, caber: true, tamanho: Math.round(H * 0.028), h: Math.round(H * 0.05), w: Math.round(W * 0.9), x: Math.round(W * 0.05), y: Math.round(H * 0.3 - H * 0.025) }; continue; }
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
      // na TV a parede de fogo ocupa a largura toda; a filmagem de pé cortada virava um retângulo de fogo num lado só
      { ...efeitoReal('Fogo baixo no pé (efeito)', W > H ? 'parede-de-fogo' : 'fogo-subindo', 0, Math.round(H * (W > H ? 0.14 : 0.72)), W, W > H ? H : Math.round(H * 0.28), { inicio: 0, velocidade: 1, repetir: true, mistura: 'lighter', ancora: 'baixo', opacidade: 0.75 }), id: `fogo-baixo-${k}` },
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
  const deitado = W > H, lw = Math.round(W * 0.8), lh = Math.round(H * (deitado ? 0.7 : 0.3)), lx = Math.round((W - lw) / 2), ly = Math.round(H * 0.45 - lh / 2);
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
    // na TV as logos e o botão ficam na altura da logo gigante: só aparecem depois que ela passa
    const naTv = W > H && troca?.em != null;
    const daLogo = naTv ? { tipo: 'surgir' as const, atraso: base, duracao: 0.2, depois: null } : { tipo: 'respirar' as const, atraso: 0, duracao: 0.4, depois: null };
    const tempos: number[] = [];
    const bate = (x: { w: number; h: number }, atraso: number, dur: number, depois: TipoDeAnimacao | null) => {
      const e = Math.min(7, Math.max(2.4, 1.35 * Math.min(W / x.w, H / x.h)));
      tempos.push(+(atraso + dur).toFixed(3));
      return { tipo: 'martelo' as const, atraso: +atraso.toFixed(3), duracao: dur, depois, origem: { cx: W / 2, cy: H / 2, escala: +e.toFixed(2), rastro: 1 } };
    };
    const lista: Camada[] = [];
    for (const x of camadas) {
      if (ehDeTras(x)) continue;
      if (x.nome === 'Produto' && x.tipo === 'imagem') {
        // F-452 (dono): igual ao modelo aprovado do fogo — 3 unidades juntas (uma na frente, duas dos lados), entrando com impacto
        const fh = Math.round(H * 0.44), fw = Math.round((W * 0.5 * 1.6 * H * 0.45 * 1.15) / fh), topo = Math.round(H * 0.27);
        const ani0 = bate({ w: W * 0.8, h: fh }, base, 0.3, 'respirar');
        const lado = (nome: string, l: -1 | 1): Camada => ({ ...x, src: fotoDeTras(camadas, nome, x.src), id: `${x.id}-${nome.replace(' ', '')}`, nome, focoX: 50, focoY: 0, larguraVisivelMax: Math.round(W * 0.62), w: Math.round(fw * 0.95), h: Math.round(fh * 0.95), x: Math.round(W / 2 + l * W * 0.14 - fw * 0.475), y: Math.round(topo + fh * 0.02), animacao: { ...ani0, origem: { ...ani0.origem, cx: W / 2 + l * W * 0.14 } } });
        lista.push(lado('Produto 2', -1), lado('Produto 3', 1), { ...x, focoX: 50, focoY: 0, larguraVisivelMax: Math.round(W * 0.66), w: fw, h: fh, x: Math.round(W / 2 - fw / 2), y: topo, animacao: ani0 });
        continue;
      }
      if (x.nome === 'Logo do palco') { const e = Math.min(1, (H * 0.13) / x.h), w = Math.round(x.w * e), h = Math.round(x.h * e); lista.push({ ...x, w, h, x: Math.round(W * 0.03), y: Math.round(H * 0.02), animacao: daLogo }); continue; }
      if (x.nome === 'Nome do produto' && x.tipo === 'texto') { const w = Math.round(W * 0.9), h = Math.round(H * 0.055); lista.push({ ...x, acimaDoProduto: false, caber: true, tamanho: Math.round(H * 0.03), h, w, x: Math.round(W * 0.05), y: Math.round(H * 0.2), animacao: { tipo: 'surgir' as const, atraso: +(base + 0.2).toFixed(3), duracao: 0.2, depois: null } }); continue; }
      if (x.nome === 'Preço' && x.tipo === 'selo') {
        // deitado e quadrado: o preço cabe acima do botão (em pé continua igual ao aprovado)
        const h = Math.round(Math.min(W * 0.3, H * 0.22)), w = Math.round(h * 2.2);
        lista.push({ ...x, x: Math.round(W / 2 - w / 2), y: Math.min(Math.round(H * 0.73), Math.round(H * 0.9) - h), w, h, formato: 'etiqueta', realista: false, cor: '#0d0d0d', corFim: undefined, borda: undefined, aroFora: undefined, aroDentro: undefined, empilhado: false,
          topo: 'POR APENAS:', moeda: x.moeda || 'R$', corMoeda: '#ffffff', corValor: '#ffd21f', corTexto: '#ffffff', corTopo: '#ffffff', corSufixo: '#ffffff', contornoValor: undefined, fonte: 'anton', base: x.base || unidade,
          animacao: bate({ w, h }, base + 0.22, 0.24, 'pulsar'), sombra: { cor: 'rgba(0,0,0,.55)', desfoque: 26, dx: 0, dy: 12 } });
        continue;
      }
      if (x.nome === 'Botão') { lista.push({ ...x, y: Math.round(H * 0.9), ...(naTv ? { animacao: { tipo: 'surgir' as const, atraso: +(base + 0.46).toFixed(3), duracao: 0.2, depois: 'pulsar' as const } } : {}) } as Camada); continue; }
      lista.push(x);
    }
    if (logoDoCliente && !lista.some((x) => x.nome === 'Logo do estabelecimento')) {
      const lw = Math.round(W * 0.24), lh = Math.round(H * 0.12);
      lista.push({ ...imagem('Logo do estabelecimento', logoDoCliente, Math.round(W * 0.97 - lw), Math.round(H * 0.02), lw, lh, { ajuste: 'conter' }), id: `logo-loja-${k}`, animacao: daLogo });
    }
    // cada objeto que bate dá um soco curto na tela (sem chacoalhar)
    const tela = [...(c.documento.efeitos?.tela ?? []), ...[...new Set(tempos)].map((t, i) => ({ efeito: 'soco-de-zoom' as const, em: t, dur: 0.16, forca: i === 0 ? 0.3 : 0.18 }))];
    return { ...c, documento: { ...c.documento, camadas: lista, efeitos: { ...(c.documento.efeitos ?? {}), tela } } };
  });
}

/** F-463: o estouro de estrelas douradas (feito em 3D por nós) que abre por trás do que acabou de bater */
function estouroDeEstrelas(nome: string, t: number, W: number, H: number, y: number): Camada {
  const L = Math.round(Math.max(W, H) * (W > H ? 1 : 0.85));
  return { ...efeitoReal(nome, 'estrelas-douradas', Math.round(W / 2 - L / 2), Math.round(y - L / 2), L, L, { inicio: t, mistura: 'alfa' }), id: nome };
}
/** F-463 (r03): na troca a cena inteira encolhe, inclina e gira para fora; a próxima chega gigante, torta, e endireita */
export function comTrocasDeGiro(clipes: ProjetoDeVideo['clipes'], forca = 1): ProjetoDeVideo['clipes'] {
  return clipes.map((c, k) => {
    if (!c.documento) return c;
    const extra: EfeitoDeTela[] = [], f = forca;
    // mesma força em pé e deitado (dono, 29/12/2026): os efeitos dos modelos aprovados são os mesmos na TV
    // o giro cobre a passagem inteira: nenhuma das duas cenas aparece parada durante a mistura
    if (k > 0 && clipes[k - 1].transicao?.tipo !== 'corte') extra.push({ efeito: 'giro-entrar', em: 0, dur: +(transicaoEntre(clipes, k - 1) / 2 + 0.45).toFixed(3), forca: f });
    if (clipes[k + 1] && c.transicao?.tipo !== 'corte') { const tr = transicaoEntre(clipes, k); extra.push({ efeito: 'giro-sair', em: +Math.max(0, duracaoDoClipe(c) - tr - 0.12).toFixed(3), dur: +(tr + 0.12).toFixed(3), forca: f }); }
    return extra.length ? { ...c, documento: { ...c.documento, efeitos: { ...(c.documento.efeitos ?? {}), tela: [...(c.documento.efeitos?.tela ?? []), ...extra] } } } : c;
  });
}
/** F-463: o encerramento é do usuário: a campanha grande, a frase dele e a logo da loja, sem encostar nas bordas */
function fechamentoDoNatal(camadas: Camada[], W: number, H: number, logoDoCliente: string | null): Camada[] {
  const deitado = W > H, com = !!logoDoCliente, caixa = (w: number, h: number, y: number, cx = 0.5) => ({ x: Math.round(W * cx - (W * w) / 2), y: Math.round(H * y), w: Math.round(W * w), h: Math.round(H * h) });
  /* uma só logo da loja no fechamento */ const lista = camadas.filter((x) => !(com && x.nome === 'Logo do estabelecimento')).map((x): Camada => {
    if (x.nome === 'Logo do início') return { ...x, ...(deitado ? caixa(0.46, 0.57, 0.05) : caixa(0.92, com ? 0.42 : 0.5, com ? 0.05 : 0.1)) } as Camada;
    if (x.nome === 'Frase do fechamento') return { ...x, ...(x.tipo === 'texto' && x.opcoesLetras && !x.opcoesLetras.cor ? { opcoesLetras: { ...x.opcoesLetras, cor: '#ffd21f', contorno: x.opcoesLetras.contorno ?? '#7a0a0a', cor2: x.opcoesLetras.cor2 ?? '#ffffff', contorno2: x.opcoesLetras.contorno2 ?? '#7a0a0a' } } : {}), ...(deitado ? caixa(0.6, 0.18, 0.64) : caixa(0.84, 0.11, com ? 0.49 : 0.63)) } as Camada;
    if (x.nome === 'Botão') return { ...x, y: Math.round(H * (deitado ? 0.86 : 0.88)) };
    return x;
  });
  if (com) lista.push({ ...imagem('Logo do estabelecimento', logoDoCliente!, 0, 0, 10, 10, { ajuste: 'conter' }), ...(deitado ? caixa(0.22, 0.2, 0.03, 0.135) : caixa(0.72, 0.21, 0.635)), id: 'logo-loja-fim', animacao: { tipo: 'zoom', atraso: 0.45, duracao: 0.4, depois: 'respirar' } } as Camada);
  return lista;
}
/** "Óleo de soja 900 ml": o número e a unidade nunca se separam na quebra de linha */
const quantidadeJunta = (s: string) => s.replace(/(\d) (?=[a-zA-Z]{1,3}\b)/g, '$1\u00a0');
/** Pedido do dono (29/12/2026), só na TV: loja no canto esquerdo, campanha no direito, produto grande no centro,
 *  preço à direita e o nome à esquerda, em quantas linhas derem a letra maior, sempre centralizado. */
// largura de verdade de cada letra da fonte larga (medida na folha da farmácia): com a média de 0,6 "SHAMPOO" e "HIDRATANTE" passavam da borda
const larguraDaLinha = (l: string) => [...l].reduce((t, c) => t + (/[MW]/i.test(c) ? 0.96 : /[I1.,'!]/i.test(c) ? 0.4 : /\s/.test(c) ? 0.28 : 0.76), 0);
/** F-488: na TV o nome termina em 30% da tela e o balão começa perto de 70%. Os 3 produtos juntos (um na frente, dois atrás) cabem nesse
 *  meio mesmo quando a embalagem é larga (hambúrguer, pizza, ração): antes a caixa cobria o nome. */
const LARGURA_DO_PRODUTO_NA_TV = 0.275;
export function nomeNaEsquerda(nome: string, W: number, H: number, escala = 1, caixa = { w: W * 0.28, maior: H * 0.115, alto: H * 0.4 }) {
  const w = caixa.w, p = nome.replace(/\n/g, ' ').trim().split(/ +/); let melhor = { t: 0, l: [nome] };
  for (let mascara = 0; mascara < 1 << Math.min(p.length - 1, 8); mascara++) {
    const l = [p[0]];
    for (let j = 1; j < p.length; j++) if (mascara & (1 << (j - 1))) l.push(p[j]); else l[l.length - 1] += ` ${p[j]}`;
    const t = Math.min(caixa.maior, w / (Math.max(...l.map(larguraDaLinha)) * escala), caixa.alto / (l.length * 1.1));
    if (t > melhor.t * 1.02) melhor = { t, l };
  }
  const h = melhor.t * 1.1 * melhor.l.length;
  return { texto: melhor.l.join('\n'), tamanho: Math.round(melhor.t), entrelinha: 1.1, alinhamento: 'center' as const, x: Math.round(W * 0.02), y: Math.round(H * 0.52 - h / 2), w: Math.round(w), h: Math.round(h) };
}
/** F-463 (r03): logo de Natal no alto, produto grande à esquerda, nome branco e a placa vermelha com guirlanda à direita */
export function comProdutosNoNatal(clipes: ProjetoDeVideo['clipes'], formato: FormatoDoc = FORMATO, logoDoCliente: string | null = null): ProjetoDeVideo['clipes'] {
  const { w: W, h: H } = TAMANHO_DOC[formato]; const deitado = W > H;
  return clipes.map((c, k) => {
    if (k === 0 || !c.documento) return c;
    if (!c.documento.camadas.some((x) => x.nome === 'Produto')) return k === clipes.length - 1 ? { ...c, documento: { ...c.documento, camadas: fechamentoDoNatal(c.documento.camadas, W, H, logoDoCliente) } } : c;
    const camadas = c.documento.camadas;
    const nomeTxt = camadas.find((x) => x.nome === 'Nome do produto');
    const unidade = unidadeDoNome(nomeTxt && nomeTxt.tipo === 'texto' ? nomeTxt.texto : '');
    const vivo = { tipo: 'respirar' as const, atraso: 0, duracao: 0.4, depois: null };
    // a placa: corpo entre 22% e 78% da altura da arte
    const pw = Math.round(deitado ? H * 0.52 : W * 0.5), ph = Math.round(pw * 1092 / 1072), px = Math.round(deitado ? W * 0.7 : W * 0.475), corpoY = H * (deitado ? 0.63 : 0.755), py = Math.round(corpoY - ph / 2);
    const lista: Camada[] = []; let temFundo = false;
    const vida = () => { temFundo = true; lista.push(
      { ...estouroDeEstrelas('Estrelas da troca (efeito)', 0.15, W, H, H * 0.5), id: `estrelas-natal-${k}` }); };
    for (const x of camadas) {
      if (ehDeTras(x)) continue;
      if (x.nome === 'Fundo oficial') { lista.push(x); vida(); continue; }
      if (!temFundo && (x.nome === 'Produto' || x.nome === 'Logo do palco')) vida();
      if (x.nome === 'Logo do palco') {
        const w = Math.round(W * (deitado ? 0.27 : 0.76)), h = Math.round(H * (deitado ? 0.32 : 0.31));
        lista.push({ ...x, w, h, x: Math.round(deitado ? W * 0.985 - w : (W - w) / 2), y: Math.round(H * (deitado ? 0.02 : 0.065)), animacao: vivo }); continue;
      }
      if (x.nome === 'Produto' && x.tipo === 'imagem') {
        const fh = Math.round(H * (deitado ? 0.74 : 0.48)), fw = deitado ? Math.round(W * LARGURA_DO_PRODUTO_NA_TV) : Math.round((W * 0.5 * 1.6 * H * 0.45 * 1.06) / fh), cx = W * (deitado ? 0.5 : 0.32), topo = Math.round(H * (deitado ? 0.16 : 0.41));
        // F-484 (regra do dono): 3 unidades aqui também — uma na frente e duas atrás, juntas, sem encostar na placa do preço
        const passo = W * (deitado ? 0.06 : 0.075), meio = cx - W * 0.005;
        // F-489: produto largo (caixa, sorvete, banana) para antes do nome, que fica à direita
        const larguraVisivelMax = deitado ? undefined : Math.round(W * 0.46);
        const lado = (nome: string, l: -1 | 1): Camada => ({ ...x, larguraVisivelMax: larguraVisivelMax && larguraVisivelMax * 0.94, src: fotoDeTras(camadas, nome, x.src), id: `${x.id}-${nome.replace(' ', '')}`, nome, focoX: 50, focoY: deitado ? 50 : 0, w: Math.round(fw * 0.94), h: Math.round(fh * 0.94), x: Math.round(meio + l * passo - fw * 0.47), y: Math.round(topo + fh * 0.02), animacao: vivo });
        lista.push(lado('Produto 2', -1), lado('Produto 3', 1), { ...x, larguraVisivelMax, focoX: 50, focoY: deitado ? 50 : 0, w: fw, h: fh, x: Math.round(meio - fw / 2), y: topo, animacao: vivo });
        continue;
      }
      if (x.nome === 'Nome do produto' && x.tipo === 'texto') { if (deitado) { lista.push({ ...x, fonte: 'anton', acimaDoProduto: false, ...nomeNaEsquerda(quantidadeJunta(x.texto), W, H, 0.72), animacao: vivo }); continue; } const nome = nomeNaEsquerda(quantidadeJunta(x.texto), W, H, 0.72, { w: W * 0.35, maior: H * 0.036, alto: H * 0.13 }), { w, h } = nome; lista.push({ ...x, fonte: 'anton', acimaDoProduto: false, ...nome, caber: true, x: Math.round(W * 0.975 - w), y: Math.round(py + ph * 0.01 - h), animacao: vivo }); continue; }
      if (x.nome === 'Preço' && x.tipo === 'selo') {
        lista.push({ ...imagem('Placa de Natal', '/studio/palco/placa-natal-guirlanda.webp', px, py, pw, ph, { ajuste: 'conter' }), id: `placa-natal-${k}`, animacao: vivo });
        const w = Math.round(pw * 0.75), h = Math.round(ph * 0.35);
        lista.push({ ...x, x: Math.round(px + pw / 2 - w / 2), y: Math.round(corpoY - h / 2), w, h, formato: 'etiqueta', realista: false, cor: 'rgba(0,0,0,0)', corFim: undefined, borda: undefined, aroFora: undefined, aroDentro: undefined, empilhado: false,
          topo: '', moeda: x.moeda || 'R$', corMoeda: '#ffffff', corValor: '#ffffff', corTexto: '#ffffff', corSufixo: '#ffffff', contornoValor: undefined, fonte: 'anton', base: x.base || unidade, animacao: vivo, sombra: undefined });
        continue;
      }
      if (x.nome === 'Botão') { lista.push({ ...x, y: Math.round(deitado ? H * 0.975 - x.h : H * 0.925) }); continue; }
      lista.push(x);
    }
    if (logoDoCliente && !lista.some((x) => x.nome === 'Logo do estabelecimento')) {
      const lw = Math.round(W * (deitado ? 0.22 : 0.23)), lh = Math.round(H * (deitado ? 0.2 : 0.065));
      lista.push({ ...imagem('Logo do estabelecimento', logoDoCliente, Math.round(deitado ? W * 0.025 : W * 0.97 - lw), Math.round(H * (deitado ? 0.03 : 0.018)), lw, lh, { ajuste: 'conter' }), id: `logo-loja-${k}`, animacao: vivo });
    }
    return { ...c, documento: { ...c.documento, camadas: lista } };
  });
}

const logoDaPromocao = (id: string): LogoDaPasta | null => {
  const l = id === LOGO_FARMA_OFERTAS.id ? LOGO_FARMA_OFERTAS : LOGOS_DE_PROMOCAO.find((x) => x.id === id);
  return l ? { id: l.id, nome: l.nome, url: l.url, largura: l.largura, altura: l.altura } : null;
};
/** a logo de campanha do estilo no segmento (só da pasta do dono); sem nenhuma, a logo do próprio segmento */
export const logoDoEstilo = (e: EstiloDoConcorrente, s: SegmentoDeVideo): LogoDaPasta =>
  (e.logosDoSegmento?.[s.id] ?? e.logos).map(logoDaPromocao).find((x): x is LogoDaPasta => !!x) ?? logoDoSegmento(s);
// Na AMOSTRA deitada só entra fundo com arte 16:9 de verdade (o fundo da pessoa nunca muda)
export const fundoDoEstilo = (e: EstiloDoConcorrente, pasta: SegmentoDoStudio, formato: FormatoDoc = FORMATO) => {
  const todos = fundosDoSegmento(pasta), deitados = formato === '16:9' ? todos.filter((f) => fundoServeNoFormato(f.id, formato) && (e.troca === 'natal' || !f.id.startsWith('natal'))) : todos, fundos = deitados.length ? deitados : todos;
  return (e.fundo && fundos.find((f) => (e.soSegmento || !f.id.startsWith('farma-')) && e.fundo!.test(`${f.id} ${f.nome}`))) || fundos[0];
};
const encarteDoEstilo = (pasta: SegmentoDoStudio, formato: FormatoDoc = FORMATO) => encartesDoSegmento(pasta).find((x) => (formatosDoEncarte(x) as string[]).includes(formato));

/** os palcos e os encartes EM PÉ que o segmento já tem no Studio (segmento desconhecido: nenhum) */
export function modelosDoSegmento(seg: string): ModeloDeVideo[] {
  const s = acharSegmento(seg); if (!s) return [];
  const pasta = daPasta(s);
  return [
    // F-442: primeiro os modelos de impacto, montados com os palcos e logos do próprio segmento
    ...estilosDoSegmento(s.id).map((e): ModeloDeVideo => {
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
/** F-488: estes segmentos usam os fundos de outra pasta; a cápsula diz o nome do segmento da pessoa, não o da pasta emprestada */
const ROTULO_DO_SEGMENTO: Record<string, string> = { lanches: 'LANCHES', construcao: 'CONSTRUÇÃO', moveis: 'MÓVEIS', servicos: 'OFERTAS', 'sobre-midia': 'SOBRE MÍDIA' };
const SEM_EXEMPLO: ProdutoNoPalco = { nome: 'Seu produto', preco: 9.99, precoDe: null, unidade: null, imagem: null };

const logoDoSegmento = (s: SegmentoDeVideo): LogoDaPasta => {
  const arte = s.logos[0];
  return { id: `promocao-${arte.src.split('/').pop()!.replace(/\.\w+$/, '')}`, nome: 'Logo da promoção', url: arte.src, largura: arte.w, altura: arte.h };
};
type EncarteDoStudio = ReturnType<typeof encartesDoSegmento>[number];
const documentoAnimado = (encarte: EncarteDoStudio, lista: ProdutoNoPalco[], logo: LogoDaPasta, formato: FormatoDoc) => {
  const base = documentoDoEncarteOficial(encarte, lista.map((p, i) => ({ id: `exemplo-${i}`, obs: null, ...p })), { logoDoEncarte: logo, todos: true }, formato);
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

/** a amostra mostra 3 produtos, cada um com o tempo inteiro de leitura */
const PRODUTOS_DA_AMOSTRA = 3;
/** Monta o vídeo pronto para editar. `produtos`: os do catálogo do sistema, quando o segmento não tem exemplo fixo. */
export function projetoDoModeloDeVideo(id: string, seg: string, produtos?: ProdutoNoPalco[], formato: FormatoDoc = FORMATO): ProjetoDeVideo {
  const s = acharSegmento(seg) ?? SEGMENTOS_DE_VIDEO[0]; const pasta = daPasta(s);
  // F-488: a amostra sai sempre com os produtos do próprio segmento; o hortifrúti mostra as frutas em todos os modelos
  const daRelampago = id === ID_OFERTA_RELAMPAGO, frutas = exemploDaRelampago(s.id).produtos;
  const base = produtos?.length ? produtos : frutas.length ? frutas : s.produtos.length ? s.produtos.map(doExemplo) : [SEM_EXEMPLO];
  // F-483: a amostra da Oferta Relâmpago mostra o preço antigo sendo riscado já no primeiro produto
  const lista = daRelampago && !produtos?.length ? base.map((p, i) => (i || p.precoDe || !p.preco ? p : { ...p, precoDe: Math.round(p.preco / 0.86) - 0.01 })) : base;
  const estilo = estiloDoModelo(id) ?? undefined;
  const logo = estilo ? logoDoEstilo(estilo, s) : logoDoSegmento(s);
  const fundos = fundosDoSegmento(pasta);
  const fundo = estilo ? fundoDoEstilo(estilo, pasta, formato) : fundos.find((f) => `palco-${f.id}` === id) ?? fundos[0];
  const opcoes: OpcoesDoPalco = estilo ? {
    fundo, textoBotao: ROTULO_DO_SEGMENTO[s.id] ?? fundo.botoes[0], logoDoPalco: logo, segundos: estilo.segundos,
    movimento: { transicao: TROCAS_DE_IMPACTO[estilo.troca].tipo, balao: estilo.balao, impacto: { ...estilo.impacto, ...(estilo.receita || estilo.soSegmento ? {} : { modeloDeTexto: textoDoModelo(estilo.troca, s.id) }), textoAbertura: estilo.frase ?? fraseDoModelo(estilo.troca, s.id), textoFechamento: fechamentoDoModelo(estilo.troca, s.chamada) } },
  } : {
    fundo, textoBotao: ROTULO_DO_SEGMENTO[s.id] ?? fundo.botoes[0], logoDoPalco: logo, segundos: SEGUNDOS_PARA_LER,
    movimento: { impacto: { modeloDeTexto: 'oferta-amarela', textoAbertura: s.frase, textoFechamento: s.chamada } },
  };
  const encarte = estilo ? (estilo.comEncarte ? encarteDoEstilo(pasta, formato) : undefined) : encartesDoSegmento(pasta).find((e) => `encarte-${e.id}` === id);
  const p = pecasNoLugar(montarNoEstilo(estilo ?? null, encarte, estilo && !encarte ? lista.slice(0, produtos?.length ? estilo.produtos : PRODUTOS_DA_AMOSTRA) : lista, formato, opcoes, logo, false, s.id));
  // F-449: o vídeo sai igual ao modelo escolhido: o usuário troca fundo, logos, produtos e balões, mas não o estilo nem as transições
  return { ...(estilo || encarte ? p : comEfeitosDoFundo(p, fundo.id, undefined, formato)), estiloTravado: estilo?.nome ?? encarte?.nome ?? fundo.nome };
}

/** monta o vídeo: o palco com os produtos e, no modelo com encarte, o encarte inteiro no meio; por fim o jeito do modelo */
/** O que cada estilo tem de só seu, estudado nas referências: o letreiro que corre embaixo e a passagem de um produto para o outro. */
const MARCA_DO_ESTILO: Partial<Record<TrocaDeImpacto, { fundo: string; cor: string }>> = {
  energia: { fundo: '#ffd400', cor: '#14100a' },
  cinema: { fundo: '#c4121a', cor: '#ffffff' },
  explosao: { fundo: '#c4121a', cor: '#ffe14a' },
  confete: { fundo: '#0b7a3b', cor: '#ffffff' },
};
/**
 * Põe a marca do estilo numa cena já arrumada: letreiro embaixo (o botão sobe para não encostar), fumaça CINZA quando a logo bate e a
 * passagem própria — luz azul e vermelha (cinema), faixa diagonal (explosão) ou a logo gigante atravessando (confete).
 */
/** onde a explosão acontece DENTRO de cada filmagem (medido quadro a quadro; 0,5 = meio do quadro) */
const MIOLO_DA_FILMAGEM: Record<string, [number, number]> = {
  'explosao-cogumelo': [0.36, 0.38], 'bola-de-fogo': [0.42, 0.5], 'explosao-fumaca': [0.43, 0.58], 'onda-de-energia': [0.485, 0.49], 'explosao-pequena': [0.485, 0.5],
};
/**
 * F-486 (dono: "a explosão não está no produto, está na lateral"): na TV a caixa larga mostra a filmagem inteira, e em várias delas o
 * estouro não fica no meio do quadro. Aqui cada efeito é recolocado pelo MIOLO da filmagem, em cima do produto, da logo ou da frase,
 * e as logos pequenas saem de cena enquanto a logo gigante passa.
 */
function comEfeitosNaTv(camadas: Camada[], W: number, H: number, dur: number): Camada[] {
  const acha = (re: RegExp) => camadas.find((x) => re.test(x.nome));
  const centroDe = (x: Camada | undefined, y = 0.5): [number, number] => x ? [x.x + x.w / 2, x.y + x.h * y] : [W / 2, H / 2];
  const produto = centroDe(acha(/^Produto$/)), logo = centroDe(acha(/^Logo do início$/)), frase = centroDe(acha(/^Frase da abertura$/));
  const por = (x: Camada, [ax, ay]: [number, number], w: number): Camada => {
    const [mx, my] = MIOLO_DA_FILMAGEM[(x as { efeito?: string }).efeito ?? ''] ?? [0.5, 0.5], h = (w * 9) / 16;
    return { ...x, x: Math.round(ax - w * mx), y: Math.round(ay - h * my), w: Math.round(w), h: Math.round(h) } as Camada;
  };
  const gigante = camadas.filter((x) => /^Logo (atravessando|passando na troca)$/.test(x.nome));
  const chega = Math.min(...gigante.filter((x) => /-sai-/.test(x.id)).map((x) => x.animacao?.atraso ?? dur));
  const vai = Math.max(0, ...gigante.filter((x) => /-entra-/.test(x.id)).map((x) => (x.animacao?.saida?.em ?? 0) + 0.12));
  return camadas.map((x): Camada => {
    if (x.tipo === 'efeito') {
      if (/^troca-cinema-/.test(x.id)) return por(x, produto, W * 2.1);
      if (/^troca-energia-/.test(x.id)) return por(x, produto, W * 3.3);
      if (x.nome === 'Explosão da frase (efeito)') return por(x, frase, W * 1.3);
      if (x.nome === 'Bola de fogo da logo (efeito)') return por(x, logo, W * 0.75);
      if (x.nome === 'Clarão da batida (efeito)') return por(x, logo, x.w);
      if (x.nome === 'Onda de energia da logo (efeito)') return { ...por(x, logo, x.w * 0.75), opacidade: 0.42 } as Camada;
      if (x.nome === 'Fumaça cinza (efeito)') return por(x, [x.x + x.w / 2, x.y + x.h / 2], x.h * 1.15);
      return x;
    }
    if (gigante.length && x.tipo === 'imagem' && /^Logo do (palco|estabelecimento|encarte)$/.test(x.nome) && x.animacao) {
      const a = { ...x.animacao };
      if (vai) a.atraso = Math.max(a.atraso ?? 0, vai);
      if (Number.isFinite(chega) && !a.saida) a.saida = { tipo: 'sumir', duracao: 0.14, em: Math.max(0, chega) };
      return { ...x, animacao: a } as Camada;
    }
    // a abertura também sai de cena quando a logo gigante chega (não fica a logo pequena por baixo dela)
    if (Number.isFinite(chega) && /^(Logo do início|Frase da abertura)$/.test(x.nome) && x.animacao && !x.animacao.saida)
      return { ...x, animacao: { ...x.animacao, saida: { tipo: 'sumir', duracao: 0.14, em: Math.max(0, chega) } } } as Camada;
    return x;
  });
}
function comMarcaDoEstilo(camadas: Camada[], troca: TrocaDeImpacto | undefined, W: number, H: number, o: { k: number; fim: number; dur: number; antes: number; depois: number; logo: string | null; frase?: string | null }): { camadas: Camada[]; tela: EfeitoDeTela[] } {
  const marca = troca ? MARCA_DO_ESTILO[troca] : undefined;
  if (!marca || camadas.some((x) => /^marca-/.test(x.id))) return { camadas, tela: [] };
  // palco que já tem faixa correndo (Alerta de Oferta) fica com a dele; o resto do estilo entra igual
  const temFaixa = camadas.some((x) => x.tipo === 'texto' && x.letreiro);
  const deitado = W > H, { k, fim, dur, antes, depois } = o, tela: EfeitoDeTela[] = [];
  const encarte = camadas.some((x) => x.tipo === 'imagem' && /encartes-oficiais/.test(x.src));
  const topo = Math.round(encarte ? H * (deitado ? 0.89 : 0.888) : H * (deitado ? 0.932 : 0.957)), alt = H - topo;
  const letras = (id: string, y: number, h: number, cor: string, fundo: string, velocidade: number, sentido: 'esquerda' | 'direita' = 'esquerda'): Camada =>
    ({ ...camadaDeTexto('Letreiro', fitaDoModelo(troca!, o.frase), 0, y, W, { fonte: 'poppins', peso: 800, tamanho: Math.round(h * 0.5), cor, alinhamento: 'left', maiusculas: true }), id, h, letreiro: { velocidade, fundo, sentido } }) as Camada;
  let out = camadas.map((x): Camada => {
    if (x.nome === 'Botão' && !temFaixa) return { ...x, y: Math.round(Math.min(x.y, topo - H * 0.012 - x.h)) } as Camada;
    // a explosão que fecha a cena corre mais: antes a fumaça tampava o produto e o preço
    if (troca === 'cinema' && x.tipo === 'efeito' && /^troca-cinema-.*-sai$/.test(x.id)) { const v = x.velocidade ?? 1; return { ...x, velocidade: 5, inicio: (x.inicio ?? 0) + 2 / v - 2 / 5 }; }
    return x;
  });
  // a fumaça cinza sobe por trás da logo quando ela chega
  const iLogo = out.findIndex((x) => x.nome === 'Logo do início' || (k === fim && x.nome === 'Logo do estabelecimento'));
  if (iLogo >= 0 && (k === 0 || k === fim)) {
    const l = out[iLogo], bate = (l.animacao?.atraso ?? 0) + (l.animacao?.duracao ?? 0.4) * 0.8, lado = Math.round(Math.max(l.w, l.h) * 1.25);
    out.splice(iLogo, 0, { ...efeitoReal('Fumaça cinza (efeito)', 'explosao-fumaca', Math.round(l.x + l.w / 2 - lado / 2), Math.round(l.y + l.h * 0.55 - lado / 2), lado, lado, { inicio: bate, velocidade: 2, desde: 2.2, duracao: 1.6, opacidade: 0.75 }), id: `marca-fumaca-${k}` });
  }
  if (troca === 'cinema' && k === 0) out = out.map((x) => (x.nome === 'Logo do início' && x.animacao ? ({ ...x, animacao: { ...x.animacao, depois: 'balancar' } } as Camada) : x));
  // a frase repetida em linhas, correndo atrás da logo
  if (troca === 'energia' && (k === 0 || k === fim)) {
    const n = deitado ? 6 : 11, h = Math.round(topo / n);
    const linhas = Array.from({ length: n }, (_, i) => ({ ...letras(`marca-linha-${k}-${i}`, i * h, h, '#ffffff', 'rgba(0,0,0,0)', Math.round(W * 0.3), i % 2 ? 'direita' : 'esquerda'), opacidade: 0.13 }) as Camada);
    const iFundo = out.findIndex((x) => x.nome === 'Fundo oficial');
    out.splice(iFundo + 1, 0, ...linhas);
  }
  if (!temFaixa) out.push(letras(`marca-letreiro-${k}`, topo, alt, marca.cor, marca.fundo, Math.round(W * (deitado ? 0.09 : 0.16))));
  // a passagem: a mesma peça cobre a tela nas duas cenas, então a troca acontece escondida atrás dela
  const chega = Math.max(0, dur - depois - 0.26);
  const passar = (peca: (id: string) => Camada, atrasoExtra = 0) => {
    if (depois) out.push({ ...peca(`marca-passa-${k}-sai-${atrasoExtra}`), animacao: { tipo: 'esquerda', atraso: chega + atrasoExtra, duracao: 0.24 } } as Camada);
    if (antes) out.push({ ...peca(`marca-passa-${k}-entra-${atrasoExtra}`), animacao: { tipo: 'surgir', atraso: 0, duracao: 0.01, saida: { tipo: 'direita', duracao: 0.3, em: antes + atrasoExtra } } } as Camada);
  };
  if (troca === 'explosao') {
    const faixa = (cor: string, sobra: number) => (id: string): Camada => ({ ...camadaDeForma('Faixa da passagem', Math.round(-W * (0.6 + sobra)), Math.round(-H * 0.4), Math.round(W * (2.2 + sobra * 2)), Math.round(H * 1.8), { forma: 'retangulo', cor }), id, rot: -14 }) as Camada;
    const estouro = deitado ? out.filter((x) => /^troca-explosao-/.test(x.id)) : [];
    out = out.filter((x) => !/^troca-explosao-/.test(x.id));
    passar(faixa('#ffcf1a', 0.07)); passar(faixa('#c4121a', 0), 0.03);
    // na TV a tela é larga: sem a logo por cima, a faixa vira um quadro vermelho vazio
    out.push(...estouro);
    if (deitado && o.logo) {
      const src = o.logo, lw = Math.round(W * 0.7), lh = Math.round(H * 0.8);
      passar((id) => ({ ...imagem('Logo atravessando', src, Math.round((W - lw) / 2), Math.round((H - lh) / 2), lw, lh, { ajuste: 'conter' }), id }), 0.05);
    }
  }
  if (troca === 'confete' && o.logo) {
    const src = o.logo, lw = Math.round(W * (deitado ? 0.8 : 1.35)), lh = Math.round(H * (deitado ? 1.05 : 0.6));
    passar((id) => ({ ...imagem('Logo atravessando', src, Math.round((W - lw) / 2), Math.round(H * 0.48 - lh / 2), lw, lh, { ajuste: 'conter' }), id }));
  }
  if (troca === 'cinema') {
    const luz = (id: string, cor: string, atraso: number): Camada => ({ ...camadaDeForma('Luz da passagem', 0, 0, W, H, { forma: 'retangulo', cor }), id, opacidade: 0.5,
      animacao: { tipo: 'surgir', atraso, duracao: 0.07, saida: { tipo: 'sumir', duracao: 0.2, em: atraso + 0.12 } } }) as Camada;
    if (depois) out.push(luz(`marca-luz-${k}-sai`, '#0a4dff', Math.max(0, dur - depois / 2 - 0.3)));
    if (antes) { out.push(luz(`marca-luz-${k}-entra`, '#ff1420', antes / 2)); tela.push({ efeito: 'clarao', em: antes / 2, dur: 0.3, forca: 0.8 }); }
  }
  return { camadas: out, tela };
}
const FUNDO_COM_LOGO = /(\/studio\/palco\/[^/]+-v)\.webp$/;
/** F-465: o padrão aprovado (3 produtos grandes, preço grande, nome numa linha) nos vídeos criados pelo motor, com o balão da receita */
export function comPadraoDoMotor(p: ProjetoDeVideo, troca: TrocaDeImpacto, formato: FormatoDoc, logoDoCliente: string | null): ProjetoDeVideo {
  const { w: W, h: H } = TAMANHO_DOC[formato], deitado = W > H, fim = p.clipes.length - 1;
  // esses já têm o arranjo grande deles; deitados (TV), o fogo e o concreto usam o arranjo lado a lado (F-468)
  const proprio = troca === 'natal' || (!deitado && (troca === 'fogo' || troca === 'cacos')), aberturaPropria = troca === 'fogo' || troca === 'cacos' || troca === 'natal';
  const centro = (cx: number, y: number, w: number, h: number) => ({ x: Math.round(cx - w / 2), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
  const meio = W / 2, coluna = deitado ? W * 0.832 : W / 2;
  // Queima de Estoque e o da etiqueta (Concreto) na TV: o preço fica no meio, na frente do produto (pedido do dono)
  const precoNaFrente = deitado && (troca === 'fogo' || troca === 'cacos');
  const loja = (id: string, c: { x: number; y: number; w: number; h: number }): Camada => ({ ...imagem('Logo do estabelecimento', logoDoCliente!, c.x, c.y, c.w, c.h, { ajuste: 'conter' }), id, animacao: { tipo: 'zoom', atraso: 0.3, duracao: 0.45, depois: null } });
  const deProduto = (camadas: Camada[], k: number): Camada[] => {
    const fh = H * (deitado ? 0.76 : 0.46), topo = H * (deitado ? 0.14 : 0.335), fw = deitado ? W * LARGURA_DO_PRODUTO_NA_TV : (W * 0.5 * 1.6 * H * 0.45 * 1.15) / fh, passo = W * (deitado ? 0.06 : 0.14);
    // na TV a embalagem larga (creme dental) fica no meio da altura; em pé continua como foi aprovado
    const focoY = deitado ? 50 : 0;
    // F-489: em pé, a embalagem larga (creme dental) cabe inteira na tela; as outras ficam como foram aprovadas
    const cabe = (frente: boolean) => (deitado ? {} : { larguraVisivelMax: Math.round(W * (frente ? 0.66 : 0.62)) });
    const jaTemTrio = camadas.some((x) => x.nome === 'Produto 2');
    // F-524: em pé a logo vinha pintada no fundo, maior que o lugar dela aqui, e o nome do produto caía em cima. Entra o fundo
    // sem a logo e a própria logo aparece no lugar certo
    const pintada = !deitado && camadas.some((x) => x.nome === 'Logo do palco' && x.opacidade === 0) && camadas.some((x) => x.nome === 'Fundo oficial' && x.tipo === 'imagem' && FUNDO_COM_LOGO.test(x.src));
    if (pintada) camadas = camadas.map((x): Camada => x.nome === 'Fundo oficial' && x.tipo === 'imagem' ? { ...x, src: x.src.replace(FUNDO_COM_LOGO, '$1-st.webp') } : x.nome === 'Logo do palco' ? { ...x, opacidade: 1 } : x);
    const lista = camadas.flatMap((x): Camada[] => {
      if (jaTemTrio && /^Produto( [23])?$/.test(x.nome) && x.tipo === 'imagem') {
        const s = x.nome === 'Produto 2' ? -1 : x.nome === 'Produto 3' ? 1 : 0, e = s ? 0.95 : 1;
        return [{ ...x, focoX: 50, focoY, ...cabe(!s), ...centro(meio + s * passo, topo + (s ? fh * 0.02 : 0), fw * e, fh * e) }];
      }
      if (x.nome === 'Produto' && x.tipo === 'imagem') {
        const lado = (n: number, s: number): Camada => ({ ...x, id: `${x.id}-Produto${n}`, nome: `Produto ${n}`, focoX: 50, focoY, ...cabe(false), ...centro(meio + s * passo, topo + fh * 0.02, fw * 0.95, fh * 0.95), animacao: x.animacao ? { ...x.animacao, atraso: x.animacao.atraso + (n - 1) * 0.08 } : x.animacao });
        return [lado(2, -1), lado(3, 1), { ...x, focoX: 50, focoY, ...cabe(true), ...centro(meio, topo, fw, fh) }];
      }
      if (x.nome === 'Preço' && precoNaFrente) { const e = Math.min((W * (troca === 'cacos' ? 0.34 : 0.3)) / x.w, (H * 0.33) / x.h); return [{ ...x, ...centro(meio, H * 0.69 - (x.h * e) / 2, x.w * e, x.h * e) }]; }
      if (x.nome === 'Preço') { const e = Math.min((W * (deitado ? 0.265 : 0.62)) / x.w, (H * (deitado ? 0.4 : 0.19)) / x.h); return [{ ...x, ...centro(coluna, H * (deitado ? 0.58 : 0.735) - (x.h * e) / 2, x.w * e, x.h * e) }]; }
      if (x.nome === 'Nome do produto' && x.tipo === 'texto') {
        const texto = quantidadeJunta(x.texto), w = W * 0.92;
        if (deitado) return [{ ...x, acimaDoProduto: false, ...nomeNaEsquerda(texto, W, H) }];
        return [{ ...x, texto, acimaDoProduto: false, caber: true, tamanho: Math.round(Math.min(H * 0.034, w / (Math.max(1, texto.length) * 0.58))), ...centro(meio, H * 0.272, w, H * 0.05) }];
      }
      if (x.nome === 'Logo do palco') { const e = Math.min((W * (deitado ? 0.27 : 0.92)) / x.w, (H * (deitado ? (precoNaFrente && troca === 'fogo' ? 0.42 : 0.32) : 0.24)) / x.h); return [{ ...x, ...centro(coluna, H * 0.018, x.w * e, x.h * e) }]; }
      if (x.nome === 'Botão') return [{ ...x, x: Math.round(Math.max(W * 0.02, Math.min(W * 0.98 - x.w, (precoNaFrente ? meio : coluna) - x.w / 2))), y: Math.round(H * (deitado && !precoNaFrente ? 0.83 : 0.875)) }];
      return [x];
    });
    if (deitado) for (const x of lista) if (x.nome === 'Logo do estabelecimento') Object.assign(x, centro(W * 0.135, H * 0.03, W * 0.22, H * 0.2));
    if (logoDoCliente && !lista.some((x) => x.nome === 'Logo do estabelecimento')) lista.push(loja(`logo-loja-${k}`, deitado ? centro(W * 0.135, H * 0.03, W * 0.22, H * 0.2) : centro(W * 0.875, H * 0.015, W * 0.21, H * 0.1)));
    return lista;
  };
  const deFechamento = (camadas: Camada[]): Camada[] => {
    const com = !!logoDoCliente && !camadas.some((x) => x.nome === 'Logo do estabelecimento'), botao = H * (deitado ? 0.86 : 0.885);
    const lista = camadas.map((x): Camada => {
      if (x.nome === 'Logo do início') return { ...x, ...(deitado ? centro(W / 2, H * 0.025, W * 0.5, H * 0.52) : centro(W / 2, H * (com ? 0.04 : 0.12), W * 0.94, H * (com ? 0.38 : 0.44))) } as Camada;
      if (x.nome === 'Frase do fechamento') return { ...x, ...(deitado ? centro(W / 2, H * 0.68, W * 0.84, H * 0.23) : centro(W / 2, H * (com ? 0.44 : 0.62), W * 0.84, H * 0.13)) } as Camada;
      if (x.nome === 'Botão') return { ...x, y: Math.round(botao) };
      return x;
    });
    if (com) lista.push(loja('logo-loja-fim', deitado ? centro(W * 0.135, H * 0.03, W * 0.22, H * 0.2) : centro(W / 2, H * 0.61, W * 0.74, H * 0.22)));
    return lista;
  };
  // abertura: a logo da loja no alto e a logo da promoção grande logo abaixo; a luz da batida acompanha a logo
  const deAbertura = (camadas: Camada[]): Camada[] => {
    const logo = camadas.find((x) => x.nome === 'Logo do início');
    if (!logo) return camadas;
    const com = !!logoDoCliente && !camadas.some((x) => x.nome === 'Logo do estabelecimento');
    const nova = deitado ? centro(W / 2, H * 0.025, W * 0.5, H * 0.52) : centro(W / 2, H * (com ? 0.2 : 0.14), W * 0.97, H * (com ? 0.42 : 0.46));
    const antes = logo.y + logo.h / 2, anda = Math.round(nova.y + nova.h / 2 - antes), aoLado = Math.round(nova.x + nova.w / 2 - logo.x - logo.w / 2);
    const lista = camadas.map((x): Camada => x === logo ? ({ ...x, ...nova } as Camada)
      : / \(efeito\)$/.test(x.nome) && Math.abs(x.y + x.h / 2 - antes) < H * 0.012 ? { ...x, x: x.x + aoLado, y: x.y + anda }
      : deitado && x.nome === 'Frase da abertura' ? ({ ...x, ...centro(W / 2, H * 0.68, W * 0.84, H * 0.23) } as Camada) : x);
    if (com) lista.push(loja('logo-loja-inicio', deitado ? centro(W * 0.135, H * 0.03, W * 0.22, H * 0.2) : centro(W / 2, H * 0.045, W * 0.6, H * 0.14)));
    return lista;
  };
  const logoDaPromocao = p.clipes[0]?.documento?.camadas.find((x) => x.nome === 'Logo do início');
  const fraseDaAbertura = (p.clipes[0]?.documento?.camadas.find((x) => x.nome === 'Frase da abertura') as { texto?: string } | undefined)?.texto;
  const srcDaLogoDaPromocao = logoDaPromocao && logoDaPromocao.tipo === 'imagem' ? logoDaPromocao.src : null;
  const clipes = p.clipes.map((c, k) => {
    if (!c.documento) return c;
    let camadas = c.documento.camadas;
    if (!proprio && camadas.some((x) => x.nome === 'Produto')) camadas = deProduto(camadas, k);
    else if (troca !== 'natal' && k === fim && k > 0) camadas = deFechamento(camadas);
    else if (!aberturaPropria && k === 0 && k < fim) camadas = deAbertura(camadas);
    // na TV o encarte segue a regra do dono: a loja no alto à esquerda e a campanha no alto à direita
    if (deitado && camadas.some((x) => x.nome === 'Logo do encarte')) camadas = camadas.map((x): Camada =>
      x.nome === 'Logo do encarte' ? ({ ...x, ...centro(W * 0.756, H * 0.008, W * 0.42, H * 0.335) } as Camada)
        : x.tipo === 'vaga' ? { ...x, ...centro(W * 0.236, H * 0.04, W * 0.26, H * 0.27) }
          : x.tipo === 'redes' ? { ...x, x: Math.round(W * 0.236 - x.w / 2), y: Math.round(H * 0.34) } : x);
    const botao = camadas.find((x) => x.nome === 'Botão');
    camadas = camadas.map((x): Camada => {
      // no encarte a logo da loja entra no lugar reservado para ela
      if (x.tipo === 'vaga' && logoDoCliente) return loja(`logo-loja-${k}`, { x: x.x, y: x.y, w: x.w, h: x.h });
      // as frases crescem na animação: a caixa para antes das bordas e nunca encosta no botão do segmento
      if (x.nome === 'Frase da abertura' || x.nome === 'Frase do fechamento') {
        const w = Math.min(x.w, Math.round(W * (deitado && x.nome === 'Frase do fechamento' ? 0.76 : 0.84))), limite = botao ? botao.y - H * 0.025 - x.h : x.y;
        return { ...x, x: Math.round(x.x + (x.w - w) / 2), w, y: Math.round(Math.min(x.y, limite)) } as Camada;
      }
      // depois do corte a explosão corre mais: a fumaça sai em meio segundo e não lava o produto e o preço
      if ((troca === 'explosao' || troca === 'cinema') && x.tipo === 'efeito' && /^troca-(explosao|cinema)-.*-entra$/.test(x.id)) { const v = x.velocidade ?? 1; return { ...x, velocidade: 5, inicio: ((x.inicio ?? 0) * v) / 5 }; }
      // a onda de energia soma luz: na força total ela apaga o produto e o preço
      if (troca === 'energia' && /^troca-energia-.*-entra$/.test(x.id)) return { ...x, opacidade: 0.45 };
      if (troca === 'energia' && (x.nome === 'Onda de energia da logo (efeito)' || /^troca-energia-/.test(x.id))) return { ...x, opacidade: 0.65 };
      return x;
    });
    const marca = comMarcaDoEstilo(camadas, troca, W, H, {
      k, fim, dur: duracaoDoClipe(c),
      antes: k > 0 && p.clipes[k - 1].transicao?.tipo !== 'corte' ? transicaoEntre(p.clipes, k - 1) : 0,
      depois: k < fim && c.transicao?.tipo !== 'corte' ? transicaoEntre(p.clipes, k) : 0,
      logo: srcDaLogoDaPromocao, frase: fraseDaAbertura,
    });
    // a frase do fechamento nunca encosta no botão, qualquer que seja o estilo
    const botaoFinal = marca.camadas.find((x) => x.nome === 'Botão');
    const prontas = !botaoFinal ? marca.camadas : marca.camadas.map((x): Camada => x.nome === 'Frase do fechamento' && x.y + x.h > botaoFinal.y - H * 0.008 ? { ...x, y: Math.round(botaoFinal.y - H * 0.008 - x.h) } : x);
    const naTela = deitado ? comEfeitosNaTv(prontas, W, H, duracaoDoClipe(c)) : prontas;
    return { ...c, documento: { ...c.documento, camadas: naTela, ...(marca.tela.length ? { efeitos: { ...(c.documento.efeitos ?? {}), tela: [...(c.documento.efeitos?.tela ?? []), ...marca.tela] } } : {}) } };
  });
  return { ...p, clipes };
}
const MODELOS_NO_PADRAO = new Set(['video-onda-de-choque', 'video-explosao-de-cinema', 'video-encarte-explosivo', 'video-festa-de-ofertas']);
function montarNoEstilo(estilo: EstiloDoConcorrente | null, encarte: EncarteDoStudio | undefined, lista: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, logo: LogoDaPasta | null, respeitar = false, segmento?: string): ProjetoDeVideo {
  // F-445: a logo do cliente que cai na abertura do fogo = a logo do estabelecimento; na amostra, a da Sobre Mídia no lugar
  const logoDoCliente = opcoes.logoDaLoja?.url ?? (respeitar ? null : '/logo-3d.png');
  if (estilo?.id === ID_FARMA_OFERTAS) return projetoFarmaOfertas(lista, formato, { ...opcoes, logoDoPalco: opcoes.logoDoPalco ?? logo }, respeitar ? logoDoCliente : '/marca/logos-sobre-midia/logo-oficial.png');
  if (estilo?.id === ID_OFERTA_RELAMPAGO) return projetoOfertaRelampago(lista, formato, respeitar ? opcoes : { ...opcoes, loja: opcoes.loja ?? 'Sobre Mídia', soLogo: opcoes.soLogo ?? !opcoes.loja, local: opcoes.local ?? 'Vila Nova' }, segmento, (opcoes.logoDoPalco ?? logo)?.url ?? null, logoDoCliente);
  const montado = (p: ProjetoDeVideo) => (estilo ? comTrocasDeImpacto(comAberturaDoEstilo(comEntradaDaLogo(p, estilo.entradaDaLogo), estilo.troca, formato, logoDoCliente, opcoes.logoNaTroca), estilo.troca, formato, respeitar) : p);
  // F-465: os vídeos criados pelo motor ganham o padrão novo; os modelos aprovados em pé ficam como estão.
  // F-468: na TV (16:9) TODOS os estilos usam o arranjo deitado, e os 4 modelos refeitos usam o padrão nos dois tamanhos
  const doEstilo = (p: ProjetoDeVideo) => (estilo && (formato === '16:9' || estilo.id.startsWith('video-criado') || MODELOS_NO_PADRAO.has(estilo.id)) ? comPadraoDoMotor(montado(p), estilo.troca, formato, logoDoCliente) : montado(p));
  if (!encarte || !logo || !lista.length) return doEstilo(projetoDoCarrossel(lista, formato, opcoes));

  // encarte: a abertura, o fim, a música e os tempos são os do palco; no meio entra o encarte inteiro
  const doOficial = documentoAnimado(encarte, lista, logo, formato);
  // F-487 (pedido do dono): o fundo que a pessoa escolheu vale também na página do encarte
  const fundoDela = respeitar ? opcoes.ajustes?.[formato]?.['Fundo oficial'] as { src?: string } | undefined : undefined;
  const doc = fundoDela?.src ? { ...doOficial, camadas: doOficial.camadas.map((c) => (c.nome === 'Fundo oficial' ? { ...c, src: fundoDela.src } as Camada : c)) } : doOficial;
  const projeto = projetoDoCarrossel([lista[0]], formato, { ...opcoes, segundos: Math.max(Math.min(5, duracaoDoVideo(doc)) + 1, Math.min(14, 3 + 1.6 * lista.length)) });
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
// F-464: os estilos que o motor de criação monta na hora (criacao.ts) entram aqui e valem em todo lugar que recebe o id
const CRIADOS = new Map<string, EstiloDoConcorrente>();
export const registrarEstilo = (e: EstiloDoConcorrente) => { CRIADOS.set(e.id, e); return e.id; };
/** F-523 (dono): o modelo original do Palco (a logo cai e quebra o vidro) continua na galeria, junto dos novos */
export const MODELO_ORIGINAL = { id: 'impacto-animado', nome: 'Impacto Animado' };
export const estiloDoModelo = (id?: string | null) => ESTILOS_DOS_CONCORRENTES.find((e) => e.id === id) ?? CRIADOS.get(id ?? '') ?? null;
/** F-488 (pedido do dono): farmácia mostra produtos de farmácia, mercado mostra os de mercado. Segmento ainda sem amostra
 *  gravada devolve vazio: nunca aparece produto de outro segmento. */
export const amostraDoModelo = (id: string, formato: FormatoDoc = '9:16', segmento = 'mercado'): { video: string; poster: string } | undefined => {
  if (segmento !== 'mercado') return capaEmVideo(chaveDaCapaDoModelo(id, formato, segmento)) ?? undefined;
  const h = formato === '16:9' ? '-h' : ''; return { video: `/studio/amostras/${id}${h}.mp4`, poster: `/studio/amostras/${id}${h}.jpg` }; };
/** os efeitos que cada modelo decide (o resto do impacto — trilha, sons, frases, ajustes — continua o da pessoa) */
const CHAVES_DO_MODELO = [...new Set(ESTILOS_DOS_CONCORRENTES.flatMap((e) => Object.keys(e.impacto)))] as (keyof ImpactoDoPalco)[];
/** F-531: balão guardado sem a marca da pessoa é sobra de um modelo: volta a ser o do modelo em uso. `antigo` = rascunho
 *  salvo antes da marca existir: ali, balão diferente do modelo só pode ter sido escolhido pela pessoa. */
export function comBalaoCerto(m: MovimentoDoPalco, modelo?: string | null, antigo = false): MovimentoDoPalco {
  if (!m.balao || m.balaoDaPessoa) return m;
  const doModelo = estiloDoModelo(modelo)?.balao;
  if (antigo && m.balao !== doModelo) return { ...m, balaoDaPessoa: true };
  return { ...m, balao: doModelo };
}
/** o movimento no jeito do modelo; `antes` = como estava no Impacto Animado (para voltar a ele) */
export function movimentoDoModelo(id: string | null, atual: MovimentoDoPalco, antes: MovimentoDoPalco, daPessoa?: EscolhasDaPessoa): MovimentoDoPalco {
  const novo = aplicarModelo(id, atual, antes);
  if (!daPessoa) return novo;
  // F-467: o modelo só troca o que veio de outro modelo; balão e estilo de texto da pessoa ficam
  const anterior = estiloDoModelo(daPessoa.anterior);
  const balaoDaPessoa = atual.balao && (atual.balaoDaPessoa || daPessoa.balao || atual.balao !== anterior?.balao);
  const textoDaPessoa = (['modeloDeTexto', 'fonteDoTexto'] as const).filter((k) => atual.impacto?.[k] !== undefined && (daPessoa.texto || atual.impacto[k] !== anterior?.impacto[k]));
  const impacto = { ...novo.impacto } as Record<string, unknown>;
  for (const k of textoDaPessoa) impacto[k] = atual.impacto![k];
  return { ...novo, balao: balaoDaPessoa ? atual.balao : !estiloDoModelo(id) && antes.balaoDaPessoa ? undefined : novo.balao, balaoDaPessoa: balaoDaPessoa ? true : undefined, impacto: impacto as ImpactoDoPalco };
}
function aplicarModelo(id: string | null, atual: MovimentoDoPalco, antes: MovimentoDoPalco): MovimentoDoPalco {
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
/** F-489: o aviso obrigatório (remédio, bebida) nunca fica atrás da faixa correndo nem encostado no botão: ele ocupa a linha logo
 *  acima da faixa (ou o pé da tela) e o botão sobe o que for preciso. Sem aviso (mercado) nada muda. */
function comAvisoLivre(p: ProjetoDeVideo): ProjetoDeVideo {
  return { ...p, clipes: p.clipes.map((c) => {
    const { camadas } = c.documento, { w: W, h: H } = TAMANHO_DOC[c.documento.formato], aviso = camadas.find((x) => x.nome === 'Aviso de remédio');
    if (!aviso || aviso.tipo !== 'texto') return c;
    const pe = Math.min(H * 0.996, ...camadas.filter((x) => x.nome === 'Letreiro' && x.y > H * 0.7 && (x.opacidade ?? 1) > 0.5).map((x) => x.y - H * 0.004));
    const alto = H * (H > W ? 0.03 : 0.028), y = Math.round(pe - alto);
    const novo = avisoLegal(aviso.texto, { x: Math.round(W * 0.03), y, w: Math.round(W * 0.94), h: alto });
    if (novo.tipo !== 'texto') return c;
    return { ...c, documento: { ...c.documento, camadas: camadas.map((x): Camada => x === aviso ? { ...aviso, x: novo.x, y: Math.round(novo.y), w: novo.w, h: novo.h, tamanho: novo.tamanho }
      : x.nome === 'Botão' && x.y + x.h > y - H * 0.006 ? { ...x, y: Math.round(y - H * 0.006 - x.h) } : x) } };
  }) };
}
/** F-489: em pé, o nome (e a estrela da Oferta Relâmpago) acompanha o produto baixo e largo; o desenho faz a conta com a foto real */
function pecasNoLugar(p: ProjetoDeVideo): ProjetoDeVideo {
  const q = comAvisoLivre(p);
  return { ...q, clipes: q.clipes.map((c) => {
    const { camadas } = c.documento;
    if (!camadas.some((x) => x.nome === 'Produto' && x.tipo === 'imagem' && x.larguraVisivelMax)
      || camadas.some((x) => x.tipo === 'imagem' && x.src.includes('/farma-ofertas'))) return c; // F-535: no Farma Ofertas o nome mora DENTRO do balão e não desce para a foto
    const daEstrela = camadas.some((x) => x.nome === 'Selo' && x.tipo === 'imagem') ? ['Selo', 'Texto do desconto', 'Desconto'] : ['Nome do produto'];
    return { ...c, documento: { ...c.documento, camadas: camadas.map((x): Camada => daEstrela.includes(x.nome) ? { ...x, acompanhaProdutoLargo: true } : x) } };
  }) };
}
/** F-529 (pedido do dono): o texto que o campo mostra é o que sai no vídeo. Com o nome do estabelecimento, ele é o padrão do
 *  início e do fim ("LOJA / OFERTAS IMPERDÍVEIS"); sem nome, vale a frase do modelo; o que a pessoa digitar vence sempre. */
export function frasesPadrao(id: string | null, pasta: SegmentoDoStudio, loja = ''): { textoAbertura: string; textoFechamento: string } {
  const e = estiloDoModelo(id), daLoja = impactoResolvido(undefined, pasta, loja);
  if (!e || loja.trim()) return { textoAbertura: daLoja.textoAbertura, textoFechamento: daLoja.textoFechamento };
  return { textoAbertura: e.frase ?? fraseDoModelo(e.troca, pasta), textoFechamento: fechamentoDoModelo(e.troca, acharSegmento(pasta).chamada) };
}
export function projetoNoModelo(id: string | null, produtos: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, pasta: SegmentoDoStudio): ProjetoDeVideo {
  const e = estiloDoModelo(id);
  if (!e) return comEfeitosDoFundo(projetoDoCarrossel(produtos, formato, opcoes), opcoes.fundo?.id, opcoes.movimento, formato);
  const encarte = e.comEncarte ? encartesDoSegmento(pasta).find((x) => (formatosDoEncarte(x) as string[]).includes(formato)) : undefined;
  // tudo o que a pessoa editou no passo a passo (logo dela, logo do estabelecimento, textos, fundo, balão, trocas, trilha,
  // locução, ajustes de cada elemento) vai junto: o modelo só decide o jeito da abertura e dos efeitos
  // F-449: as trocas de cena são sempre as do modelo (a pessoa não muda o estilo nem as transições)
  // O texto acompanha o modelo e o segmento; o que a pessoa escreveu ou escolheu nunca é trocado.
  const i = opcoes.movimento?.impacto;
  const padrao = frasesPadrao(id, pasta, opcoes.loja);
  const impacto = i?.modeloDeTexto ? {
    ...i,
    modeloDeTexto: !e.receita && !e.soSegmento && i.modeloDeTexto === e.impacto.modeloDeTexto ? textoDoModelo(e.troca, pasta) : i.modeloDeTexto,
    textoAbertura: i.textoAbertura?.trim() ? i.textoAbertura : padrao.textoAbertura,
    textoFechamento: i.textoFechamento?.trim() ? i.textoFechamento : padrao.textoFechamento,
  } : i;
  const movimento = { ...opcoes.movimento, ...(impacto ? { impacto } : {}), transicao: TROCAS_DE_IMPACTO[e.troca].tipo, transicoes: undefined };
  // F-489: a posição e o tamanho que a pessoa deu a cada elemento valem em cima do arranjo do modelo
  const p = comMedidasDaPessoa({ ...opcoes, movimento, segundos: opcoes.segundos ?? e.segundos }, formato, e.id === ID_OFERTA_RELAMPAGO ? 'relampago' : encarte && opcoes.logoDoPalco && produtos.length ? 'encarte' : 'normal',
    (o) => pecasNoLugar(montarNoEstilo(e, encarte, produtos, formato, o, opcoes.logoDoPalco ?? null, true, pasta)), (o) => projetoDoCarrossel(produtos, formato, o));
  return { ...comTextosDaPessoa(comBalaoDaPessoa(p, opcoes.movimento?.balao, opcoes.movimento?.balaoDaPessoa ? null : e.balao), opcoes.textos), estiloTravado: e.nome, ...(e.receita ? { receita: e.receita } : {}) };
}
/** F-483 (pedido do dono): os textos que a pessoa pode trocar no modelo escolhido, com o texto do modelo de sugestão */
export function textosDoModelo(id: string | null, produtos: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, pasta: SegmentoDoStudio): CampoDeTexto[] {
  if (id === ID_OFERTA_RELAMPAGO) return TEXTOS_DA_RELAMPAGO.map((c) => (c.chave === 'chamada' && opcoes.textoBotao?.trim() ? { ...c, padrao: opcoes.textoBotao.trim() } : c));
  if (!produtos.length) return [];
  return camposDeTexto(projetoNoModelo(id, produtos.slice(0, 1), formato, { ...opcoes, textos: undefined, locucao: null }, pasta));
}
