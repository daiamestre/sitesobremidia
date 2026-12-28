// SOBRE MÍDIA STUDIO — P-34 (pedido do dono, 16/11/2026): o PACOTE DE IMPACTO do vídeo de ofertas, no padrão do concorrente que
// gera vídeos com IA: trilha sonora que abaixa sozinha quando o locutor fala, efeitos sonoros (sirene na abertura, whoosh
// em cada troca, impacto quando o preço estoura), efeitos visuais (chamas, estrelas, câmera na mão, explosão no preço),
// abertura e fechamento com a logo. Trilhas GRATUITAS do Pixabay; os efeitos sonoros já existentes ficam (sem gasto novo).
import type { SegmentoDoStudio } from './palco';
import { textoAtual } from './letrasDeImagem';
import { campanhaPorId, type CampanhaDeImpacto } from './logo3d';

/**
 * As trilhas são GRATUITAS, do Pixabay (Licença de Conteúdo do Pixabay: uso comercial em vídeo, sem pagar e sem crédito; não
 * pode revender a música sozinha). Regra do dono (16/11/2026): nada de trilha paga ou da ElevenLabs. Recodificadas a 128 kbps,
 * com o volume igualado (loudnorm −14 LUFS) e até 2 min. `ate` = onde volta ao começo, antes do fim que some (medido no arquivo).
 * Origem de cada uma: docs/licencas/TRILHAS_PIXABAY.md.
 */
export interface Trilha { id: string; nome: string; estilo: string; src: string; dur: number; ate: number; segmentos: Array<SegmentoDoStudio | '*'> }
const t = (id: string, nome: string, estilo: string, dur: number, ate: number, segmentos: Array<SegmentoDoStudio | '*'>): Trilha => ({ id, nome, estilo, src: `/studio/trilhas/${id}.mp3`, dur, ate, segmentos });
/** a ordem decide a trilha padrão de cada segmento (a 1ª que cita o segmento) */
export const TRILHAS: Trilha[] = [
  t('varejo-dinamico', 'Varejo Dinâmico', 'Varejo animado', 117.2, 115, ['mercado', '*']),
  t('ukulele-feliz', 'Ukulele Feliz', 'Leve e alegre', 64.9, 62, ['farmacia', 'beleza', 'pet']),
  t('festa-boa', 'Festa Boa', 'Festa / latino', 120, 119.5, ['padaria']),
  t('sertanejo-fenix', 'Sertanejo Fênix', 'Sertanejo', 120, 119.5, ['acougue']),
  t('forro-alma-nordestina', 'Alma Nordestina', 'Forró com sanfona', 120, 119.5, ['hortifruti']),
  t('funk-joga-bonito', 'Joga Bonito', 'Funk', 71, 70, ['adega', 'moda']),
  t('black-friday', 'Black Friday', 'Urgente / Black Friday', 120, 119.5, ['eletronicos', 'suplementos']),
  t('mega-promocao', 'Mega Promoção', 'Promoção', 99.7, 96, []),
  t('grande-liquidacao', 'Grande Liquidação', 'Promoção', 103, 100, []),
  t('comercial-animado', 'Comercial Animado', 'Varejo animado', 86.5, 86, []),
];
export const trilhaPorId = (id: string | null | undefined) => TRILHAS.find((t) => t.id === id) ?? null;
/** a trilha que combina com o segmento (a 1ª da lista que cita o segmento; senão a "Varejo Dinâmico") */
export const trilhaDoSegmento = (s: SegmentoDoStudio | undefined) => TRILHAS.find((t) => s && t.segmentos.includes(s)) ?? TRILHAS[0];

export type SomDeImpacto = 'whoosh' | 'impacto' | 'concreto' | 'sirene' | 'subida' | 'brilho' | 'caixa';
/**
 * F-320 (pedido do dono): a sirene, o impacto, a subida e o whoosh são NOSSOS, sintetizados com a mesma assinatura medida nos
 * vídeos do concorrente (scripts/studio/sintetizar-sons.mjs; docs/SONS_DO_CONCORRENTE.md):
 * - sirene: um único "uóóó-uuu" quase puro, 600 → 2.230 → 620 Hz em 3,5 s (a de antes era um "uiu-uiu" repetido);
 * - impacto (a LOGO batendo no centro): estouro brilhante + entulho caindo + o nosso grave;
 * - concreto (TEXTO importante e preço): bater numa parede de concreto — estalo + estrondo + entulho.
 *   Os dois são montados com gravações REAIS do Pixabay (scripts/studio/montar-sons-de-batida.mjs) e casados com as batidas
 *   isoladas do concorrente (o canal lateral, sem a voz): 62% e 69–72% de semelhança;
 * - subida: o "riser" da logo caindo do céu, que corta seco na batida.
 * Todos a −14 LUFS. `?v=` muda quando o arquivo muda (o navegador guarda o antigo).
 */
