import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// P-33: no celular, o painel "vídeo pronto" da mesa de edição abre numa janela de largura inteira, não na lateral estreita.
const src = readFileSync('src/pages/studioai/VideoEditorPage.tsx', 'utf8');

describe('P-33 vídeo pronto no celular', () => {
  it('na mesa, no celular, o painel sai da lateral e vai para a janela', () => {
    expect(src).toContain('{!(mesa && celular) && painelPronto}');
    expect(src).toContain('((sel && mesa.visivel) || (exportado && !celular))');
    expect(src).toContain('data-testid="video-pronto-janela"');
  });
  it('a janela abre sozinha ao exportar e fecha antes de publicar', () => {
    expect(src).toMatch(/setExportado\(\{ v, url: URL\.createObjectURL\(v\.video\) \}\);\n\s+setProntoAberto\(true\);/);
    expect(src).toMatch(/setProntoAberto\(false\);\n\s+setPublicando\(true\);/);
    expect(src).toContain('data-testid="video-ver-pronto"');
  });
});
