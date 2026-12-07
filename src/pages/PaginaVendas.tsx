/**
 * Página de vendas pública (/conheca) — onda 10.8, no visual do SOBRE MÍDIA Studio.
 * Vídeo que não pausa: sem controles, sem pausa no clique, sem avançar; começa mudo e
 * "Clique para ouvir" recomeça do zero com som. Se a aba sair de vista, espera e continua.
 * O botão do WhatsApp aparece no momento da oferta e leva o código do lead e a origem.
 * Eventos (visita, play, som, 25/50/75/100%, cta) vão para fn_registrar_evento_vendas (melhor esforço).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BarChart3, CheckCircle2, ChevronDown, Clapperboard, MessageCircle, MonitorPlay,
  Sparkles, Tv, Volume2, Wand2, Zap,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PAGINA_VENDAS, codigoDoLead, linkWhatsApp, origemDaUrl } from '@/config/paginaVendas';

type Evento = 'visita' | 'play' | 'som' | 'p25' | 'p50' | 'p75' | 'p100' | 'cta';

const GRADIENTE = 'bg-gradient-to-r from-[#B04DFF] via-[#8A2EFF] to-[#5D1BFF]';
const BRILHO = 'shadow-[0_0_24px_rgba(138,46,255,0.55)]';

const RECURSOS = [
  { icone: Tv, titulo: 'Suas telas num painel só', texto: 'Cadastre as TVs, monte a programação e mude tudo de qualquer lugar, pelo celular.' },
  { icone: Wand2, titulo: 'Studio cria a arte por você', texto: 'Encartes, ofertas e logos no padrão da sua marca, em minutos e sem designer.' },
  { icone: Clapperboard, titulo: 'Vídeos prontos', texto: 'Vídeos de oferta e institucionais gerados pelo próprio sistema, no formato da tela.' },
  { icone: Sparkles, titulo: 'Conteúdo automático', texto: 'Notícias, loterias, campeonatos e datas que se atualizam sozinhos e prendem o olhar.' },
  { icone: MonitorPlay, titulo: 'Player que não para', texto: 'Aplicativo Android para TV que toca 24 horas e continua mesmo se a internet cair.' },
  { icone: BarChart3, titulo: 'Prova de exibição', texto: 'Relatório do que passou em cada tela, para mostrar ao anunciante o que ele pagou.' },
];

const PASSOS = [
  { n: '1', titulo: 'Fale com a gente no WhatsApp', texto: 'Conte o seu segmento e quantas telas quer usar.' },
  { n: '2', titulo: 'A gente instala e configura', texto: 'O aplicativo vai na TV e a sua primeira programação já sai pronta.' },
  { n: '3', titulo: 'Suas telas começam a vender', texto: 'Você troca ofertas quando quiser e acompanha tudo pelo painel.' },
];

const PERGUNTAS = [
  { p: 'Preciso comprar uma TV especial?', r: 'Não. Funciona em TV com Android ou com um aparelho Android ligado na TV que você já tem.' },
  { p: 'Preciso saber mexer com design?', r: 'Não. O Studio monta a arte e o vídeo com a sua marca; você só confere e publica.' },
  { p: 'E se a internet cair?', r: 'O Player guarda a programação no aparelho e continua tocando. Quando a internet volta, ele atualiza sozinho.' },
  { p: 'Posso vender espaço nas minhas telas?', r: 'Pode. O sistema tem área de anunciantes, contratos e relatório de exibição para cada um.' },
  { p: 'Quanto custa?', r: 'Depende do número de telas e do plano. Chame no WhatsApp que a gente passa o valor certo para o seu caso.' },
];

export default function PaginaVendas() {
  const { search } = useLocation();
  const codigo = useMemo(() => codigoDoLead(), []);
  const { origem, utm } = useMemo(() => origemDaUrl(search), [search]);
  const { whatsapp, videoUrl, ctaAposSegundos } = PAGINA_VENDAS;

  const videoRef = useRef<HTMLVideoElement>(null);
  const maxVisto = useRef(0);
  const enviados = useRef(new Set<Evento>());
  const [comSom, setComSom] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [ctaLiberado, setCtaLiberado] = useState(!videoUrl);
  const [aberta, setAberta] = useState<number | null>(0);

  const registrar = useCallback((evento: Evento, segundos = 0) => {
    if (enviados.current.has(evento)) return;
    enviados.current.add(evento);
    // Melhor esforço: a página funciona mesmo se a função ainda não existir no banco.
    try {
      const rpc = supabase.rpc.bind(supabase) as unknown as (f: string, a: Record<string, unknown>) => PromiseLike<unknown>;
      Promise.resolve(rpc('fn_registrar_evento_vendas', {
        p_codigo: codigo, p_evento: evento, p_origem: origem, p_utm: utm, p_segundos: Math.round(segundos),
      })).catch(() => undefined);
    } catch { /* sem banco: segue a página */ }
  }, [codigo, origem, utm]);

  useEffect(() => {
    document.title = 'SOBRE MÍDIA — telas que vendem sozinhas';
    registrar('visita');
  }, [registrar]);

  // Espera quando a aba sai de vista e continua quando volta.
  useEffect(() => {
    const aoMudar = () => {
      const v = videoRef.current;
      if (!v) return;
      if (document.hidden) v.pause();
      else if (!v.ended) void v.play().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', aoMudar);
    return () => document.removeEventListener('visibilitychange', aoMudar);
  }, []);

  const aoTempo = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    if (v.currentTime > maxVisto.current) maxVisto.current = v.currentTime;
    const pct = v.currentTime / v.duration;
    setProgresso(pct);
    if (comSom) {
      if (pct >= 0.25) registrar('p25', v.currentTime);
      if (pct >= 0.5) registrar('p50', v.currentTime);
      if (pct >= 0.75) registrar('p75', v.currentTime);
    }
    if (comSom && maxVisto.current >= ctaAposSegundos) setCtaLiberado(true);
  };

  // Sem avançar: se tentarem pular, volta para o ponto já assistido.
  const aoBuscar = () => {
    const v = videoRef.current;
    if (v && v.currentTime > maxVisto.current + 1) v.currentTime = maxVisto.current;
  };

  // Sem pausar: se o navegador pausar por conta própria com a aba visível, retoma.
  const aoPausar = () => {
    const v = videoRef.current;
    if (v && !v.ended && !document.hidden) void v.play().catch(() => undefined);
  };

  const ouvir = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    maxVisto.current = 0;
    v.muted = false;
    setComSom(true);
    void v.play().catch(() => undefined);
    registrar('play');
    registrar('som');
  };

  const aoTerminar = () => {
    registrar('p100', videoRef.current?.duration ?? 0);
    setCtaLiberado(true);
  };

  const hrefWhats = whatsapp ? linkWhatsApp(whatsapp, codigo, origem) : '';
  const clicarCta = () => registrar('cta', maxVisto.current);

  const BotaoWhats = ({ grande = false }: { grande?: boolean }) => (
    hrefWhats ? (
      <a
        href={hrefWhats}
        target="_blank"
        rel="noopener noreferrer"
        onClick={clicarCta}
        className={`inline-flex items-center justify-center gap-2 rounded-2xl ${GRADIENTE} ${BRILHO} font-bold text-white transition hover:brightness-110 ${grande ? 'px-8 py-4 text-lg' : 'px-6 py-3 text-base'}`}
      >
        <MessageCircle className="h-5 w-5" /> Quero falar no WhatsApp
      </a>
    ) : (
      <span className={`inline-flex items-center justify-center gap-2 rounded-2xl border border-[#8A2EFF]/50 bg-white/5 font-semibold text-slate-300 ${grande ? 'px-8 py-4 text-lg' : 'px-6 py-3 text-base'}`}>
        <MessageCircle className="h-5 w-5" /> WhatsApp em configuração
      </span>
    )
  );

  return (
    <div className="min-h-screen bg-[#07040f] text-white">
      {/* Topo */}
      <header className="border-b border-white/5">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="leading-none">
            <div className="text-lg font-black tracking-tight">SOBRE MÍDIA</div>
            <div className="mt-1 text-[11px] font-bold tracking-[0.42em] text-[#B04DFF]">STUDIO</div>
          </div>
          <span className="hidden text-sm text-slate-400 sm:block">Mídia indoor que vende</span>
        </div>
      </header>

      {/* Herói + vídeo */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-[420px] max-w-3xl rounded-full bg-[#8A2EFF]/25 blur-[120px]" />
        <div className="relative mx-auto max-w-4xl px-4 pb-10 pt-10 text-center sm:pt-14">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#8A2EFF]/40 bg-[#8A2EFF]/10 px-3 py-1 text-xs font-semibold text-[#d9b8ff]">
            <Zap className="h-3.5 w-3.5" /> Assista com som até o final
          </p>
          <h1 className="text-3xl font-black leading-[1.08] tracking-tight sm:text-5xl">
            Transforme as TVs do seu negócio em{' '}
            <span className="bg-gradient-to-r from-[#B04DFF] to-[#7d5cff] bg-clip-text text-transparent">vendedores 24 horas</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
            Arte, vídeo e programação das suas telas prontos em minutos — sem designer e sem complicação.
          </p>

          <div className={`relative mx-auto mt-8 aspect-video w-full overflow-hidden rounded-2xl border border-[#8A2EFF]/40 bg-black ${BRILHO}`}>
            {videoUrl ? (
              <>
                <video
                  ref={videoRef}
                  src={videoUrl}
                  className="pointer-events-none h-full w-full object-cover"
                  autoPlay
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  controlsList="nodownload noplaybackrate noremoteplayback"
                  onContextMenu={(e) => e.preventDefault()}
                  onTimeUpdate={aoTempo}
                  onSeeking={aoBuscar}
                  onPause={aoPausar}
                  onEnded={aoTerminar}
                />
                {!comSom && (
                  <button
                    type="button"
                    onClick={ouvir}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 text-white"
                  >
                    <span className={`flex h-20 w-20 items-center justify-center rounded-full ${GRADIENTE} ${BRILHO}`}>
                      <Volume2 className="h-9 w-9" />
                    </span>
                    <span className="text-lg font-bold">Clique para ouvir</span>
                    <span className="text-sm text-slate-300">O vídeo começa do início, com som</span>
                  </button>
                )}
                <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                  <div className={`h-full ${GRADIENTE} transition-[width] duration-500`} style={{ width: `${Math.round(progresso * 100)}%` }} />
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-slate-300">
                <Clapperboard className="h-12 w-12 text-[#B04DFF]" />
                <p className="text-lg font-bold text-white">Vídeo de apresentação em gravação</p>
                <p className="max-w-md text-sm">Enquanto isso, fale com a gente no WhatsApp e veja o sistema funcionando ao vivo.</p>
              </div>
            )}
          </div>

          <div className={`mt-8 transition-all duration-700 ${ctaLiberado ? 'opacity-100' : 'pointer-events-none h-0 overflow-hidden opacity-0'}`}>
            <BotaoWhats grande />
            <p className="mt-3 text-xs text-slate-400">Atendimento na hora · seu código: <b className="text-slate-200">{codigo}</b></p>
          </div>
        </div>
      </section>

      {/* Recursos */}
      <section className="border-t border-white/5 bg-[#0b0618]">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-center text-2xl font-black tracking-tight sm:text-3xl">Tudo o que as suas telas precisam, num sistema só</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RECURSOS.map(({ icone: Icone, titulo, texto }) => (
              <div key={titulo} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <span className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${GRADIENTE}`}>
                  <Icone className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-bold">{titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 passos */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-5xl px-4 py-14">
          <h2 className="text-center text-2xl font-black tracking-tight sm:text-3xl">Como começar em 3 passos</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {PASSOS.map((s) => (
              <li key={s.n} className="rounded-2xl border border-[#8A2EFF]/30 bg-[#8A2EFF]/[0.06] p-6">
                <span className="text-4xl font-black text-[#B04DFF]">{s.n}</span>
                <h3 className="mt-2 text-lg font-bold">{s.titulo}</h3>
                <p className="mt-2 text-sm text-slate-300">{s.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Perguntas */}
      <section className="border-t border-white/5 bg-[#0b0618]">
        <div className="mx-auto max-w-3xl px-4 py-14">
          <h2 className="text-center text-2xl font-black tracking-tight sm:text-3xl">Perguntas frequentes</h2>
          <div className="mt-8 space-y-3">
            {PERGUNTAS.map((q, i) => (
              <div key={q.p} className="rounded-xl border border-white/10 bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => setAberta(aberta === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold"
                  aria-expanded={aberta === i}
                >
                  {q.p}
                  <ChevronDown className={`h-5 w-5 shrink-0 text-[#B04DFF] transition ${aberta === i ? 'rotate-180' : ''}`} />
                </button>
                {aberta === i && <p className="px-5 pb-4 text-sm text-slate-300">{q.r}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chamada final */}
      <section className="border-t border-white/5">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h2 className="text-2xl font-black tracking-tight sm:text-4xl">Pronto para ligar as suas telas?</h2>
          <ul className="mx-auto mt-6 grid max-w-xl gap-2 text-left text-slate-300 sm:grid-cols-2">
            {['Instalação acompanhada', 'Arte e vídeo sem designer', 'Funciona sem internet', 'Relatório para anunciantes'].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-[#B04DFF]" />{t}</li>
            ))}
          </ul>
          <div className="mt-8"><BotaoWhats grande /></div>
        </div>
      </section>

      <footer className="border-t border-white/5 pb-24 pt-8 text-center text-xs text-slate-500 sm:pb-8">
        © {new Date().getFullYear()} SOBRE MÍDIA · Mídia indoor e sinalização digital
      </footer>

      {/* Botão fixo no celular, depois do momento da oferta */}
      {ctaLiberado && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#07040f]/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <div className="flex justify-center"><BotaoWhats /></div>
        </div>
      )}
    </div>
  );
}