const V = 2;
export const SONS: Record<SomDeImpacto, { nome: string; src: string; volume: number }> = {
  whoosh: { nome: 'Whoosh (troca de cena)', src: `/studio/sons/whoosh.mp3?v=${V}`, volume: 0.45 },
  impacto: { nome: 'Logo batendo', src: `/studio/sons/impacto.mp3?v=${V}`, volume: 0.95 },
  concreto: { nome: 'Parede de concreto (texto e preço)', src: `/studio/sons/concreto.mp3?v=${V}`, volume: 0.85 },
  sirene: { nome: 'Sirene (abertura)', src: `/studio/sons/sirene.mp3?v=${V}`, volume: 0.5 },
  subida: { nome: 'Subida (logo caindo)', src: `/studio/sons/subida.mp3?v=${V}`, volume: 0.5 },
  brilho: { nome: 'Brilho', src: '/studio/sons/brilho.mp3', volume: 1 },
  caixa: { nome: 'Caixa registradora', src: '/studio/sons/caixa.mp3', volume: 0.6 },
};
/** quanto dura a subida (ela termina NA batida) */
export const DURACAO_DA_SUBIDA = 1.6;
/** um efeito sonoro marcado na linha do tempo (s) — não vira linha de áudio: o motor toca e mistura sozinho */
export interface SomNoVideo { som: SomDeImpacto; em: number; volume?: number }

