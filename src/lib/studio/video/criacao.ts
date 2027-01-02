// F-464 (pedido do dono): o MOTOR DE CRIAÇÃO DE VÍDEO. Não é mais um modelo fixo: a partir do segmento da loja, da data
// e do que já deu certo (os vídeos estudados em referenciasDeVideo.ts + os aprovados no sistema) ele monta uma RECEITA
// nova. A receita é um estilo igual aos prontos, então vídeo, prévia, balões, logos e trocas funcionam do mesmo jeito.
import type { TipoDeAnimacao } from '../animacao';
import type { EstiloDeBalao } from '../palco';
import { fundosDoSegmento, type SegmentoDoStudio } from '../palco';
import { LOGOS_DE_PROMOCAO } from '../logosDePromocao';
import { proximasDatas } from '@/lib/tabloide/datas';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, SEGUNDOS_PARA_LER, registrarEstilo, type EstiloDoConcorrente, type TrocaDeImpacto } from './modelosDeVideo';
import { REFERENCIAS_DE_VIDEO } from './referenciasDeVideo';

export type JeitoDoVideo = 'forte' | 'festa' | 'rapido';
export const JEITOS_DO_VIDEO: { id: JeitoDoVideo; nome: string; trocas: TrocaDeImpacto[] }[] = [
  { id: 'forte', nome: 'Impacto forte', trocas: ['fogo', 'cacos', 'cinema', 'explosao'] },
  { id: 'festa', nome: 'Clima de festa', trocas: ['confete', 'natal', 'energia'] },
  { id: 'rapido', nome: 'Rápido', trocas: ['energia', 'explosao', 'confete'] },
];

interface Tema { nome: string; logos: string[]; palcos: string[]; trocas: TrocaDeImpacto[]; frases: string[]; /** dias antes da data em que ela passa a valer sozinha */ janela: number;
  /** a logo já diz o dia da semana (Sexta da Carne): a pessoa escolheu esse dia, então vale em qualquer dia */ diaEscolhido?: boolean }
const NEUTROS = ['palco-neon-vermelho', 'ofertas-fogo-vermelho'];
const NEON = ['palco-neon-vermelho'];
const FORTES: TrocaDeImpacto[] = ['fogo', 'cacos', 'energia', 'cinema', 'explosao'];
const FESTIVAS: TrocaDeImpacto[] = ['confete', 'energia', 'explosao'];
const GERAIS = ['show-de-ofertas', 'show-de-ofertas-luzes', 'mega-oferta-azul', 'mega-oferta-verde', 'mega-oferta-vermelha', 'mega-oferta-roxa', 'venha-economizar-de-verdade',
  'operacao-detona-preco', 'fim-de-semana-de-ofertas', 'terca-de-ofertas', 'saldao-de-ofertas', 'ofertas-do-dia-carrinho', 'oferta-do-dia', 'super-ofertas', 'preco-baixo-e-aqui', 'semana-das-ofertas'];
