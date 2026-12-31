import { type Camada, type Documento } from '../documento';
import { ESTILOS_DE_BALAO, type CoresDaEtiqueta } from '../palco';
import type { ProjetoDeVideo } from './linha';

/**
 * F-487 (pedido do dono): o balão que a pessoa escolheu entra NO LUGAR do balão do modelo, no mesmo ponto da tela e com o
 * mesmo movimento. Vale só quando ela escolheu um diferente do padrão do modelo; senão o desenho aprovado não muda.
 */
type Selo = Extract<Camada, { tipo: 'selo' }>;
type Lugar = { x: number; y: number; w: number; h: number };

export const balaoEscolhido = (balao: string | undefined | null, padrao: string | undefined | null): CoresDaEtiqueta | null =>
  (balao && balao !== padrao ? (ESTILOS_DE_BALAO as Record<string, CoresDaEtiqueta>)[balao] ?? null : null);

/** a forma e as cores do balão, sem mexer nos textos nem no movimento */
export const roupaDoBalao = (c: CoresDaEtiqueta): Partial<Selo> => ({
  formato: c.formato ?? 'placa', realista: undefined, empilhado: c.empilhado ?? false, placa: c.placa, cor: c.de, corFim: c.para, borda: c.borda, aroFora: c.aroFora ?? undefined, aroDentro: c.aroDentro,
  corTexto: c.detalhe, corTopo: c.detalhe, corValor: c.valor, corMoeda: c.moeda, corSufixo: c.sufixo, contornoValor: undefined,
  sombra: { cor: 'rgba(0,0,0,.35)', desfoque: 20, dx: 0, dy: 8 },
} as Partial<Selo>);

/** cada forma precisa da sua proporção: o círculo é quadrado; placa, oval e estrela são deitados */
export function lugarDoBalao(b: Lugar, formato: string | undefined, placa?: string): Lugar {
  const [min, max] = placa ? [0.98, 0.98] : formato === 'circulo' ? [1, 1] : formato === 'estrela' ? [1.25, 1.7] : formato === 'etiqueta' ? [2, 2.4] : [1.55, 2.4];
  let { w, h } = b;
  if (w / h > max) { h = Math.min(h * 1.3, w / max); w = Math.min(w, h * max); } else if (w / h < min) h = w / min;
  return { x: Math.round(b.x + (b.w - w) / 2), y: Math.round(b.y + (b.h - h) / 2), w: Math.round(w), h: Math.round(h) };
}

/** placas que são parte do balão do modelo: saem quando entra o balão da pessoa */
const PLACAS_DO_MODELO = new Set(['Placa de Natal']);

export function comBalaoDaPessoa(p: ProjetoDeVideo, balao: string | undefined | null, padrao: string | undefined | null): ProjetoDeVideo {
  const cores = balaoEscolhido(balao, padrao);
  if (!cores) return p;
  return {
    ...p,
    clipes: p.clipes.map((clipe) => {
      const camadas = clipe.documento?.camadas;
      if (!camadas?.some((c) => c.tipo === 'selo' && /^Preço( \d+)?$/.test(c.nome))) return clipe;
      const placa = camadas.find((c) => PLACAS_DO_MODELO.has(c.nome));
      return {
        ...clipe,
        documento: {
          ...clipe.documento!,
          camadas: camadas.filter((c) => c !== placa).map((c) => (c.tipo === 'selo' && /^Preço( \d+)?$/.test(c.nome)
            ? { ...c, ...roupaDoBalao(cores), topo: c.topo || cores.chamada || '', ...lugarDoBalao(placa ?? c, cores.formato, cores.placa) } as Camada : c)),
        },
      };
    }),
  };
}

/** as peças soltas que formam o balão da Oferta Relâmpago (ela não usa um selo) */
const PECAS_DO_PRECO = /^(Cifrão|Preço|Centavos|Base da unidade|Placa da unidade|Unidade|Preço antigo|Risco.*|Placa do preço antigo|Preço de)$/;
const LADO = { w: 1920, h: 1080, folga: 50 };

/** o pedaço da tela que a peça ocupa de verdade: a caixa do texto é bem maior que as letras */
function espacoDaPeca(c: Camada): Lugar {
  if (c.tipo !== 'texto') return { x: c.x, y: c.y, w: c.w, h: c.h };
  const letras = Math.max(...c.texto.split('\n').map((l) => [...l].reduce((s, x) => s + (/[.,:]/.test(x) ? 0.3 : 0.62), 0)));
  const w = Math.min(c.w, letras * c.tamanho * ((c as { esticaX?: number }).esticaX ?? 1));
  const x = c.alinhamento === 'left' ? c.x : c.alinhamento === 'right' ? c.x + c.w - w : c.x + (c.w - w) / 2;
  return { x, y: c.y, w, h: c.h };
}

/** a peça maior ou menor, com tudo o que mede em pixels acompanhando */
function redimensionar(c: Camada, k: number, dx: number, dy: number): Camada {
  const n = { ...c, x: c.x * k + dx, y: c.y * k + dy, w: c.w * k, h: c.h * k, animacao: undefined } as unknown as Record<string, unknown>;
  for (const m of ['tamanho', 'raio', 'espacamento']) if (typeof n[m] === 'number') n[m] = (n[m] as number) * k;
  const s = n.sombra as { desfoque: number; dx: number; dy: number } | null | undefined;
  if (s && typeof s === 'object') n.sombra = { ...s, desfoque: s.desfoque * k, dx: s.dx * k, dy: s.dy * k };
  for (const m of ['borda', 'contorno']) {
    const b = n[m] as { largura?: number } | null | undefined;
    if (b && typeof b === 'object' && typeof b.largura === 'number') n[m] = { ...b, largura: b.largura * k };
  }
  return n as unknown as Camada;
}

/** F-531 (pedido do dono): só o balão de preço que ESTE vídeo desenha, sem fundo atrás, para o cartão do passo a passo */
export function docDoBalaoDoProjeto(p: ProjetoDeVideo): Documento | null {
  for (const clipe of p.clipes) {
    const camadas = (clipe.documento?.camadas ?? []).filter((c) => c.visivel);
    const selo = camadas.find((c) => c.tipo === 'selo' && /^Preço( \d+)?$/.test(c.nome));
    const pecas = selo ? camadas.filter((c) => c === selo || PLACAS_DO_MODELO.has(c.nome))
      : camadas.some((c) => c.nome === 'Preço') ? camadas.filter((c) => PECAS_DO_PRECO.test(c.nome)) : [];
    if (!pecas.length) continue;
    const l = pecas.map(espacoDaPeca);
    const x = Math.min(...l.map((b) => b.x)), y = Math.min(...l.map((b) => b.y));
    const w = Math.max(...l.map((b) => b.x + b.w)) - x, h = Math.max(...l.map((b) => b.y + b.h)) - y;
    const k = Math.min((LADO.w - 2 * LADO.folga) / w, (LADO.h - 2 * LADO.folga) / h);
    const dx = (LADO.w - w * k) / 2 - x * k, dy = (LADO.h - h * k) / 2 - y * k;
    return { versao: 2, formato: '16:9', fundo: 'transparent', camadas: pecas.map((c) => redimensionar(c, k, dx, dy)) };
  }
  return null;
}
