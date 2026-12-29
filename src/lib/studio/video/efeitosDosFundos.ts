/**
 * F-481 — os efeitos e as trocas de cada fundo ultrarrealista (os dois tipos do mesmo fundo usam os mesmos).
 * Vale quando o cliente usa o fundo SEM um modelo de vídeo; o que ele escolheu à mão nunca é trocado.
 */
import type { EfeitoDeTela, IdEfeitoDeTela } from '@/lib/studio/efeitosDeTela';
import type { Camada, FormatoDoc } from '@/lib/studio/documento';
import type { MovimentoDoPalco, OpcoesDoPalco } from '@/lib/studio/palco';
import type { TipoDeAnimacao } from '@/lib/studio/animacao';
import type { ProjetoDeVideo, TipoDeTransicao } from '@/lib/studio/video/linha';
import { efeitoReal, TAMANHO_DOC } from '@/lib/studio/documento';
import { inicios } from '@/lib/studio/video/linha';

interface EfeitosDoFundo { troca: TipoDeTransicao; luzes: Array<[IdEfeitoDeTela, number]>; brasas?: number; /** como o produto e o preço entram (só se o cliente não escolheu outra entrada) */ produto?: TipoDeAnimacao; preco?: TipoDeAnimacao }
const EFEITOS_DOS_FUNDOS: Record<string, EfeitosDoFundo> = {
  'natal-laranja': { troca: 'chicote-vertical', luzes: [['pontos-de-luz', 0.8], ['estrelas-piscando', 1]], preco: 'chegar-gigante' },
  'natal-painel-vermelho': { troca: 'chuva-de-luz', luzes: [['pontos-de-luz', 1], ['estrelas-piscando', 0.6]], produto: 'pular-girando' },
  'natal-verde': { troca: 'coluna-de-luz', luzes: [['pontos-de-luz', 1.3]] },
  'amarelo-fitas': { troca: 'faixa-diagonal', luzes: [['estrelas-piscando', 0.6]] },
  'preto-sirene': { troca: 'clarao-de-sirene', luzes: [['luz-de-sirene', 1]], brasas: 0.75 },
  'oferta-maluca': { troca: 'portas-brancas', luzes: [['estrelas-piscando', 0.8]] },
};

/** a luz precisa de mais tempo que a fita (0,3 s); a cena que sai dura esse tanto a mais, e nada muda de hora (sons, locução) */
const DURACAO_DA_LUZ = 0.65;

export const efeitosDoFundo = (id?: string | null) => (id ? EFEITOS_DOS_FUNDOS[id.replace(/-[12]$/, '')] ?? null : null);

export function comEfeitosDoFundo(p: ProjetoDeVideo, fundoId: string | undefined, movimento: MovimentoDoPalco | undefined, formato: FormatoDoc, ajustes?: OpcoesDoPalco['ajustes']): ProjetoDeVideo {
  const e = efeitosDoFundo(fundoId);
  if (!e) return p;
  const { w: W, h: H } = TAMANHO_DOC[formato];
  // 'faixa' é o padrão do palco: só ela dá lugar à troca do fundo, e só se o cliente não a escolheu
  const doCliente = !!movimento?.transicao || Object.values(movimento?.transicoes ?? {}).includes('faixa');
  const entrada = (c: Camada): Camada => {
    const tipo = c.nome === 'Produto' && !movimento?.produto ? e.produto : c.nome === 'Preço' && !movimento?.preco ? e.preco : undefined;
    return tipo && c.animacao && !(ajustes?.[formato]?.[c.nome] as Partial<Camada> | undefined)?.animacao ? { ...c, animacao: { ...c.animacao, tipo } } : c;
  };
  const t0 = inicios(p.clipes);
  const clipes = p.clipes.map((c, i) => {
    if (!c.documento) return c;
    const camadas = c.documento.camadas.map(entrada);
    // a luz continua de onde estava na cena anterior: sem pulo na troca
    const tela: EfeitoDeTela[] = e.luzes.map(([efeito, forca]) => ({ efeito, em: -t0[i], dur: 600, forca }));
    if (e.brasas) {
      const q = Math.max(W, H * 9 / 16), fundo = camadas.findIndex((x) => x.nome === 'Fundo oficial');
      camadas.splice(fundo + 1, 0, { ...efeitoReal('Brasas', 'brasas', Math.round((W - q) / 2), 0, Math.round(q), H, { repetir: true, mistura: 'screen' }), opacidade: e.brasas });
    }
    const troca = c.transicao && c.transicao.tipo === 'faixa' && !doCliente ? c.transicao : null, soma = troca ? Math.max(0, DURACAO_DA_LUZ - troca.duracao) : 0;
    return {
      ...c, duracao: c.duracao + soma, transicao: troca ? { ...troca, tipo: e.troca, duracao: troca.duracao + soma } : c.transicao,
      documento: { ...c.documento, camadas, efeitos: { ...c.documento.efeitos, tela: [...(c.documento.efeitos?.tela ?? []), ...tela] } },
    };
  });
  return { ...p, clipes };
}
