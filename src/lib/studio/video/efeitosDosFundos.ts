/**
 * F-481 — os efeitos e as trocas de cada fundo ultrarrealista (os dois tipos do mesmo fundo usam os mesmos).
 * Vale quando o cliente usa o fundo SEM um modelo de vídeo; o que ele escolheu à mão nunca é trocado.
 */
import type { EfeitoDeTela, IdEfeitoDeTela } from '@/lib/studio/efeitosDeTela';
import type { MovimentoDoPalco } from '@/lib/studio/palco';
import type { ProjetoDeVideo, TipoDeTransicao } from '@/lib/studio/video/linha';
import type { CamadaEfeito, FormatoDoc } from '@/lib/studio/documento';
import { efeitoReal, TAMANHO_DOC } from '@/lib/studio/documento';
import { inicios } from '@/lib/studio/video/linha';

interface EfeitosDoFundo { troca: TipoDeTransicao; luzes: Array<[IdEfeitoDeTela, number]>; brasas?: number; golpe?: Golpe }
/** F-482: fogo ou energia de verdade na tela toda durante a troca. `pico` = segundo da filmagem em que ela mais cobre; `antes` = quanto sobe antes do pico */
interface Golpe { efeito: string; pico: number; antes: number; velocidade: number; escala: number; extra?: Partial<CamadaEfeito> }
const PAREDE_DE_FOGO: Golpe = { efeito: 'parede-de-fogo', pico: 1.52, antes: 0.4, velocidade: 1.6, escala: 1, extra: { ancora: 'baixo', esticado: 2.2, densa: 2 } };
const EXPLOSAO: Golpe = { efeito: 'explosao-fogo', pico: 1.5, antes: 0.35, velocidade: 2.4, escala: 1.45 };
const ENERGIA: Golpe = { efeito: 'onda-de-energia', pico: 0.5, antes: 0.2, velocidade: 2.2, escala: 2.4, extra: { mistura: 'lighter', opacidade: 0.65 } };
const EFEITOS_DOS_FUNDOS: Record<string, EfeitosDoFundo> = {
  'natal-laranja': { troca: 'chicote-vertical', luzes: [['pontos-de-luz', 0.8], ['estrelas-piscando', 1]] },
  'natal-painel-vermelho': { troca: 'chuva-de-luz', luzes: [['pontos-de-luz', 1], ['estrelas-piscando', 0.6]] },
  'natal-verde': { troca: 'coluna-de-luz', luzes: [['pontos-de-luz', 1.3]] },
  'amarelo-fitas': { troca: 'faixa-diagonal', luzes: [['estrelas-piscando', 0.6]] },
  'preto-sirene': { troca: 'clarao-de-sirene', luzes: [['luz-de-sirene', 1]], brasas: 0.75 },
  'oferta-maluca': { troca: 'portas-brancas', luzes: [['estrelas-piscando', 0.8]] },
  // fundos 31 a 36 (F-482)
  'black-corredor-vermelho': { troca: 'clarao-de-sirene', golpe: PAREDE_DE_FOGO, luzes: [['luz-de-sirene', 0.45]], brasas: 0.6 },
  'black-palco-azul': { troca: 'cai-do-ceu', golpe: ENERGIA, luzes: [['pontos-de-luz', 0.7]] },
  'black-fogo-fitas': { troca: 'queimar-filme', golpe: EXPLOSAO, luzes: [], brasas: 0.9 },
  'industrial-anel-led': { troca: 'zoom-blur', golpe: ENERGIA, luzes: [['pontos-de-luz', 1]], brasas: 0.4 },
  'semana-imbativel-carbono': { troca: 'giro-chicote', golpe: EXPLOSAO, luzes: [], brasas: 0.9 },
  'black-tubo-vermelho': { troca: 'queimar-filme', golpe: PAREDE_DE_FOGO, luzes: [['luz-de-sirene', 0.35]], brasas: 0.9 },
};

/** a luz precisa de mais tempo que a fita (0,3 s); a cena que sai dura esse tanto a mais, e nada muda de hora (sons, locução) */
const DURACAO_DA_LUZ = 0.65;

export const efeitosDoFundo = (id?: string | null) => (id ? EFEITOS_DOS_FUNDOS[id.replace(/-[12]$/, '')] ?? null : null);

export function comEfeitosDoFundo(p: ProjetoDeVideo, fundoId: string | undefined, movimento: MovimentoDoPalco | undefined, formato: FormatoDoc): ProjetoDeVideo {
  const e = efeitosDoFundo(fundoId);
  if (!e) return p;
  const { w: W, h: H } = TAMANHO_DOC[formato];
  // 'faixa' é o padrão do palco: só ela dá lugar à troca do fundo, e só se o cliente não a escolheu
  const doCliente = !!movimento?.transicao || Object.values(movimento?.transicoes ?? {}).includes('faixa');
  const t0 = inicios(p.clipes);
  const vaiTrocar = (c?: ProjetoDeVideo['clipes'][number]) => (c?.transicao && c.transicao.tipo === 'faixa' && !doCliente ? c.transicao : null);
  /** a mesma filmagem nas duas cenas, no mesmo ponto: o fogo sobe na que sai e termina na que entra, sem emenda */
  const doGolpe = (g: Golpe, id: string, inicio: number, desde: number, duracao: number) => {
    const w = Math.round(W * g.escala), h = Math.round(H * g.escala);
    return { ...efeitoReal('Troca (efeito)', g.efeito, Math.round((W - w) / 2), Math.round((H - h) / 2), w, h, { velocidade: g.velocidade, ...g.extra, inicio, desde: Math.max(0, desde), duracao }), id };
  };
  const clipes = p.clipes.map((c, i) => {
    if (!c.documento) return c;
    const camadas = [...c.documento.camadas];
    // a luz continua de onde estava na cena anterior: sem pulo na troca
    const tela: EfeitoDeTela[] = e.luzes.map(([efeito, forca]) => ({ efeito, em: -t0[i], dur: 600, forca }));
    if (e.brasas) {
      const q = Math.max(W, H * 9 / 16), fundo = camadas.findIndex((x) => x.nome === 'Fundo oficial');
      camadas.splice(fundo + 1, 0, { ...efeitoReal('Brasas', 'brasas', Math.round((W - q) / 2), 0, Math.round(q), H, { repetir: true, mistura: 'screen' }), opacidade: e.brasas });
    }
    const g = e.golpe, meio = DURACAO_DA_LUZ / 2;
    if (g && vaiTrocar(c) && i + 1 < p.clipes.length) camadas.push(doGolpe(g, `golpe-${i}-sai`, Math.max(0, t0[i + 1] - t0[i] + meio - g.antes), g.pico - g.antes * g.velocidade, g.antes + meio));
    if (g && i > 0 && vaiTrocar(p.clipes[i - 1])) camadas.push(doGolpe(g, `golpe-${i}-entra`, 0, g.pico - meio * g.velocidade, meio + 0.55));
    const troca = vaiTrocar(c), soma = troca ? Math.max(0, DURACAO_DA_LUZ - troca.duracao) : 0;
    return {
      ...c, duracao: c.duracao + soma, transicao: troca ? { ...troca, tipo: e.troca, duracao: troca.duracao + soma } : c.transicao,
      documento: { ...c.documento, camadas, efeitos: { ...c.documento.efeitos, tela: [...(c.documento.efeitos?.tela ?? []), ...tela] } },
    };
  });
  return { ...p, clipes };
}
