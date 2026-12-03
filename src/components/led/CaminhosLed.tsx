/**
 * P-31 — LED UNIVERSAL: os caminhos além do cabo HDMI/DVI, para servir QUALQUER aparelho que toca vídeo em telão de LED.
 *  - Placa com Android (Novastar Taurus, Colorlight C/A, Huidu A…): instala o Player ou abre a URL do player.
 *  - Página web no software da placa (ViPlex, LEDVISION, HDPlayer…): URL do player no tamanho exato.
 *  - Pendrive/arquivo (controladoras assíncronas): a playlist vira um MP4 no tamanho exato do telão.
 */
import { useState } from 'react';
import { Copy, Download, Loader2 } from 'lucide-react';
import { buscarPlaylistDaTela, exportarPlaylistLed, podeGerarMp4, tamanhoPar, type AjusteLed } from '@/lib/led/exportarLed';

export type CaminhoLed = 'hdmi' | 'android' | 'web' | 'pendrive';
export const CAMINHOS: { id: CaminhoLed; titulo: string; quando: string }[] = [
  { id: 'hdmi', titulo: 'Cabo HDMI/DVI', quando: 'Computador ligado no processador ou sending card (Novastar MCTRL/VX, Colorlight S/X, Linsn, Huidu…)' },
  { id: 'android', titulo: 'Placa com Android', quando: 'Player multimídia com Android (Novastar Taurus, Colorlight C/A, Huidu A…)' },
  { id: 'web', titulo: 'Página web na placa', quando: 'Software da placa aceita página/URL (ViPlex, LEDVISION, HDPlayer…)' },
  { id: 'pendrive', titulo: 'Pendrive / arquivo MP4', quando: 'Placa assíncrona que só toca arquivo de vídeo (pendrive ou envio pela rede)' },
];

/** Tamanho do telão a partir dos gabinetes: colunas × pixels de cada gabinete. */
export const tamanhoPorGabinetes = (colunas: number, linhas: number, pxW: number, pxH: number) =>
  ({ w: Math.max(0, Math.round(colunas) * Math.round(pxW)), h: Math.max(0, Math.round(linhas) * Math.round(pxH)) });

/** URL do player para colar no software da placa. */
export const urlDoPlayer = (origem: string, codigo: string) => `${origem}/player/${encodeURIComponent(codigo.trim() || 'CODIGO')}`;

const campo = 'h-9 w-full rounded-md border border-white/15 bg-black/30 px-2 text-sm text-white';
const rotulo = 'text-[11px] font-semibold text-slate-300';
const numero = (v: string) => Math.max(0, Math.round(Number(v) || 0));

export function CalculadoraGabinetes({ aoUsar }: { aoUsar: (w: number, h: number) => void }) {
  const [g, setG] = useState({ colunas: 4, linhas: 3, pxW: 128, pxH: 128 });
  const t = tamanhoPorGabinetes(g.colunas, g.linhas, g.pxW, g.pxH);
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-2" data-testid="led-gabinetes">
      <p className="mb-1 text-xs font-bold text-white">Não sabe o tamanho em pixels? Calcule pelos gabinetes (módulos)</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([['colunas', 'Gabinetes na largura'], ['linhas', 'Gabinetes na altura'], ['pxW', 'Pixels de 1 gabinete (largura)'], ['pxH', 'Pixels de 1 gabinete (altura)']] as const).map(([k, nome]) => (
          <label key={k} className={rotulo}>{nome}<input className={campo} inputMode="numeric" value={g[k]} onChange={(e) => setG((a) => ({ ...a, [k]: numero(e.target.value) }))} /></label>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span>Telão: <b data-testid="led-gabinetes-total">{t.w} × {t.h}</b> pixels</span>
        <button type="button" disabled={t.w < 16 || t.h < 16} onClick={() => aoUsar(t.w, t.h)} className="rounded-md border border-white/15 px-2 py-1 text-xs hover:bg-white/5 disabled:opacity-40">Usar este tamanho</button>
      </div>
    </div>
  );
}

function Copiar({ texto, id }: { texto: string; id: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex gap-2">
      <code className="flex-1 break-all rounded bg-black/40 px-2 py-1.5 text-xs" data-testid={id}>{texto}</code>
      <button type="button" className="flex items-center gap-1 rounded-md border border-white/15 px-2 text-xs hover:bg-white/5"
        onClick={() => { void navigator.clipboard?.writeText(texto).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }).catch(() => undefined); }}>
        <Copy className="h-3.5 w-3.5" />{ok ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  );
}