/** P-34: o que o cliente liga e desliga (sem nada escolhido = tudo ligado, a trilha do segmento) */
export interface ImpactoDoPalco {
  /** desliga o pacote inteiro (volta ao vídeo simples de antes) */
  desligado?: boolean;
  chamas?: boolean; estrelas?: boolean; camera?: boolean; explosao?: boolean;
  /** sirene, whoosh e impacto */
  sons?: boolean; sirene?: boolean;
  /** id da trilha; null = sem trilha; sem valor = a trilha do segmento */
  trilha?: string | null;
  /** 0 a 1 */
  volumeTrilha?: number;
  /** abertura (logo gigante + frase) e fechamento */
  vinhetas?: boolean;
  textoAbertura?: string; textoFechamento?: string;
  /** F-317: a logo 3D da CAMPANHA (fecha-mes, queima-de-estoque, black-friday…); null = sem logo de campanha */
  campanha?: string | null;
  /** F-317: o complemento da logo (o mês, "DIA 31", o texto do cliente) */
  complemento?: string;
  /** F-317: a logo cai quebrando a parede e fica pegando fogo */
  queda?: boolean; fogoNaLogo?: boolean;
  /** F-319: efeitos REAIS (filmagens de fogo, explosão, fumaça e brasas) no lugar dos desenhados — padrão ligado */
  reais?: boolean;
  /** F-353 (padrão do dono): o vídeo começa com a logo da PROMOÇÃO (padrão), com a logo da LOJA do cliente ou com a logo 3D da campanha */
  inicio?: 'promocao' | 'loja' | 'campanha'; // F-382: 'campanha' (antigo) vira 'promocao'
  /** F-368 (pedido do dono): no FIM o vídeo fecha com a logo de OFERTAS (padrão) ou com a logo da LOJA; a outra logo vai para o canto superior direito */
  fim?: 'ofertas' | 'loja';
  /** F-353: som de DINHEIRO (caixa registradora) a cada troca de produto — opcional, padrão ligado */
  dinheiro?: boolean;
  /** F-380 (pedido do dono): o MODELO DE TEXTO das frases do início e do fim. Sem modelo escolhido = o vídeo NÃO tem frase. */
  modeloDeTexto?: string | null;
  /** F-382 (pedido do dono): mostrar a CÁPSULA "OFERTAS" nas cenas dos produtos (padrão ligado) e o texto próprio dela */
  capsula?: boolean;
  textoCapsula?: string;
  /** F-382: cores do texto 1 (nome da loja) e do texto 2 (chamada) — vazio = cores do segmento */
  corTexto1?: string; bordaTexto1?: string; corTexto2?: string; bordaTexto2?: string;
  /** F-436: a fonte do modelo "Letras arredondadas 3D" (id de FONTES_ARREDONDADAS) */
  fonteDoTexto?: string;
  /** F-436 (pedido do dono): tamanho, quebra de linha, lugar e alinhamento de cada frase */
  ajusteAbertura?: AjusteDaFrase; ajusteFechamento?: AjusteDaFrase;
}
/** F-436: o que o cliente ajusta numa frase. Vazio = automático (do jeito que sempre foi). */
export interface AjusteDaFrase {
  /** 1 = o tamanho automático */ tamanho?: number;
  /** largura da linha: 0 = uma palavra por linha … 1 = do jeito digitado. A quebra é sempre por palavra inteira. */ quebra?: number;
  /** o CENTRO da frase na tela (0 a 1) */ x?: number; y?: number;
  alinhamento?: 'left' | 'center' | 'right';
}
export const TAMANHO_DA_FRASE = { min: 0.4, max: 2 } as const;
/** F-436: o centro (0 a 1) que mantém a frase INTEIRA na tela. A prévia (arrasto) e o vídeo gravado usam a mesma conta. */
export function centroNaTela(v: number, medida: number, tela: number): number {
  const metade = Math.min(0.5, medida / tela / 2 + 0.01);
  return Math.max(metade, Math.min(1 - metade, v));
}
/** F-380: os modelos de texto que o cliente escolhe no passo a passo (as letras 3D do segmento e as letras arredondadas) */
export const MODELOS_DE_TEXTO = [
  { id: 'oferta-amarela', nome: 'Letras 3D do segmento', desc: 'Texto 3D profissional nas cores do segmento' },
  { id: 'prata-3d', nome: 'Texto prata 3D', desc: 'Metal prateado com volume' },
  { id: 'bold-3d', nome: 'Texto impacto 3D', desc: 'Letra grossa com volume alto' },
  { id: 'charlie', nome: 'Texto cômico listrado', desc: 'Desenho animado com listras' },
  { id: 'cinema-3d', nome: 'Texto cinema 3D', desc: 'Letra alta de cartaz de cinema' },
  { id: 'luz-3d', nome: 'Texto letreiro de luz', desc: 'Letreiro aceso com luz em volta' },
  { id: 'pipoca', nome: 'Texto pipoca 3D', desc: 'Letra divertida com borda grossa' },
  { id: 'cursiva', nome: 'Texto cursivo 3D', desc: 'Letra de mão com volume' },
  { id: 'fofinho', nome: 'Texto fofinho 3D', desc: 'Letra redonda e macia' },
  { id: 'super-ouro', nome: 'Texto super ouro 3D', desc: 'Dourado na principal e vermelho na outra' },
  { id: 'bombom', nome: 'Texto bombom 3D', desc: 'Letra cheia com cara de doce' },
  { id: 'ouro-real', nome: 'Texto ouro real 3D', desc: 'Ouro polido com reflexo' },
  { id: 'quadrinhos', nome: 'Texto quadrinhos 3D', desc: 'Letra de gibi com borda viva' },
  { id: 'aco-polido', nome: 'Texto aço polido 3D', desc: 'Aço escovado com volume escuro' },
  { id: 'papel-3d', nome: 'Texto papel 3D', desc: 'Papel recortado com sombra comprida' },
  { id: 'neon', nome: 'Texto neon', desc: 'Tubo de luz aceso' },
  { id: 'brasa', nome: 'Texto fogo 3D', desc: 'Metal em brasa com borda quente' },
  { id: 'leite', nome: 'Texto leite 3D', desc: 'Letra branca, lisa e brilhante' },
  { id: 'italico-limpo', nome: 'Texto itálico limpo', desc: 'Letra cheia e lisa com sombra suave' },
  { id: 'letras-arredondadas', nome: 'Letras arredondadas 3D', desc: 'Letras redondas: uma cor na letra e outra na borda' },
] as const;
export interface ImpactoResolvido {
  ligado: boolean; chamas: boolean; estrelas: boolean; camera: boolean; explosao: boolean;
  sons: boolean; sirene: boolean; trilha: Trilha | null; volumeTrilha: number; vinhetas: boolean;
  textoAbertura: string; textoFechamento: string;
  campanha: CampanhaDeImpacto | null; complemento: string; queda: boolean; fogoNaLogo: boolean; reais: boolean;
  inicio: 'promocao' | 'loja'; fim: 'ofertas' | 'loja'; dinheiro: boolean;
  /** F-380: o modelo de texto escolhido, ou null (sem frase no início e no fim) */
  modeloDeTexto: string | null;
  capsula: boolean; textoCapsula: string;
  corTexto1: string | null; bordaTexto1: string | null; corTexto2: string | null; bordaTexto2: string | null;
  fonteDoTexto: string | null; ajusteAbertura: AjusteDaFrase; ajusteFechamento: AjusteDaFrase;
}
/**
 * F-369 (pedido do dono, 30/11/2026): CADA SEGMENTO (modelo) tem a SUA chamada no início e no fim, no clima do ramo, com o nome
 * do estabelecimento. Mais profissional que o "OFERTAS IMPERDÍVEIS" genérico para todos. O cliente ainda pode trocar o texto.
 */
