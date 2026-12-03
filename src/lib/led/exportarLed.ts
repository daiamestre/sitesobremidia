/**
 * P-31 Fase 3 — LED UNIVERSAL: a playlist de uma tela num ÚNICO arquivo MP4 no tamanho EXATO do telão.
 * Serve para as controladoras ASSÍNCRONAS (pendrive ou envio pela rede: Novastar Taurus/ViPlex, Colorlight/LEDVISION,
 * Huidu/HDPlayer, Linsn/LEDStudio…), que só tocam arquivo de vídeo. Padrão que todas aceitam: H.264 (Baseline/Main
 * primeiro), sem áudio, sem marca de giro, 30 fps, quadro-chave a cada 1 s, largura e altura pares.
 * Itens de página web/widget ficam de fora (a placa não roda página) e o total sai na resposta.
 * Não mexe na RPC do Player: só a LÊ, com uma identidade própria de "exportador" (não solta a tela deste PC).
 */
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { supabase } from '@/integrations/supabase/client';
import { supabaseConfig } from '@/supabaseConfig';
import { mapRpcPayload, type MediaItem, type RpcPlaylistFailure } from '@/components/player/playerPlaylist';

export type AjusteLed = 'preencher' | 'caber' | 'esticar';
export interface Retangulo { x: number; y: number; w: number; h: number }

/** Largura/altura pares (exigência do H.264), mínimo 16 px. */
export function tamanhoPar(w: number, h: number): { w: number; h: number } {
  const par = (n: number) => Math.max(16, Math.floor((Number.isFinite(n) ? n : 0) / 2) * 2);
  return { w: par(w), h: par(h) };
}

/** Onde desenhar a mídia (fonteW×fonteH) no quadro W×H. preencher = cobre tudo e corta; caber = inteira com faixas pretas. */
export function planoDeAjuste(fonteW: number, fonteH: number, W: number, H: number, modo: AjusteLed): Retangulo {
  if (modo === 'esticar' || fonteW <= 0 || fonteH <= 0) return { x: 0, y: 0, w: W, h: H };
  const s = modo === 'preencher' ? Math.max(W / fonteW, H / fonteH) : Math.min(W / fonteW, H / fonteH);
  const w = fonteW * s, h = fonteH * s;
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}

/** Nível H.264 mínimo para o tamanho (em macroblocos de 16×16): 3.1, 4.0, 4.2 ou 5.2. */
export function nivelMinimo(W: number, H: number): number {
  const mbs = Math.ceil(W / 16) * Math.ceil(H / 16);
  if (mbs <= 3600) return 0x1f;
  if (mbs <= 8192) return 0x28;
  if (mbs <= 8704) return 0x2a;
  return 0x34;
}

/** Codecs em ordem de compatibilidade com placas de LED: Baseline → Main → High, do nível mínimo para cima. */
export function codecsLed(W: number, H: number): string[] {
  const niveis = [0x1f, 0x28, 0x2a, 0x34].filter((n) => n >= nivelMinimo(W, H));
  const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');
  return ['42E0', '4D00', '6400'].flatMap((perfil) => niveis.map((n) => `avc1.${perfil}${hex(n)}`));
}

export async function escolherCodecLed(W: number, H: number, suporta: (c: VideoEncoderConfig) => Promise<boolean>): Promise<string | null> {
  for (const codec of codecsLed(W, H)) if (await suporta({ codec, width: W, height: H, bitrate: taxaLed(W, H, 30), framerate: 30 })) return codec;
  return null;
}

/** Taxa de bits: ~0,15 bit por pixel por quadro, entre 2 e 16 Mbps (telão de LED tem poucos pixels). */
export const taxaLed = (W: number, H: number, fps: number) => Math.round(Math.min(16e6, Math.max(2e6, W * H * fps * 0.15)));

export const podeGerarMp4 = () => typeof window !== 'undefined' && 'VideoEncoder' in window && 'VideoFrame' in window;

/** Identidade própria do exportador (não é a do player deste PC, para não soltar a tela que ele mostra). */
function idDoExportador(): string {
  const CHAVE = 'sobremidia-led-exportador';
  try {
    let id = localStorage.getItem(CHAVE);
    if (!id) { id = `LED-EXPORT-${crypto.randomUUID()}`; localStorage.setItem(CHAVE, id); }
    return id;
  } catch { return `LED-EXPORT-${crypto.randomUUID()}`; }
}

export async function buscarPlaylistDaTela(codigo: string): Promise<{ nome: string; itens: MediaItem[] }> {
  const { data, error } = await supabase.rpc('get_player_playlist_for_screen', { p_identifier: codigo.trim(), p_device_id: idDoExportador() });
  if (error) throw new Error('Sem conexão com o servidor. Tente de novo.');
  const r = mapRpcPayload(data, supabaseConfig.url);
  if (r.ok === false) {
    const f = r as RpcPlaylistFailure;
    if (/BOUND|DENIED|REVOKED/i.test(f.code)) throw new Error('Esta tela já está ligada a outro aparelho. Crie uma tela só para o pendrive no painel e use o código dela.');
    if (/NO_PLAYLIST|EMPTY/i.test(f.code)) throw new Error('Esta tela ainda não tem playlist com mídias.');
    throw new Error(f.message || 'Tela não encontrada. Confira o código.');
  }
  return { nome: r.screenName || r.customId || codigo, itens: r.items };
}