const data = (nome: string, frases: string[], extra: Partial<Tema> = {}): Tema => ({ nome, frases, logos: GERAIS, palcos: NEON, trocas: FESTIVAS, janela: 12, ...extra });
const campanha = (nome: string, logos: string[], frases: string[], trocas: TrocaDeImpacto[], diaEscolhido = false): Tema => ({ nome, logos, palcos: NEUTROS, trocas, frases, janela: 0, diaEscolhido });
export const MESES_DO_ANO = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const LOGOS_DO_MES: Record<number, string[]> = { 1: ['ofertas-de-verao', 'saldao-de-verao', 'show-de-ofertas', 'super-ofertas'], 12: ['fecha-mes-de-dezembro', 'dezembro-arrasador', 'ofertas-de-fim-de-ano', 'ofertas-fim-de-ano-baloes'] };
// As logos que só dão parabéns ("Feliz Natal") ou prometem desconto que a loja não disse (50% off) ficam de fora de propósito.
export const TEMAS_DE_VIDEO: Record<string, Tema> = {
  geral: { nome: 'Ofertas gerais', logos: GERAIS, palcos: NEUTROS, trocas: FORTES, frases: ['PREÇO BAIXO\nDE VERDADE!', 'CORRE QUE\nACABA!', 'É OFERTA\nPRA VALER!', 'SEU DINHEIRO\nRENDE MAIS!'], janela: 0 },
  'fecha-mes': { nome: 'Fecha mês', logos: ['fecha-mes', 'saldao-de-ofertas', 'operacao-detona-preco'], palcos: NEUTROS, trocas: ['fogo', 'cacos', 'cinema', 'explosao'], frases: ['FECHA MÊS\nDE OFERTAS!', 'ÚLTIMOS DIAS\nDO MÊS!'], janela: 0 },
  'fim-de-ano': { nome: 'Fim de ano', logos: ['ofertas-fim-de-ano-baloes', 'ofertas-de-fim-de-ano', 'fecha-mes-de-dezembro', 'dezembro-arrasador'], palcos: NEUTROS, trocas: [...FESTIVAS, 'fogo'], frases: ['FIM DE ANO\nDE OFERTAS!', 'DEZEMBRO\nDE PREÇO BAIXO!'], janela: 0 },
  inauguracao: { nome: 'Inauguração', logos: ['inauguracao-nova-loja'], palcos: NEON, trocas: ['energia', 'confete', 'explosao'], frases: ['CHEGOU A\nNOVA LOJA!', 'VENHA\nCONHECER!'], janela: 0 },
  natal: {
    nome: 'Natal', janela: 30, trocas: ['natal', 'energia', 'confete'], palcos: ['natal-vermelho', 'natal-verde-dourado', 'natal-luzes-azul', 'natal-laranja-1', 'natal-laranja-2', 'natal-painel-vermelho-1', 'natal-painel-vermelho-2', 'natal-verde-1', 'natal-verde-2'],
    logos: ['natal-de-ofertas-coroa', 'natal-de-ofertas-gorro', 'natal-de-ofertas-escudo', 'natal-de-ofertas-enfeite', 'natal-de-ofertas-guirlanda', 'natal-de-ofertas-dourado', 'natal-de-ofertas-verde', 'natal-de-ofertas-vermelho',
      'ofertas-de-natal-dourado', 'ofertas-de-natal-azul', 'ofertas-de-natal-faixa', 'mega-natal-de-ofertas-verde', 'mega-natal-de-ofertas-vermelho', 'ofertas-natalinas', 'ofertas-do-natal', 'saldao-de-natal'],
    frases: ['SEU NATAL\nMAIS BARATO!', 'CEIA CHEIA,\nPREÇO BAIXO!', 'O NATAL\nCHEGOU AQUI!'],
  },
  'ano-novo': {
    nome: 'Ano Novo', janela: 12, trocas: ['confete', 'energia', 'fogo', 'explosao'], palcos: NEUTROS,
    logos: ['liquida-ano-novo-dourado', 'ofertas-da-virada-relogio', 'saldao-de-ano-novo', 'saldao-de-ano-novo-faixa', 'ano-novo-de-ofertas', 'ano-novo-de-ofertas-laranja', 'ofertas-de-ano-novo-letreiro-vermelho',
      'ofertas-de-ano-novo-letreiro-preto', 'ofertas-ano-novo-baloes', 'reveillon-de-ofertas-relogio', 'reveillon-de-ofertas-garrafas', 'ofertas-de-ano-novo-verde', 'ano-novo-preco-novo-vermelho', 'ano-novo-preco-novo-dourado',
      'liquidacao-de-ano-novo-verde', 'liquidacao-de-ano-novo-preta', 'esquenta-ano-novo', 'ofertas-de-ano-novo-feliz-2027'],
    frases: ['VIRADA COM\nPREÇO BAIXO!', 'ANO NOVO,\nPREÇO NOVO!', 'SUA FESTA\nMAIS BARATA!'],
  },
  blackfriday: {
    nome: 'Black Friday', janela: 30, trocas: ['energia', 'cinema', 'cacos', 'fogo', 'explosao'], palcos: ['black-friday-fita', 'black-friday-fita-selos', 'amarelo-fitas-1', 'amarelo-fitas-2', 'preto-sirene-1', 'preto-sirene-2', 'palco-neon-vermelho', 'ofertas-fogo-vermelho'],
    logos: ['black-friday-etiqueta-pendurada-vermelho', 'black-friday-etiqueta-vermelho', 'black-friday-dados', 'black-friday-megafone', 'mes-da-black-friday', 'esquenta-black-friday-laranja', 'esquenta-black-friday-vermelha',
      'semana-black-friday-prata', 'semana-black-friday-amarela', 'semana-black-friday-vermelha', 'black-das-black', 'black-friday-raios', 'black-friday-carrinho', 'black-friday-placa', 'black-friday-redonda'],
    frases: ['PREÇO QUE\nDESPENCA!', 'A BLACK\nCOMEÇOU!', 'É AGORA\nOU NUNCA!'],
  },
  carnaval: data('Carnaval', ['FOLIA DE\nPREÇO BAIXO!', 'CAIU NA\nFOLIA DA OFERTA!'], { janela: 20, trocas: ['confete', 'explosao'], logos: ['carnaval-de-ofertas-dourado', 'carnaval-de-ofertas-colorido', 'carnaval-de-ofertas-mascara', 'carnaval-de-ofertas-vermelho', 'carnaval-de-ofertas-verde', 'carnaval-de-ofertas-azul', 'carnaval-de-ofertas-pandeiro', 'folia-de-ofertas', 'folia-da-economia'] }),
  maes: data('Dia das Mães', ['PRESENTE\nPRA MAMÃE!', 'MÃE MERECE\nO MELHOR!'], { janela: 20, logos: ['mes-das-maes', 'ofertas-dia-das-maes'], trocas: ['confete', 'energia'] }),
  pais: data('Dia dos Pais', ['PAI MERECE\nO MELHOR!', 'PRESENTE\nPRO PAIZÃO!'], { janela: 20, logos: ['ofertas-dia-dos-pais', 'feirao-do-paizao'], trocas: FORTES }),
  junina: data('São João', ['ARRAIÁ DE\nPREÇO BAIXO!', 'SÃO JOÃO\nMAIS BARATO!'], { janela: 25, logos: ['arraia-de-ofertas'], trocas: ['confete', 'fogo'], palcos: NEUTROS }),
  mulher: data('Dia da Mulher', ['ELA MERECE\nO MELHOR!']),
  consumidor: data('Dia do Consumidor', ['O DIA É SEU,\nCONSUMIDOR!'], { trocas: FORTES, palcos: NEUTROS }),
  pascoa: data('Páscoa', ['PÁSCOA MAIS\nBARATA!']),
  trabalhador: data('Dia do Trabalhador', ['QUEM TRABALHA\nMERECE!'], { trocas: FORTES, palcos: NEUTROS }),
  namorados: data('Dia dos Namorados', ['PRESENTE PRO\nSEU AMOR!']),
  avos: data('Dia dos Avós', ['VOVÓ E VOVÔ\nMERECEM!']),
  independencia: data('Independência', ['INDEPENDÊNCIA\nDO PREÇO ALTO!']),
  'dia-cliente': data('Dia do Cliente', ['CLIENTE AQUI\nÉ REI!']),
  nordestino: data('Dia do Nordestino', ['ORGULHO E\nPREÇO BAIXO!']),
  criancas: data('Dia das Crianças', ['DIVERSÃO COM\nPREÇO BAIXO!']),
  professor: data('Dia do Professor', ['MESTRE MERECE\nDESCONTO!']),
  pao: data('Dia do Pão', ['PÃO QUENTINHO,\nPREÇO BAIXO!']),
  halloween: data('Halloween', ['PREÇO DE\nDAR SUSTO!'], { trocas: FORTES, palcos: NEUTROS }),
  // F-467 (pedido do dono): os nomes que o cliente abre na lista "Modelos de vídeos". Janela 0: nunca viram a data automática.
  saldao: campanha('Ofertas de saldão', ['saldao-de-ofertas', 'operacao-detona-preco', 'show-de-ofertas', 'super-ofertas'], ['SALDÃO DE\nOFERTAS!', 'É SALDÃO\nPRA VALER!'], ['cacos', 'explosao', 'fogo', 'cinema', 'energia']),
  'queima-de-estoque': campanha('Queima de estoque', ['operacao-detona-preco', 'saldao-de-ofertas', 'mega-oferta-vermelha', 'show-de-ofertas-luzes'], ['QUEIMA DE\nESTOQUE!', 'O ESTOQUE\nVAI ACABAR!'], ['fogo', 'cinema', 'explosao', 'cacos']),
  'promocao-do-dia': campanha('Promoção do dia', ['oferta-do-dia', 'ofertas-do-dia-carrinho', 'oferta-do-dia-azul', 'ofertas-do-dia-verde'], ['PROMOÇÃO\nDO DIA!', 'SÓ HOJE\nNA LOJA!'], ['energia', 'explosao', 'confete', 'fogo', 'cacos']),
  'super-ofertas': campanha('Super ofertas', ['super-ofertas', 'show-de-ofertas', 'show-de-ofertas-luzes'], ['SUPER\nOFERTAS!', 'SÓ OFERTA\nBOA!'], ['energia', 'cinema', 'confete', 'explosao', 'cacos']),
  'mega-oferta': campanha('Mega oferta', ['mega-oferta-vermelha', 'mega-oferta-azul', 'mega-oferta-verde', 'mega-oferta-roxa'], ['MEGA\nOFERTA!', 'PREÇO\nMEGA BAIXO!'], ['explosao', 'energia', 'cinema', 'fogo', 'cacos']),
  'show-de-ofertas': campanha('Show de ofertas', ['show-de-ofertas-luzes', 'show-de-ofertas'], ['SHOW DE\nOFERTAS!', 'O SHOW\nCOMEÇOU!'], ['confete', 'energia', 'explosao', 'cinema']),
  'preco-baixo': campanha('Preço baixo', ['preco-baixo-e-aqui', 'venha-economizar-de-verdade', 'melhor-preco-da-cidade', 'sempre-o-menor-preco'], ['PREÇO BAIXO\nÉ AQUI!', 'VENHA\nECONOMIZAR!'], ['cacos', 'energia', 'explosao', 'confete']),
  'semana-de-ofertas': campanha('Semana de ofertas', ['semana-das-ofertas', 'ofertas-da-semana-verde'], ['SEMANA DE\nOFERTAS!', 'A SEMANA TODA\nMAIS BARATA!'], ['energia', 'confete', 'explosao', 'cacos']),
  'fim-de-semana': campanha('Fim de semana de ofertas', ['fim-de-semana-de-ofertas'], ['FIM DE SEMANA\nDE OFERTAS!', 'SÓ NESTE\nFIM DE SEMANA!'], ['confete', 'explosao', 'energia', 'fogo'], true),
  'terca-de-ofertas': campanha('Terça de ofertas', ['terca-de-ofertas'], ['TERÇA DE\nOFERTAS!', 'HOJE É TERÇA,\nAPROVEITE!'], ['energia', 'explosao', 'cacos', 'confete'], true),
  verao: campanha('Ofertas de verão', ['ofertas-de-verao', 'saldao-de-verao'], ['VERÃO DE\nOFERTAS!', 'PREÇO BAIXO\nNO VERÃO!'], ['confete', 'energia', 'explosao']),
  'sexta-da-carne': campanha('Sexta da carne', ['sexta-da-carne', 'sexta-da-carne-touro', 'sexta-da-carne-churrasqueira', 'sexta-da-carne-brasa'], ['SEXTA DA\nCARNE!', 'O CHURRASCO\nCOMEÇA AQUI!'], ['fogo', 'cinema', 'explosao', 'cacos'], true),
  acougue: campanha('Ofertas do açougue', ['ofertas-do-acougue', 'festival-acougue', 'semana-do-acougue', 'ofertao-da-carne'], ['CARNE BOA,\nPREÇO BAIXO!', 'SEU CHURRASCO\nMAIS BARATO!'], ['fogo', 'cinema', 'explosao', 'cacos']),
  hortifruti: campanha('Feirinha do hortifrúti', ['feirinha-do-hortifruti-verde-amarelo'], ['TUDO\nFRESQUINHO!', 'FEIRA BOA\nÉ AQUI!'], ['confete', 'energia', 'explosao']),
  farmacia: campanha('Ofertas da farmácia', GERAIS, ['SAÚDE COM\nPREÇO BAIXO!', 'CUIDE-SE\nE ECONOMIZE!'], ['energia', 'confete', 'cacos']),
  padaria: campanha('Ofertas da padaria', GERAIS, ['QUENTINHO E\nBARATINHO!', 'CAFÉ BOM,\nPREÇO BOM!'], ['confete', 'energia', 'fogo']),
  lanches: campanha('Lanches e delivery', GERAIS, ['BATEU\nA FOME?', 'PEDE QUE\nA GENTE FAZ!'], ['fogo', 'explosao', 'energia']),
  adega: campanha('Adega e bebidas', GERAIS, ['GELADA E\nBARATA!', 'O ROLÊ\nCOMEÇA AQUI!'], ['energia', 'cacos', 'confete', 'cinema']),
  pet: campanha('Ofertas do pet shop', ['preco-baixo-pet'], ['SEU PET\nMERECE!', 'PREÇO BOM\nPRA CACHORRO!'], ['confete', 'energia', 'explosao']),
  suplementos: campanha('Suplementos', GERAIS, ['MAIS FORÇA,\nMENOS PREÇO!', 'FOCO NO\nTREINO!'], ['energia', 'cacos', 'explosao', 'cinema']),
  beleza: campanha('Beleza e cosméticos', GERAIS, ['BELEZA COM\nPREÇO BAIXO!', 'VOCÊ MERECE\nSE CUIDAR!'], ['confete', 'energia']),
  ...Object.fromEntries(MESES_DO_ANO.map((mes, i) => [`mes-${i + 1}`, campanha(`${mes} de ofertas`, LOGOS_DO_MES[i + 1] ?? GERAIS, [`${mes.toUpperCase()}\nDE OFERTAS!`, `${mes.toUpperCase()} COM\nPREÇO BAIXO!`], ['energia', 'explosao', 'confete', 'cacos', 'fogo'])])),
};

