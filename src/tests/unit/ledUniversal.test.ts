import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: async () => ({ data: null, error: { message: 'offline' } }) } }));

import { tamanhoPar, planoDeAjuste, nivelMinimo, codecsLed, taxaLed, escolherCodecLed } from '@/lib/led/exportarLed';
import { tamanhoPorGabinetes, urlDoPlayer, CAMINHOS } from '@/components/led/CaminhosLed';
import { readFileSync } from 'node:fs';

describe('LED universal (P-31)', () => {
  it('tamanho sempre par e no mínimo 16', () => {
    expect(tamanhoPar(449, 257)).toEqual({ w: 448, h: 256 });
    expect(tamanhoPar(5, NaN)).toEqual({ w: 16, h: 16 });
  });

  it('ajuste: preencher cobre e corta, caber mostra inteira, esticar ocupa tudo', () => {
    expect(planoDeAjuste(1920, 1080, 448, 256, 'esticar')).toEqual({ x: 0, y: 0, w: 448, h: 256 });
    const p = planoDeAjuste(1920, 1080, 256, 256, 'preencher');
    expect(p.h).toBeCloseTo(256); expect(p.w).toBeGreaterThan(256); expect(p.x).toBeLessThan(0);
    const c = planoDeAjuste(1920, 1080, 256, 256, 'caber');
    expect(c.w).toBeCloseTo(256); expect(c.h).toBeLessThan(256); expect(c.y).toBeGreaterThan(0);
  });

  it('nível H.264 sobe com o tamanho', () => {
    expect(nivelMinimo(1280, 720)).toBe(0x1f);
    expect(nivelMinimo(1920, 1080)).toBe(0x28);
    expect(nivelMinimo(3840, 2160)).toBe(0x34);
  });

  it('codecs: Baseline primeiro, nunca abaixo do nível mínimo', () => {
    const c = codecsLed(1920, 1080);
    expect(c[0]).toBe('avc1.42E028');
    expect(c).not.toContain('avc1.42E01F');
    expect(c.at(-1)).toBe('avc1.640034');
  });

  it('escolhe o primeiro codec que o navegador aceita', async () => {
    const r = await escolherCodecLed(448, 256, async (cfg) => cfg.codec.startsWith('avc1.4D'));
    expect(r).toBe('avc1.4D001F');
    expect(await escolherCodecLed(448, 256, async () => false)).toBeNull();
  });

  it('taxa de bits entre 2 e 16 Mbps', () => {
    expect(taxaLed(64, 64, 30)).toBe(2e6);
    expect(taxaLed(3840, 2160, 30)).toBe(16e6);
  });

  it('gabinetes viram pixels e a URL do player sai pronta', () => {
    expect(tamanhoPorGabinetes(4, 3, 128, 128)).toEqual({ w: 512, h: 384 });
    expect(urlDoPlayer('https://x.com', ' TELA 1 ')).toBe('https://x.com/player/TELA%201');
    expect(CAMINHOS.map((c) => c.id)).toEqual(['hdmi', 'android', 'web', 'pendrive']);
  });

  it('a página /led mostra os 4 caminhos e mantém o modo HDMI', () => {
    const s = readFileSync('src/pages/LedPage.tsx', 'utf8');
    expect(s).toContain('Como seu telão recebe o vídeo?');
    for (const c of ['CaminhoAndroid', 'CaminhoWeb', 'CaminhoPendrive', 'CalculadoraGabinetes']) expect(s).toContain(c);
  });
});
