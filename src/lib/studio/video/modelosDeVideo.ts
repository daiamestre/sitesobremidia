// F-438/F-439: CRIAR VÍDEO POR SEGMENTO (o cliente escolhe o segmento, depois o palco ou o encarte).
// REGRA DO DONO (20/12/2026): nada de modelo de apresentação novo. O vídeo usa SÓ os PALCOS DE OFERTAS e os ENCARTES que já
// existem no Studio, no formato dos vídeos das referências (abertura e fim com frase 3D editável, troca com impacto e música).
// O nome do produto continua na regra do palco: sempre em cima do produto, a uma distância média, com a letra padrão.
// Nunca foto de banco, logo feita pelo sistema ou marca de concorrente.
import type { FormatoDoc } from '../documento';
import { coreografia, duracaoDoVideo, temAnimacao } from '../animacao';
import { capaDoEncarte, capaDoPalco, type CapaEmVideo } from '../capasEmVideo';
import { documentoDoEncarteOficial, encartesDoSegmento, formatosDoEncarte } from '../encartesOficiais';
import type { LogoDaPasta } from '../logos';
import { fundosDoSegmento, projetoDoCarrossel, type OpcoesDoPalco, type ProdutoNoPalco, type SegmentoDoStudio } from '../palco';
import { inicios, type ProjetoDeVideo } from './linha';

export interface ModeloDeVideo { id: string; nome: string; descricao: string; formato: '9:16'; tipo: 'palco' | 'encarte'; capa: CapaEmVideo | null }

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

/** os palcos e os encartes EM PÉ que o segmento já tem no Studio (segmento desconhecido: nenhum) */
export function modelosDoSegmento(seg: string): ModeloDeVideo[] {
  const s = acharSegmento(seg); if (!s) return [];
  const pasta = daPasta(s);
  return [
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
  const logo = logoDoSegmento(s);
  const fundos = fundosDoSegmento(pasta);
  const fundo = fundos.find((f) => `palco-${f.id}` === id) ?? fundos[0];
  const opcoes: OpcoesDoPalco = {
    fundo, textoBotao: fundo.botoes[0], logoDoPalco: logo, segundos: 3,
    movimento: { impacto: { modeloDeTexto: 'oferta-amarela', textoAbertura: s.frase, textoFechamento: s.chamada } },
  };
  const encarte = encartesDoSegmento(pasta).find((e) => `encarte-${e.id}` === id);
  if (!encarte || !lista.length) return projetoDoCarrossel(lista, FORMATO, opcoes);

  // encarte: a abertura, o fim, a música e os tempos são os do palco; no meio entra o encarte inteiro
  const doc = documentoAnimado(encarte, lista, logo, FORMATO);
  const projeto = projetoDoCarrossel([lista[0]], FORMATO, { ...opcoes, segundos: Math.min(6, duracaoDoVideo(doc)) + 2 });
  const meio = projeto.clipes.findIndex((c, i) => i > 0 && i < projeto.clipes.length - 1 && !!c.documento);
  const onde = meio < 0 ? projeto.clipes.findIndex((c) => !!c.documento) : meio;
  const t0 = inicios(projeto.clipes)[onde]; const t1 = inicios(projeto.clipes)[onde + 1] ?? Infinity;
  return {
    ...projeto,
    clipes: projeto.clipes.map((c, i) => (i === onde ? { ...c, nome: encarte.nome, documento: doc } : c)),
    // os sons de queda e brilho eram do produto sozinho: no meio do encarte não há o que cair
    sons: projeto.sons?.filter((x) => x.em < t0 + 0.3 || x.em >= t1 - 0.3),
  };
}