/** a data que manda HOJE: a comemorativa mais perto (dentro da janela dela), o fecha mês nos últimos dias, ou ofertas gerais */
export function temaDoMomento(hoje = new Date()): string {
  // nos últimos dias do mês o Fecha Mês vence a data que ainda está a mais de uma semana
  const fimDoMes = hoje.getDate() >= 26;
  const perto = proximasDatas(hoje).find((p) => p.dias >= 0 && p.dias <= Math.min(TEMAS_DE_VIDEO[p.item.id]?.janela ?? -1, fimDoMes ? 7 : 365));
  return perto ? perto.item.id : fimDoMes ? 'fecha-mes' : 'geral';
}
/** os temas para escolher na tela: as próximas datas primeiro, depois os que valem o ano inteiro */
export function temasParaEscolher(hoje = new Date()): { id: string; nome: string; dias: number | null }[] {
  const datas = proximasDatas(hoje).filter((p) => TEMAS_DE_VIDEO[p.item.id]).slice(0, 5).map((p) => ({ id: p.item.id, nome: TEMAS_DE_VIDEO[p.item.id].nome, dias: p.dias }));
  const sempre = ['geral', ...(hoje.getMonth() === 11 ? ['fim-de-ano'] : []), 'fecha-mes', 'inauguracao'].map((id) => ({ id, nome: TEMAS_DE_VIDEO[id].nome, dias: null }));
  return [...datas, ...sempre];
}

