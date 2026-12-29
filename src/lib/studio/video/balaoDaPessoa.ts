import type { Camada } from '../documento';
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
