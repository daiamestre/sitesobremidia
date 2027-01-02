// SOBRE MÍDIA STUDIO — PALCO DE OFERTAS para mercado (F-234), no estilo do palco da Black Friday: um produto de cada vez
// em cima do pedestal, com o nome e o preço. Cada produto é uma arte de camadas (o mesmo editor do Studio) já animada:
// o pedestal sobe, o produto entra com zoom e fica flutuando, o nome sobe e o selo do preço entra com zoom e pulsa.
// O CARROSSEL vira um projeto do editor de vídeo: um clipe por produto, com transição deslizando — exporta MP4.
import { TAMANHO_DOC, efeitoReal, forma, imagem, larguraDoTexto, selo, texto, type Camada, type Documento, type FormatoDoc } from './documento';
import { idNovo, inicios, novoClipe, projetoVazio, type FaixaDeAudio, type ProjetoDeVideo, type TipoDeTransicao } from './video/linha';
import type { TipoDeAnimacao } from './animacao';
import { LOGO_ALERTA_DE_OFERTA, LOGO_OFERTAS_DE_FARMACIA, LOGO_FARMA_OFERTAS, logoOficialDoSegmento, type LogoDaPasta } from './logos';
import { LOGOS_DE_PROMOCAO } from './logosDePromocao';
import { SEGMENTOS_DE_OFERTA, pastaDoPalcoDe, type SegmentoNovo } from './segmentosDeOferta';
import type { SeloDoPalco } from './composicoesDosSegmentos';
import { corDoDocumento, escurecer } from './corDaArte';
import { chaveCanonica } from '@/lib/tabloide/chave';
import { camadasDaLogoDoSegmento, ehSegmentoComLogoEditavel, type SegmentoComLogo } from './logoEditavel';
import { formatarPreco, type ProdutoTabloide } from '@/lib/tabloide/parseProdutos';
import { medidaDe, papeisDasLinhas, quebrarPorLargura, temCorPropria, temRecuo, type OpcoesDeLetras } from './letrasDeImagem';
import { ehTextoAprovado } from './textosAprovados';
import { DURACAO_DA_SUBIDA, SONS, TAMANHO_DA_FRASE, centroNaTela, impactoResolvido, type AjusteDaFrase, type ImpactoDoPalco, type ImpactoResolvido, type SomNoVideo } from './impacto';

export interface OpcoesDoPalco {
  titulo?: string; logoUrl?: string | null; segundos?: number;
  /** F-450: a logo que passa na frente a cada troca do modelo do concreto: a do estabelecimento ou a da promoção (padrão) */
  logoNaTroca?: 'loja' | 'promocao';
  /** F-235: logo 3D (PNG) no lugar do título escrito */ logoTitulo?: { url: string; largura: number; altura: number } | null;
  /** F-237: fundo OFICIAL do dono (arte pronta com título 3D e palco): o produto entra em cima do palco dele */
  fundo?: FundoDoPalco | null;
  /** texto do botão no lugar do "YOUR LOGO" do fundo oficial */
  textoBotao?: string;
  /** F-248: logo do palco escolhida na pasta Logos (padrão: a logo oficial do fundo) */
  logoDoPalco?: LogoDaPasta | null;
  /** F-249: o que o cliente editou em cada elemento, por formato: vale para todos os produtos do palco */
  ajustes?: AjustesDoPalco;
  /** F-242: de que lado cada elemento entra (escolha do cliente) e para que lado o carrossel passa de um produto ao outro */
  movimento?: MovimentoDoPalco;
  /** F-300: a LOCUÇÃO (voz do locutor): abertura, uma fala por produto (pelo nome) e fechamento, já gravadas */
  locucao?: LocucaoDoVideo | null;
  /** P-34: o nome da loja (frase da abertura e do fechamento) */
  loja?: string;
  /** F-349: a logo da EMPRESA do cliente (não a da promoção): fecha o vídeo, em cima da frase do fechamento */
  logoDaLoja?: { url: string; nome?: string } | null;
  /** P-34: a posição do produto no vídeo (o produto entra com mola, alternando os lados) */
  indice?: number;
  /** F-483: as duas cores do fundo que a pessoa escolheu (modelo Oferta Relâmpago); sem isto valem as do segmento */
  cores?: { cor1: string; cor2: string } | null;
  /** F-483: o endereço ou bairro da plaquinha do modelo Oferta Relâmpago */
  local?: string;
  /** Frases que o usuário trocou, pela chave de cada lugar do modelo; vazio = a frase padrão. */
  textos?: Record<string, string>;
  /** Mostra só a logo do estabelecimento (maior), sem o nome. */
  soLogo?: boolean;
}

/** F-300: uma fala gravada (mp3 no R2) e quanto ela dura */
export interface FalaGravada { url: string; dur: number }
export interface LocucaoDoVideo { abertura?: FalaGravada | null; fechamento?: FalaGravada | null; ofertas: Record<string, FalaGravada> }
export const chaveDaFala = (nomeDoProduto: string) => `oferta:${nomeDoProduto.trim().toLowerCase()}`;
const faixaDaFala = (nome: string, f: FalaGravada, em: number): FaixaDeAudio => ({
  // id fixo por frase (o arquivo): o motor reaproveita o áudio já carregado a cada atualização do palco
  id: `loc-${f.url.split('/').pop()?.replace(/\W/g, '') ?? idNovo('loc')}`, nome, src: f.url, duracaoArquivo: f.dur, em: Math.max(0, em), inicio: 0, fim: f.dur, volume: 1, somEntra: 0, somSai: 0.05, repetir: false,
});

export type AjustesDoPalco = Partial<Record<FormatoDoc, Record<string, Partial<Camada>>>>;
export interface MovimentoDoPalco { produto?: TipoDeAnimacao; nome?: TipoDeAnimacao; preco?: TipoDeAnimacao; transicao?: TipoDeTransicao; /** F-290: a troca de CADA produto para o próximo (pelo nome do produto); sem ela vale a padrão */ transicoes?: Record<string, TipoDeTransicao>;
  /** P-34: o pacote de impacto (trilha, efeitos sonoros e visuais, abertura e fechamento) — guardado junto, por modelo */
  impacto?: ImpactoDoPalco;
  /** F-353: o estilo do balão de preço (catálogo ESTILOS_DE_BALAO; sem ele, o balão redondo do palco) */
  balao?: EstiloDeBalao;
  /** F-531: o balão foi escolhido pela pessoa (sem isto, é o do próprio modelo de vídeo) */
  balaoDaPessoa?: boolean;
  /** F-534: em qual canto da direita a logo do estabelecimento fica no modelo Farma Ofertas (padrão: embaixo) */
  lugarDaLoja?: 'baixo' | 'cima' }
export type EstiloDeBalao = keyof typeof ESTILOS_DE_BALAO;
/** F-353: o balão escolhido no lugar do redondo: um objeto só, centralizado (regra do dono), no centro do balão redondo */
export function balaoEscolhido(p: Pick<ProdutoTabloide, 'preco' | 'precoDe' | 'unidade'>, cx: number, cy: number, d: number, estilo: EstiloDeBalao): Camada | null {
  const cores: CoresDaEtiqueta = ESTILOS_DE_BALAO[estilo];
  const [mw, mh] = cores.placa || cores.formato === 'circulo' ? [1, 1] : cores.formato === 'estrela' ? [1.22, 1.0] : cores.formato === 'etiqueta' ? [1.36, 0.62] : [1.3, 0.62];
  const w = d * mw, h = d * mh;
  return etiquetaDePreco({ x: cx - w / 2, y: cy - h / 2, w, h }, p, cores)[0] ?? null;
}
/** F-290: a transição de um produto para o próximo: a dele, ou a padrão do palco (P-34: com impacto, a faixa diagonal) */
export const transicaoDoProduto = (m: MovimentoDoPalco | undefined, nome: string): TipoDeTransicao => m?.transicoes?.[chaveCanonica(nome)] ?? m?.transicao ?? (m?.impacto?.desligado ? 'deslizar-esquerda' : 'faixa');
/** P-34: o impacto do palco já com os padrões (tudo ligado, a trilha do segmento) */
export const impactoDoPalco = (o: OpcoesDoPalco) => impactoResolvido(o.movimento?.impacto, o.fundo?.segmento ?? 'mercado', o.loja ?? '');
/** F-290: chave do tamanho/posição próprio de um produto (o resto do palco vale para todos) */
export const chaveDoProdutoNoPalco = (nome: string) => `Produto|${chaveCanonica(nome)}`;
/** opções que o cliente escolhe na tela do palco */
export const ENTRADAS: Array<{ id: TipoDeAnimacao; nome: string }> = [
  { id: 'subir', nome: 'De baixo' }, { id: 'descer', nome: 'De cima' }, { id: 'esquerda', nome: 'Da esquerda' }, { id: 'direita', nome: 'Da direita' }, { id: 'zoom', nome: 'Zoom' }, { id: 'surgir', nome: 'Aparecer' },
];
export const TRANSICOES_DO_CARROSSEL: Array<{ id: TipoDeTransicao; nome: string }> = [
  { id: 'deslizar-esquerda', nome: 'Sai pela esquerda' }, { id: 'deslizar-direita', nome: 'Sai pela direita' }, { id: 'deslizar-cima', nome: 'Sai por cima' }, { id: 'zoom', nome: 'Zoom' }, { id: 'dissolver', nome: 'Fade (dissolver)' },
  // F-290: efeitos de troca de cena (como no CapCut)
  { id: 'flash', nome: 'Flash' }, { id: 'luz', nome: 'Luz' }, { id: 'brilho', nome: 'Brilho' }, { id: 'girar-tudo', nome: 'Girar a cena' }, { id: 'desfocar', nome: 'Desfocar' }, { id: 'preto', nome: 'Escurecer' }, { id: 'circulo', nome: 'Círculo' }, { id: 'cortina', nome: 'Cortina' },
  // P-34: a troca de impacto do concorrente de vídeo com IA
  { id: 'faixa', nome: 'Faixa diagonal' },
];

/**
 * F-242: o balão de preço de TODO palco — amarelo forte, R$ e valor em BRANCO com contorno vermelho (lê bem no amarelo),
 * "DE x POR" em vermelho na promoção e "POR APENAS" em verde fora dela; tudo centralizado no balão.
 */
export function seloDoPreco(p: Pick<ProdutoTabloide, 'preco' | 'precoDe' | 'unidade'>, x: number, y: number, d: number, /** F-296: cores do balão de CADA palco */ estilo?: SeloDoPalco): Camada | null {
  if (p.preco == null) return null;
  const v = formatarPreco(p.preco);
  const de = p.precoDe != null && p.precoDe > p.preco ? formatarPreco(p.precoDe) : null;
  return {
    ...selo(x, y, d, {
      topo: de ? `DE ${de.inteiro},${de.centavos} POR` : 'POR APENAS', corTopo: de ? '#d90f1f' : '#0a8a3a',
      moeda: 'R$', valor: v.inteiro, sufixo: `,${v.centavos}`, base: p.unidade && p.unidade !== 'UN' ? p.unidade : '',
      cor: estilo?.cor ?? '#FFC400', corTexto: estilo?.corTexto ?? '#b3001b', corValor: estilo?.corValor ?? '#ffffff', contornoValor: { cor: estilo?.contorno ?? '#c4001d', largura: 9 }, borda: estilo?.borda ?? '#ffffff', realista: true,
      sombra: { cor: 'rgba(0,0,0,.45)', desfoque: 34, dx: 0, dy: 16 },
    }),
    nome: 'Preço',
  };
}

/** o produto como o palco usa (F-354: com as fotos a mais — verso ou variações) */
export type ProdutoNoPalco = Pick<ProdutoTabloide, 'nome' | 'preco' | 'precoDe' | 'unidade' | 'imagem' | 'imagensExtras'>;

/**
 * F-484 (regra do dono, vale para TODA criação, menos a Oferta Relâmpago em pé): o produto aparece sempre em 3 unidades, compactas e
 * juntas — uma na frente e duas atrás, uma de cada lado —, na mesma proporção dos modelos de vídeo aprovados. Com fotos a mais
 * (verso ou variações), elas são as de trás; sem fotos a mais, a mesma foto se repete. As de trás vêm antes na lista.
 */