// Regras do que combina: a filmagem da abertura e a troca vêm do modelo aprovado; estas entradas caem no tempo da batida dele.
const ENTRADAS: Record<TrocaDeImpacto, TipoDeAnimacao[]> = {
  fogo: ['martelo', 'chegar-gigante', 'cair-do-ceu'], cacos: ['martelo', 'chegar-gigante'], energia: ['cair-do-ceu', 'chegar-gigante', 'martelo'], cinema: ['martelo', 'cair-do-ceu'],
  explosao: ['chegar-gigante', 'martelo'], confete: ['subir', 'chegar-gigante', 'cair-do-ceu'], natal: ['martelo', 'chegar-gigante', 'cair-do-ceu'],
};
const BALOES: Record<string, EstiloDeBalao[]> = {
  'palco-neon-vermelho': ['placa-amarela', 'placa-dourada', 'placa-vermelha'], 'ofertas-fogo-vermelho': ['placa-amarela', 'placa-dourada', 'oval-vermelho'],
  'natal-vermelho': ['placa-vermelha', 'placa-dourada', 'placa-verde'], 'natal-verde-dourado': ['placa-vermelha', 'oval-vermelho', 'placa-dourada'], 'natal-luzes-azul': ['placa-vermelha', 'placa-amarela', 'oval-vermelho'],
  'black-friday-fita': ['placa-amarela', 'oval-preto', 'placa-vermelha'], 'black-friday-fita-selos': ['placa-amarela', 'oval-preto', 'placa-vermelha'],
  'natal-laranja-1': ['placa-vermelha', 'placa-dourada', 'oval-vermelho'], 'natal-laranja-2': ['placa-vermelha', 'placa-dourada', 'oval-vermelho'], 'natal-painel-vermelho-1': ['placa-vermelha', 'placa-dourada', 'oval-vermelho'], 'natal-painel-vermelho-2': ['placa-vermelha', 'placa-dourada', 'oval-vermelho'], 'natal-verde-1': ['placa-vermelha', 'placa-dourada', 'oval-vermelho'], 'natal-verde-2': ['placa-vermelha', 'placa-dourada', 'oval-vermelho'],
  'amarelo-fitas-1': ['placa-amarela', 'placa-vermelha', 'placa-dourada'], 'amarelo-fitas-2': ['placa-amarela', 'placa-vermelha', 'placa-dourada'], 'preto-sirene-1': ['placa-amarela', 'placa-vermelha', 'placa-dourada'], 'preto-sirene-2': ['placa-amarela', 'placa-vermelha', 'placa-dourada'], 'oferta-maluca-1': ['placa-amarela', 'placa-vermelha', 'placa-dourada'], 'oferta-maluca-2': ['placa-amarela', 'placa-vermelha', 'placa-dourada'],
};
const TEXTOS: Record<TrocaDeImpacto, string[]> = {
  fogo: ['super-ouro', 'brasa'], cacos: ['aco-polido', 'brasa'], energia: ['luz-3d', 'neon', 'ouro-real'], cinema: ['cinema-3d', 'bold-3d', 'super-ouro'],
  explosao: ['bold-3d', 'quadrinhos'], confete: ['pipoca', 'fofinho'], natal: ['ouro-real', 'super-ouro'],
};
const NOMES_DAS_TROCAS: Record<TrocaDeImpacto, string> = { fogo: 'fogo', cacos: 'concreto quebrando', energia: 'onda de energia', cinema: 'explosão de cinema', explosao: 'explosão', confete: 'chuva de confete', natal: 'giro com estrelas douradas' };

