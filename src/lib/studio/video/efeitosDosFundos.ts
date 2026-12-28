// F-481 (pedido do dono): "os efeitos e as trocas dos fundos dos concorrentes, nos nossos fundos". Cada fundo recriado tem o seu
// efeito parado e a sua troca de cena. Vale só SEM modelo de vídeo (o modelo tem os dele) e nunca troca o que a pessoa escolheu:
// a troca marcada à mão, a entrada do produto e a do preço continuam as dela.
import { chaveCanonica } from '@/lib/tabloide/chave';
import type { AmbienteDoFundo } from '../ambienteDosFundos';
import type { TipoDeAnimacao } from '../animacao';
import { efeitoReal, TAMANHO_DOC, type Camada, type Documento, type FormatoDoc } from '../documento';
import type { OpcoesDoPalco } from '../palco';
import { comTrocasDeImpacto, type ReceitaDaTroca, type TrocaDeImpacto } from './modelosDeVideo';
import { duracaoDoClipe, transicaoEntre, type ProjetoDeVideo, type TipoDeTransicao } from './linha';

export interface EfeitosDoFundo {
  ambiente?: AmbienteDoFundo;
  /** a filmagem real de brasas subindo */
  brasas?: boolean;
  /** a troca desenhada (transicoesPro) e quanto ela dura */
  troca?: { tipo: TipoDeTransicao; duracao: number };
  /** ou a troca com filmagem real por cima (fogo, energia, cacos) */
  filmagem?: TrocaDeImpacto | ReceitaDaTroca;
  produto?: TipoDeAnimacao; preco?: TipoDeAnimacao;
}
const CACOS: ReceitaDaTroca = { efeito: 'vidro-estilhacos', pico: 0.5, velocidade: 1.6, escala: 1.8, mistura: 'screen', tipo: 'zoom-blur', nome: 'Cacos na troca' };

export const EFEITOS_DOS_FUNDOS: Record<string, EfeitosDoFundo> = {
  'natal-laranja': { ambiente: { tipo: 'ouro-piscando' }, troca: { tipo: 'tranco-dourado', duracao: 0.55 }, preco: 'chegar-gigante' },
  'natal-painel-vermelho': { ambiente: { tipo: 'ouro-piscando' }, troca: { tipo: 'chuva-de-ouro', duracao: 0.6 }, produto: 'pular-girando' },
  'natal-verde': { ambiente: { tipo: 'ouro-caindo' }, troca: { tipo: 'coluna-de-luz', duracao: 0.6 } },
  'amarelo-fitas': { ambiente: { tipo: 'poucos-pontos' }, troca: { tipo: 'faixa-vermelha', duracao: 0.55 } },
  'preto-sirene': { ambiente: { tipo: 'sirene' }, brasas: true, troca: { tipo: 'clarao-quente', duracao: 0.5 } },
  'oferta-maluca': { troca: { tipo: 'portas-brancas', duracao: 0.6 } },
  'black-corredor-vermelho': { ambiente: { tipo: 'led', cor: '#ff1a1a' }, brasas: true, filmagem: 'fogo' },
  'black-palco-azul': { ambiente: { tipo: 'led', cor: '#1f6bff' }, filmagem: 'energia' },
  'black-fogo-fitas': { brasas: true, filmagem: 'explosao' },
  'industrial-anel-led': { ambiente: { tipo: 'led', cor: '#ff7a1a' }, brasas: true, filmagem: 'energia' },
  'semana-imbativel-carbono': { ambiente: { tipo: 'led', cor: '#ff1a1a' }, brasas: true, filmagem: CACOS },
  'black-tubo-vermelho': { brasas: true, filmagem: 'explosao' },
};
/** os dois tipos do mesmo fundo (…-1 e …-2) usam os mesmos efeitos */
export const efeitosDoFundo = (id?: string | null): EfeitosDoFundo | null => {
  const chave = (id ?? '').replace(/-[12]$/, '');
  return Object.keys(EFEITOS_DOS_FUNDOS).includes(chave) ? EFEITOS_DOS_FUNDOS[chave] : null;
};

export function comEfeitosDoFundo(p: ProjetoDeVideo, fundoId: string | null | undefined, opcoes: OpcoesDoPalco, formato: FormatoDoc): ProjetoDeVideo {
  const e = efeitosDoFundo(fundoId), m = opcoes.movimento;
  if (!e || m?.impacto?.desligado) return p;
  const { w: W, h: H } = TAMANHO_DOC[formato];
  const particulas = m?.impacto?.estrelas !== false; // quem desligou as partículas continua sem elas
  const ajustes = opcoes.ajustes?.[formato] ?? {};
  const daPessoa = (nome: string) => !!m?.transicao || !!m?.transicoes?.[chaveCanonica(nome)];
  const entrada = (c: Camada, nome: string, tipo: TipoDeAnimacao | undefined, escolhida: unknown): Camada =>
    tipo && !escolhida && c.nome === nome && c.animacao && !(ajustes[nome] as Partial<Camada> | undefined)?.animacao ? { ...c, animacao: { ...c.animacao, tipo } } : c;
  const noDoc = (d: Documento, k: number): Documento => {
    const camadas = d.camadas.map((c) => entrada(entrada(c, 'Produto', e.produto, m?.produto), 'Preço', e.preco, m?.preco));
    if (!particulas) return { ...d, camadas };
    const iFundo = camadas.findIndex((c) => c.nome === 'Fundo oficial' || c.nome === 'Fundo');
    if (e.brasas) camadas.splice(iFundo + 1, 0, { ...efeitoReal('Brasas do cenário', 'brasas', 0, 0, W, H, { repetir: true, mistura: 'lighter', opacidade: 0.85 }), id: `fundo-brasas-${k}` });
    return { ...d, camadas, efeitos: { ...d.efeitos, estrelas: false, ...(e.ambiente ? { ambiente: e.ambiente } : {}) } };
  };
  const clipes = p.clipes.map((c, k) => (c.documento ? { ...c, documento: noDoc(c.documento, k) } : c));
  if (e.filmagem) return comTrocasDeImpacto({ ...p, clipes }, e.filmagem, formato, (k) => daPessoa(p.clipes[k].nome));
  if (!e.troca) return { ...p, clipes };
  const troca = e.troca;
  // a troca do fundo dura mais que a padrão: a cena que sai ganha a diferença, e tudo o que vem depois (falas e sons) fica no lugar
  for (let k = 0; k < clipes.length - 1; k++) {
    const a = clipes[k];
    if (!a.documento || !clipes[k + 1].documento || a.transicao.tipo === 'corte' || daPessoa(a.nome)) continue;
    const antes = transicaoEntre(clipes, k);
    clipes[k] = { ...a, transicao: { ...troca } };
    const mais = transicaoEntre(clipes, k) - antes, d = +(duracaoDoClipe(a) + mais).toFixed(3);
    if (mais > 0) clipes[k] = { ...clipes[k], duracao: d, ...(a.documento.video ? { documento: { ...a.documento, video: { ...a.documento.video, duracao: d } } } : {}) };
  }
  return { ...p, clipes };
}
