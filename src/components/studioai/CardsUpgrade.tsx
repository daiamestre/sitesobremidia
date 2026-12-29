import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, MonitorPlay } from 'lucide-react';

const CSS = `@keyframes sm-faixa{0%{transform:translateX(-120%) skewX(-18deg)}60%,100%{transform:translateX(320%) skewX(-18deg)}}
@keyframes sm-troca{0%,30%{opacity:1}38%,92%{opacity:0}100%{opacity:1}}
@keyframes sm-onda{0%{transform:scale(.5);opacity:.9}100%{transform:scale(2.4);opacity:0}}
.sm-faixa{animation:sm-faixa 4.5s ease-in-out infinite}.sm-troca{animation:sm-troca 9s linear infinite}.sm-onda{animation:sm-onda 2.4s ease-out infinite}
@media (prefers-reduced-motion:reduce){.sm-faixa,.sm-troca,.sm-onda{animation:none}.sm-faixa{opacity:0}}`;

const CAPAS = ['encarte-explosivo', 'explosao-de-fogo', 'festa-de-ofertas'];

/** TV desenhada em que passam as capas dos modelos do próprio Studio. */
export function TvAnimada({ className = '' }: { className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden>
      <style>{CSS}</style>
      <div className="relative aspect-[9/14] overflow-hidden rounded-lg border-[3px] border-[#0b0320] bg-black ring-1 ring-white/25">
        {CAPAS.map((c, i) => <img key={c} src={`/studio/capas/modelo-video-${c}.jpg`} alt="" loading="lazy" className="sm-troca absolute inset-0 h-full w-full object-cover" style={{ animationDelay: `${i * 3 - 9}s`, opacity: i ? 0 : 1 }} />)}
        <span className="sm-faixa absolute inset-y-0 left-0 w-1/3 bg-white/20" />
      </div>
    </div>
  );
}

function Pontos() {
  return (
    <div className="relative h-24 w-20 shrink-0" aria-hidden>
      {[[12, 14], [46, 34], [18, 62]].map(([x, y], i) => (
        <span key={i} className="absolute" style={{ left: x, top: y }}>
          <span className="sm-onda absolute inset-0 rounded-full bg-[#FFD400]/60" style={{ animationDelay: `${i * 0.8}s` }} />
          <MapPin className="relative h-6 w-6 fill-[#FFD400] text-[#22004A]" />
        </span>
      ))}
    </div>
  );
}

/** Os dois convites do upgrade: ter a própria tela e anunciar nos pontos parceiros. */
export function CardsUpgrade({ compacto = false, onAbrir }: { compacto?: boolean; onAbrir?: () => void }) {
  const caixa = 'group flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD400]';
  return (
    <div className={compacto ? 'space-y-3' : 'grid gap-4 md:grid-cols-2'} data-testid="cards-upgrade">
      <Link to="/studio/telas" onClick={onAbrir} className={`${caixa} border-[#8A2EFF]/50 bg-[#3a0f8f]`}>
        <TvAnimada className={compacto ? 'w-14 shrink-0' : 'w-20 shrink-0'} />
        <span className="min-w-0">
          <span className={`block font-extrabold leading-tight text-white ${compacto ? 'text-sm' : 'text-lg'}`}>Publique suas mídias em telas da Sobre Mídia</span>
          {!compacto && <span className="mt-1 block text-sm text-[#d9c2ff]">Crie a tela da sua loja e troque as ofertas daqui mesmo.</span>}
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#FFD400]"><MonitorPlay className="h-4 w-4" />Criar minha tela<ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
        </span>
      </Link>
      <Link to="/studio/telas#parceiros" onClick={onAbrir} className={`${caixa} border-[#FFD400]/40 bg-[#22004A]`}>
        <Pontos />
        <span className="min-w-0">
          <span className={`block font-extrabold leading-tight text-white ${compacto ? 'text-sm' : 'text-lg'}`}>Anuncie nas telas da Sobre Mídia na sua região</span>
          {!compacto && <span className="mt-1 block text-sm text-[#d9c2ff]">Escolha os pontos parceiros e apareça onde o seu cliente passa.</span>}
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#FFD400]">Ver pontos parceiros<ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
        </span>
      </Link>
    </div>
  );
}