const comCors = (url: string) => `${url}${url.includes('?') ? '&' : '?'}sm=cors`;

async function baixar(url: string): Promise<Blob> {
  const r = await fetch(comCors(url), { mode: 'cors' });
  if (!r.ok) throw new Error(`Não consegui baixar uma mídia (${r.status}).`);
  return r.blob();
}

function esperar(el: HTMLVideoElement, evento: 'loadeddata' | 'seeked'): Promise<void> {
  return new Promise((ok, falha) => {
    const fim = () => { el.removeEventListener(evento, fim); el.removeEventListener('error', erro); ok(); };
    const erro = () => { el.removeEventListener(evento, fim); el.removeEventListener('error', erro); falha(new Error('Vídeo da playlist não abriu neste navegador.')); };
    el.addEventListener(evento, fim); el.addEventListener('error', erro);
  });
}

export interface ResultadoLed { blob: Blob; segundos: number; usados: number; ignorados: number; codec: string }

export async function exportarPlaylistLed(op: {
  itens: MediaItem[]; largura: number; altura: number; fps?: number; ajuste?: AjusteLed;
  aoProgredir?: (fracao: number, texto: string) => void; sinal?: AbortSignal;
}): Promise<ResultadoLed> {
  if (!podeGerarMp4()) throw new Error('Este navegador não gera MP4. Use o Google Chrome ou o Edge atualizado no computador.');
  const { w: W, h: H } = tamanhoPar(op.largura, op.altura);
  const fps = op.fps ?? 30, ajuste = op.ajuste ?? 'preencher';
  const usar = op.itens.filter((i) => i.type === 'image' || i.type === 'video');
  if (!usar.length) throw new Error('A playlist só tem páginas/widgets: a placa de LED só toca imagem e vídeo.');
  const codec = await escolherCodecLed(W, H, async (c) => !!(await VideoEncoder.isConfigSupported(c).catch(() => null))?.supported);
  if (!codec) throw new Error('Este navegador não tem codificador H.264 para esse tamanho.');

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', firstTimestampBehavior: 'offset', video: { codec: 'avc', width: W, height: H, frameRate: fps } });
  let falhou: Error | null = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { falhou = e instanceof Error ? e : new Error(String(e)); } });
  enc.configure({ codec, width: W, height: H, bitrate: taxaLed(W, H, fps), framerate: fps, bitrateMode: 'variable', latencyMode: 'quality' });

  const total = usar.reduce((s, i) => s + Math.max(1, i.duration || 10), 0);
  let quadro = 0, feitos = 0;
  const gravar = async () => {
    if (op.sinal?.aborted) throw new DOMException('Cancelado', 'AbortError');
    if (falhou) throw falhou;
    const f = new VideoFrame(canvas, { timestamp: Math.round((quadro * 1e6) / fps), duration: Math.round(1e6 / fps) });
    enc.encode(f, { keyFrame: quadro % fps === 0 });
    f.close();
    quadro++;
    while (enc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 5));
  };
  const limpar = () => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); };

  try {
    for (const [n, item] of usar.entries()) {
      const rotulo = `Mídia ${n + 1} de ${usar.length}`;
      op.aoProgredir?.(feitos / total, `${rotulo}: baixando…`);
      const blob = await baixar(item.url);
      if (item.type === 'image') {
        const img = await createImageBitmap(blob);
        const seg = Math.max(1, item.duration || 10);
        const r = planoDeAjuste(img.width, img.height, W, H, ajuste);
        limpar(); ctx.drawImage(img, r.x, r.y, r.w, r.h); img.close();
        const qs = Math.round(seg * fps);
        for (let q = 0; q < qs; q++) { await gravar(); if (q % fps === 0) op.aoProgredir?.((feitos + q / fps) / total, rotulo); }
        feitos += seg;
      } else {
        const src = URL.createObjectURL(blob);
        const v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = src;
        try {
          await esperar(v, 'loadeddata');
          const seg = Math.max(1, item.duration || v.duration || 10);
          const r = planoDeAjuste(v.videoWidth, v.videoHeight, W, H, ajuste);
          const qs = Math.round(seg * fps);
          for (let q = 0; q < qs; q++) {
            const t = Math.min(q / fps, Math.max(0, v.duration - 0.001));
            if (Math.abs(v.currentTime - t) > 1e-4) { const pronto = esperar(v, 'seeked'); v.currentTime = t; await pronto; }
            limpar(); ctx.drawImage(v, r.x, r.y, r.w, r.h);
            await gravar();
            if (q % fps === 0) op.aoProgredir?.((feitos + q / fps) / total, rotulo);
          }
          feitos += seg;
        } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(src); }
      }
    }
    op.aoProgredir?.(1, 'Finalizando o arquivo…');
    await enc.flush();
    if (falhou) throw falhou;
    muxer.finalize();
  } finally { if (enc.state !== 'closed') enc.close(); }

  return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), segundos: quadro / fps, usados: usar.length, ignorados: op.itens.length - usar.length, codec };
}
