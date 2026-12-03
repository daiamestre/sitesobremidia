/**
 * P-31 / F-281 — MODO LED (Fase 1): o SOBRE MÍDIA num COMPUTADOR ligado ao processador de vídeo de um telão de LED
 * (Novastar, Colorlight, Linsn, Huidu… — controladora síncrona: a placa lê um pedaço da saída HDMI/DVI do PC).
 * Cada PAINEL é o player da tela (o mesmo de /player/:screenId) desenhado no tamanho e na posição EXATOS, em pixels, que a
 * placa lê; o resto da saída fica preto. Vários painéis na mesma página (um PC com várias saídas ou um videowall) e a mesma
 * tela em vários painéis = a mesma mídia em vários telões.
 * Uso: abrir /led no Chrome do PC (de preferência em modo quiosque: chrome --kiosk https://…/led), configurar e "Iniciar".
 * Atalho: /led?paineis=CODIGO@0,0,448,256;CODIGO2@448,0,448,256 já inicia.
 * Rotação por painel (painel montado de lado/de ponta-cabeça): CODIGO@x,y,w,h,90 (0, 90, 180 ou 270).
 * Brilho por horário (escurece por software, para quem não tem o sensor da placa): &brilho=06-18=100,18-23=70,23-06=40.
 * Não mexe no Player Android nem no contrato do Player 5.7.10: cada painel usa o player web de sempre.
 */
import { useEffect, useMemo, useState } from 'react';
import { MonitorPlay, Plus, Trash2, Maximize } from 'lucide-react';
import { CAMINHOS, CalculadoraGabinetes, CaminhoAndroid, CaminhoPendrive, CaminhoWeb, type CaminhoLed } from '@/components/led/CaminhosLed';

export type GiroLed = 0 | 90 | 180 | 270;
export interface PainelLed { tela: string; x: number; y: number; w: number; h: number; r?: GiroLed }
const CHAVE = 'sobremidia-led-paineis';
const CHAVE_BRILHO = 'sobremidia-led-brilho';
const GIROS: GiroLed[] = [0, 90, 180, 270];

/** "CODIGO@x,y,w,h[,giro];CODIGO2@x,y,w,h" → painéis (inválidos ficam de fora; giro 0 não aparece). */
export function lerPaineis(texto: string): PainelLed[] {
  return texto.split(';').map((p) => p.trim()).filter(Boolean).map((p) => {
    const [tela, caixa = ''] = p.split('@');
    const [x, y, w, h, r] = caixa.split(',').map((n) => Math.round(Number(n)));
    const painel: PainelLed = { tela: (tela ?? '').trim(), x, y, w, h };
    if (GIROS.includes(r as GiroLed) && r) painel.r = r as GiroLed;
    return painel;
  }).filter((p) => p.tela && [p.x, p.y, p.w, p.h].every((n) => Number.isFinite(n) && n >= 0) && p.w >= 16 && p.h >= 16);
}
export const escreverPaineis = (ps: PainelLed[]) => ps.map((p) => `${p.tela}@${p.x},${p.y},${p.w},${p.h}${p.r ? `,${p.r}` : ''}`).join(';');

export interface FaixaBrilho { de: number; ate: number; pct: number }
/** "06-18=100,18-23=70,23-06=40" → faixas (horas 0–24; faixa que passa da meia-noite vale; brilho de 5 a 100%). */
export function lerBrilho(texto: string): FaixaBrilho[] {
  return texto.split(',').map((f) => f.trim().match(/^(\d{1,2})-(\d{1,2})=(\d{1,3})$/)).filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ de: Number(m[1]), ate: Number(m[2]), pct: Number(m[3]) }))
    .filter((f) => f.de <= 24 && f.ate <= 24 && f.de !== f.ate && f.pct >= 5 && f.pct <= 100);
}
export const escreverBrilho = (fs: FaixaBrilho[]) => fs.map((f) => `${String(f.de).padStart(2, '0')}-${String(f.ate).padStart(2, '0')}=${f.pct}`).join(',');
/** Brilho (%) na hora dada; a primeira faixa que contém a hora vence; sem faixa = 100%. */
export function brilhoNaHora(fs: FaixaBrilho[], hora: number): number {
  const dentro = (f: FaixaBrilho) => (f.de < f.ate ? hora >= f.de && hora < f.ate : hora >= f.de || hora < f.ate);
  return fs.find(dentro)?.pct ?? 100;
}
/** Caixa do iframe dentro do painel: com giro de 90/270 o player é desenhado deitado (w↔h) e girado no centro. */
export function caixaDoPlayer(p: PainelLed): { width: number; height: number; transform: string } {
  const deLado = p.r === 90 || p.r === 270;
  return { width: deLado ? p.h : p.w, height: deLado ? p.w : p.h, transform: `translate(-50%, -50%) rotate(${p.r ?? 0}deg)` };
}

