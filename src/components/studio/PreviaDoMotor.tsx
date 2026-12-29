import { useEffect, useRef, useState } from 'react';
import { Clapperboard, Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { chaveDaPrevia, montarPrevia, podeMontarPrevia, previaPronta } from '@/lib/studio/video/previaEmHd';
import { acordarAoVivo, desenharAoVivo, descansarAoVivo, intervaloDoDesenho, previaAoVivo, trocarAoVivo } from '@/lib/studio/video/previaNaHora';
import type { ProjetoDeVideo } from '@/lib/studio/video/linha';

type Toque = (ev: React.MouseEvent<HTMLElement>, segundo: number) => void;

/** Só para juntar as letras de quem está digitando; um toque aparece na hora. */
const ESPERA_MS = 80;

/**
 * F-496: a prévia do MODELO ESCOLHIDO com tudo o que a pessoa escolheu, ao vivo. Trocar fundo, logo, balão ou modelo muda
 * o vídeo que está tocando, na hora, sem gerar nada. O vídeo com som só é gerado no botão "Gerar vídeo".
 */
export function PreviaDoMotor({ projeto, amostra, base = '', className, aoTocar }: {
  projeto: ProjetoDeVideo; amostra?: { video: string; poster: string }; base?: string; className?: string; aoTocar?: Toque;
}) {
  const deitado = projeto.formato === '16:9';
  const chave = chaveDaPrevia(projeto);
  const atual = useRef(projeto);
  atual.current = projeto;
  const tela = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const corte = useRef<AbortController | null>(null);
  const [, refazer] = useState(0);
  const [temQuadro, setTemQuadro] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const [gerando, setGerando] = useState<{ chave: string; feito: number } | null>(null);
  const [erro, setErro] = useState(false);
  const [parado, setParado] = useState(false);
  const [mudo, setMudo] = useState(false);

  const gerado = previaPronta(chave);
  const montando = gerando?.chave === chave;

  // cada escolha entra no vídeo que já está tocando
  useEffect(() => {
    const c = new AbortController();
    setErro(false);
    const t = setTimeout(() => {
      setTrocando(true);
      void trocarAoVivo(atual.current, chave, base, c.signal).then(() => { if (!c.signal.aborted) setTrocando(false); });
    }, previaAoVivo() ? ESPERA_MS : 0);
    return () => { clearTimeout(t); c.abort(); };
  }, [chave, base]);

  // mudou uma escolha: o vídeo que estava sendo gerado já não vale
  useEffect(() => () => { corte.current?.abort(); corte.current = null; setGerando(null); }, [chave]);

  // o relógio da prévia ao vivo (para enquanto o vídeo é gerado, para ele sair mais rápido)
  const andar = !parado && !montando && !gerado;
  useEffect(() => {
    acordarAoVivo();
    let raf = 0, antes = performance.now(), ultimo = 0, visto: unknown = null;
    const passo = (agora: number) => {
      raf = requestAnimationFrame(passo);
      const v = previaAoVivo(), c = tela.current;
      if (!v || !c) { antes = agora; return; }
      const novo = v !== visto;
      if (!novo && (!andar || agora - ultimo < intervaloDoDesenho(v.ms))) { if (!andar) antes = agora; return; }
      if (andar && v.motor.total > 0) v.tempo = (v.tempo + Math.min(0.25, (agora - antes) / 1000)) % v.motor.total;
      antes = agora; ultimo = agora;
      if (!montando) desenharAoVivo(v);
      if (c.width !== v.tela.width || c.height !== v.tela.height) { c.width = v.tela.width; c.height = v.tela.height; }
      c.getContext('2d')?.drawImage(v.tela, 0, 0);
      if (novo) { visto = v; setTemQuadro(true); }
    };
    raf = requestAnimationFrame(passo);
    return () => { cancelAnimationFrame(raf); descansarAoVivo(); };
  }, [andar, montando]);

  const gerar = () => {
    const c = new AbortController();
    corte.current = c;
    setErro(false); setParado(false); setGerando({ chave, feito: 0 });
    const montar = () => montarPrevia(atual.current, c.signal, (feito) => { if (!c.signal.aborted) setGerando({ chave, feito }); });
    montar()
      .catch((e) => { if (c.signal.aborted) throw e; return montar(); }) // uma falha de rede não derruba o vídeo
      .then(() => { if (!c.signal.aborted) { setGerando(null); refazer((n) => n + 1); } })
      .catch(() => { if (!c.signal.aborted) { setGerando(null); setErro(true); } });
  };
  const alternar = () => {
    const v = video.current;
    if (gerado && v) { if (v.paused) { void v.play().catch(() => undefined); setParado(false); } else { v.pause(); setParado(true); } return; }
    setParado((p) => !p);
  };
  const tocarNaTela = (e: React.MouseEvent<HTMLElement>, segundo: number) => (aoTocar ? aoTocar(e, segundo) : alternar());
  const pct = Math.max(1, Math.round((gerando?.feito ?? 0) * 100));
  const redondo = 'absolute bottom-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white';
  return (
    <div className={`relative mx-auto w-full ${deitado ? 'max-w-[640px]' : 'max-w-[300px]'} ${className ?? ''}`} data-testid="previa-do-motor"
      data-estado={gerado ? 'pronto' : montando ? 'gerando' : trocando ? 'trocando' : temQuadro ? 'ao-vivo' : 'preparando'}>
      <div className="relative mx-auto max-h-[70vh] overflow-hidden rounded-xl bg-[#1d0b45]" style={{ aspectRatio: deitado ? '16 / 9' : '9 / 16' }}>
        {!temQuadro && amostra && <img src={amostra.poster} alt="" className="absolute inset-0 h-full w-full object-contain" />}
        <canvas ref={tela} onClick={(e) => tocarNaTela(e, previaAoVivo()?.tempo ?? 0)} className="absolute inset-0 h-full w-full object-contain" data-testid="previa-ao-vivo" />
        {gerado && (
          <video key={gerado} ref={video} src={gerado} muted={mudo} autoPlay loop playsInline preload="auto" data-testid="previa-gerada"
            // com som o navegador pode recusar o início automático: começa mudo e a pessoa liga
            onLoadedData={(e) => { const v = e.currentTarget; void v.play().catch(() => { v.muted = true; setMudo(true); void v.play().catch(() => setParado(true)); }); }}
            onClick={(e) => tocarNaTela(e, e.currentTarget.currentTime)}
            className="absolute inset-0 h-full w-full object-contain" />
        )}
        {(!temQuadro || trocando) && !gerado && (
          <p className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/70 px-2 py-1 text-xs font-semibold text-white" role="status">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />{temQuadro ? 'Trocando' : 'Abrindo'}
          </p>
        )}
        {montando && (
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-black/70 px-2 py-1.5 text-center text-xs font-semibold text-white" role="status" data-testid="previa-montando">
            Gerando o vídeo: {pct}%
            <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/20"><span className="block h-full bg-[#FFD400]" style={{ width: `${pct}%` }} /></span>
          </div>
        )}
        {!montando && (
          <button type="button" onClick={alternar} aria-label={parado ? 'Tocar' : 'Pausar'} className={`${redondo} left-2`}>
            {parado ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
          </button>
        )}
        {gerado && (
          <button type="button" onClick={() => setMudo((m) => !m)} aria-label={mudo ? 'Ligar o som' : 'Desligar o som'} className={`${redondo} right-2`}>
            {mudo ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        )}
      </div>
      {podeMontarPrevia() && !gerado && (
        <button type="button" onClick={gerar} disabled={montando || !temQuadro} data-testid="gerar-video"
          className="mt-1.5 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#FFD400] px-2 text-sm font-bold text-[#22004A] disabled:opacity-60">
          <Clapperboard className="h-4 w-4 shrink-0" />{montando ? 'Gerando…' : 'Gerar vídeo'}
        </button>
      )}
      {gerado && <p className="mt-1.5 text-center text-xs font-semibold text-emerald-300" role="status">Vídeo gerado com as suas escolhas</p>}
      {erro && <p className="mt-1.5 text-center text-xs text-amber-200" role="alert">Não foi possível gerar. Confira a internet e toque de novo.</p>}
    </div>
  );
}
