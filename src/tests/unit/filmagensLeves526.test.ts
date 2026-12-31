// F-526 (pedido do dono): efeitos e transições FLUIDOS na prévia. A prévia usa filmagem leve e desenho aliviado;
// o vídeo final continua com o arquivo cheio e o desenho completo.
import fs from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { EFEITOS_REAIS, arquivoDaPrevia } from '@/lib/studio/efeitosReais';
import { larguraReduzida } from '@/lib/studio/desenhar';
import { aplicarEfeitosDeTela } from '@/lib/studio/efeitosDeTela';

const ler = (f: string) => fs.readFileSync(f, 'utf8');

describe('F-526: prévia sem trava', () => {
  it('toda filmagem tem a versão leve', () => {
    for (const e of EFEITOS_REAIS) {
      expect(arquivoDaPrevia(e.id)).toContain(`/previa/${e.id}.mp4`);
      const leve = `public/studio/efeitos/previa/${e.id}.mp4`;
      expect(fs.existsSync(leve), e.id).toBe(true);
      expect(fs.statSync(leve).size, e.id).toBeLessThanOrEqual(2 * 1024 * 1024);
    }
  });

  it('só a prévia ao vivo liga o modo leve', () => {
    expect(ler('src/lib/studio/video/previaNaHora.ts')).toContain('motor.leve = true');
    expect(ler('src/lib/studio/video/motor.ts')).toMatch(/leve = false/);
    expect(ler('src/lib/studio/efeitosReais.ts')).toMatch(/EXATO \? arquivoDoEfeito/);
  });

  it('foto só é reduzida quando aparece bem menor que o original, e nunca abaixo do que aparece', () => {
    expect(larguraReduzida(900, 1000)).toBeNull();
    const l = larguraReduzida(200, 1600);
    expect(l).not.toBeNull();
    expect(l!).toBeGreaterThanOrEqual(200);
    expect(l!).toBeLessThan(1600);
  });

  it('sem efeito de tela nada é desenhado, em modo cheio ou leve', () => {
    const drawImage = vi.fn();
    const ctx = { canvas: { width: 10, height: 10 }, drawImage } as unknown as CanvasRenderingContext2D;
    aplicarEfeitosDeTela(ctx, [], 1);
    aplicarEfeitosDeTela(ctx, [], 1, true);
    expect(drawImage).not.toHaveBeenCalled();
  });
});
