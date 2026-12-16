import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODELOS_DE_VIDEO, projetoDoModeloDeVideo } from '@/lib/studio/video/modelosDeVideo';
import { duracaoDoClipe, duracaoTotal } from '@/lib/studio/video/linha';

// F-427: modelos de vídeo para redes/anúncios no editor do Studio (estilo das referências do dono)
describe('modelos de vídeo para redes', () => {
  for (const m of MODELOS_DE_VIDEO) {
    it(`${m.id} monta um projeto válido`, () => {
      const p = projetoDoModeloDeVideo(m.id);
      expect(p.tipo).toBe('video');
      expect(p.formato).toBe('9:16');
      expect(p.clipes.length).toBeGreaterThanOrEqual(3);
      const d = duracaoTotal(p);
      expect(d).toBeGreaterThan(8);
      expect(d).toBeLessThan(30);
      // ritmo de reel: nenhum corte passa de 4 s
      for (const c of p.clipes) expect(duracaoDoClipe(c)).toBeLessThanOrEqual(4);
      // tudo que aparece começa e termina dentro do vídeo
      for (const s of p.sobreposicoes) { expect(s.de).toBeGreaterThanOrEqual(0); expect(s.ate).toBeLessThanOrEqual(d + 0.01); expect(s.ate).toBeGreaterThan(s.de); }
      expect(p.audios.length).toBe(1);
    });
    it(`${m.id} usa só arquivos que existem, sem fundo de fogo`, () => {
      const p = projetoDoModeloDeVideo(m.id);
      const srcs = [...p.clipes.map((c) => c.src), ...p.audios.map((a) => a.src), ...p.sobreposicoes.flatMap((s) => ('src' in s && typeof s.src === 'string' ? [s.src] : []))];
      for (const s of srcs) {
        expect(s.startsWith('/')).toBe(true);
        expect(s).not.toMatch(/fogo/);
        expect(existsSync(join(process.cwd(), 'public', s)), s).toBe(true);
      }
    });
  }
  it('cada chamada devolve ids novos (não compartilha estado)', () => {
    const a = projetoDoModeloDeVideo('agencia-vitrine');
    const b = projetoDoModeloDeVideo('agencia-vitrine');
    expect(a.clipes[0].id).not.toBe(b.clipes[0].id);
  });
});