const lerGuardados = (): PainelLed[] => { try { return lerPaineis(localStorage.getItem(CHAVE) ?? ''); } catch { return []; } };
const lerBrilhoGuardado = (): string => { try { return localStorage.getItem(CHAVE_BRILHO) ?? ''; } catch { return ''; } };

export default function LedPage() {
  const doLink = useMemo(() => lerPaineis(new URLSearchParams(window.location.search).get('paineis') ?? ''), []);
  const [paineis, setPaineis] = useState<PainelLed[]>(() => (doLink.length ? doLink : lerGuardados().length ? lerGuardados() : [{ tela: '', x: 0, y: 0, w: 448, h: 256 }]));
  const [tocando, setTocando] = useState(doLink.length > 0);
  const [caminho, setCaminho] = useState<CaminhoLed>('hdmi');
  const [brilhoTexto, setBrilhoTexto] = useState(() => new URLSearchParams(window.location.search).get('brilho') ?? lerBrilhoGuardado());
  const faixas = useMemo(() => lerBrilho(brilhoTexto), [brilhoTexto]);
  const [hora, setHora] = useState(() => new Date().getHours());
  useEffect(() => { try { localStorage.setItem(CHAVE, escreverPaineis(paineis)); } catch { /* sem armazenamento */ } }, [paineis]);
  useEffect(() => { try { localStorage.setItem(CHAVE_BRILHO, escreverBrilho(faixas)); } catch { /* sem armazenamento */ } }, [faixas]);
  useEffect(() => {
    if (!tocando || !faixas.length) return;
    const t = window.setInterval(() => setHora(new Date().getHours()), 30_000);
    return () => window.clearInterval(t);
  }, [tocando, faixas.length]);
  useEffect(() => {
    if (!tocando) return;
    document.body.style.background = '#000';
    document.body.style.cursor = 'none';
    return () => { document.body.style.cursor = ''; };
  }, [tocando]);

  const brilho = brilhoNaHora(faixas, hora);
  if (tocando) {
    return (
      <div className="fixed inset-0 overflow-hidden bg-black" data-testid="led-tocando" onDoubleClick={() => setTocando(false)}>
        {paineis.map((p, i) => (
          <div key={`${i}-${p.tela}`} data-testid="led-painel-tocando" style={{ position: 'absolute', left: p.x, top: p.y, width: p.w, height: p.h, overflow: 'hidden', background: '#000' }}>
            <iframe title={`Painel ${i + 1}`} src={`/player/${encodeURIComponent(p.tela)}`} allow="autoplay; fullscreen"
              style={{ position: 'absolute', left: '50%', top: '50%', border: 0, background: '#000', ...caixaDoPlayer(p) }} />
          </div>
        ))}
        {brilho < 100 && (
          <div data-testid="led-escurecer" style={{ position: 'absolute', inset: 0, background: '#000', opacity: (100 - brilho) / 100, pointerEvents: 'none' }} />
        )}
      </div>
    );
  }

  const mudar = (i: number, x: Partial<PainelLed>) => setPaineis((a) => a.map((p, k) => (k === i ? { ...p, ...x } : p)));
  const validos = paineis.filter((p) => p.tela.trim() && p.w >= 16 && p.h >= 16);
  const campo = 'h-9 w-full rounded-md border border-white/15 bg-black/30 px-2 text-sm text-white';
  return (
    <div className="min-h-dvh bg-[#0b0420] p-4 text-white" data-testid="led-config">
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="flex items-center gap-2 text-xl font-black"><MonitorPlay className="h-6 w-6 text-[#FFD400]" />SOBRE MÍDIA – Telão de LED</h1>
        <div data-testid="led-caminhos">
          <p className="mb-1 text-sm font-bold">Como seu telão recebe o vídeo?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CAMINHOS.map((c) => (
              <button key={c.id} type="button" onClick={() => setCaminho(c.id)} data-testid={`led-caminho-${c.id}-aba`}
                className={`rounded-lg border p-2 text-left text-xs ${caminho === c.id ? 'border-[#FFD400] bg-[#FFD400]/10' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
                <span className="block text-sm font-bold text-white">{c.titulo}</span>
                <span className="text-slate-400">{c.quando}</span>
              </button>
            ))}
          </div>
        </div>
        {caminho === 'android' && <CaminhoAndroid codigo={paineis[0]?.tela ?? ''} />}
        {caminho === 'web' && <CaminhoWeb codigo={paineis[0]?.tela ?? ''} />}
        {caminho === 'pendrive' && <CaminhoPendrive codigoInicial={paineis[0]?.tela ?? ''} />}
        {caminho === 'hdmi' && <>
        <p className="text-sm text-slate-300">
          Ligue a saída HDMI/DVI deste computador no processador de vídeo do telão (Novastar, Colorlight, Linsn, Huidu…). Para cada painel,
          informe o código da tela (o mesmo do painel SOBRE MÍDIA) e a área, em pixels, que a placa lê da saída do computador. A mesma tela pode
          ir para vários painéis: a mesma mídia em vários telões.
        </p>
        <div className="space-y-2">
          {paineis.map((p, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-white/5 p-2 sm:grid-cols-[2fr_repeat(5,1fr)_auto]" data-testid="led-painel">
              <label className="col-span-2 text-[11px] font-semibold text-slate-300 sm:col-span-1">Código da tela<input className={campo} value={p.tela} onChange={(e) => mudar(i, { tela: e.target.value.trim() })} placeholder="ex.: TELA-1234" /></label>
              {(['x', 'y', 'w', 'h'] as const).map((k) => (
                <label key={k} className="text-[11px] font-semibold text-slate-300">{{ x: 'Posição X', y: 'Posição Y', w: 'Largura', h: 'Altura' }[k]}
                  <input className={campo} inputMode="numeric" value={p[k]} onChange={(e) => mudar(i, { [k]: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />
                </label>
              ))}
              <label className="text-[11px] font-semibold text-slate-300">Rotação
                <select className={campo} value={p.r ?? 0} data-testid="led-giro" onChange={(e) => { const r = Number(e.target.value) as GiroLed; mudar(i, { r: r || undefined }); }}>
                  {GIROS.map((g) => <option key={g} value={g} className="bg-[#0b0420]">{g}°</option>)}
                </select>
              </label>
              <button type="button" onClick={() => setPaineis((a) => a.filter((_, k) => k !== i))} disabled={paineis.length === 1} className="self-end rounded-md p-2 text-rose-300 hover:bg-rose-500/15 disabled:opacity-30" aria-label="Tirar painel"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <label className="block rounded-lg border border-white/10 bg-white/5 p-2 text-[11px] font-semibold text-slate-300">Brilho por horário <span className="font-normal text-slate-400">(opcional — escurece a imagem; ex.: 06-18=100,18-23=70,23-06=40)</span>
          <input className={campo} value={brilhoTexto} onChange={(e) => setBrilhoTexto(e.target.value)} placeholder="06-18=100,18-23=70,23-06=40" data-testid="led-brilho" />
          {brilhoTexto.trim() && <span className="mt-1 block font-normal text-slate-400">{faixas.length ? `Agora: ${brilhoNaHora(faixas, new Date().getHours())}%` : 'Formato não reconhecido: use HH-HH=porcentagem, separado por vírgula.'}</span>}
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setPaineis((a) => [...a, { ...a[a.length - 1], x: a[a.length - 1].x + a[a.length - 1].w }])} className="flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/5"><Plus className="h-4 w-4" />Outro painel</button>
          <button type="button" disabled={!validos.length} onClick={() => { setPaineis(validos); setTocando(true); void document.documentElement.requestFullscreen?.().catch(() => undefined); }}
            className="flex items-center gap-1 rounded-lg bg-[#25D366] px-4 py-2 text-sm font-bold text-[#0b2a17] disabled:opacity-40" data-testid="led-iniciar"><Maximize className="h-4 w-4" />Iniciar em tela cheia</button>
        </div>
        <p className="text-xs text-slate-400">
          Dica: deixe o Chrome abrindo sozinho com <code className="rounded bg-black/40 px-1">chrome --kiosk {window.location.origin}/led?paineis={escreverPaineis(validos) || 'CODIGO@0,0,448,256'}{faixas.length ? `&brilho=${escreverBrilho(faixas)}` : ''}</code>.
          Dois cliques na tela voltam para esta configuração.
        </p>
        <CalculadoraGabinetes aoUsar={(w, h) => mudar(paineis.length - 1, { w, h })} />
        </>}
      </div>
    </div>
  );
}
