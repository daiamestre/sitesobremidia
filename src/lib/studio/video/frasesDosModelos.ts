/**
 * F-473: a frase, a fita e o modelo de texto 3D de cada modelo de vídeo, por segmento.
 * O tema vem do modelo (queima, quebra, choque, estreia, explosão, festival, Natal) e o assunto vem do segmento.
 * É só a sugestão: a frase e o modelo que a pessoa escolher nunca são trocados.
 */
import type { TrocaDeImpacto } from './modelosDeVideo';

const SEGMENTOS = ['mercado', 'acougue', 'hortifruti', 'farmacia', 'padaria', 'lanches', 'adega', 'suplementos', 'pet', 'beleza', 'moda', 'eletronicos', 'construcao', 'moveis', 'servicos', 'sobre-midia'] as const;

/** na ordem de SEGMENTOS; "|" separa as duas linhas */
const ABERTURAS: Record<TrocaDeImpacto, string[]> = {
  fogo: ['QUEIMA TOTAL|NO MERCADO', 'CHURRASCO|PEGANDO FOGO', 'QUEIMA DE PREÇOS|NA FEIRA', 'QUEIMA DE PREÇOS|NA FARMÁCIA', 'SAIU DO FORNO|COM DESCONTO', 'LANCHE QUENTE|PREÇO BAIXO', 'QUEIMA TOTAL|DE BEBIDAS', 'QUEIMA TOTAL|DE SUPLEMENTOS', 'QUEIMA TOTAL|NO PET SHOP', 'QUEIMA TOTAL|DE BELEZA', 'QUEIMA TOTAL|DE ESTOQUE', 'QUEIMA TOTAL|DE ELETRÔNICOS', 'QUEIMA TOTAL|PRA SUA OBRA', 'QUEIMA TOTAL|DE MÓVEIS', 'PREÇO QUENTE|SÓ HOJE', 'ESQUENTE AS|SUAS VENDAS'],
  cacos: ['QUEBRAMOS|OS PREÇOS', 'PREÇO DA CARNE|DESPENCOU', 'QUEBRA DE PREÇO|NA FEIRA', 'QUEBRAMOS PREÇOS|NA FARMÁCIA', 'QUEBRAMOS PREÇOS|NA PADARIA', 'QUEBRAMOS O|PREÇO DO LANCHE', 'QUEBRAMOS O|PREÇO DA BEBIDA', 'QUEBRE SEUS|LIMITES', 'QUEBRAMOS PREÇOS|PRO SEU PET', 'QUEBRAMOS PREÇOS|DE BELEZA', 'QUEBRAMOS PREÇOS|DA MODA', 'QUEBRAMOS PREÇOS|DE TECNOLOGIA', 'DERRUBAMOS|OS PREÇOS', 'DERRUBAMOS O|PREÇO DOS MÓVEIS', 'DERRUBAMOS|O PREÇO', 'QUEBRE A ROTINA|DA SUA LOJA'],
  energia: ['CHOQUE DE PREÇOS|NO MERCADO', 'CHOQUE DE PREÇOS|NO AÇOUGUE', 'CHOQUE DE PREÇOS|NA FEIRA', 'CHOQUE DE PREÇOS|NA FARMÁCIA', 'CHOQUE DE PREÇOS|NA PADARIA', 'CHOQUE DE SABOR|E DE PREÇO', 'CHOQUE DE PREÇOS|NA ADEGA', 'ENERGIA TOTAL|PRO SEU TREINO', 'CHOQUE DE PREÇOS|NO PET SHOP', 'CHOQUE DE BELEZA|E DE PREÇO', 'CHOQUE DE PREÇOS|NA MODA', 'CHOQUE DE PREÇOS|EM TECNOLOGIA', 'CHOQUE DE PREÇOS|PRA SUA OBRA', 'CHOQUE DE PREÇOS|NOS MÓVEIS', 'CHOQUE DE PREÇOS|SÓ HOJE', 'MAIS ENERGIA|PRA SUA LOJA'],
  cinema: ['SUPER ESTREIA|DE OFERTAS', 'O CHURRASCO|É A ESTRELA', 'ESTREIA FRESCA|DA SEMANA', 'SAÚDE NO PAPEL|PRINCIPAL', 'O PÃO QUENTE|É A ESTRELA', 'UM LANCHE|DE CINEMA', 'A GELADA|É A ESTRELA', 'CORPO|DE CINEMA', 'SEU PET|É A ESTRELA', 'BELEZA|DE CINEMA', 'LOOK|DE CINEMA', 'CINEMA EM CASA|COM PREÇO BAIXO', 'SUA OBRA EM|GRANDE ESTILO', 'SUA SALA|DE CINEMA', 'AQUI VOCÊ|É A ESTRELA', 'SUA LOJA|NA TELA'],
  explosao: ['EXPLOSÃO|DE OFERTAS', 'EXPLOSÃO|DE CARNES', 'EXPLOSÃO|DE FRESCOR', 'EXPLOSÃO|DE SAÚDE', 'EXPLOSÃO|DE DELÍCIAS', 'EXPLOSÃO|DE SABOR', 'EXPLOSÃO|DE BEBIDAS', 'EXPLOSÃO|DE FORÇA', 'EXPLOSÃO|DE OFERTAS PET', 'EXPLOSÃO|DE BELEZA', 'EXPLOSÃO|DE ESTILO', 'EXPLOSÃO|DE TECNOLOGIA', 'EXPLOSÃO DE|PREÇOS NA OBRA', 'EXPLOSÃO|DE MÓVEIS', 'EXPLOSÃO|DE VANTAGENS', 'EXPLOSÃO|DE VENDAS'],
  confete: ['FESTIVAL|DE OFERTAS', 'FESTIVAL|DO CHURRASCO', 'FESTIVAL|DA FEIRA', 'FESTIVAL|DA SAÚDE', 'FESTIVAL DO|PÃO QUENTE', 'FESTIVAL|DO LANCHE', 'FESTIVAL|DA GELADA', 'FESTIVAL|DO TREINO', 'FESTIVAL|DO SEU PET', 'FESTIVAL|DA BELEZA', 'FESTIVAL|DA MODA', 'FESTIVAL|DA TECNOLOGIA', 'FESTIVAL|DA CONSTRUÇÃO', 'FESTIVAL|DOS MÓVEIS', 'FESTIVAL|DE VANTAGENS', 'FAÇA A FESTA|DAS VENDAS'],
  natal: ['NATAL DE|PREÇO BAIXO', 'CHURRASCO|DE NATAL', 'CEIA DE NATAL|FRESQUINHA', 'NATAL COM|MAIS SAÚDE', 'DELÍCIAS|DE NATAL', 'NATAL COM|MUITO SABOR', 'BRINDE O NATAL|COM A GENTE', 'NATAL COM|MAIS FORÇA', 'O NATAL|DO SEU PET', 'BRILHE|NESTE NATAL', 'SEU LOOK|DE NATAL', 'PRESENTES|DE NATAL', 'CASA PRONTA|PRO NATAL', 'CASA NOVA|NESTE NATAL', 'NATAL|COM A GENTE', 'O NATAL|DA SUA LOJA'],
};

