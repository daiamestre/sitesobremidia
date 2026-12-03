import { useEffect, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buscarClima, descreverClima, nomeDoLocal, rotuloDia, type DadosClima, type IconeClima } from '@/lib/weatherData';
import { coresDoConfig, gradienteDe, rgba, type CoresWidget } from '@/lib/widgetPaletas';

const ICONES: Record<IconeClima, LucideIcon> = {
  sol: Sun, lua: Moon, parcial: CloudSun, nuvem: Cloud, nevoa: CloudFog, chuva: CloudRain, neve: CloudSnow, tempestade: CloudLightning,
};

type Estado = 'LOADING' | 'READY' | 'UNAVAILABLE';
const ATUALIZA_MS = 30 * 60_000;
const REPETE_MS = 5 * 60_000;

/**
 * Modelo "Clima Futurista" (identidade SOBRE MÍDIA). Apenas APRESENTAÇÃO: os dados vêm de weatherData.ts.
 * Mesma composição do Android Player (NativeWidgetEngine.buildWeatherFuturista), para a prévia representar a tela.
 */
export function WeatherFuturista({ latitude, longitude, locationName, backgroundImage, className, cores }: {
  latitude?: number; longitude?: number; locationName?: string; backgroundImage?: string | null; className?: string;
  /** cores escolhidas pelo usuário (paleta); sem = roxo SOBRE MÍDIA */
  cores?: CoresWidget;
}) {
  const c = cores ?? coresDoConfig(null);
  const [dados, setDados] = useState<DadosClima | null>(null);
  const [local, setLocal] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado>('LOADING');
  const lat = Number.isFinite(latitude) ? (latitude as number) : -23.5505;
  const lon = Number.isFinite(longitude) ? (longitude as number) : -46.6333;

  // A tela fica ligada o dia todo: atualiza a cada 30 min e, se falhar, tenta de novo em 5 min.
  // Na atualização mantém o último clima bom na tela (sem piscar "Buscando...").
  useEffect(() => {
    const ctrl = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let temDados = false;
    setEstado('LOADING');
    setDados(null);
    const carregar = () => {
      Promise.all([buscarClima(lat, lon, ctrl.signal), locationName ? Promise.resolve(locationName) : nomeDoLocal(lat, lon, ctrl.signal)])
        .then(([d, l]) => {
          if (ctrl.signal.aborted) return;
          if (d) { temDados = true; setDados(d); setLocal(l); setEstado('READY'); }
          else if (!temDados) setEstado('UNAVAILABLE');
          timer = setTimeout(carregar, d ? ATUALIZA_MS : REPETE_MS);
        })
        .catch(() => {
          if (ctrl.signal.aborted) return;
          if (!temDados) setEstado('UNAVAILABLE');
          timer = setTimeout(carregar, REPETE_MS);
        });
    };
    carregar();
    return () => { ctrl.abort(); if (timer) clearTimeout(timer); };
  }, [lat, lon, locationName]);

  const desc = dados ? descreverClima(dados.code, dados.isDay) : null;
  const Icone = desc ? ICONES[desc.icone] : Cloud;

  return (
    <div
      className={cn('relative flex h-full w-full flex-col overflow-hidden p-[5cqmin] text-white', className)}
      style={{ containerType: 'size', background: gradienteDe(c) }}
      data-testid="weather-futurista"
      data-estado={estado}
    >
      {backgroundImage && <img src={backgroundImage} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 85% 10%, ${rgba(c.brilho, 0.6)}, transparent 55%)` }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: backgroundImage
        ? `linear-gradient(180deg, ${rgba(c.c1, 0.6)} 0%, ${rgba(c.c1, 0.37)} 45%, ${rgba(c.c1, 0.92)} 100%)`
        : `linear-gradient(180deg, ${rgba(c.c1, 0)} 0%, ${rgba(c.c1, 0.47)} 100%)` }} />

      <div className="relative z-10 flex items-center justify-between">
        <span className="text-[3.2cqmin] font-bold tracking-[0.28em] text-white/85">SOBRE MÍDIA</span>
        <span className="rounded-full px-[1.2em] py-[0.35em] text-[2.8cqmin] font-extrabold tracking-widest" style={{ background: c.selo, color: c.seloTexto }}>CLIMA AGORA</span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center">
        {estado === 'LOADING' && <p className="animate-pulse text-[4cqmin] text-white/80">Buscando o clima…</p>}
        {estado === 'UNAVAILABLE' && (
          <>
            <Cloud className="h-[22cqmin] w-[22cqmin] opacity-80" strokeWidth={1.5} />
            <p className="mt-[3cqmin] text-[5cqmin] font-bold">Clima indisponível no momento</p>
            <p className="text-[3.2cqmin] text-white/75">os dados voltam assim que a conexão responder</p>
          </>
        )}
        {estado === 'READY' && dados && desc && (
          <>
            <p className="text-[5cqmin] font-bold tracking-[0.14em]">{(local || 'Sua região').toUpperCase()}</p>
            <div className="mt-[1.5cqmin] flex items-center gap-[3.5cqmin]">
              <Icone className="h-[22cqmin] w-[22cqmin]" style={{ color: c.selo, filter: `drop-shadow(0 0 24px ${rgba(c.selo, 0.45)})` }} strokeWidth={1.4} />
              <div className="text-left">
                <p className="text-[24cqmin] font-black leading-none" style={{ textShadow: `0 0 40px ${c.brilho}` }}>{dados.temp}°C</p>
                <p className="text-[5cqmin] text-white/90">{desc.texto}</p>
              </div>
            </div>
            <div className="mt-[2.5cqmin] flex flex-nowrap items-center justify-center gap-[2cqmin]">
              {dados.max !== null && <Chip>MÁX. {dados.max}°</Chip>}
              <Chip>SENSAÇÃO {dados.sensacao}°</Chip>
              {dados.min !== null && <Chip>MÍN. {dados.min}°</Chip>}
            </div>
          </>
        )}
      </div>

      {estado === 'READY' && dados && dados.dias.length > 0 && (
        <div className="relative z-10 grid grid-cols-5 gap-[1.6cqmin]">
          {dados.dias.slice(0, 5).map((d, i) => {
            const I = ICONES[descreverClima(d.code, true).icone];
            return (
              <div key={d.dia} className="flex flex-col items-center rounded-[3.5cqmin] border border-white/25 bg-white/15 p-[1.8cqmin] backdrop-blur-sm">
                <span className="text-[3cqmin] font-bold tracking-wider" style={{ color: i === 0 ? c.selo : '#FFFFFF' }}>{rotuloDia(d.dia, i)}</span>
                <I className="my-[0.8cqmin] h-[7.5cqmin] w-[7.5cqmin]" strokeWidth={1.6} />
                <span className="text-[3.4cqmin] font-bold">{d.max}°</span>
                <span className="text-[2.6cqmin] text-white/75">{d.min}°</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="whitespace-nowrap rounded-full bg-white/20 px-[1.2em] py-[0.35em] text-[3.4cqmin] font-bold tracking-wider">{children}</span>;
}
