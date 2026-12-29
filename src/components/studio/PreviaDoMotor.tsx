import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { MotorDeVideo } from '@/lib/studio/video/motor';
import { chaveDaPrevia, montarPrevia, podeMontarPrevia, previaPronta } from '@/lib/studio/video/previaEmHd';
import type { ProjetoDeVideo } from '@/lib/studio/video/linha';

type Toque = (ev: React.MouseEvent<HTMLElement>, segundo: number) => void;
type Mostrando = { url: string; poster?: string; tipo: 'amostra' | 'meu' };

/** Quanto esperar depois da última mudança antes de montar: escolher três coisas seguidas monta uma vez só. */
const ESPERA_MS = 1200;

/**
 * F-487: a prévia do vídeo, com o MODELO ESCOLHIDO, em alta definição e sem travar.
 * Na hora toca a amostra pronta do modelo; por trás o vídeo da pessoa é montado e entra no lugar. Quando ela muda algo, uma
 * foto do vídeo já com a mudança aparece enquanto a nova versão é montada.
 */
export function PreviaDoMotor({ projeto, amostra, base = '', className, aoTocar }: {
  projeto: ProjetoDeVideo; amostra?: { video: string; poster: string }; base?: string; className?: string; aoTocar?: Toque;
}) {
  const deitado = projeto.formato === '16:9';
  const chave = chaveDaPrevia(projeto);
  const atual = useRef(projeto);
  atual.current = projeto;
  const video = useRef<HTMLVideoElement>(null);
  const segundo = useRef(0);
  const [meu, setMeu] = useState<{ url: string; chave: string; base: string } | null>(() => {
    const u = previaPronta(chave); return u ? { url: u, chave, base } : null;
  });
  const [foto, setFoto] = useState<string | null>(null);
  const [feito, setFeito] = useState(0);
  const [aoVivo, setAoVivo] = useState(() => !podeMontarPrevia());
  const [parado, setParado] = useState(false);
  const [mudo, setMudo] = useState(true);

  useEffect(() => {
    setFoto(null);
    const ja = previaPronta(chave);
    if (ja) { setMeu({ url: ja, chave, base }); return; }
    if (aoVivo) return;
    setFeito(0);
    const corte = new AbortController();
    const t = setTimeout(() => {
      const montar = () => montarPrevia(atual.current, corte.signal, setFeito, (u) => { if (!corte.signal.aborted) setFoto(u); });
      montar()
        .catch((e) => { if (corte.signal.aborted) throw e; return montar(); }) // uma falha de rede não derruba a prévia
        .then((url) => { if (!corte.signal.aborted) { setMeu({ url, chave, base }); setFoto(null); } })
        .catch(() => { if (!corte.signal.aborted) setAoVivo(true); });
    }, ESPERA_MS);
    return () => { clearTimeout(t); corte.abort(); };
  }, [chave, base, aoVivo]);

  const doMesmoModelo = meu && meu.base === base ? meu : null;
  const pronto = doMesmoModelo?.chave === chave;
  const mostrar: Mostrando | null = doMesmoModelo ? { url: doMesmoModelo.url, tipo: 'meu' } : amostra ? { url: amostra.video, poster: amostra.poster, tipo: 'amostra' } : null;
  // a foto entra por cima só quando o vídeo que está tocando ficou velho (a amostra do modelo segue tocando)
  const comFoto = foto && !pronto && mostrar?.tipo !== 'amostra';
  const url = mostrar?.url;
  useEffect(() => { segundo.current = mostrar?.tipo === 'meu' ? segundo.current : 0; }, [url, mostrar?.tipo]);

  const alternar = () => {
    const v = video.current; if (!v) return;
    if (v.paused) { void v.play().catch(() => undefined); setParado(false); } else { v.pause(); setParado(true); }
  };
  const pct = Math.max(1, Math.round(feito * 100));
  const caixa = `relative mx-auto w-full ${deitado ? 'max-w-[640px]' : 'max-w-[300px]'} ${className ?? ''}`;
  const forma = { aspectRatio: deitado ? '16 / 9' : '9 / 16' };
  if (aoVivo) return <div className={caixa} data-testid="previa-do-motor"><PreviaAoVivo projeto={projeto} aoTocar={aoTocar} /></div>;
  return (
    <div className={caixa} data-testid="previa-do-motor" data-estado={pronto ? 'pronto' : mostrar?.tipo ?? 'montando'}>
      <div className="relative mx-auto max-h-[70vh] overflow-hidden rounded-xl bg-black" style={forma}>
        {mostrar && (
          <video
            key={mostrar.tipo} ref={video} src={mostrar.url} poster={mostrar.poster} muted={mudo} autoPlay loop playsInline preload="auto"
            onLoadedMetadata={(e) => { const v = e.currentTarget; if (segundo.current > 0 && segundo.current < v.duration) v.currentTime = segundo.current; }}
            onTimeUpdate={(e) => { segundo.current = e.currentTarget.currentTime; }}
            onClick={(e) => (aoTocar && pronto ? aoTocar(e, e.currentTarget.currentTime) : alternar())}
            className="h-full w-full object-contain" />
        )}
        {(comFoto || (!mostrar && foto)) && <img src={foto!} alt="Seu vídeo com a mudança" className="pointer-events-none absolute inset-0 h-full w-full object-contain" data-testid="previa-foto" />}
        {!mostrar && !foto && <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-white">Montando o seu vídeo…</p>}
        {!pronto && (
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-black/70 px-2 py-1.5 text-center text-xs font-semibold text-white" role="status" data-testid="previa-montando">
            {mostrar?.tipo === 'amostra' ? `Exemplo do modelo. Montando o seu: ${pct}%` : `Montando o seu vídeo: ${pct}%`}
            <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/20"><span className="block h-full bg-[#FFD400]" style={{ width: `${pct}%` }} /></span>
          </div>
        )}
        {mostrar && !comFoto && (
          <>
            <button type="button" onClick={alternar} aria-label={parado ? 'Tocar' : 'Pausar'} className="absolute bottom-2 left-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white">
              {parado ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
            </button>
            <button type="button" onClick={() => setMudo((m) => !m)} aria-label={mudo ? 'Ligar o som' : 'Desligar o som'} className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white">
              {mudo ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
          </>
        )}
      </div>
      {/* enquanto toca o exemplo do modelo, a pessoa já vê embaixo como fica com a logo, o fundo e o balão que escolheu */}
      {foto && mostrar?.tipo === 'amostra' && (
        <figure className="mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2" data-testid="previa-com-suas-pecas">
          <img src={foto} alt="O seu vídeo neste modelo" className={`${deitado ? 'w-1/2' : 'w-1/4'} shrink-0 rounded-lg`} />
          <figcaption className="text-xs text-white/80">O seu fica assim, com o que você escolheu.</figcaption>
        </figure>
      )}
    </div>
  );
}

/** Reserva para navegador que não monta vídeo (sem H.264): desenha ao vivo, como era antes. */
function PreviaAoVivo({ projeto, aoTocar }: { projeto: ProjetoDeVideo; aoTocar?: Toque }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const motor = useRef<MotorDeVideo | null>(null);
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    if (!tela.current) return;
    let vivo = true;
    const m = new MotorDeVideo(tela.current);
    motor.current = m;
    m.onFim = () => { if (vivo) { m.ir(0); m.tocar(); } };
    setPronto(false);
    void (async () => {
      try { await m.definir(projeto); await m.aguardarMidias(20000); } catch { /* toca com o que chegou */ }
      if (!vivo) return;
      setPronto(true); m.tocar();
    })();
    return () => { vivo = false; m.destruir(); if (motor.current === m) motor.current = null; };
  }, [projeto]);
  const tocar = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const m = motor.current; if (!m || !pronto) return;
    if (aoTocar) aoTocar(e, m.tempo); else if (m.tocando) m.pausar(); else m.tocar();
  }, [aoTocar, pronto]);
  return (
    <>
      <canvas ref={tela} onClick={tocar} className="mx-auto max-h-[60vh] w-full rounded-xl bg-black object-contain" />
      {!pronto && <p className="absolute inset-x-0 bottom-3 text-center text-xs text-white">Montando o vídeo…</p>}
    </>
  );
}
