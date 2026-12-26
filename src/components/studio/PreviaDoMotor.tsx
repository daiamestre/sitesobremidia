import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { MotorDeVideo } from '@/lib/studio/video/motor';
import type { ProjetoDeVideo } from '@/lib/studio/video/linha';

/** F-465: o vídeo criado não tem amostra gravada; aqui ele toca de verdade, no mesmo motor que grava o vídeo final. */
export function PreviaDoMotor({ projeto }: { projeto: ProjetoDeVideo }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const motor = useRef<MotorDeVideo | null>(null);
  const [pronto, setPronto] = useState(false);
  const [tocando, setTocando] = useState(false);
  useEffect(() => {
    if (!tela.current) return;
    let vivo = true;
    const m = new MotorDeVideo(tela.current);
    motor.current = m;
    m.onFim = () => { if (vivo) { m.ir(0); m.tocar(); } };
    setPronto(false); setTocando(false);
    void (async () => {
      try { await m.definir(projeto); await m.aguardarMidias(20000); } catch { /* toca com o que chegou */ }
      if (!vivo) return;
      setPronto(true); m.tocar(); setTocando(true);
    })();
    return () => { vivo = false; m.destruir(); if (motor.current === m) motor.current = null; };
  }, [projeto]);
  const alternar = () => {
    const m = motor.current; if (!m || !pronto) return;
    if (m.tocando) { m.pausar(); setTocando(false); } else { m.tocar(); setTocando(true); }
  };
  return (
    <div className="relative mx-auto w-full max-w-[300px]" data-testid="previa-do-motor">
      <canvas ref={tela} onClick={alternar} className="mx-auto max-h-[60vh] w-full rounded-xl bg-black object-contain" />
      {!pronto && <p className="absolute inset-x-0 bottom-3 text-center text-xs text-white">Montando o vídeo…</p>}
      <button type="button" onClick={alternar} disabled={!pronto} aria-label={tocando ? 'Pausar' : 'Tocar'} className="absolute bottom-2 left-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white disabled:opacity-0">{tocando ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
    </div>
  );
}