export function CaminhoAndroid({ codigo }: { codigo: string }) {
  return (
    <div className="space-y-2 text-sm text-slate-200" data-testid="led-caminho-android">
      <p><b>Opção 1 — Player SOBRE MÍDIA:</b> instale o aplicativo Player na placa (pelo pendrive ou pelo software da placa), abra e digite o código da tela. Ele baixa as mídias e toca sozinho, mesmo sem internet depois.</p>
      <p><b>Opção 2 — navegador da placa:</b> se a placa não aceita instalar aplicativo, abra este endereço no navegador dela, em tela cheia:</p>
      <Copiar texto={urlDoPlayer(window.location.origin, codigo)} id="led-url-android" />
      <p className="text-xs text-slate-400">Na placa, ajuste a resolução de saída para o tamanho do telão (no ViPlex, LEDVISION ou HDPlayer). O Player desenha a mídia na tela inteira.</p>
    </div>
  );
}

export function CaminhoWeb({ codigo }: { codigo: string }) {
  const [t, setT] = useState({ w: 448, h: 256 });
  return (
    <div className="space-y-2 text-sm text-slate-200" data-testid="led-caminho-web">
      <p>No software da placa, crie um programa com uma área do tipo <b>Página web / URL / HTML</b>, do tamanho exato do telão, e cole o endereço abaixo.</p>
      <div className="grid grid-cols-2 gap-2 sm:w-1/2">
        <label className={rotulo}>Largura<input className={campo} inputMode="numeric" value={t.w} onChange={(e) => setT((a) => ({ ...a, w: numero(e.target.value) }))} /></label>
        <label className={rotulo}>Altura<input className={campo} inputMode="numeric" value={t.h} onChange={(e) => setT((a) => ({ ...a, h: numero(e.target.value) }))} /></label>
      </div>
      <Copiar texto={urlDoPlayer(window.location.origin, codigo)} id="led-url-web" />
      <p className="text-xs text-slate-400">Área da página: X 0, Y 0, {t.w} × {t.h} pixels. A placa precisa de internet; se ela não tocar vídeo dentro da página, use o caminho Pendrive / MP4.</p>
      <CalculadoraGabinetes aoUsar={(w, h) => setT({ w, h })} />
    </div>
  );
}