const CHAMADAS: Partial<Record<SegmentoDoStudio, [abertura: string, fechamento: string]>> = {
  mercado: ['OFERTAS IMPERDÍVEIS', 'APROVEITE!'],
  farmacia: ['SAÚDE EM OFERTA', 'CUIDE DE VOCÊ'],
  padaria: ['FRESQUINHO TODO DIA', 'VEM TOMAR CAFÉ!'],
  adega: ['A GELADA TÁ AQUI', 'BORA BRINDAR!'],
  acougue: ['CARNE FRESCA, PREÇO BAIXO', 'BORA CHURRASCAR!'],
  suplementos: ['ENERGIA PRO SEU TREINO', 'BORA TREINAR!'],
  hortifruti: ['FRESQUINHO DA ROÇA', 'MAIS SAÚDE PRA VOCÊ'],
  pet: ['SEU PET MERECE O MELHOR', 'VEM COM SEU PET!'],
  beleza: ['SUA BELEZA EM OFERTA', 'VEM SE CUIDAR'],
  eletronicos: ['TECNOLOGIA EM OFERTA', 'GARANTA O SEU!'],
  moda: ['LOOK NOVO, PREÇO BAIXO', 'VEM ARRASAR!'],
};
function chamadasDoSegmento(segmento: SegmentoDoStudio | undefined, l: string): [string, string] {
  const [ab, fe] = CHAMADAS[segmento ?? 'mercado'] ?? CHAMADAS.mercado!;
  if (l) return [`${l}\n${ab}`, `${fe}\n${l}`];
  if ((segmento ?? 'mercado') === 'mercado') return ['OFERTAS\nIMPERDÍVEIS', 'APROVEITE!\nVENHA CONFERIR'];
  return [ab, `${fe}\nCONFIRA AS OFERTAS`];
}

const cor = (c: string | undefined) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : null);
/** F-436: os espaços do começo da linha e as quebras digitadas são o ESTILO do texto: só o que sobra no fim sai */
const fraseDigitada = (f: string | undefined) => (f?.trim() ? f.replace(/^(?:[ \t]*\n)+/, '').replace(/[ \t]+$/gm, '').trimEnd() : '');
export function impactoResolvido(i: ImpactoDoPalco | undefined, segmento: SegmentoDoStudio | undefined, loja = ''): ImpactoResolvido {
  const ligado = !i?.desligado;
  const l = loja.trim().toUpperCase();
  const [chamadaAbertura, chamadaFechamento] = chamadasDoSegmento(segmento, l);
  return {
    ligado,
    // F-353 (ordem do dono, 20/11/2026): fogo no FUNDO (chamas, brasas, parede de fogo) e no PREÇO (explosão, bola de fogo) NÃO existem mais
    chamas: false, estrelas: ligado && i?.estrelas !== false, camera: ligado && i?.camera !== false, explosao: false,
    sons: ligado && i?.sons !== false, sirene: ligado && i?.sons !== false && i?.sirene !== false,
    trilha: !ligado || i?.trilha === null ? null : (trilhaPorId(i?.trilha) ?? trilhaDoSegmento(segmento)),
    volumeTrilha: Math.max(0, Math.min(1, i?.volumeTrilha ?? 0.7)),
    vinhetas: ligado && i?.vinhetas !== false,
    textoAbertura: fraseDigitada(i?.textoAbertura) || chamadaAbertura,
    textoFechamento: fraseDigitada(i?.textoFechamento) || chamadaFechamento,
    campanha: ligado && i?.vinhetas !== false && i?.campanha ? campanhaPorId(i.campanha) : null,
    complemento: (i?.complemento ?? '').trim().toUpperCase(),
    // F-353: TODA logo do início cai e bate no fundo (mesma batida e mesmo som); o fogo na logo fica desligado por padrão
    queda: ligado && i?.queda !== false, fogoNaLogo: ligado && i?.fogoNaLogo === true,
    inicio: i?.inicio === 'loja' ? 'loja' : 'promocao', // F-382: a logo 3D da campanha saiu deste vídeo
    fim: i?.fim ?? 'ofertas',
    dinheiro: ligado && i?.sons !== false && i?.dinheiro !== false,
    reais: ligado && i?.reais !== false,
    modeloDeTexto: MODELOS_DE_TEXTO.find((m) => m.id === textoAtual(i?.modeloDeTexto ?? ''))?.id ?? null /* F-478: texto excluído abre com o aprovado parecido */,
    capsula: i?.capsula !== false, textoCapsula: (i?.textoCapsula ?? '').trim().toUpperCase(),
    corTexto1: cor(i?.corTexto1), bordaTexto1: cor(i?.bordaTexto1), corTexto2: cor(i?.corTexto2), bordaTexto2: cor(i?.bordaTexto2),
    fonteDoTexto: i?.fonteDoTexto ?? null, ajusteAbertura: i?.ajusteAbertura ?? {}, ajusteFechamento: i?.ajusteFechamento ?? {},
  };
}