export function camadasDoProduto(p: ProdutoNoPalco, b: Caixa, opcoes: Parameters<typeof imagem>[6], animacao: NonNullable<Camada['animacao']>): Camada[] {
  const foto = p.imagem?.url ?? '';
  const frente: Camada = { ...imagem('Produto', foto, b.x, b.y, b.w, b.h, opcoes), animacao };
  if (!foto) return [frente];
  const extras = (p.imagensExtras ?? []).map((i) => i?.url).filter((u): u is string => !!u);
  // o passo dos modelos aprovados (14% da largura para a caixa deles) na proporção desta caixa
  const passo = Math.sqrt(b.w * b.h) * 0.16, e = 0.95, pe = (opcoes?.focoY ?? 50) / 100;
  const atras = (n: 2 | 3, lado: -1 | 1): Camada => ({
    ...imagem(`Produto ${n}`, extras[n - 2] ?? foto, b.x + (b.w * (1 - e)) / 2 + lado * passo, b.y + b.h * (1 - e) * pe - b.h * 0.01, b.w * e, b.h * e, opcoes),
    animacao: { ...animacao },
  });
  return [atras(2, -1), atras(3, 1), frente];
}

/** Caixa em frações da largura/altura da tela (0 a 1). */
export interface Caixa { x: number; y: number; w: number; h: number }
/**
 * F-237 — FUNDO OFICIAL do Palco de Ofertas (arte do dono, 16:9 e 9:16). Guarda, em frações da tela, onde fica o espaço do
 * produto (o pé dele encosta no tampo do palco), a faixa da frente do palco (nome do produto), o selo do preço e o lugar do
 * "YOUR LOGO" (vira o botão "OFERTAS"/"ALERTAS"). Fundo novo do dono = uma entrada nova aqui + as 2 imagens em
 * public/studio/palco/<id>-h.webp e <id>-v.webp.
 */
export interface FundoDoPalco {
  id: string; nome: string;
  /** espaço do produto: o pé encosta no tampo do palco (y + h = tampo) */
  produto: Record<FormatoDoc, Caixa>;
  /** F-238: área do NOME do produto (branco; em pé fica em cima do produto, deitado fica à esquerda, em cima) */
  nome_: Record<FormatoDoc, Caixa & { alinhamento: 'left' | 'center' | 'right' }>;
  /** F-239: balão AMARELO de preço na lateral (centro e diâmetro em frações; d = fração do lado menor), pulsando */
  preco: Record<FormatoDoc, { cx: number; cy: number; d: number }>;
  botao: Record<FormatoDoc, Caixa>;
  /** F-248: a logo é uma camada: o fundo não tem título gravado */
  titulo: Record<FormatoDoc, Caixa>; logoPadrao: LogoDaPasta;
  /** F-249: faixas com letreiro em loop: linha do centro de ponta a ponta, espessura e o texto */
  faixas?: { texto: string; cor: string; corTexto: string; linhas: Record<FormatoDoc, Array<{ de: [number, number]; ate: [number, number]; esp: number }>> };
  corBotao: string; bordaBotao: string;
  botoes: string[];
  /** F-259: de que pasta é o fundo (padrão: mercado) */
  segmento?: SegmentoDoStudio;
  /** F-360 (dono, 24/11/2026): fundo SEM segmento aparece em TODOS os segmentos */
  todosSegmentos?: boolean;
  /** F-360 (dono, 24/11/2026): estilo do fundo (Natal, Ofertas vermelho…), para separar como as logos */
  estilo?: string;
  /** F-360 (dono, 25/11/2026): fundo "nítido" (foto) → vinheta sutil ao redor do produto para destacar produto e nome */
  nitido?: boolean;
  /** F-534: contorno do nome do produto, para o branco ler sobre o círculo claro do fundo */
  contornoDoNome?: string;
  /** F-534: cor das frases neste fundo (borda branca); a cor que a pessoa escolher vale primeiro */
  corDaFrase?: string;
  /** F-360: a ARTE deste fundo NÃO tem logo pintada (fundos do dono) → a camada "Logo do palco" fica VISÍVEL (não some com opacidade 0) */
  semLogoNaArte?: boolean;
  /** F-259: aviso obrigatório no rodapé (remédios: Lei 9.294/1996, art. 7º) */
  aviso?: { texto: string; caixa: Record<FormatoDoc, Caixa> };
  /** F-296: cores do balão de preço DESTE palco (sem elas, o amarelo do Alerta de Oferta) */
  selo?: SeloDoPalco;
  /** F-296: a cor do palco (fundo do vídeo e cor do flash/luz/brilho nas trocas) */
  corTema: string;
  /** F-366 (dono, 30/11): fundo ENVIADO pelo user — a arte não está no catálogo, vem desta URL (não do caminho /studio/palco/<id>) */
  arte?: string;
}
/** F-259: as pastas de encarte e palco do Studio */
export type SegmentoDoStudio = 'mercado' | 'farmacia' | SegmentoNovo;
/** F-259: frase obrigatória em toda propaganda de remédio isento de prescrição (Lei 9.294/1996, art. 7º, § 5º) */
export const AVISO_DE_REMEDIO = 'A PERSISTIREM OS SINTOMAS, O MÉDICO DEVERÁ SER CONSULTADO. Imagens ilustrativas · Ofertas válidas enquanto durarem os estoques.';
export const srcDoFundo = (f: FundoDoPalco, formato: FormatoDoc) => f.arte ?? `/studio/palco/${f.id}-${formato === '9:16' ? 'v' : 'h'}.webp`;

/**
 * Arrumação das ofertas em 16:9 (pedido do dono, 29/12/2026), igual em todos os fundos: loja no canto superior esquerdo, logo da
 * campanha no canto superior direito, produtos grandes no centro, nome à esquerda e balão de preço à direita.
 */
const DEITADO = {
  titulo: { x: 0.715, y: 0.02, w: 0.27, h: 0.37 },
  produto: { x: 0.32, y: 0.11, w: 0.36, h: 0.635 },
  nome: { x: 0.03, y: 0.34, w: 0.27, h: 0.34, alinhamento: 'center' as const },
  preco: { cx: 0.845, cy: 0.61, d: 0.4 },
};
/** O fundo sem a logo gravada: só entra quando o cliente troca ou mexe na logo (por padrão fica a arte original do dono). */
export const srcSemLogo = (f: FundoDoPalco, formato: FormatoDoc) => f.arte ?? `/studio/palco/${f.id}-${formato === '9:16' ? 'v' : 'h'}-st.webp`;

/** Quanto cada ponta da fita passa da borda da tela (px), para a câmera na mão nunca mostrar a ponta. */
export const SOBRA_DA_FAIXA = 320;

/** F-480: os 6 fundos com Tipo 1 e Tipo 2. `produto` por tipo quando a arte tem pódio (o pé do produto encosta no topo dele) */
const FUNDOS_EM_DOIS_TIPOS: { id: string; nome: string; estilo: string; logo?: string; corBotao: string; corTema: string; botoes: string[]; produto?: ({ x: number; y: number; w: number; h: number } | undefined)[]; botaoY?: (number | undefined)[]; deitado?: ({ produto: { x: number; y: number; w: number; h: number }; botaoY: number } | undefined)[] }[] = [
  { id: 'natal-laranja', nome: 'Natal laranja', estilo: 'Natal', logo: 'promocao-natal-de-ofertas-guirlanda', corBotao: '#8b0010', corTema: '#e8590c', botoes: ['OFERTAS', 'NATAL', 'FELIZ NATAL'], produto: [{ x: 0.27, y: 0.47, w: 0.46, h: 0.295 }, { x: 0.29, y: 0.4, w: 0.42, h: 0.26 }], botaoY: [0.86, 0.8] },
  { id: 'natal-painel-vermelho', nome: 'Natal painel vermelho', estilo: 'Natal', logo: 'promocao-mega-natal-de-ofertas-vermelho', corBotao: '#8b0010', corTema: '#a30f18', botoes: ['OFERTAS', 'NATAL', 'FELIZ NATAL'], produto: [undefined, { x: 0.25, y: 0.49, w: 0.46, h: 0.31 }], botaoY: [0.84, 0.87] },
  { id: 'natal-verde', nome: 'Natal verde', estilo: 'Natal', logo: 'promocao-mega-natal-de-ofertas-verde', corBotao: '#0a7a33', corTema: '#0d5a2a', botoes: ['OFERTAS', 'NATAL', 'FELIZ NATAL'] },
  { id: 'amarelo-fitas', nome: 'Amarelo com fitas', estilo: 'Black Friday', logo: 'promocao-semana-black-friday-amarela', corBotao: '#111111', corTema: '#f5b400', botoes: ['OFERTAS', 'IMPERDÍVEL', 'BLACK FRIDAY'] },
  { id: 'preto-sirene', nome: 'Preto com sirene', estilo: 'Black Friday', logo: 'promocao-semana-black-friday-amarela', corBotao: '#b3000c', corTema: '#1a1a1a', botoes: ['OFERTAS', 'IMPERDÍVEL', 'BLACK FRIDAY'] },
  { id: 'oferta-maluca', nome: 'Oferta maluca', estilo: 'Oferta Maluca', corBotao: '#b3000c', corTema: '#d8121c', botoes: ['OFERTAS', 'IMPERDÍVEL', 'SÓ HOJE'], produto: [undefined, { x: 0.22, y: 0.52, w: 0.56, h: 0.37 }], botaoY: [undefined, 0.905], deitado: [undefined, { produto: { x: 0.32, y: 0.2, w: 0.36, h: 0.685 }, botaoY: 0.9 }] },
];