export function CaminhoPendrive({ codigoInicial }: { codigoInicial: string }) {
  const [codigo, setCodigo] = useState(codigoInicial);
  const [t, setT] = useState({ w: 448, h: 256 });
  const [ajuste, setAjuste] = useState<AjusteLed>('preencher');
  const [estado, setEstado] = useState<{ fase: 'parado' | 'gerando' | 'pronto' | 'erro'; pct: number; texto: string; url?: string; nome?: string }>({ fase: 'parado', pct: 0, texto: '' });
  const par = tamanhoPar(t.w, t.h);
  const gerar = async () => {
    if (estado.url) URL.revokeObjectURL(estado.url);
    setEstado({ fase: 'gerando', pct: 0, texto: 'Lendo a playlist…' });
    try {
      const { nome, itens } = await buscarPlaylistDaTela(codigo);
      const r = await exportarPlaylistLed({ itens, largura: t.w, altura: t.h, ajuste, aoProgredir: (f, texto) => setEstado((a) => ({ ...a, pct: Math.round(f * 100), texto })) });
      const arquivo = `${nome.replace(/[^\w-]+/g, '_')}_${par.w}x${par.h}.mp4`;
      setEstado({ fase: 'pronto', pct: 100, url: URL.createObjectURL(r.blob), nome: arquivo,
        texto: `${Math.round(r.segundos)} s, ${r.usados} mídia(s), ${(r.blob.size / 1e6).toFixed(1)} MB${r.ignorados ? ` — ${r.ignorados} página(s)/widget(s) ficaram de fora (a placa não toca página)` : ''}.` });
    } catch (e) {
      setEstado({ fase: 'erro', pct: 0, texto: e instanceof Error ? e.message : 'Não consegui gerar o vídeo.' });
    }
  };
  return (
    <div className="space-y-2 text-sm text-slate-200" data-testid="led-caminho-pendrive">
      <p>O SOBRE MÍDIA junta a playlist da tela num único vídeo MP4 no tamanho exato do telão (H.264, sem som, 30 quadros por segundo), o formato que toda placa de LED toca. Copie para o pendrive ou envie pelo software da placa e coloque em repetição.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className={`${rotulo} col-span-2 sm:col-span-1`}>Código da tela<input className={campo} value={codigo} onChange={(e) => setCodigo(e.target.value.trim())} placeholder="ex.: TELA-1234" data-testid="led-mp4-codigo" /></label>
        <label className={rotulo}>Largura<input className={campo} inputMode="numeric" value={t.w} onChange={(e) => setT((a) => ({ ...a, w: numero(e.target.value) }))} data-testid="led-mp4-largura" /></label>
        <label className={rotulo}>Altura<input className={campo} inputMode="numeric" value={t.h} onChange={(e) => setT((a) => ({ ...a, h: numero(e.target.value) }))} data-testid="led-mp4-altura" /></label>
        <label className={rotulo}>Ajuste da mídia
          <select className={campo} value={ajuste} onChange={(e) => setAjuste(e.target.value as AjusteLed)} data-testid="led-mp4-ajuste">
            <option value="preencher" className="bg-[#0b0420]">Preencher (corta sobras)</option>
            <option value="caber" className="bg-[#0b0420]">Caber inteira (faixas pretas)</option>
            <option value="esticar" className="bg-[#0b0420]">Esticar</option>
          </select>
        </label>
      </div>
      {(par.w !== t.w || par.h !== t.h) && <p className="text-xs text-amber-300">O vídeo sai com {par.w} × {par.h} (o H.264 exige número par).</p>}
      <CalculadoraGabinetes aoUsar={(w, h) => setT({ w, h })} />
      {!podeGerarMp4() && <p className="text-xs text-amber-300">Este navegador não gera MP4: use o Google Chrome ou o Edge atualizado num computador.</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!codigo || t.w < 16 || t.h < 16 || estado.fase === 'gerando' || !podeGerarMp4()} onClick={() => void gerar()}
          className="flex items-center gap-1 rounded-lg bg-[#25D366] px-4 py-2 text-sm font-bold text-[#0b2a17] disabled:opacity-40" data-testid="led-mp4-gerar">
          {estado.fase === 'gerando' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Gerar MP4
        </button>
        {estado.fase === 'pronto' && estado.url && (
          <a href={estado.url} download={estado.nome} className="flex items-center gap-1 rounded-lg bg-[#FFD400] px-4 py-2 text-sm font-bold text-black" data-testid="led-mp4-baixar"><Download className="h-4 w-4" />Baixar {estado.nome}</a>
        )}
      </div>
      {estado.fase === 'gerando' && (
        <div data-testid="led-mp4-progresso">
          <div className="h-2 overflow-hidden rounded bg-white/10"><div className="h-full bg-[#25D366] transition-all" style={{ width: `${estado.pct}%` }} /></div>
          <p className="mt-1 text-xs text-slate-400">{estado.pct}% — {estado.texto} (deixe esta aba aberta)</p>
        </div>
      )}
      {estado.fase !== 'gerando' && estado.texto && <p className={`text-xs ${estado.fase === 'erro' ? 'text-rose-300' : 'text-slate-300'}`} data-testid="led-mp4-status">{estado.texto}</p>}
      <p className="text-xs text-slate-400">Quando mudar a playlist, gere o MP4 de novo. Para trocar sozinho, prefira os caminhos Placa com Android, Página web ou Cabo HDMI.</p>
    </div>
  );
}
