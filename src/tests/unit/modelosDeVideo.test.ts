import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODELOS_DE_VIDEO, SEGMENTOS_DE_VIDEO, modelosDoSegmento, projetoDoModeloDeVideo } from '@/lib/studio/video/modelosDeVideo';
import { duracaoDoClipe, duracaoTotal } from '@/lib/studio/video/linha';

// F-427/F-438: modelos de vídeo por segmento no editor do Studio (só logos e fundos do dono e recortes do catálogo)
describe('modelos de vídeo por segmento', () => {
  for (const seg of SEGMENTOS_DE_VIDEO) for (const m of MODELOS_DE_VIDEO) {
    it(`${seg.id} + ${m.id}`, () => {
      const p = projetoDoModeloDeVideo(m.id, seg.id);
      expect(p.tipo).toBe('video');
      expect(p.formato).toBe('9:16');
      expect(p.clipes.length).toBeGreaterThanOrEqual(3);
      const d = duracaoTotal(p);
      expect(d).toBeGreaterThan(8);
      expect(d).toBeLessThan(30);
      for (const c of p.clipes) expect(duracaoDoClipe(c)).toBeLessThanOrEqual(4);
      for (const s of p.sobreposicoes) { expect(s.de).toBeGreaterThanOrEqual(0); expect(s.ate).toBeLessThanOrEqual(d + 0.01); expect(s.ate).toBeGreaterThan(s.de); }
      for (const s of p.sons ?? []) expect(s.em).toBeLessThan(d);
      expect(p.audios.length).toBe(1);
      const srcs = [...p.clipes.map((c) => c.src), ...p.audios.map((a) => a.src), ...p.sobreposicoes.flatMap((s) => ('src' in s && typeof s.src === 'string' ? [s.src] : []))];
      for (const s of srcs) {
        // proibidos: foto de banco, logo feita pelo sistema, fundo de fogo e fundo feito pelo sistema
        expect(s).not.toMatch(/fogo|\/studio\/fotos\/|\/studio\/logos\/ofertas-|encartes-oficiais/);
        expect(s.startsWith('/')).toBe(true);
        expect(existsSync(join(process.cwd(), 'public', s)), s).toBe(true);
      }
    });
  }
  it('todo segmento tem modelos, e segmento desconhecido não quebra', () => {
    for (const s of SEGMENTOS_DE_VIDEO) expect(modelosDoSegmento(s.id).length).toBeGreaterThan(0);
    expect(projetoDoModeloDeVideo('vitrine', 'nao-existe').clipes.length).toBeGreaterThan(2);
  });
  it('cada chamada devolve ids novos (não compartilha estado)', () => {
    const a = projetoDoModeloDeVideo('vitrine', 'mercado'), b = projetoDoModeloDeVideo('vitrine', 'mercado');
    expect(a.clipes[0].id).not.toBe(b.clipes[0].id);
  });
});