/** A receita guardada (sem nada que não caiba em JSON): é isto que o "Aprovar" grava e que volta como exemplo. */
export interface ReceitaDeVideo {
  id: string; nome: string; segmento: string; tema: string; troca: TrocaDeImpacto; logo: string; palco: string; balao: EstiloDeBalao; entrada: TipoDeAnimacao;
  texto: string; frase: string; segundos: number; produtos: number; inspiradoEm: string[]; porque: string;
}
export interface PedidoDeVideo { segmento: string; tema?: string; jeito?: JeitoDoVideo; frase?: string; hoje?: Date; semente: number; /** a manipulação já escolhida (um modelo por manipulação na lista) */ troca?: TrocaDeImpacto; aprovados?: ReceitaDeVideo[]; /** assinaturas que já saíram */ evitar?: string[] }

export const assinaturaDaReceita = (r: Pick<ReceitaDeVideo, 'troca' | 'logo' | 'palco' | 'balao' | 'entrada'>) => [r.troca, r.logo, r.palco, r.balao, r.entrada].join('|');

const sorteio = (semente: number) => { let a = (semente * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function escolher<T>(itens: T[], peso: (i: T) => number, acaso: () => number): T {
  const pesos = itens.map(peso); let alvo = acaso() * pesos.reduce((s, p) => s + p, 0);
  for (let i = 0; i < itens.length; i += 1) { alvo -= pesos[i]; if (alvo <= 0) return itens[i]; }
  return itens[itens.length - 1];
}
const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const EXISTE = new Set(LOGOS_DE_PROMOCAO.map((l) => l.id));

function logosDoPedido(tema: string, segmento: string, hoje: Date): string[] {
  const seg = SEGMENTOS_DE_VIDEO.find((s) => s.id === segmento) ?? SEGMENTOS_DE_VIDEO[0];
  const doTema = TEMAS_DE_VIDEO[tema].logos.map((l) => `promocao-${l}`);
  const semTemaProprio = TEMAS_DE_VIDEO[tema].logos === GERAIS;
  // o ano escrito na logo tem de ser o da data (a virada de dezembro já é o ano seguinte)
  const ano = hoje.getMonth() === 11 ? hoje.getFullYear() + 1 : hoje.getFullYear();
  const serve = (l: string) => EXISTE.has(l) && !(/20\d\d/.test(l) && !l.includes(String(ano))) && (TEMAS_DE_VIDEO[tema].diaEscolhido || !DIAS.some((d, i) => l.includes(`${d}-`) && i !== hoje.getDay()));
  // no açougue, no hortifruti e no pet a logo do segmento vale mais que a genérica
  const doSegmento = seg.logos.map((a) => LOGOS_DE_PROMOCAO.find((l) => l.url === a.src)?.id ?? '');
  const proprias = semTemaProprio ? doSegmento.filter(serve) : [];
  const todas = [...new Set([...proprias, ...proprias, ...doTema.filter(serve)])];
  return todas.length ? todas : GERAIS.map((l) => `promocao-${l}`).filter(serve);
}

/** F-487: abaixo de 4,5 s o cliente não reconhece o produto nem lê o preço, nem no jeito rápido. A fumaça da explosão ainda cobre o fim da cena. */
const SEGUNDOS_NO_RAPIDO = 4.5;
const tempoPorProduto = (troca: string, doEstilo: number, rapido: boolean) => (rapido ? SEGUNDOS_NO_RAPIDO : Math.max(SEGUNDOS_PARA_LER, doEstilo)) + (troca === 'explosao' ? 0.3 : 0);

/** Monta UMA receita nova. Mesma semente = mesma receita; semente nova = outro vídeo. */
export function criarReceita(p: PedidoDeVideo): ReceitaDeVideo {
  const hoje = p.hoje ?? new Date();
  const tema = p.tema && TEMAS_DE_VIDEO[p.tema] ? p.tema : temaDoMomento(hoje);
  const t = TEMAS_DE_VIDEO[tema];
  const seg = SEGMENTOS_DE_VIDEO.find((s) => s.id === p.segmento) ?? SEGMENTOS_DE_VIDEO[0];
  const palcosDoSeg = fundosDoSegmento((seg.trilha ?? 'mercado') as SegmentoDoStudio).map((f) => f.id);
  const jeito = JEITOS_DO_VIDEO.find((j) => j.id === p.jeito);
  const doJeito = jeito ? t.trocas.filter((x) => jeito.trocas.includes(x)) : t.trocas;
  const trocas = p.troca ? [p.troca] : doJeito.length ? doJeito : (jeito?.trocas ?? t.trocas).filter((x) => x !== 'natal');
  const palcosDoTema = t.palcos.filter((x) => palcosDoSeg.includes(x));
  // a farmácia só usa os fundos dela (dono, 02/01/2027)
  const palcos = palcosDoTema.length ? palcosDoTema : p.segmento === 'farmacia' ? palcosDoSeg : NEON;
  const logos = logosDoPedido(tema, seg.id, hoje);
  const aprovados = p.aprovados ?? [];
  // o que já deu certo pesa mais: a mesma data vale 3, o mesmo segmento 2, e um vídeo NOSSO aprovado vale 3 vezes
  const afinidade = (temas: string[], segs: string[]) => (temas.includes(tema) ? 3 : 0) + (segs.includes(seg.id) ? 2 : 0);
  const pesoDe = (casa: (r: { troca: string; balao: string; entrada: string }) => boolean) =>
    1 + REFERENCIAS_DE_VIDEO.reduce((s, r) => s + (casa(r) ? afinidade(r.temas, r.segmentos) : 0), 0) + aprovados.reduce((s, r) => s + (casa(r) ? 3 * afinidade([r.tema], [r.segmento]) : 0), 0);
  // raiz quadrada: a referência puxa, mas não deixa sair sempre o mesmo vídeo
  const puxa = (casa: Parameters<typeof pesoDe>[0]) => Math.sqrt(pesoDe(casa));
  const usadas = new Set([...(p.evitar ?? []), ...aprovados.map(assinaturaDaReceita)]);

  let receita!: ReceitaDeVideo;
  for (let volta = 0; volta < 60; volta += 1) {
    const acaso = sorteio(p.semente + volta * 7919);
    const troca = escolher(trocas, (x) => puxa((r) => r.troca === x), acaso);
    const base = ESTILOS_DOS_CONCORRENTES.find((e) => e.troca === troca)!;
    // o giro com estrelas foi desenhado para o palco vermelho de Natal
    const palco = troca === 'natal' && palcos.includes('natal-vermelho') ? 'natal-vermelho' : escolher(palcos, () => 1, acaso);
    const balao = escolher(BALOES[palco] ?? (['placa-amarela', 'placa-vermelha'] as EstiloDeBalao[]), (x) => puxa((r) => r.balao === x), acaso);
    const entrada = escolher(ENTRADAS[troca], (x) => puxa((r) => r.entrada === x), acaso);
    const logo = escolher(logos, () => 1, acaso);
    const texto = escolher(TEXTOS[troca], () => 1, acaso);
    const inspira = REFERENCIAS_DE_VIDEO.map((r) => ({ id: r.id, nota: afinidade(r.temas, r.segmentos) + (r.troca === troca ? 2 : 0) })).filter((r) => r.nota >= 3).sort((a, b) => b.nota - a.nota).slice(0, 3).map((r) => r.id);
    const nossos = aprovados.filter((r) => r.troca === troca && afinidade([r.tema], [r.segmento]) > 0).slice(0, 2).map((r) => r.id);
    receita = {
      id: `video-criado.${seg.id}.${tema}.${p.semente}`, nome: `${t.nome} com ${NOMES_DAS_TROCAS[troca]}`, segmento: seg.id, tema, troca, logo, palco, balao, entrada, texto,
      frase: p.frase?.trim() || escolher(t.frases, () => 1, acaso), segundos: tempoPorProduto(troca, base.segundos, p.jeito === 'rapido'), produtos: base.produtos,
      inspiradoEm: [...nossos, ...inspira],
      porque: `${t.nome}, ${seg.nome}: troca com ${NOMES_DAS_TROCAS[troca]}${nossos.length ? ', como um vídeo seu já aprovado' : inspira.length ? `, a partir de ${inspira.length} vídeo${inspira.length > 1 ? 's' : ''} de referência` : ''}.`,
    };
    if (!usadas.has(assinaturaDaReceita(receita))) break;
  }
  return receita;
}

/** A receita vira um estilo do sistema (e fica registrada, então todo lugar que recebe o id já sabe montar o vídeo). */
export function estiloDaReceita(r: ReceitaDeVideo): EstiloDoConcorrente {
  const base = ESTILOS_DOS_CONCORRENTES.find((e) => e.troca === r.troca) ?? ESTILOS_DOS_CONCORRENTES[0];
  const { logosDoSegmento: _semSegmento, ...resto } = base;
  const estilo: EstiloDoConcorrente = {
    ...resto, receita: r, id: r.id, nome: r.nome, descricao: r.porque, logos: [r.logo], entradaDaLogo: r.entrada, fundo: new RegExp(`^${r.palco} `), segundos: Math.max(SEGUNDOS_NO_RAPIDO, r.segundos), balao: r.balao, produtos: r.produtos, frase: r.frase,
    comEncarte: false, // cada produto grande na sua cena: o encarte inteiro parado deixa tudo pequeno
    impacto: { ...base.impacto, modeloDeTexto: r.texto } as EstiloDoConcorrente['impacto'],
  };
  registrarEstilo(estilo);
  return estilo;
}
export const logoDaReceita = (r: ReceitaDeVideo) => LOGOS_DE_PROMOCAO.find((l) => l.id === r.logo) ?? null;
/** o que veio do banco pode ser antigo: só entra o que o motor ainda sabe montar */
export const receitaValida = (r: unknown): r is ReceitaDeVideo => {
  const x = r as Partial<ReceitaDeVideo> | null;
  return !!x && typeof x.id === 'string' && !!x.logo && EXISTE.has(x.logo) && !!x.troca && x.troca in ENTRADAS && !!x.tema && x.tema in TEMAS_DE_VIDEO && !!x.palco && !!x.balao && !!x.entrada && typeof x.segundos === 'number' && typeof x.produtos === 'number';
};

export interface GrupoDeEstilos { nome: string; estilos: { id: string; nome: string; dias: number | null }[] }
const CAMPANHAS = ['saldao', 'queima-de-estoque', 'promocao-do-dia', 'super-ofertas', 'mega-oferta', 'show-de-ofertas', 'preco-baixo', 'semana-de-ofertas', 'fim-de-semana', 'terca-de-ofertas', 'fecha-mes', 'inauguracao', 'geral'];
const DO_SEGMENTO: Record<string, string[]> = { acougue: ['acougue', 'sexta-da-carne'], hortifruti: ['hortifruti'], farmacia: ['farmacia'], padaria: ['padaria'], lanches: ['lanches'], adega: ['adega'], pet: ['pet'], suplementos: ['suplementos'], beleza: ['beleza'] };
/** F-467: a lista de estilos que a pessoa abre em "Modelos de vídeos": campanhas, datas (a mais perto primeiro), mês (o atual primeiro) e segmento (o da loja primeiro) */
export function gruposDeEstilos(segmento: string, hoje = new Date()): GrupoDeEstilos[] {
  const estilo = (id: string, dias: number | null = null) => ({ id, nome: TEMAS_DE_VIDEO[id].nome, dias });
  const datas = new Map<string, number>();
  for (const p of proximasDatas(hoje)) if (TEMAS_DE_VIDEO[p.item.id] && p.dias >= 0 && !datas.has(p.item.id)) datas.set(p.item.id, p.dias);
  const segs = Object.keys(DO_SEGMENTO);
  return [
    { nome: 'Campanhas', estilos: CAMPANHAS.map((id) => estilo(id)) },
    { nome: 'Datas comemorativas', estilos: [...[...datas].sort((a, b) => a[1] - b[1]).map(([id, dias]) => estilo(id, dias)), estilo('fim-de-ano'), estilo('verao')] },
    { nome: 'Mês', estilos: MESES_DO_ANO.map((_, i) => estilo(`mes-${((hoje.getMonth() + i) % 12) + 1}`)) },
    { nome: 'Segmento', estilos: [...segs.filter((x) => x === segmento), ...segs.filter((x) => x !== segmento)].flatMap((x) => DO_SEGMENTO[x]).map((id) => estilo(id)) },
  ];
}
/** F-467: os modelos que abrem ao tocar num nome da lista: primeiro os já aprovados deste estilo, depois um novo por manipulação (nunca dois iguais) */
export function modelosDoEstilo(p: PedidoDeVideo & { tema: string }): ReceitaDeVideo[] {
  const aprovadas = (p.aprovados ?? []).filter((r) => r.tema === p.tema).slice(0, 4);
  const logos = new Set<string>();
  const novas = [...new Set(TEMAS_DE_VIDEO[p.tema].trocas)].map((troca, i) => {
    let r!: ReceitaDeVideo;
    // uma logo diferente em cada cartão, enquanto o estilo tiver logo sobrando
    for (let volta = 0; volta < 12; volta += 1) { r = criarReceita({ ...p, troca, semente: p.semente + i * 101 + volta * 13 }); if (!logos.has(r.logo)) break; }
    logos.add(r.logo);
    return r;
  });
  return [...aprovadas, ...novas];
}
/** o vídeo de amostra do cartão é o do modelo aprovado que tem a mesma manipulação */
export const modeloBaseDaTroca = (troca: TrocaDeImpacto) => ESTILOS_DOS_CONCORRENTES.find((e) => e.troca === troca)!.id;