export const FUNDOS_DO_PALCO: FundoDoPalco[] = [
  {
    id: 'alerta-de-oferta', nome: 'Alerta de Oferta (sirene)',
    // as 3 faixas (em cima, embaixo à esquerda e embaixo à direita), UMA em cada lugar, passando para a direita. F-320: as fitas
    // e o contorno do botão que vinham GRAVADOS na imagem saíram (com a câmera na mão eles apareciam dobrados).
    faixas: {
      texto: 'ALERTA DE OFERTA', cor: '#fde615', corTexto: '#111111',
      linhas: {
        '9:16': [{ de: [-60, 80], ate: [560, -56], esp: 84 }, { de: [-60, 1645.5], ate: [340, 1940.5], esp: 96 }, { de: [1140, 1655.4], ate: [680, 1961.6], esp: 92 }],
        '16:9': [{ de: [-60, 147.4], ate: [680, -33.1], esp: 94 }, { de: [-60, 883.2], ate: [520, 1136.9], esp: 97 }, { de: [1980, 878.6], ate: [1460, 1093.8], esp: 92 }],
      },
    },
    titulo: { '9:16': { x: 0.05, y: 0.012, w: 0.9, h: 0.325 }, '16:9': { ...DEITADO.titulo } }, logoPadrao: LOGO_ALERTA_DE_OFERTA,
    produto: { '9:16': { x: 0.22, y: 0.445, w: 0.56, h: 0.3 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.07, y: 0.345, w: 0.86, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    // F-240: balão amarelo de tamanho normal, proporcional ao produto; deitado: nome colado à esquerda do produto e balão à direita
    preco: { '9:16': { cx: 0.8, cy: 0.585, d: 0.24 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.272, y: 0.872, w: 0.468, h: 0.072 }, '16:9': { x: 0.366, y: 0.877, w: 0.266, h: 0.1 } },
    corBotao: '#d90f1f', bordaBotao: '#ffd21f', corTema: '#c40f24',
    botoes: ['OFERTAS', 'ALERTAS'],
  },
  {
    // F-259: palco da FARMÁCIA — produto e balão nos mesmos lugares do Alerta de Oferta, pedestal branco e verde
    id: 'saude-em-oferta', nome: 'Ofertas de Farmácia (verde)', segmento: 'farmacia',
    titulo: { '9:16': { x: 0.05, y: 0.012, w: 0.9, h: 0.325 }, '16:9': { ...DEITADO.titulo } }, logoPadrao: LOGO_OFERTAS_DE_FARMACIA,
    produto: { '9:16': { x: 0.22, y: 0.445, w: 0.56, h: 0.3 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.07, y: 0.345, w: 0.86, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.585, d: 0.24 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.272, y: 0.862, w: 0.456, h: 0.068 }, '16:9': { x: 0.366, y: 0.84, w: 0.268, h: 0.09 } },
    corBotao: '#0a9a50', bordaBotao: '#ffd21f', corTema: '#0a9a50',
    botoes: ['FARMÁCIA', 'OFERTAS', 'SAÚDE'],
    aviso: { texto: AVISO_DE_REMEDIO, caixa: { '9:16': { x: 0.04, y: 0.95, w: 0.92, h: 0.04 }, '16:9': { x: 0.04, y: 0.945, w: 0.92, h: 0.045 } } },
  },
  // F-534 (dono, 02/01/2027): fundo Farma Ofertas (parede amarela e palco azul), recriado da referência 12 escolhida por ele
  {
    id: 'farma-ofertas', nome: 'Farma Ofertas (amarelo e azul)', segmento: 'farmacia', semLogoNaArte: true,
    titulo: { '9:16': { x: 0.08, y: 0.135, w: 0.84, h: 0.262 }, '16:9': { ...DEITADO.titulo } }, logoPadrao: LOGO_FARMA_OFERTAS,
    produto: { '9:16': { x: 0.14, y: 0.49, w: 0.56, h: 0.315 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.07, y: 0.405, w: 0.86, h: 0.075, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.6, d: 0.24 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.272, y: 0.862, w: 0.456, h: 0.06 }, '16:9': { x: 0.366, y: 0.84, w: 0.268, h: 0.09 } },
    corBotao: '#062a8c', bordaBotao: '#ffe000', corTema: '#062a8c', botoes: ['FARMÁCIA', 'OFERTAS', 'SAÚDE'],
    aviso: { texto: AVISO_DE_REMEDIO, caixa: { '9:16': { x: 0.04, y: 0.95, w: 0.92, h: 0.04 }, '16:9': { x: 0.04, y: 0.945, w: 0.92, h: 0.045 } } },
  },
  // F-378 (dono, 02/12/2026): os palcos de teste F-277 (pedestal por segmento) e F-296 (modelo 2) foram APAGADOS. Os segmentos
  // sem fundo exclusivo usam os fundos "todos os segmentos" (F-360), com a logo, os botões e o aviso DO SEGMENTO.
  // F-357 (pedido do dono, 23/11/2026): FUNDOS DE BLACK FRIDAY enviados por ele (scripts/studio/fundo-do-dono-palco.mjs), na pasta
  // do mercado. Sem logo gravada (a logo é camada); caixas do Alerta de Oferta (produto, nome, balão e botão nos mesmos lugares).
  ...([['black-friday-fita', 'Black Friday (fita amarela)'], ['black-friday-fita-selos', 'Black Friday (fita e selos %)']] as const).map(([id, nome]): FundoDoPalco => ({
    id, nome, segmento: 'mercado', estilo: 'Black Friday', semLogoNaArte: true, // F-360: a arte do dono não tem logo pintada; a camada da logo fica visível
    titulo: { '9:16': { x: 0.05, y: 0.04, w: 0.9, h: 0.3 }, '16:9': { ...DEITADO.titulo } },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-semana-black-friday-amarela') ?? LOGO_ALERTA_DE_OFERTA,
    produto: { '9:16': { x: 0.22, y: 0.445, w: 0.56, h: 0.3 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.07, y: 0.345, w: 0.86, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.585, d: 0.24 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.272, y: 0.792, w: 0.456, h: 0.068 }, '16:9': { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
    corBotao: '#111111', bordaBotao: '#ffd21f', corTema: '#f5b400',
    botoes: ['OFERTAS', 'IMPERDÍVEL', 'BLACK FRIDAY'],
  })),
  // F-360 (pedido do dono, 24/11/2026): FUNDOS do dono SEM segmento → aparecem em TODOS os segmentos, separados por ESTILO.
  // Arte inteira (scripts/studio/fundo-do-dono-palco.mjs), a logo é camada; caixas padrão do Alerta de Oferta.
  {
    id: 'natal-luzes-azul', nome: 'Natal (luzes e rena)', estilo: 'Natal', todosSegmentos: true, nitido: true, semLogoNaArte: true,
    titulo: { '9:16': { x: 0.04, y: 0.025, w: 0.92, h: 0.37 }, '16:9': { ...DEITADO.titulo } },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-ofertas-de-natal-azul') ?? LOGO_ALERTA_DE_OFERTA,
    produto: { '9:16': { x: 0.26, y: 0.51, w: 0.48, h: 0.27 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.585, d: 0.24 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.272, y: 0.8, w: 0.456, h: 0.068 }, '16:9': { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
    corBotao: '#c81d2e', bordaBotao: '#ffd21f', corTema: '#0e2a56',
    botoes: ['OFERTAS', 'NATAL', 'FELIZ NATAL'],
  },
  {
    id: 'ofertas-fogo-vermelho', nome: 'Ofertas (fogo vermelho)', estilo: 'Ofertas vermelho', todosSegmentos: true, nitido: true, semLogoNaArte: true,
    titulo: { '9:16': { x: 0.04, y: 0.025, w: 0.92, h: 0.37 }, '16:9': { ...DEITADO.titulo } },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-mega-oferta-vermelha') ?? LOGO_ALERTA_DE_OFERTA,
    produto: { '9:16': { x: 0.26, y: 0.51, w: 0.48, h: 0.27 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.585, d: 0.24 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.272, y: 0.8, w: 0.456, h: 0.068 }, '16:9': { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
    corBotao: '#111111', bordaBotao: '#ffd21f', corTema: '#c40f24',
    botoes: ['OFERTAS', 'IMPERDÍVEL', 'DESCONTO'],
  },
  // F-360: fundos COM PEDESTAL (o produto senta no palco, a logo fica no topo aberto). Mesmo estilo agrupa (Natal, Ofertas vermelho).
  {
    id: 'palco-neon-vermelho', nome: 'Palco Neon (vermelho)', estilo: 'Ofertas vermelho', todosSegmentos: true, nitido: true, semLogoNaArte: true,
    titulo: { '9:16': { x: 0.04, y: 0.02, w: 0.92, h: 0.37 }, '16:9': { ...DEITADO.titulo } },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-mega-oferta-vermelha') ?? LOGO_ALERTA_DE_OFERTA,
    produto: { '9:16': { x: 0.29, y: 0.505, w: 0.42, h: 0.275 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.64, d: 0.22 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.28, y: 0.91, w: 0.44, h: 0.06 }, '16:9': { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
    corBotao: '#111111', bordaBotao: '#ff2a2a', corTema: '#c40f24',
    botoes: ['OFERTAS', 'IMPERDÍVEL', 'DESCONTO'],
  },
  {
    id: 'natal-verde-dourado', nome: 'Natal (verde e dourado)', estilo: 'Natal', todosSegmentos: true, nitido: true, semLogoNaArte: true,
    titulo: { '9:16': { x: 0.04, y: 0.02, w: 0.92, h: 0.37 }, '16:9': { ...DEITADO.titulo } },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-mega-natal-de-ofertas-verde') ?? LOGO_ALERTA_DE_OFERTA,
    produto: { '9:16': { x: 0.29, y: 0.505, w: 0.42, h: 0.275 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.64, d: 0.22 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.28, y: 0.91, w: 0.44, h: 0.06 }, '16:9': { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
    corBotao: '#0a7a33', bordaBotao: '#ffd21f', corTema: '#0d5a2a',
    botoes: ['OFERTAS', 'NATAL', 'FELIZ NATAL'],
  },
  {
    // F-463 (referência r03): vermelho vivo, neve leve, estrelas douradas desfocadas e pinheiro, feito em 3D por nós
    id: 'natal-vermelho', nome: 'Natal (vermelho com estrelas douradas)', estilo: 'Natal', todosSegmentos: true, nitido: true, semLogoNaArte: true,
    titulo: { '9:16': { x: 0.04, y: 0.02, w: 0.92, h: 0.37 }, '16:9': { ...DEITADO.titulo } },
    logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === 'promocao-natal-de-ofertas-guirlanda') ?? LOGO_ALERTA_DE_OFERTA,
    produto: { '9:16': { x: 0.29, y: 0.505, w: 0.42, h: 0.275 }, '16:9': { ...DEITADO.produto } },
    nome_: { '9:16': { x: 0.06, y: 0.405, w: 0.88, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    preco: { '9:16': { cx: 0.8, cy: 0.64, d: 0.22 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.28, y: 0.91, w: 0.44, h: 0.06 }, '16:9': { x: 0.366, y: 0.8, w: 0.268, h: 0.09 } },
    corBotao: '#8b0010', bordaBotao: '#ffd21f', corTema: '#8b0010',
    botoes: ['OFERTAS', 'NATAL', 'FELIZ NATAL'],
  },
  // F-480 (pedido do dono): 6 fundos ultra realistas, cada um com 2 tipos para a pessoa escolher, separados por tema na lista. Em pé e deitado (F-483).
  ...FUNDOS_EM_DOIS_TIPOS.flatMap((f) => ([1, 2] as const).map((tipo): FundoDoPalco => {
    const caixa = f.produto?.[tipo - 1] ?? { x: 0.24, y: 0.47, w: 0.52, h: 0.31 };
    const tv = f.deitado?.[tipo - 1]; // F-483: pódio baixo na arte deitada → o produto encosta nele
    return {
      id: `${f.id}-${tipo}`, nome: `${f.nome} · Tipo ${tipo}`, estilo: f.estilo, todosSegmentos: true, nitido: true, semLogoNaArte: true,
      titulo: { '9:16': { x: 0.06, y: 0.03, w: 0.88, h: 0.3 }, '16:9': { ...DEITADO.titulo } },
      logoPadrao: LOGOS_DE_PROMOCAO.find((l) => l.id === f.logo) ?? LOGO_ALERTA_DE_OFERTA,
      produto: { '9:16': caixa, '16:9': tv?.produto ?? { ...DEITADO.produto } },
      nome_: { '9:16': { x: 0.07, y: caixa.y - 0.1, w: 0.86, h: 0.085, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
      preco: { '9:16': { cx: 0.8, cy: caixa.y + caixa.h * 0.5, d: 0.23 }, '16:9': { ...DEITADO.preco } },
      botao: { '9:16': { x: 0.27, y: f.botaoY?.[tipo - 1] ?? 0.82, w: 0.46, h: 0.062 }, '16:9': { x: 0.366, y: tv?.botaoY ?? 0.8, w: 0.268, h: tv ? 0.08 : 0.09 } },
      corBotao: f.corBotao, bordaBotao: '#ffd21f', corTema: f.corTema, botoes: f.botoes,
    };
  })),
];
/** F-259/F-360: os fundos de uma pasta — o fundo "todos os segmentos" aparece em qualquer uma (dono, 24/11/2026) */
/**
 * F-378 (dono, 02/12/2026): "o fundo pode até ser o mesmo, mas os produtos e a logo tem que ser no segmento da pasta".
 * Fundo compartilhado (todosSegmentos) fora do mercado ganha a logo, os botões e o aviso obrigatório do segmento.
 */
export function fundoNoSegmento(f: FundoDoPalco, s: SegmentoDoStudio): FundoDoPalco {
  if (!f.todosSegmentos || s === 'mercado') return f;
  const sg = SEGMENTOS_DE_OFERTA.find((x) => x.id === s);
  const logoPadrao = s === 'farmacia' ? LOGO_OFERTAS_DE_FARMACIA : logoOficialDoSegmento(s as SegmentoNovo);
  const botoes = s === 'farmacia' ? ['FARMÁCIA', 'OFERTAS', 'SAÚDE'] : sg?.botoes ?? f.botoes;
  const textoDoAviso = s === 'farmacia' ? AVISO_DE_REMEDIO : sg?.aviso;
  const caixaDoAviso = (fo: FormatoDoc): Caixa => { const bt = f.botao[fo], y = Math.max(fo === '9:16' ? 0.95 : 0.945, bt.y + bt.h + 0.004); return { x: 0.04, y, w: 0.92, h: Math.max(0.02, Math.min(0.045, 0.996 - y)) }; };
  return { ...f, logoPadrao, botoes, ...(textoDoAviso ? { aviso: { texto: textoDoAviso, caixa: { '9:16': caixaDoAviso('9:16'), '16:9': caixaDoAviso('16:9') } } } : {}) };
}
/** Fundos que ainda não têm arte deitada de verdade (1920×1080): na TV eles não são oferecidos. Desde a F-483 (29/12/2026) todos têm; um fundo
 *  novo só com a arte em pé entra aqui até a deitada ficar pronta. */
const SO_EM_PE = new Set<string>();
export const fundoServeNoFormato = (id: string, formato: FormatoDoc) => formato !== '16:9' || !SO_EM_PE.has(id);
/** Dono (02/01/2027): os fundos de farmácia são EXCLUSIVOS. A farmácia só usa os dela (nem os de "todos os segmentos"), e nenhum outro segmento vê os dela. */
export const fundoEhDoSegmento = (f: FundoDoPalco, s: SegmentoDoStudio) => (s === 'farmacia' ? f.segmento === 'farmacia' : !!f.todosSegmentos || (f.segmento ?? 'mercado') === s);
export const fundosDoSegmento = (s: SegmentoDoStudio) => FUNDOS_DO_PALCO.filter((f) => fundoEhDoSegmento(f, s)).map((f) => fundoNoSegmento(f, s));

/** F-259: o aviso obrigatório numa linha (ou duas), no maior tamanho que cabe na caixa, em branco com sombra. */
export function avisoLegal(t: string, b: Caixa): Camada {
  const linhas = b.h > 60 ? 2 : 1;
  let tam = Math.round(b.h / (linhas * 1.25));
  while (larguraDoTexto(t.toUpperCase(), 'poppins', tam, 800) > b.w * linhas * 0.96 && tam > 10) tam -= 1;
  const c = texto('Aviso de remédio', t, b.x, b.y, b.w, { fonte: 'poppins', peso: 800, tamanho: tam, maiusculas: true, alinhamento: 'center', cor: '#ffffff', entrelinha: 1.1, sombra: { cor: 'rgba(0,30,10,.8)', desfoque: 6, dx: 0, dy: 2 } });
  return { ...c, y: b.y + (b.h - c.h) / 2 };
}
/** F-378: ids dos palcos de teste apagados → o fundo que entra no lugar (artes salvas não quebram) */
const FUNDO_NO_LUGAR_DO_APAGADO = (id: string) => (id.startsWith('saude-em-oferta') ? 'saude-em-oferta' : /-em-oferta(-|$)/.test(id) ? 'ofertas-fogo-vermelho' : null);
export const fundoDoPalcoPorId = (id: string | null | undefined) => FUNDOS_DO_PALCO.find((f) => f.id === id) ?? (id ? FUNDOS_DO_PALCO.find((f) => f.id === FUNDO_NO_LUGAR_DO_APAGADO(id)) : null) ?? null;

/**
 * F-366 (dono, 30/11): FUNDO ENVIADO PELO USER. Monta um FundoDoPalco a partir de uma imagem qualquer (a que o user subiu),
 * com layout centralizado padrão (serve para qualquer arte) e a logo do user SEMPRE visível por cima (semLogoNaArte).
 * Assim o modelo de vídeo cria o vídeo com a logo, o fundo e os produtos que o user mandar, sem precisar estar no catálogo.
 */
export function fundoDaImagem(
  arte: string,
  o: { id?: string; nome?: string; segmento?: SegmentoDoStudio; corTema?: string; selo?: SeloDoPalco; botoes?: string[]; corBotao?: string } = {},
): FundoDoPalco {
  const selo: SeloDoPalco = o.selo ?? { cor: '#ffe45c', corTexto: '#c40f24', corValor: '#c40f24', contorno: '#ffffff', borda: '#ffffff' };
  return {
    id: o.id ?? 'fundo-do-user', nome: o.nome ?? 'Fundo enviado', arte,
    // F-365 (pedido do dono): foto enviada é fundo NÍTIDO → realce (leve desfoque + escurecer ao redor) para destacar produto/logo/textos
    todosSegmentos: true, segmento: o.segmento, semLogoNaArte: true, nitido: true,
    corTema: o.corTema ?? '#101010', selo,
    logoPadrao: LOGO_ALERTA_DE_OFERTA,
    corBotao: o.corBotao ?? '#d90f1f', bordaBotao: '#ffd21f', botoes: o.botoes ?? ['OFERTAS', 'ALERTAS'],
    // layout centralizado que funciona sobre qualquer arte (logo no alto, nome, produto no centro, preço na lateral, botão embaixo)
    titulo: { '9:16': { x: 0.1, y: 0.02, w: 0.8, h: 0.2 }, '16:9': { ...DEITADO.titulo } },
    nome_: { '9:16': { x: 0.06, y: 0.26, w: 0.88, h: 0.09, alinhamento: 'center' }, '16:9': { ...DEITADO.nome } },
    produto: { '9:16': { x: 0.2, y: 0.4, w: 0.6, h: 0.32 }, '16:9': { x: 0.32, y: 0.12, w: 0.36, h: 0.72 } },
    preco: { '9:16': { cx: 0.8, cy: 0.62, d: 0.24 }, '16:9': { ...DEITADO.preco } },
    botao: { '9:16': { x: 0.27, y: 0.87, w: 0.46, h: 0.066 }, '16:9': { x: 0.37, y: 0.87, w: 0.26, h: 0.09 } },
  };
}

/** Nome do produto em branco, no maior tamanho que cabe na área (até 3 linhas), com sombra para ler sobre o fundo. */
export function nomeDoProduto(nome: string, b: Caixa & { alinhamento: 'left' | 'center' | 'right' }): Camada {
  let tam = Math.round(b.h * 0.5);
  let t = texto('Nome do produto', nome, b.x, b.y, b.w, { fonte: 'poppins', peso: 800, tamanho: tam, maiusculas: true, alinhamento: b.alinhamento, cor: '#ffffff', entrelinha: 1.05, sombra: { cor: 'rgba(60,0,8,.65)', desfoque: 14, dx: 0, dy: 5 } });
  while ((t.h > b.h || Math.max(...nome.toUpperCase().split(/ +/).map((p) => larguraDoTexto(p, 'poppins', tam, 800)), 0) > b.w) && tam > 18) {
    tam = Math.round(tam * 0.92);
    t = texto('Nome do produto', nome, b.x, b.y, b.w, { fonte: 'poppins', peso: 800, tamanho: tam, maiusculas: true, alinhamento: b.alinhamento, cor: '#ffffff', entrelinha: 1.05, sombra: { cor: 'rgba(60,0,8,.65)', desfoque: 14, dx: 0, dy: 5 } });
  }
  t.y = b.y + (b.h - t.h) / 2;
  return t;
}

/** F-245: estilo de um balão de preço: forma, cores e aro externo. */
export interface CoresDaEtiqueta { de: string; para: string; borda: string; valor: string; moeda: string; detalhe: string; formato?: 'placa' | 'oval' | 'estrela' | 'circulo' | 'etiqueta'; aroFora?: string; /** F-487: balões dos modelos de vídeo */ empilhado?: boolean; aroDentro?: string; sufixo?: string; placa?: string; /** F-353: texto de cima quando não é promoção (estrela: OFERTA!!!) */ chamada?: string }
export const ETIQUETA_VERMELHA: CoresDaEtiqueta = { de: '#ff2d40', para: '#a3001a', borda: '#ffd21f', valor: '#ffffff', moeda: '#ffd21f', detalhe: '#ffe9a8' };
export const ETIQUETA_AMARELA: CoresDaEtiqueta = { de: '#ffe45c', para: '#f2a900', borda: '#ffffff', valor: '#c40f24', moeda: '#c40f24', detalhe: '#7a0010' };
export const BALAO_OVAL_VERMELHO: CoresDaEtiqueta = { formato: 'oval', de: '#ff3a2e', para: '#c40015', borda: '#ffd21f', aroFora: '#ffffff', valor: '#ffffff', moeda: '#ffd21f', detalhe: '#ffe9a8' };
/**
 * F-245 — CATÁLOGO DE BALÕES DE PREÇO: cada encarte escolhe o seu aqui (o do palco é o `seloDoPreco`, redondo).
 * Referência nova do dono = um estilo novo nesta lista.
 */
export const ESTILOS_DE_BALAO = {
  'placa-vermelha': ETIQUETA_VERMELHA, // Mega Oferta, lado azul
  'placa-amarela': ETIQUETA_AMARELA, // Mega Oferta, lado vermelho
  'oval-vermelho': BALAO_OVAL_VERMELHO, // Semana do Frango
  // F-296: cada encarte de segmento com o SEU balão (composicoesDosSegmentos.ts)
  'painel-azul': { de: '#06248c', para: '#06248c', borda: '#06248c', valor: '#ffe000', moeda: '#ffe000', detalhe: '#ffffff' }, // F-534: Farma Ofertas
  'placa-verde': { de: '#2fd17f', para: '#0a7a3e', borda: '#ffffff', valor: '#ffffff', moeda: '#ffe45c', detalhe: '#d9ffe9' }, // farmácia
  'placa-caramelo': { de: '#f6c56a', para: '#c97a1e', borda: '#fff3d6', valor: '#5a2c06', moeda: '#7a3e0b', detalhe: '#5a2c06' }, // padaria
  'placa-dourada': { de: '#fff0b0', para: '#c9962e', borda: '#5a0820', valor: '#5a0820', moeda: '#7a0a2a', detalhe: '#3a0414' }, // adega
  'oval-laranja': { formato: 'oval', de: '#ff9233', para: '#d14a00', borda: '#111111', aroFora: '#ffffff', valor: '#ffffff', moeda: '#111111', detalhe: '#fff1e0' }, // suplementos
  'oval-verde': { formato: 'oval', de: '#55c94a', para: '#1f7a1b', borda: '#ffd21f', aroFora: '#ffffff', valor: '#ffffff', moeda: '#ffd21f', detalhe: '#eaffd9' }, // hortifrúti
  'oval-roxo': { formato: 'oval', de: '#9255f2', para: '#4a17a8', borda: '#2cc6e6', aroFora: '#ffffff', valor: '#ffffff', moeda: '#7fe6f8', detalhe: '#efe6ff' }, // pet
  'placa-rosa': { de: '#ff63a6', para: '#c0155f', borda: '#e8c068', valor: '#ffffff', moeda: '#ffe1ef', detalhe: '#fff0f6' }, // beleza
  'placa-neon': { de: '#36c8ff', para: '#1450d4', borda: '#9ae6ff', valor: '#ffffff', moeda: '#e6fbff', detalhe: '#cdf3ff' }, // eletrônicos
  'oval-preto': { formato: 'oval', de: '#2a2a2a', para: '#000000', borda: '#e3245a', aroFora: '#ffffff', valor: '#ffffff', moeda: '#ff5a82', detalhe: '#ffd1de' }, // moda
  // F-353: a estrela OFERTA!!! do vídeo de referência do dono (estrela amarela de borda vermelha, preço vermelho num oval amarelo)
  'estrela-oferta': { formato: 'estrela', de: '#fff35a', para: '#ffc800', borda: '#d3101d', aroFora: '#ffe600', valor: '#d3101d', moeda: '#d3101d', detalhe: '#d3101d', chamada: 'OFERTA!!!' },
  // F-353: variações da estrela da referência (o dono escolhe no passo a passo e troca na edição)
  'estrela-vermelha': { formato: 'estrela', de: '#fff35a', para: '#ffc800', borda: '#a8000f', aroFora: '#e3141f', valor: '#c8000f', moeda: '#c8000f', detalhe: '#ffe600', chamada: 'OFERTA!!!' },
  'estrela-black': { formato: 'estrela', de: '#ffe14d', para: '#f5b400', borda: '#111111', aroFora: '#161616', valor: '#111111', moeda: '#111111', detalhe: '#ffd400', chamada: 'SÓ HOJE!' },
  'estrela-azul': { formato: 'estrela', de: '#fff35a', para: '#ffc800', borda: '#0b3aa8', aroFora: '#1d5be0', valor: '#0b3aa8', moeda: '#0b3aa8', detalhe: '#ffffff', chamada: 'SUPER OFERTA' },
  'estrela-verde': { formato: 'estrela', de: '#fff35a', para: '#ffc800', borda: '#0b6b2b', aroFora: '#19a64a', valor: '#0b6b2b', moeda: '#0b6b2b', detalhe: '#ffffff', chamada: 'FRESQUINHO!' },
  // F-487: os balões dos modelos de vídeo novos, para usar em qualquer modelo
  'circulo-preto': { formato: 'circulo', de: '#0b0b0b', para: '#0b0b0b', borda: '#e3141f', aroDentro: '#ff2b2b', empilhado: true, valor: '#ffd21f', moeda: '#ffffff', detalhe: '#ffffff', sufixo: '#ffffff' }, // Queima de Estoque
  'etiqueta-preta': { formato: 'etiqueta', de: '#0d0d0d', para: '#000000', borda: '#0d0d0d', valor: '#ffd21f', moeda: '#ffffff', detalhe: '#ffffff', sufixo: '#ffffff', chamada: 'POR APENAS:' }, // Concreto e Fogo
  'placa-natal': { formato: 'etiqueta', de: 'rgba(0,0,0,0)', para: 'rgba(0,0,0,0)', borda: '#ffffff', valor: '#ffffff', moeda: '#ffffff', detalhe: '#ffffff', sufixo: '#ffffff', placa: '/studio/palco/placa-natal-guirlanda.webp' }, // Natal Vermelho
  'estrela-laranja': { formato: 'estrela', de: '#ffffff', para: '#ffe9c2', borda: '#c2410c', aroFora: '#ff7a00', valor: '#c2410c', moeda: '#c2410c', detalhe: '#ffffff', chamada: 'PROMOÇÃO' },
} as const satisfies Record<string, CoresDaEtiqueta>;

/**
 * Balão de preço retangular ou oval (estilos em ESTILOS_DE_BALAO): placa vermelha com borda amarela; "R$" pequeno, o valor grande e os centavos em cima,
 * à direita (como nos encartes). O "de" (preço antigo) vai pequeno, ao lado do R$, nunca por cima do valor.
 */
export function etiquetaDePreco(b: Caixa, p: Pick<ProdutoTabloide, 'preco' | 'precoDe' | 'unidade'>, cores: CoresDaEtiqueta = ETIQUETA_VERMELHA): Camada[] {
  if (p.preco == null) return [];
  const v = formatarPreco(p.preco);
  const de = p.precoDe != null && p.precoDe > p.preco ? formatarPreco(p.precoDe) : null;
  const un = p.unidade && p.unidade !== 'UN' ? p.unidade : '';
  // F-249: o balão é UM objeto (dá para mover, girar, mudar cor e texto), e o texto sai centralizado do desenho dele
  return [{
    ...selo(b.x, b.y, b.h, {
      formato: cores.formato ?? 'placa', topo: de ? `DE ${de.inteiro},${de.centavos}` : (cores.chamada ?? ''), moeda: 'R$', valor: v.inteiro, sufixo: `,${v.centavos}`, base: un,
      cor: cores.de, corFim: cores.para, borda: cores.borda, aroFora: cores.aroFora ?? null, corTexto: cores.detalhe, corTopo: cores.detalhe, corValor: cores.valor, corMoeda: cores.moeda,
      ...(cores.empilhado ? { empilhado: true } : {}), ...(cores.aroDentro ? { aroDentro: cores.aroDentro } : {}), ...(cores.sufixo ? { corSufixo: cores.sufixo } : {}), ...(cores.placa ? { placa: cores.placa } : {}),
      sombra: { cor: 'rgba(0,0,0,.35)', desfoque: 20, dx: 0, dy: 8 },
    }),
    w: b.w, h: b.h, nome: 'Preço', animacao: ani('zoom', 0.9, 0.5),
  }];
}

/** O produto em cima do palco do fundo oficial: nome em branco por cima, produto inteiro com o pé no tampo, etiqueta de preço. */
function palcoOficial(p: ProdutoNoPalco, formato: FormatoDoc, f: FundoDoPalco, o: OpcoesDoPalco): Documento {
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const px = <T extends Caixa>(b: T): T => ({ ...b, x: b.x * W, y: b.y * H, w: b.w * W, h: b.h * H });
  const c: Camada[] = [];
  // F-251: regra do dono: o fundo é a arte dele, com a logo e a iluminação dela. A logo só vira camada visível sobre o fundo sem
  // logo quando o cliente troca ou mexe nela; até lá a camada fica invisível, só para o toque abrir as opções
  // F-286: nos segmentos (padaria, adega…) a logo é EDITÁVEL: fundo sem logo + a logo em camadas (textos e o círculo da logo do cliente)
  const logoEmCamadas = !o.logoDoPalco && ehSegmentoComLogoEditavel(f.segmento);
  // F-308: trocou o FUNDO (outra imagem ou só cor): a logo gravada no fundo antigo sai junto, então a logo vira camada visível
  const fundoTrocado = !!(o.ajustes?.[formato]?.['Fundo oficial'] as { src?: string; visivel?: boolean } | undefined)?.src || o.ajustes?.[formato]?.['Fundo oficial']?.visivel === false;
  // F-360 (dono, 25/11/2026): nos fundos do dono (sem logo pintada na arte) a camada da logo NÃO pode sumir
  const logoDaArte = formato !== '16:9' && !logoEmCamadas && !o.logoDoPalco && !o.ajustes?.[formato]?.['Logo do palco'] && !fundoTrocado && f.semLogoNaArte !== true;
  c.push({ ...imagem('Fundo oficial', logoDaArte ? srcDoFundo(f, formato) : srcSemLogo(f, formato), 0, 0, W, H), bloqueada: true });
  (f.faixas?.linhas[formato] ?? []).forEach((l, i) => {
    // F-468 (dono, 26/12/2026): a fita passa da borda com folga nas DUAS pontas; curta, a ponta aparecia cortada dentro da tela
    const comp = Math.hypot(l.ate[0] - l.de[0], l.ate[1] - l.de[1]) + 2 * SOBRA_DA_FAIXA;
    const cx = (l.de[0] + l.ate[0]) / 2, cy = (l.de[1] + l.ate[1]) / 2;
    const giro = (Math.atan2(l.ate[1] - l.de[1], l.ate[0] - l.de[0]) * 180) / Math.PI;
    const rot = giro > 90 ? giro - 180 : giro < -90 ? giro + 180 : giro; // o texto nunca fica de cabeça para baixo
    c.push({ ...texto(`Faixa ${i + 1}`, o.textos?.faixa?.trim().toUpperCase() || f.faixas!.texto, cx - comp / 2, cy - l.esp / 2, comp, { fonte: 'poppins', peso: 800, tamanho: Math.round(l.esp * 0.56), cor: f.faixas!.corTexto, alinhamento: 'left' }), h: l.esp, rot, letreiro: { velocidade: 110, fundo: f.faixas!.cor, sentido: 'direita' } });
  });
  const ti = px(f.titulo[formato]);
  // F-382 (pedido do dono): nas cenas dos produtos a logo de ofertas e a do estabelecimento FLUTUAM devagar, juntas com o vídeo
  if (logoEmCamadas) c.push(...camadasDaLogoDoSegmento(f.segmento as SegmentoComLogo, ti).map((l) => ({ ...l, animacao: l.animacao ? { ...l.animacao, depois2: 'flutuar-lento' as const } : ani('surgir', 0, 0.4, 'flutuar-lento') })));
  else c.push({ ...imagem('Logo do palco', (o.logoDoPalco ?? f.logoPadrao).url, ti.x, ti.y, ti.w, ti.h, { ajuste: 'conter', opacidade: logoDaArte ? 0 : 1 }), animacao: ani('surgir', 0, 0.4, logoDaArte ? null : 'flutuar-lento') });
  // F-367: logo do estabelecimento do cliente ao lado da logo de ofertas, no canto direito (só se o user adicionou).
  const logoLoja = logoDoEstabelecimento(o, W, H);
  if (logoLoja) c.push(logoLoja);
  // produto: 'conter' (inteiro, sem cortar) e focoY 100 = o pé encosta no tampo do palco
  const pr = px(f.produto[formato]);
  const mov = o.movimento ?? {};
  c.push(...camadasDoProduto(p, pr, { ajuste: 'conter', focoX: 50, focoY: 100, sombra: null }, ani(mov.produto ?? 'subir', 0.25, 0.7, 'flutuar')));
  c.push({ ...nomeDoProduto(formato === '16:9' ? p.nome.replace(/(\d) (?=[a-zA-Z]{1,3}\b)/g, '$1\u00a0') : p.nome, px(f.nome_[formato])), ...(f.contornoDoNome ? { contorno: { cor: f.contornoDoNome, largura: 12 } } : {}), animacao: ani(mov.nome ?? (formato === '9:16' ? 'descer' : 'esquerda'), 0.55, 0.55) });
  // F-239: balão AMARELO realista na lateral, pulsando — "POR"/"DE" em cima, R$ + valor + centavos no centro, unidade embaixo
  const s = f.preco[formato];
  const d = s.d * Math.min(W, H);
  const balao = o.movimento?.balao && ESTILOS_DE_BALAO[o.movimento.balao] ? balaoEscolhido(p, s.cx * W, s.cy * H, d, o.movimento.balao) : seloDoPreco(p, s.cx * W - d / 2, s.cy * H - d / 2, d, f.selo);
  if (balao) c.push({ ...balao, animacao: ani(mov.preco ?? 'zoom', 0.9, 0.55, 'pulsar') });
  // F-249: botão de um objeto só no lugar do "YOUR LOGO": cobre desde o 1º quadro (sem entrada), pulsa e o texto é centralizado
  // F-382 (pedido do dono): a cápsula pode sair e pode ter texto próprio; com texto maior ela ALARGA sozinha (centrada no mesmo lugar)
  const im = impactoDoPalco(o);
  const bb = { ...px(f.botao[formato]) };
  let tamanhoBotao = Math.round(bb.h * 0.62);
  const textoDaCapsula = (im.textoCapsula || o.textoBotao || f.botoes[0]).toUpperCase();
  const precisa = tamanhoBotao * 0.5 * textoDaCapsula.length + bb.h * 0.9;
  if (precisa > bb.w) { const cxB = bb.x + bb.w / 2, maximo = W * (formato === '16:9' ? 0.4 : 0.92), nw = Math.min(maximo, precisa); bb.x = Math.max(W * 0.04, Math.min(W * 0.96 - nw, cxB - nw / 2)); bb.w = nw;
    // F-528: nome comprido — a cápsula cresce até o limite da tela e, daí em diante, a letra diminui para caber inteira
    if (precisa > maximo) tamanhoBotao = Math.floor((maximo - bb.h * 0.9) / (0.5 * textoDaCapsula.length)); }
  if (im.capsula) c.push({ ...texto('Botão', textoDaCapsula, bb.x, bb.y, bb.w, { fonte: 'anton', tamanho: tamanhoBotao, maiusculas: true, alinhamento: 'center', cor: '#ffffff', entrelinha: 1, fundo: { cor: f.corBotao, raio: Math.round(bb.h * 0.32), margem: (bb.h - tamanhoBotao) / 1.1, cheio: true, borda: { cor: f.bordaBotao, largura: Math.max(6, Math.round(bb.h * 0.08)) } } }), animacao: ani('pulsar', 0, 1) });
  if (f.aviso) c.push({ ...avisoLegal(f.aviso.texto, px(f.aviso.caixa[formato])), animacao: ani('surgir', 0.2, 0.5) });
  // F-296: o fundo do documento é a cor DESTE palco (antes, o vermelho do Alerta de Oferta em todos)
  return { versao: 2, formato, fundo: f.corTema, corTema: f.corTema, camadas: c, video: { duracao: o.segundos ?? SEGUNDOS_POR_PRODUTO }, vinhetaProduto: !!f.nitido };
}
/** F-242: regra do dono — cada produto fica 8 s no palco */
// F-379 (dono): a troca de produtos mais rápida (era 8 s)
export const SEGUNDOS_POR_PRODUTO = 5;
/** F-379 (dono): a listra (fita) da troca de produto passa rápido */
export const DURACAO_DA_FITA = 0.3;
export const PASTA_PALCO = 'palco-de-ofertas';
/** F-259: o mesmo palco, só para farmácia */
export const PASTA_PALCO_FARMACIA = 'palco-de-ofertas-farmacia';
/** F-277: a pasta do palco de cada segmento novo */
export const PASTAS_PALCO_DOS_SEGMENTOS: Record<string, SegmentoNovo> = Object.fromEntries(SEGMENTOS_DE_OFERTA.map((s) => [pastaDoPalcoDe(s.id), s.id]));

type Ani = NonNullable<Camada['animacao']>;
const ani = (tipo: Ani['tipo'], atraso: number, duracao = 0.6, depois: Ani['depois'] = null): Ani => ({ tipo, atraso, duracao, depois });

/**
 * F-367 (pedido do dono, 30/11/2026): a LOGO DO ESTABELECIMENTO do cliente fica AO LADO da logo de ofertas, no CANTO DIREITO
 * de cima. Entra só quando o user adiciona a própria logo (o.logoDaLoja). A logo da promoção (Logo do palco) continua no centro,
 * então o vídeo mostra as duas: a de ofertas no meio e a do estabelecimento no canto. 'conter' = respeita a proporção da logo.
 */
function logoDoEstabelecimento(o: OpcoesDoPalco, W: number, H: number, atraso = 0.45, url: string | undefined = o.logoDaLoja?.url, depois: Ani['depois'] = 'flutuar-lento'): Camada | null {
  if (!url) return null;
  // deitado (pedido do dono, 29/12/2026): a loja vai para o canto superior ESQUERDO; o direito é da logo da campanha
  const tv = W > H * 1.2;
  const lw = W * (tv ? 0.22 : 0.2), lh = H * (tv ? 0.2 : 0.1);
  const x = tv ? W * 0.025 : W * 0.975 - lw, y = H * (tv ? 0.03 : 0.02);
  return { ...imagem('Logo do estabelecimento', url, x, y, lw, lh, { ajuste: 'conter' }), animacao: ani('zoom', atraso, 0.5, depois) };
}

/**
 * F-249: cada elemento tem o nome como identidade (a seleção não se perde entre um produto e outro) e recebe o que o cliente
 * editou; o texto "DE x POR" da promoção é de cada produto, então não é trocado.
 */
function comAjustes(d: Documento, formato: FormatoDoc, o: OpcoesDoPalco, nomeDoProduto?: string): Documento {
  const a = o.ajustes?.[formato] ?? {};
  // F-290 (pedido do dono): o TAMANHO e a posição do produto são de CADA produto (um grande, outro pequeno, cada um no seu)
  const doProduto = nomeDoProduto ? a[chaveDoProdutoNoPalco(nomeDoProduto)] : undefined;
  const nomes = new Set(d.camadas.map((c) => c.nome));
  // F-288: textos que o cliente criou (na logo ou soltos) ficam guardados inteiros nos ajustes e entram por cima da arte
  const novas = Object.entries(a).filter(([n, v]) => !nomes.has(n) && v && typeof (v as Partial<Camada>).tipo === 'string').map(([n, v]) => ({ ...v, nome: n, id: n }) as Camada);
  // F-484: as duas unidades de trás acompanham a da frente (tamanho, posição e foto trocada), para o trio nunca se separar
  const f0 = d.camadas.find((c) => c.nome === 'Produto');
  const doTrio = { ...(a.Produto ?? {}), ...(doProduto ?? {}) } as Partial<Camada> & { src?: string };
  const acompanha = (c: Camada): Partial<Camada> => {
    if (!f0 || !/^Produto [23]$/.test(c.nome) || !Object.keys(doTrio).length) return {};
    const { x = f0.x, y = f0.y, w = f0.w, h = f0.h, src, ...outros } = doTrio;
    const ex = w / f0.w, ey = h / f0.h;
    const repetida = c.tipo === 'imagem' && f0.tipo === 'imagem' && c.src === f0.src;
    return { ...outros, ...(src && repetida ? { src } : {}), x: x + (c.x - f0.x) * ex, y: y + (c.y - f0.y) * ey, w: c.w * ex, h: c.h * ey } as Partial<Camada>;
  };
  return { ...d, camadas: [...d.camadas.map((c) => {
    const { topo, ...resto } = { ...acompanha(c), ...(a[c.nome] ?? {}), ...(c.nome === 'Produto' && doProduto ? doProduto : {}) } as Partial<Camada> & { topo?: string };
    const promo = c.tipo === 'selo' && c.topo.startsWith('DE ');
    // F-361: o nome segue o topo REAL do produto, a não ser que o cliente tenha posto o nome em outro lugar à mão
    const nomeSolto = c.nome === 'Nome do produto' && c.tipo === 'texto' && !('y' in resto) && !('x' in resto);
    return { ...c, ...resto, ...(topo != null && !promo ? { topo } : {}), ...(nomeSolto ? { acimaDoProduto: true } : {}), id: c.nome } as Camada;
  }), ...novas] };
}

/** A arte de UM produto no palco (16:9 ou 9:16), com as animações da coreografia do palco. */
/**
 * P-34: o IMPACTO na arte do produto — chamas, estrelas, câmera na mão e explosão no preço; o produto entra com MOLA
 * (alternando os lados) e o preço ESTOURA. Só onde o cliente não escolheu outro movimento.
 */
function comImpacto(d: Documento, o: OpcoesDoPalco): Documento {
  const i = impactoDoPalco(o);
  if (!i.ligado) return d;
  const mov = o.movimento ?? {};
  const lado = (o.indice ?? 0) % 2 ? 'mola-direita' : 'mola-esquerda';
  return {
    // F-319: com os efeitos REAIS, as chamas e a explosão desenhadas saem e entram as filmagens (comEfeitosReais)
    ...d, efeitos: { chamas: i.chamas && !i.reais, estrelas: i.estrelas, camera: i.camera, explosao: i.explosao && !i.reais },
    camadas: d.camadas.map((c) => {
      if (/^Produto( [23])?$/.test(c.nome) && !mov.produto) return { ...c, animacao: ani(lado, 0.15 + (c.nome === 'Produto' ? 0 : Number(c.nome.slice(-1)) * 0.08), 0.7, 'flutuar') };
      if (c.nome === 'Preço' && !mov.preco) return { ...c, animacao: ani('estourar', 0.9, 0.5, 'pulsar') };
      return c;
    }),
  };
}

/** F-319: os nomes dos efeitos reais que o palco põe sozinho (o cliente move, troca, muda a hora ou apaga cada um) */
export const EFEITOS_DO_PALCO = { brasas: 'Brasas (efeito)', parede: 'Fogo no chão (efeito)', preco: 'Explosão do preço (efeito)', logo: 'Explosão da logo (efeito)', fumaca: 'Fumaça da batida (efeito)', fogoLogo: 'Fogo na logo (efeito)', chamasLogo: 'Chamas na frente da logo (efeito)', cacos: 'Cacos da batida (efeito)', cacosVoando: 'Cacos voando (efeito)' } as const;
/**
 * F-320: o tempo da ABERTURA igual ao do concorrente (medido no áudio dele): a sirene toca de 0 a 3,5 s, a subida cresce e a
 * logo despenca do céu e BATE em 1,6 s (estrondo + explosão + cacos), a frase estoura logo depois.
 */
// F-364 + F-320 (pedido do dono): o vídeo JÁ COMEÇA com a logo (surge GIGANTE quase de cara) e, como martelo, encolhe RETO e
// BATE em ~0,68 s. F-374 (regressão corrigida): a queda de 1,52 s deixava a logo descendo devagar — voltou ao tempo aprovado.
export const QUEDA_DA_LOGO = { atraso: 0.08, duracao: 0.6 } as const;
export const BATIDA_DA_LOGO = QUEDA_DA_LOGO.atraso + QUEDA_DA_LOGO.duracao;
// F-364 (pedido do dono): quando a logo quebra o vidro e aparece o NOME do estabelecimento, o nome fica 3 s PARADO antes da próxima cena.
const ATRASO_DA_FRASE = 0.5;   // depois da batida, a frase do nome começa a estourar
const ENTRADA_DA_FRASE = 0.5;  // o estouro da frase dura isto
const NOME_VISIVEL = 3;        // o nome fica 3 s no ar antes de trocar de cena
const VINHETA_DE_ABERTURA = BATIDA_DA_LOGO + ATRASO_DA_FRASE + ENTRADA_DA_FRASE + NOME_VISIVEL + 0.3;
const EF = EFEITOS_DO_PALCO;

/**
 * F-319 (pedido do dono: efeitos de impacto REALISTAS, iguais aos do concorrente e melhores) — as filmagens reais na arte do
 * produto: brasas subindo na frente do fundo, fogo no chão e a explosão de verdade atrás do preço quando ele estoura.
 * Entram depois dos ajustes do cliente (a explosão acompanha o preço onde ele estiver) e cada uma aceita os ajustes dela.
 */
function comEfeitosReais(d: Documento, formato: FormatoDoc, o: OpcoesDoPalco): Documento {
  const i = impactoDoPalco(o);
  if (!i.ligado || !i.reais) return d;
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const em = formato === '9:16';
  const a = o.ajustes?.[formato] ?? {};
  const comAjuste = (c: Camada): Camada => ({ ...c, ...((a[c.nome] ?? {}) as Partial<Camada>), id: c.nome } as Camada);
  const camadas = d.camadas.filter((c) => !Object.values(EF).includes(c.nome as never));
  const iFundo = camadas.findIndex((c) => c.nome === 'Fundo oficial' || c.nome === 'Fundo');
  // as brasas sobem NA FRENTE DO FUNDO; o fogo do chão fica na frente de tudo, só na beirada de baixo (as chamas lambem a faixa)
  if (i.chamas) {
    camadas.splice(iFundo + 1, 0, comAjuste(efeitoReal(EF.brasas, 'brasas', 0, 0, W, H, { repetir: true, opacidade: 1, mistura: 'lighter' })));
    const hf = em ? H * 0.11 : H * 0.17;
    camadas.push(comAjuste(efeitoReal(EF.parede, 'parede-de-fogo', 0, H - hf, W, hf * 1.15, { repetir: true, opacidade: 0.9, ancora: 'baixo' })));
  }
  const preco = camadas.find((c) => c.nome === 'Preço' && c.visivel);
  if (i.explosao && preco) {
    const lado = Math.max(preco.w, preco.h) * 3.4, alto = lado * 9 / 16;
    const cx = preco.x + preco.w / 2, cy = preco.y + preco.h / 2;
    const ex = comAjuste(efeitoReal(EF.preco, 'bola-de-fogo', cx - lado / 2, cy - alto * 0.5, lado, alto, { inicio: Math.max(0, (preco.animacao?.atraso ?? 0.9) - 0.1), velocidade: 1.5 }));
    camadas.splice(camadas.indexOf(preco), 0, ex);
  }
  return { ...d, camadas };
}

/** F-485 (dono, 29/12): o palco vermelho desenhado no código saiu do sistema. Arte ou vídeo salvo sem fundo usa um fundo real. */
const comFundoReal = (o: OpcoesDoPalco): OpcoesDoPalco & { fundo: FundoDoPalco } => ({ ...o, logoDaLoja: o.logoDaLoja ?? (o.logoUrl ? { url: o.logoUrl } : null), logoDoPalco: o.logoDoPalco ?? (!o.fundo && o.logoTitulo ? { id: 'logo-3d', nome: 'Logo 3D', ...o.logoTitulo } : null), fundo: o.fundo ?? fundoDoPalcoPorId('ofertas-fogo-vermelho') ?? FUNDOS_DO_PALCO[0] });

export function palcoDoProduto(p: ProdutoNoPalco, formato: FormatoDoc, opcoes: OpcoesDoPalco = {}): Documento {
  const o = comFundoReal(opcoes);
  return comEfeitosReais(comAjustes(comImpacto(palcoOficial(p, formato, o.fundo, o), o), formato, o, p.nome), formato, o);
}

/** P-34: a chave do que o cliente editou num elemento DA ABERTURA ou DO FECHAMENTO (só naquela cena) */
export const chaveDaCena = (nome: string, cena: 'abertura' | 'fechamento') => `${nome}|${cena}`;

/** F-374: cor (0–1 de luz) de um hex #rrggbb */
const luzDaCor = (c: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(c.trim()); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/** F-374: o contorno/lateral das letras na cor do SEGMENTO. Vermelho = as letras originais da folha (sem repintar, qualidade
 *  máxima); cor clara (amarelo, dourado) vira o botão escuro do palco ou preto, para a letra amarela nunca sumir no contorno. */
export function coresDaFraseDoSegmento(corTema: string, corBotao?: string | null): { cor: null; contorno: string | null; cor2: string } {
  const m = /^#?([0-9a-f]{6})$/i.exec(corTema.trim());
  const n = m ? parseInt(m[1], 16) : 0xc40f24, r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const vermelho = r > 140 && g < 70 && b < 80;
  const escuro = (c?: string | null) => !!c && luzDaCor(c) < 0.42;
  const contorno = vermelho ? null : escuro(corTema) ? corTema : escuro(corBotao) ? corBotao! : '#111111';
  return { cor: null, contorno, cor2: '#ffffff' };
}

/** F-374 (pedido do dono): a frase do início/fim com as letras do modelo escolhido, nas cores do segmento. O nome do
 *  estabelecimento é a linha PRINCIPAL (maior); a chamada ("OFERTAS IMPERDÍVEIS") fica menor, em branco.
 *  F-436 (pedido do dono): o cliente ajusta tamanho, quebra de linha (por palavra), lugar e alinhamento; e as quebras e os
 *  espaços que ele digita aparecem do mesmo jeito na prévia e no vídeo gravado (os dois usam esta função). */
export function fraseDeLetras(nome: string, frase: string, b: Caixa, tela: { w: number; h: number }, corTema: string, i: Pick<ImpactoResolvido, 'modeloDeTexto' | 'corTexto1' | 'bordaTexto1' | 'corTexto2' | 'bordaTexto2' | 'fonteDoTexto'>, aj: AjusteDaFrase = {}, loja = '', corBotao?: string | null): Camada {
  const digitadas = frase.toUpperCase().split('\n').map((l) => l.trimEnd());
  const recuada = temRecuo(digitadas), comVazia = digitadas.some((l) => !l.trim());
  let linhas = recuada || comVazia ? digitadas : digitadas.map((l) => l.trim());
  const nomeU = loja.trim().toUpperCase();
  const iNome = nomeU && linhas.length > 1 ? linhas.findIndex((l) => l.trim() === nomeU) : -1;
  const redondas = i.modeloDeTexto === 'letras-arredondadas';
  const metal = temCorPropria(i.modeloDeTexto); // F-440: ouro + vermelho e prata mantêm as cores do próprio modelo
  // F-477: nos estilos aprovados a letra É o estilo; fonte guardada de um estilo anterior não entra neles
  const fonte = ehTextoAprovado(i.modeloDeTexto ?? '') ? null : i.fonteDoTexto;
  const estilo3d = metal ? i.modeloDeTexto! : redondas ? 'letras-arredondadas' : 'oferta-amarela';
  const seg = redondas || metal ? { cor: null, contorno: null, cor2: null } : coresDaFraseDoSegmento(corTema, corBotao);
  // F-382 (pedido do dono): texto 1 (nome da loja) só UM POUCO maior que o texto 2, letras esticadas e coladas; cores do cliente
  const opcoesLetras: OpcoesDeLetras = {
    cor: i.corTexto1 ?? seg.cor, contorno: i.bordaTexto1 ?? seg.contorno,
    cor2: i.corTexto2 ?? seg.cor2, contorno2: i.bordaTexto2 ?? (metal ? i.bordaTexto1 : null) ?? null,
    destaque: iNome >= 0 ? iNome : 'auto', menor: fonte === 'letras-quadradas' ? 1 : 0.8, compacto: true, // F-446: a frase quadrada tem as 2 linhas do mesmo tamanho, como na referência
    ...((redondas || metal) && fonte ? { fonte } : {}), ...(aj.alinhamento ? { alinhamento: aj.alinhamento } : {}),
  };
  const m = medidaDe(estilo3d, opcoesLetras);
  const fixar = (novas: string[], origem: number[]) => {
    const papeis = papeisDasLinhas(linhas, opcoesLetras.destaque);
    opcoesLetras.destaque = novas.map((_, k) => k).filter((k) => papeis[origem[k]] === 'p');
    opcoesLetras.comoDigitado = true; linhas = novas;
  };
  if (aj.quebra != null && aj.quebra < 1) { const q = quebrarPorLargura(linhas, m, aj.quebra); fixar(q.linhas, q.origem); }
  else if (aj.quebra != null || recuada || comVazia) fixar(linhas, linhas.map((_, k) => k));
  const op = { estilo3d, opcoesLetras, maiusculas: true, alinhamento: 'center' as const, cor: '#ffffff' };
  const montar = (w: number) => texto(nome, linhas.join('\n'), 0, 0, Math.round(w), op);
  // cabe na caixa: se ficou alta demais, estreita (o bloco mantém a proporção) e centraliza
  let t = montar(b.w);
  if (t.h > b.h) t = montar(b.w * b.h / t.h);
  if (aj.tamanho != null && aj.tamanho !== 1) {
    const k = Math.max(TAMANHO_DA_FRASE.min, Math.min(TAMANHO_DA_FRASE.max, aj.tamanho));
    t = montar(Math.min(t.w * k, tela.w * 0.98, t.w * tela.h * 0.9 / t.h));
  }
  const cx = aj.x != null ? centroNaTela(aj.x, t.w, tela.w) * tela.w : b.x + b.w / 2, cy = aj.y != null ? centroNaTela(aj.y, t.h, tela.h) * tela.h : b.y + b.h / 2;
  return { ...t, x: cx - t.w / 2, y: cy - t.h / 2 } as Camada;
}

/**
 * P-34: ABERTURA e FECHAMENTO do vídeo (como no concorrente de vídeo com IA): o mesmo palco, sem produto, com a logo chegando
 * gigante e a frase estourando no meio ("{LOJA} OFERTAS IMPERDÍVEIS" / "APROVEITE!"). Tudo editável no painel de impacto.
 */
export function vinhetaDoPalco(tipo: 'abertura' | 'fechamento', base: ProdutoNoPalco, formato: FormatoDoc, opcoes: OpcoesDoPalco, segundos: number): Documento {
  const o = comFundoReal(opcoes);
  const i = impactoDoPalco(o);
  const d = palcoDoProduto(base, formato, { ...o, segundos });
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const cor = d.corTema ?? '#c40f24';
  const f = o.fundo;
  // a área do produto + nome
  // deitado: nome à esquerda e preço à direita — a logo grande e a frase ficam no meio da tela, não em cima do nome
  const area: Caixa = formato === '16:9' ? { x: W * 0.2, y: H * 0.13, w: W * 0.6, h: H * 0.68 }
    : (() => { const a = f.produto[formato], n = f.nome_[formato]; const x = Math.min(a.x, n.x), y = Math.min(a.y, n.y); return { x: x * W, y: y * H, w: (Math.max(a.x + a.w, n.x + n.w) - x) * W, h: (Math.max(a.y + a.h, n.y + n.h) - y) * H }; })();
  // F-317: com a logo de CAMPANHA, ela fica com a parte de cima da área (cai do céu e bate ali) e a frase vai para baixo
  // F-349/F-368 (pedido do dono): no FECHAMENTO o cliente escolhe qual logo termina GRANDE no centro — a de OFERTAS (padrão) ou a
  // da LOJA — e a OUTRA fica no canto superior direito, no mesmo lugar em que a logo do estabelecimento fica durante o vídeo.
  const fechar = tipo === 'fechamento';
  const urlOfertas = (o.logoDoPalco ?? f?.logoPadrao)?.url ?? null;
  const urlLoja = o.logoDaLoja?.url ?? null;
  const logoDaLoja = fechar && urlLoja && i.fim === 'loja' ? urlLoja : null; // loja GRANDE no centro (quando o cliente inverte)
  const logoDoCanto = fechar && urlLoja && urlOfertas ? (i.fim === 'loja' ? urlOfertas : urlLoja) : null; // a outra logo fica no canto
  // F-353 (padrão do dono): o vídeo COMEÇA com a logo da PROMOÇÃO (ou a da loja, se o cliente quiser) caindo e batendo no fundo —
  // a mesma batida e o mesmo som para toda logo; a logo 3D da campanha só quando o cliente escolhe começar com ela
  // F-382 (pedido do dono): não há mais 'logo 3D da campanha' neste vídeo — começa com a logo da promoção ou a da loja
  const imagemDaLogo = tipo === 'abertura' && i.inicio === 'loja' && o.logoDaLoja?.url ? o.logoDaLoja.url : (o.logoDoPalco ?? f?.logoPadrao)?.url ?? null;
  const logoDoInicio = logoDaLoja ? null : imagemDaLogo;
  const srcDaLogo = logoDoInicio;
  const largo = Math.min(W * 0.98, area.w * 1.22);
  const caixaLogo: Caixa = { x: area.x + (area.w - largo) / 2, y: area.y - area.h * 0.06, w: largo, h: area.h * 0.7 };
  // F-365 (pedido do dono): o NOME DO ESTABELECIMENTO (frase) maior, centralizado e organizado — mais visível e chamativo.
  // A imagem 3D usa ajuste 'conter' (mantém a proporção), então uma caixa mais LARGA e mais ALTA = texto maior. Caixa quase da
  // largura da tela (W*0,92), centralizada, começando mais acima e travada no rodapé para nunca cortar nem vazar.
  const fraseLarga = W * 0.96;
  const fraseTopo = area.y + area.h * 0.6;
  const fraseAlta = Math.max(area.h * 0.34, Math.min(area.h * 0.52, H - fraseTopo - H * 0.045));
  const caixaFrase: Caixa = srcDaLogo || logoDaLoja ? { x: (W - fraseLarga) / 2, y: fraseTopo, w: fraseLarga, h: fraseAlta } : area;
  const nomeDaFrase = tipo === 'abertura' ? 'Frase da abertura' : 'Frase do fechamento';
  const textoDaFrase = tipo === 'abertura' ? i.textoAbertura : i.textoFechamento;
  const frase = fraseDeLetras(nomeDaFrase, textoDaFrase, caixaFrase, { w: W, h: H }, cor, f?.corDaFrase ? { ...i, corTexto1: i.corTexto1 ?? f.corDaFrase, bordaTexto1: i.bordaTexto1 ?? '#ffffff', corTexto2: i.corTexto2 ?? f.corDaFrase, bordaTexto2: i.bordaTexto2 ?? '#ffffff' } : i, tipo === 'abertura' ? i.ajusteAbertura : i.ajusteFechamento, o.loja ?? '', f?.corBotao);
  const fora = new Set<string>(['Produto', 'Produto 2', 'Produto 3', 'Nome do produto', 'Preço', EF.preco, 'Logo do estabelecimento', ...(logoDoInicio || fechar ? ['Logo do palco'] : [])]);
  const camadas: Camada[] = d.camadas.filter((c) => !fora.has(c.nome)).map((c) => {
    // a logo gravada no fundo vira camada (para chegar gigante): o fundo passa a ser o sem logo
    if (f && c.nome === 'Fundo oficial' && c.tipo === 'imagem' && c.src === srcDoFundo(f, formato)) return { ...c, src: srcSemLogo(f, formato) };
    if (c.nome === 'Logo do palco') return { ...c, opacidade: 1, animacao: ani('chegar-gigante', 0.05, 0.8, 'respirar') };
    return c;
  });
  if (srcDaLogo) {
    const logo = imagem('Logo do início', srcDaLogo, caixaLogo.x, caixaLogo.y, caixaLogo.w, caixaLogo.h, { ajuste: 'conter' });
    // F-319: EFEITOS REAIS na batida da logo — a explosão de fogo e a poeira atrás dela, o fogo de verdade subindo por trás e
    // chamas na frente da parte de baixo (filmagens; o cliente move, troca, muda a hora ou apaga cada um nesta cena)
    const bate = tipo === 'abertura' && i.queda;
    const ti = tipo === 'abertura' ? BATIDA_DA_LOGO : 0.35;
    // o tamanho que a logo APARECE (ela entra inteira na caixa, na proporção ~1,4 : 1): os efeitos seguem a logo, não a caixa
    const vw = Math.min(caixaLogo.w, caixaLogo.h * 1.4), vh = vw / 1.4;
    const L = { x: caixaLogo.x + (caixaLogo.w - vw) / 2, y: caixaLogo.y + (caixaLogo.h - vh) / 2, w: vw, h: vh }, cx = L.x + L.w / 2;
    // PEDIDO DO DONO: a logo BATE COMO UM MARTELO e QUEBRA O VIDRO. Tudo da quebra vem ATRÁS da logo (nunca em cima das letras)
    // e é VIDRO DE VERDADE estilhaçando (não a bola de fogo). O fogo na logo continua opcional (desligado por padrão).
    if (i.reais && bate) {
      // F-374 (regressão corrigida): os CACOS reais ficam ATRÁS da logo, como estava aprovado. Na frente, a filmagem (misturada
      // em modo 'tela') cobria a logo com o clarão branco do estilhaço no instante da batida.
      const gw = Math.max(W, L.w * 2.2), gh = gw * 9 / 16;
      camadas.push({ ...efeitoReal(EF.cacos, 'vidro-estilhacos', cx - gw / 2, (L.y + L.h / 2) - gh / 2, gw, gh, { inicio: ti - 0.02, opacidade: 1, velocidade: 2, animacao: ani('espalhar', ti, 0.85) }), id: EF.cacos });
      // (2) os CACOS VOAM para fora passando de TODAS as bordas (cima, baixo, lados) e SOMEM — filmagem acelerada + 'espalhar' forte
      const cw = gw * 1.6, ch = cw * 9 / 16;
      camadas.push({ ...efeitoReal(EF.cacosVoando, 'estilhacos', cx - cw / 2, (L.y + L.h / 2) - ch / 2, cw, ch, { inicio: ti - 0.02, opacidade: 1, velocidade: 2.2, animacao: ani('espalhar', ti, 1.05) }), id: EF.cacosVoando });
      // F-320/F-364: o pó do vidro sobe POR TRÁS da logo, discreto, e some (na frente desbotava as letras)
      const lw = Math.max(L.w, L.h * 16 / 9) * 1.6, lh = lw * 9 / 16;
      camadas.push({ ...efeitoReal(EF.fumaca, 'fumaca-subindo', cx - lw / 2, L.y + L.h * 1.05 - lh * 0.8, lw, lh, { inicio: ti, opacidade: 0.5, velocidade: 1.4 }), id: EF.fumaca });
    }
    if (i.reais && i.fogoNaLogo) {
      // F-382 (pedido do dono): na BATIDA sai uma EXPLOSÃO DE FOGO de verdade por TRÁS e AO REDOR da logo, só no início — depois a
      // logo fica normal. Filmagens grandes e centradas na logo (sem fogo repetindo, sem listra e sem base cortada).
      const ew = Math.max(W * 1.1, L.w * 2.4), eh = ew * 9 / 16;
      camadas.push({ ...efeitoReal(EF.fogoLogo, 'explosao-fogo', cx - ew / 2, (L.y + L.h * 0.55) - eh / 2, ew, eh, { inicio: ti - 0.03, velocidade: 1.35, animacao: ani('espalhar', ti, 1.1) }), id: EF.fogoLogo });
      const bw = Math.max(W * 0.9, L.w * 1.9), bh = bw * 9 / 16;
      camadas.push({ ...efeitoReal(EF.chamasLogo, 'bola-de-fogo', cx - bw / 2, (L.y + L.h / 2) - bh / 2, bw, bh, { inicio: ti, velocidade: 1.2, opacidade: 0.95 }), id: EF.chamasLogo });
    }
    // a LOGO entra POR CIMA do pó/fogo de trás: surge GIGANTE cobrindo a tela e encolhe RETO até o centro (martelo, de cima pra baixo)
    camadas.push({ ...logo, id: logo.nome, animacao: tipo === 'abertura' ? ani('martelo', QUEDA_DA_LOGO.atraso, QUEDA_DA_LOGO.duracao, 'respirar') : ani('zoom', 0.1, 0.5, 'respirar') });
  }
  if (logoDaLoja) {
    const l = imagem('Logo da loja', logoDaLoja, caixaLogo.x + caixaLogo.w * 0.12, caixaLogo.y, caixaLogo.w * 0.76, caixaLogo.h * 0.92, { ajuste: 'conter' });
    camadas.push({ ...l, id: l.nome, animacao: ani('zoom', 0.1, 0.55, 'respirar') });
  }
  // F-367: na ABERTURA, a logo do estabelecimento aparece no canto direito ao lado da logo de ofertas — menos quando o próprio
  // início já é a logo da loja caindo (aí ela já é a estrela) e no fechamento (lá ela é a logo grande).
  if (tipo === 'abertura' && i.inicio !== 'loja') {
    const le = logoDoEstabelecimento(o, W, H, BATIDA_DA_LOGO + 0.2, undefined, null);
    if (le) camadas.push({ ...le, id: le.nome });
  } else if (logoDoCanto) {
    // F-368: no fechamento, a OUTRA logo (a que não terminou grande) fica fixa no canto superior direito, no mesmo lugar
    const le = logoDoEstabelecimento(o, W, H, 0.3, logoDoCanto, null);
    // na TV o canto esquerdo é da loja e o direito é da campanha (dono, 29/12/2026)
    if (le) camadas.push({ ...le, id: le.nome, ...(i.fim === 'loja' && W > H * 1.2 ? { x: Math.round(W * 0.975 - le.w) } : {}) });
  }
  // F-380 (pedido do dono): a frase só entra quando o cliente escolhe um MODELO DE TEXTO; sem modelo, o vídeo não tem frase
  if (i.modeloDeTexto) camadas.push({ ...frase, id: frase.nome, animacao: ani('estourar', tipo === 'abertura' ? (srcDaLogo ? BATIDA_DA_LOGO + ATRASO_DA_FRASE : 0.55) : (srcDaLogo || logoDaLoja ? 0.7 : 0.35), ENTRADA_DA_FRASE, 'pulsar') });
  // P-34 (pedido do dono): tudo da abertura/fechamento se edita — o que o cliente mudou NESTA cena vale só nela
  const a = o.ajustes?.[formato] ?? {};
  const editadas = camadas.map((c) => { const p = a[chaveDaCena(c.nome, tipo)]; return p ? ({ ...c, ...p, id: c.nome } as Camada) : c; });
  return { ...d, camadas: editadas, efeitos: { ...(d.efeitos ?? {}), quebra: i.queda, quebraReal: i.queda && i.reais, fogo: i.fogoNaLogo && !i.reais }, video: { duracao: segundos } };
}

/** O CARROSSEL: um clipe por produto (nome e preço de cada vez), deslizando de um para o outro. */
export function projetoDoCarrossel(produtos: Array<ProdutoNoPalco>, formato: FormatoDoc, opcoes: OpcoesDoPalco = {}): ProjetoDeVideo {
  const o = comFundoReal(opcoes);
  const seg = o.segundos ?? SEGUNDOS_POR_PRODUTO;
  const montado = comLocucao(produtos, formato, o, seg);
  const i = impactoDoPalco(o);
  const projeto: ProjetoDeVideo = {
    ...projetoVazio(formato),
    // F-296: o fundo do vídeo (o que aparece por trás das trocas) é a cor DESTE palco, girada pelo tom escolhido — nunca o do mercado
    fundo: produtos[0] ? escurecer(corDoDocumento(palcoDoProduto(produtos[0], formato, o)), 0.45) : '#000000',
    ...montado,
  };
  // P-34: a TRILHA (repete o vídeo inteiro, abaixa sozinha sob a voz) e os EFEITOS SONOROS marcados no tempo
  if (i.trilha) projeto.audios = [...projeto.audios, { id: `trilha-${i.trilha.id}`, nome: `Trilha · ${i.trilha.nome}`, src: i.trilha.src, duracaoArquivo: i.trilha.dur, em: 0, inicio: 0, fim: i.trilha.ate, volume: i.volumeTrilha, somEntra: 0.2, somSai: 1.2, repetir: true, abaixarComVoz: true }];
  if (i.sons) projeto.sons = sonsDoVideo(projeto, i);
  return projeto;
}

/** P-34: sirene na abertura, whoosh em cada troca, impacto quando o preço/frase estoura, brilho no preço e caixa no fim */
function sonsDoVideo(p: ProjetoDeVideo, i: ImpactoResolvido): SomNoVideo[] {
  const ini = inicios(p.clipes);
  const sons: SomNoVideo[] = [];
  p.clipes.forEach((c, k) => {
    const t0 = ini[k];
    if (k === 0 && i.sirene) sons.push({ som: 'sirene', em: t0 + 0.05 });
    if (k > 0 && c.transicao) sons.push({ som: 'whoosh', em: Math.max(0, t0 - 0.12) });
    // F-353 (padrão do dono): o som de DINHEIRO a cada produto que entra (opcional: impacto.dinheiro)
    if (i.dinheiro && c.nome !== 'Abertura' && c.nome !== 'Fechamento') sons.push({ som: 'caixa', em: t0 + 0.25, volume: SONS.caixa.volume * 0.85 });
    const camadas = c.documento?.camadas ?? [];
    // F-317/F-320: a logo de campanha cai com a SUBIDA crescendo (termina seca na batida) e bate com o ESTRONDO
    const cai = camadas.find((x) => (x.animacao?.tipo === 'cair-do-ceu' || x.animacao?.tipo === 'martelo') && x.visivel);
    if (cai?.animacao) {
      const bate = t0 + cai.animacao.atraso + cai.animacao.duracao;
      sons.push({ som: 'subida', em: Math.max(t0, bate - DURACAO_DA_SUBIDA) });
      sons.push({ som: 'impacto', em: Math.max(0, bate - 0.03), volume: SONS.impacto.volume * 1.15 });
    }
    const estoura = camadas.find((x) => (x.nome === 'Preço' || x.nome.startsWith('Frase d')) && x.animacao?.tipo === 'estourar' && x.visivel);
    if (estoura?.animacao) {
      const pico = t0 + estoura.animacao.atraso + estoura.animacao.duracao * 0.55;
      const fim = c.nome === 'Fechamento';
      // F-320: texto importante e preço = a batida na PAREDE DE CONCRETO (como no concorrente); a logo tem o som dela
      sons.push({ som: fim ? 'caixa' : 'concreto', em: Math.max(0, pico - 0.06) });
      if (estoura.nome === 'Preço') sons.push({ som: 'brilho', em: t0 + estoura.animacao.atraso + estoura.animacao.duracao + 0.15, volume: SONS.brilho.volume * 0.8 });
    }
  });
  return sons.sort((a, b) => a.em - b.em);
}

/**
 * F-300: os clipes do carrossel e, com LOCUÇÃO, as falas na linha do tempo: o 1º produto começa com a abertura, cada
 * produto fica no ar o tempo da fala dele (nunca menos que `seg`) e o último termina com o fechamento.
 */
function comLocucao(produtos: Array<ProdutoNoPalco>, formato: FormatoDoc, o: OpcoesDoPalco, seg: number): Pick<ProjetoDeVideo, 'clipes' | 'audios'> {
  const l = o.locucao;
  const PAUSA = 0.35, FOLGA = 1.2;
  // P-34: com as vinhetas, a fala de abertura vai na ABERTURA e a de fechamento no FECHAMENTO (como no concorrente)
  const vinhetas = impactoDoPalco(o).vinhetas && produtos.length > 0;
  const falas = produtos.map((p) => l?.ofertas[chaveDaFala(p.nome)] ?? null);
  const duracoes = produtos.map((_, i) => {
    if (!l) return seg;
    const antes = !vinhetas && i === 0 && l.abertura ? l.abertura.dur + PAUSA : 0;
    const depois = !vinhetas && i === produtos.length - 1 && l.fechamento ? PAUSA + l.fechamento.dur : 0;
    return Math.max(seg, antes + (falas[i]?.dur ?? 0) + depois + FOLGA);
  });
  const clipes = produtos.map((p, i) => novoClipe('arte', '', p.nome, {
    documento: palcoDoProduto(p, formato, { ...o, segundos: duracoes[i], indice: i }), duracao: duracoes[i], zoomDe: 1, zoomPara: 1,
    transicao: { tipo: transicaoDoProduto(o.movimento, p.nome), duracao: DURACAO_DA_FITA },
  }));
  const VINHETA = 2.8;
  // F-364 (pedido do dono): a abertura SEMPRE dura o bastante para o nome ficar 3 s parado (qualquer logo, não só campanha)
  const durAbertura = Math.max(VINHETA_DE_ABERTURA, l?.abertura ? 0.5 + l.abertura.dur + 0.5 : 0);
  const durFechamento = Math.max(VINHETA + 0.6, l?.fechamento ? 0.4 + l.fechamento.dur + 0.9 : 0);
  if (vinhetas) {
    const troca = { tipo: transicaoDoProduto(o.movimento, ''), duracao: DURACAO_DA_FITA };
    clipes.unshift(novoClipe('arte', '', 'Abertura', { documento: vinhetaDoPalco('abertura', produtos[0], formato, o, durAbertura), duracao: durAbertura, zoomDe: 1, zoomPara: 1, transicao: troca }));
    clipes.push(novoClipe('arte', '', 'Fechamento', { documento: vinhetaDoPalco('fechamento', produtos[0], formato, o, durFechamento), duracao: durFechamento, zoomDe: 1, zoomPara: 1, transicao: { tipo: 'dissolver', duracao: 0.5 } }));
  }
  if (!l) return { clipes, audios: [] };
  const ini = inicios(clipes);
  const desloca = vinhetas ? 1 : 0;
  const audios: FaixaDeAudio[] = [];
  if (vinhetas && l.abertura) audios.push(faixaDaFala('Locução · abertura', l.abertura, ini[0] + 0.5));
  produtos.forEach((p, i) => {
    let t = ini[i + desloca] + 0.3;
    if (!vinhetas && i === 0 && l.abertura) { audios.push(faixaDaFala('Locução · abertura', l.abertura, t)); t += l.abertura.dur + PAUSA; }
    if (falas[i]) { audios.push(faixaDaFala(`Locução · ${p.nome}`, falas[i]!, t)); t += falas[i]!.dur; }
    if (!vinhetas && i === produtos.length - 1 && l.fechamento) audios.push(faixaDaFala('Locução · fechamento', l.fechamento, t + PAUSA));
  });
  if (vinhetas && l.fechamento) audios.push(faixaDaFala('Locução · fechamento', l.fechamento, ini[clipes.length - 1] + 0.4));
  return { clipes, audios };
}