const FINS_DA_FITA: Record<TrocaDeImpacto, string> = {
  fogo: 'SÓ ENQUANTO DURAR O ESTOQUE', cacos: 'PREÇO BAIXO DE VERDADE', energia: 'CORRA PARA APROVEITAR', cinema: 'PREÇO BAIXO DE VERDADE',
  explosao: 'SÓ ENQUANTO DURAR O ESTOQUE', confete: 'PREÇOS ESPECIAIS', natal: 'BOAS FESTAS',
};

/** as letras 3D que combinam com o tema de cada modelo */
export const TEXTO_DO_MODELO: Record<TrocaDeImpacto, string> = {
  fogo: 'super-ouro', cacos: 'aco-polido', energia: 'luz-3d', cinema: 'cinema-3d', explosao: 'bold-3d', confete: 'pipoca', natal: 'ouro-real',
};
/** segmentos com cor própria: valem nos modelos de tema livre (fogo, concreto, cinema e Natal têm a cor do tema) */
const TEXTO_DO_SEGMENTO: Record<string, string> = { hortifruti: 'fofinho', farmacia: 'luz-3d', beleza: 'cursiva' };

const indice = (segmento?: string | null) => Math.max(0, (SEGMENTOS as readonly string[]).indexOf(segmento ?? 'mercado'));

export const fraseDoModelo = (troca: TrocaDeImpacto, segmento?: string | null) => ABERTURAS[troca][indice(segmento)].replace('|', '\n');

export const fechamentoDoModelo = (troca: TrocaDeImpacto, chamada: string) => (troca === 'natal' ? 'FELIZ NATAL\nE BOAS COMPRAS' : chamada);

export const textoDoModelo = (troca: TrocaDeImpacto, segmento?: string | null) =>
  ((troca === 'energia' || troca === 'explosao' || troca === 'confete') && TEXTO_DO_SEGMENTO[segmento ?? '']) || TEXTO_DO_MODELO[troca];

/** a fita que corre no vídeo começa com a frase da abertura (a do modelo ou a que a pessoa digitou) */
export const fitaDoModelo = (troca: TrocaDeImpacto, frase?: string | null) =>
  `${(frase?.trim() || fraseDoModelo(troca)).replace(/\s+/g, ' ').toUpperCase()}  •  APROVEITE HOJE  •  ${FINS_DA_FITA[troca]}  •`;
