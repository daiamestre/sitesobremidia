// F-438/F-439: CRIAR VÍDEO POR SEGMENTO (o cliente escolhe o segmento, depois o palco ou o encarte).
// REGRA DO DONO (20/12/2026): nada de modelo de apresentação novo. O vídeo usa SÓ os PALCOS DE OFERTAS e os ENCARTES que já
// existem no Studio, no formato dos vídeos das referências (abertura e fim com frase 3D editável, troca com impacto e música).
// O nome do produto continua na regra do palco: sempre em cima do produto, a uma distância média, com a letra padrão.
// Nunca foto de banco, logo feita pelo sistema ou marca de concorrente.
import { efeitoReal, TAMANHO_DOC, type Camada, type FormatoDoc } from '../documento';
import { coreografia, duracaoDoVideo, temAnimacao, type TipoDeAnimacao } from '../animacao';
import { capaDoEncarte, capaDoPalco, type CapaEmVideo } from '../capasEmVideo';
import { documentoDoEncarteOficial, encartesDoSegmento, formatosDoEncarte } from '../encartesOficiais';
import type { LogoDaPasta } from '../logos';
import { LOGOS_DE_PROMOCAO } from '../logosDePromocao';
import { DURACAO_DA_SUBIDA, SONS, type ImpactoDoPalco, type SomNoVideo } from '../impacto';
import { EFEITOS_DO_PALCO, fundosDoSegmento, projetoDoCarrossel, type EstiloDeBalao, type MovimentoDoPalco, type OpcoesDoPalco, type ProdutoNoPalco, type SegmentoDoStudio } from '../palco';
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
      r('arroz', 388, 600, 'Arroz 5 kg', 24.90),
      r('cafe', 363, 600, 'Café 500 g', 14.90),
      r('oleo', 160, 600, 'Óleo de soja', 6.90),
      r('leite', 361, 600, 'Leite 1 L', 4.90),
    ],
    frase: 'OFERTAS\nIMPERDÍVEIS', vantagens: ['PREÇO BAIXO', 'TODO DIA', 'CESTA CHEIA'], chamada: 'ENCHA O CARRINHO\nGASTANDO MENOS',
  },
  {
    id: 'acougue', nome: 'Açougue', trilha: 'acougue',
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
    id: 'hortifruti', nome: 'Quitanda e hortifrúti', trilha: 'hortifruti',
    logos: [l('feirinha-do-hortifruti-verde-amarelo-00827ea7.png', 1774, 887)],
    produtos: [
      r('suco-laranja', 184, 600, 'Suco de laranja', 9.90),
      r('suco-laranja-2', 188, 600, 'Suco natural', 8.90),
      r('suco-laranja-3', 202, 600, 'Suco integral', 12.90),
    ],
    frase: 'TUDO FRESQUINHO\nPRA VOCÊ', vantagens: ['FRESQUINHO', 'DIRETO DA ROÇA', 'PREÇO DE FEIRA'], chamada: 'A FEIRA COMPLETA\nESTÁ AQUI',
  },
  {
    id: 'farmacia', nome: 'Farmácia e drogaria', trilha: 'farmacia',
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
    id: 'padaria', nome: 'Padaria e confeitaria', trilha: 'padaria',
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
    id: 'lanches', nome: 'Lanches, pizza e sorvete', trilha: 'padaria',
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
      r('shampoo', 219, 600, 'Shampoo', 16.90),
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
interface ReceitaDaTroca { efeito: string; pico: number; velocidade: number; escala: number; mistura?: 'chave' | 'screen' | 'lighter'; tipo: TipoDeTransicao; nome: string }
export const TROCAS_DE_IMPACTO: Record<TrocaDeImpacto, ReceitaDaTroca> = {
  fogo: { efeito: 'bola-de-fogo', pico: 1.6, velocidade: 2.4, escala: 1.45, tipo: 'zoom', nome: 'Troca de fogo' },
  cacos: { efeito: 'vidro-estilhacos', pico: 0.5, velocidade: 1, escala: 1.8, tipo: 'flash', nome: 'Troca de vidro' },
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
}
const ACOUGUE = ['promocao-sexta-da-carne-brasa', 'promocao-ofertao-da-carne', 'promocao-semana-do-acougue', 'promocao-festival-acougue'];
const HORTI = ['promocao-feirinha-do-hortifruti-verde-amarelo'];
export const ESTILOS_DOS_CONCORRENTES: EstiloDoConcorrente[] = [
  {
    id: 'video-explosao-de-fogo', nome: 'Explosão de fogo', descricao: 'A logo bate como martelo com clarão e anel de fogo, a fumaça cobre a tela; cada produto entra num zoom atrás da bola de fogo',
    logos: ['promocao-operacao-detona-preco', 'promocao-saldao-de-ofertas', 'promocao-show-de-ofertas'],
    logosDoSegmento: { acougue: ACOUGUE, hortifruti: HORTI }, entradaDaLogo: 'martelo',
    fundo: /fogo|black|preto|escuro|noite/i, segundos: 3.5, balao: 'placa-dourada', troca: 'fogo', produtos: 5,
    impacto: { modeloDeTexto: 'ouro-vermelho-3d', queda: true, fogoNaLogo: true, reais: true, camera: true, fim: 'loja' },
  },
  {
    id: 'video-vidro-quebrando', nome: 'Vidro quebrando', descricao: 'A logo chega gigante, a tela racha e estilhaça com fumaça e sai de lado; a cada produto o vidro estoura com clarão',
    logos: ['promocao-mega-oferta-vermelha', 'promocao-preco-baixo-e-aqui', 'promocao-super-ofertas'],
    logosDoSegmento: { acougue: ['promocao-quarta-das-carnes', ...ACOUGUE], hortifruti: HORTI }, entradaDaLogo: 'chegar-gigante',
    fundo: /neon|vermelho/i, segundos: 2.5, balao: 'placa-vermelha', troca: 'cacos', produtos: 5,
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
  const pico = r.pico / r.velocidade;
  const camada = (k: number, lado: 'sai' | 'entra', inicio: number) => ({ ...efeitoReal(`${r.nome} (efeito)`, r.efeito, x, y, w, h, { inicio, velocidade: r.velocidade, mistura: r.mistura ?? 'chave' }), id: `troca-${troca}-${k}-${lado}` });
  const clipes = p.clipes.map((c) => ({ ...c, documento: c.documento ? { ...c.documento, camadas: [...c.documento.camadas] } : c.documento }));
  const extras: SomNoVideo[] = [];
  for (let k = 0; k < clipes.length - 1; k++) {
    const a = clipes[k], b = clipes[k + 1];
    if (!a.documento || !b.documento || !a.transicao || a.transicao.tipo === 'corte' || daPessoa(a.transicao)) continue;
    a.transicao = { ...a.transicao, tipo: r.tipo };
    const ov = transicaoEntre(clipes, k), durA = duracaoDoClipe(a);
    const X = Math.min(pico, durA - 0.2);
    a.documento!.camadas.push(camada(k, 'sai', +(durA - ov / 2 - X).toFixed(3)));
    b.documento!.camadas.push(camada(k, 'entra', +(ov / 2 - X).toFixed(3)));
  }
  const ini = inicios(clipes);
  for (let k = 0; k < clipes.length - 1; k++) {
    if (!clipes[k].documento || !clipes[k + 1].documento || clipes[k].transicao?.tipo === 'corte' || daPessoa(clipes[k].transicao)) continue;
    extras.push({ som: 'impacto', em: +(ini[k + 1] + transicaoEntre(clipes, k) / 2 - 0.04).toFixed(3), volume: SONS.impacto.volume * 0.7 });
  }
  return { ...p, clipes, sons: p.sons ? [...p.sons, ...extras].sort((m, n) => m.em - n.em) : p.sons };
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
function comAberturaDoEstilo(p: ProjetoDeVideo, estilo: TrocaDeImpacto, formato: FormatoDoc = FORMATO): ProjetoDeVideo {
  const c0 = p.clipes[0]; const d = c0?.documento; if (!d) return p;
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const EF = EFEITOS_DO_PALCO;
  const genericos = new Set<string>([EF.cacos, EF.cacosVoando, EF.fumaca, EF.fogoLogo, EF.chamasLogo]);
  const fica = estilo === 'cacos' ? new Set<string>([EF.cacos, EF.cacosVoando]) : new Set<string>();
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
  const tLogo = (l: Camada) => (l.animacao ? l.animacao.atraso + l.animacao.duracao : 0.68);
  if (estilo === 'fogo') {
    novaLogo = { ...logo, animacao: ani('martelo', 0.08, 0.5, 'respirar') };
    const ti = tLogo(novaLogo);
    atras.push(no('Clarão da batida (efeito)', 'explosao-pequena', cx, cy, Math.max(W, vw * 2), { inicio: ti - 0.12, velocidade: 1.7, mistura: 'lighter' }));
    frente.push(no('Bola de fogo da batida (efeito)', 'bola-de-fogo', cx, cy, Math.max(W * 1.5, vw * 3), { inicio: ti - 0.1, velocidade: 2.2 }));
    frente.push(tela('Fumaça cobrindo a tela (efeito)', 'fumaca-subindo', { inicio: ti + 0.05, velocidade: 2.6, opacidade: 0.85 }, 1.15));
  } else if (estilo === 'cacos') {
    novaLogo = { ...logo, animacao: { ...ani('chegar-gigante', 0.05, 0.5, 'respirar'), saida: { tipo: 'esquerda', duracao: 0.22 } } };
    const ti = tLogo(novaLogo);
    frente.push(tela('Tela rachando (efeito)', 'vidro-rachando', { inicio: ti - 0.15, velocidade: 3, opacidade: 0.6 }));
    frente.push(tela('Fumaça do vidro (efeito)', 'fumaca-subindo', { inicio: ti + 0.1, velocidade: 2, opacidade: 0.95 }, 1.15));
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
  const novas: Camada[] = [...resto.slice(0, iFundo), ...atrasDaFrase, ...(novaFrase ? [novaFrase] : []), ...atras, novaLogo, ...resto.slice(iFundo), ...frente];
  const clipes = p.clipes.map((c, k) => (k !== 0 ? c : { ...c, documento: { ...d, camadas: novas, efeitos: { ...(d.efeitos ?? {}), quebra: false, quebraReal: false } } }));
  // os sons da abertura seguem os novos tempos: a subida termina seca na batida da logo; a frase que chega primeiro tem o seu estrondo
  if (!p.sons) return { ...p, clipes };
  const fim0 = inicios(clipes)[1] ?? duracaoDoClipe(clipes[0]);
  const sons = p.sons.filter((s) => !(s.em < fim0 - 0.05 && (s.som === 'subida' || s.som === 'impacto' || s.som === 'concreto')));
  const ti = tLogo(novaLogo);
  if (estilo !== 'confete') {
    sons.push({ som: 'subida', em: Math.max(0, ti - DURACAO_DA_SUBIDA) });
    sons.push({ som: 'impacto', em: Math.max(0, ti - 0.03), volume: SONS.impacto.volume * 1.15 });
  } else sons.push({ som: 'brilho', em: 0.55 });
  if (batidaDaFrase !== null) sons.push({ som: estilo === 'explosao' ? 'concreto' : 'impacto', em: batidaDaFrase - 0.05 });
  return { ...p, clipes, sons: sons.sort((a, b) => a.em - b.em) };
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
    movimento: { transicao: TROCAS_DE_IMPACTO[estilo.troca].tipo, balao: estilo.balao, impacto: { ...estilo.impacto, textoAbertura: s.frase, textoFechamento: s.chamada } },
  } : {
    fundo, textoBotao: fundo.botoes[0], logoDoPalco: logo, segundos: 3,
    movimento: { impacto: { modeloDeTexto: 'oferta-amarela', textoAbertura: s.frase, textoFechamento: s.chamada } },
  };
  const encarte = estilo ? (estilo.comEncarte ? encarteDoEstilo(pasta) : undefined) : encartesDoSegmento(pasta).find((e) => `encarte-${e.id}` === id);
  return montarNoEstilo(estilo ?? null, encarte, estilo && !encarte ? lista.slice(0, estilo.produtos) : lista, FORMATO, opcoes, logo);
}

/** monta o vídeo: o palco com os produtos e, no modelo com encarte, o encarte inteiro no meio; por fim o jeito do modelo */
function montarNoEstilo(estilo: EstiloDoConcorrente | null, encarte: EncarteDoStudio | undefined, lista: ProdutoNoPalco[], formato: FormatoDoc, opcoes: OpcoesDoPalco, logo: LogoDaPasta | null, respeitar = false): ProjetoDeVideo {
  const doEstilo = (p: ProjetoDeVideo) => (estilo ? comTrocasDeImpacto(comAberturaDoEstilo(comEntradaDaLogo(p, estilo.entradaDaLogo), estilo.troca, formato), estilo.troca, formato, respeitar) : p);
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
  return montarNoEstilo(e, encarte, produtos, formato, { ...opcoes, segundos: opcoes.segundos ?? e.segundos }, opcoes.logoDoPalco ?? null, true);
}
