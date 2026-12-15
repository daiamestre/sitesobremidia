/**
 * Tela de entrada (sobremidias.com.br) com a vitrine do Studio (F-426):
 * banner com 3 TVs passando as artes como o Player + carrossel infinito em 16:9 e 9:16.
 * Só modelos prontos do build (montarPastas([])): nada de consulta ao banco para quem não entrou,
 * e as miniaturas são arquivos estáticos do site.
 */
import { useMemo, type ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { Carrossel, TvEmLoop } from '@/components/studio/Vitrines';
import '@/components/studio/studio-efeitos.css';
import { montarPastas } from '@/lib/studioai/modelos';
import { intercalarPorSegmento } from '@/lib/studio/miniaturas';
import { MODELOS, type ModeloDeArte } from '@/lib/studio/modelos';
import { BLACK_FRIDAY } from '@/lib/studio/pastas';

/** Mesma divisão do Studio: até 30 modelos em 3 TVs de 10; a Black Friday abre a TV em pé. */
function vitrine(base: ModeloDeArte[]): [ModeloDeArte[], ModeloDeArte[], ModeloDeArte[]] {
  const bf = base.find((m) => m.id === BLACK_FRIDAY.id);
  const l: [ModeloDeArte[], ModeloDeArte[], ModeloDeArte[]] = [[], [], []];
  base.filter((m) => m !== bf).slice(0, 30).forEach((m, i) => l[i % 3].push(m));
  if (bf) l[2] = [bf, ...l[2]].slice(0, 10);
  return l;
}

export function BannerDaEntrada({ children }: { children: ReactNode }) {
  const { tvs, horizontal, vertical, total } = useMemo(() => {
    const todos = montarPastas([]).flatMap((p) => p.modelos);
    const base = intercalarPorSegmento(todos.length ? todos : MODELOS);
    return { tvs: vitrine(base), horizontal: base, vertical: [...base].reverse(), total: base.length };
  }, []);

  return (
    <div className="space-y-4">
      <section className="sm-borda-viva relative overflow-hidden rounded-2xl p-5 sm:p-8" data-testid="entrada-banner">
        <div className="relative grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10">
          <div className="min-w-0">{children}</div>
          <div className="relative flex items-end justify-center gap-2.5 pb-4" aria-label="Exemplos de artes rodando nas telas">
            <TvEmLoop modelos={tvs[0]} formato="16:9" className="sm-tv w-[38%] rounded-lg" />
            <TvEmLoop modelos={tvs[1]} formato="16:9" atraso={1500} className="sm-tv z-10 w-[44%] rounded-lg" />
            <TvEmLoop modelos={tvs[2]} formato="9:16" atraso={3000} className="sm-tv w-[18%] rounded-lg" />
            <div aria-hidden className="absolute bottom-0 left-[6%] right-[6%] h-2.5 rounded-full bg-gradient-to-r from-transparent via-[#B04DFF] to-transparent blur-sm" />
          </div>
        </div>
      </section>

      <section aria-label="Modelos do Studio em movimento" className="space-y-1 overflow-hidden rounded-2xl border border-white/5 bg-[#0d0424]/70 py-3" data-testid="entrada-carrossel">
        <p className="flex items-center gap-2 px-4 text-xs font-semibold text-slate-300">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FFD400]" />
          {total} modelos prontos no Sobre Mídia Studio · deslize para acelerar
        </p>
        <Carrossel modelos={horizontal} formato="16:9" direcao={-1} largura={220} rotulo="Modelos em 16:9" />
        <Carrossel modelos={vertical} formato="9:16" direcao={1} largura={118} rotulo="Modelos em 9:16" />
      </section>
    </div>
  );
}

export default BannerDaEntrada;
