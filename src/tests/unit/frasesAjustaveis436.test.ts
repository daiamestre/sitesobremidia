import { describe, expect, it } from 'vitest';
import { ladoDoTexto, medidaDe, quebrarPorLargura, temRecuo } from '@/lib/studio/letrasDeImagem';
import { centroNaTela, impactoResolvido, MODELOS_DE_TEXTO } from '@/lib/studio/impacto';

describe('F-436: frases do vídeo ajustáveis', () => {
  it('a linha quebra por PALAVRA, nunca no meio da letra', () => {
    const m = medidaDe('letras-arredondadas');
    const frase = 'SUPERMERCADO SANTA MARTA';
    const { linhas } = quebrarPorLargura([frase], m, 0);
    // no mínimo, a linha tem a largura da maior palavra: SANTA MARTA cabe nela
    expect(linhas.map((l) => l.trim())).toEqual(['SUPERMERCADO', 'SANTA MARTA']);
    expect(quebrarPorLargura([frase], m, 1).linhas).toEqual([frase]);
  });
  it('os espaços digitados no começo da linha contam', () => {
    expect(temRecuo(['Supermercado', '      Da', 'Santa Marta'])).toBe(true);
    expect(temRecuo(['Santa', 'Marta'])).toBe(false);
    expect(ladoDoTexto(['Santa', 'Marta'], 'right')).toBe('right');
  });
  it('a frase arrastada para a borda nunca sai da tela', () => {
    for (const v of [0, 0.3, 0.5, 1]) {
      const c = centroNaTela(v, 700, 1000) * 1000;
      expect(c - 350).toBeGreaterThanOrEqual(0);
      expect(c + 350).toBeLessThanOrEqual(1000);
    }
    expect(centroNaTela(0.4, 200, 1000)).toBe(0.4);
    expect(centroNaTela(0.1, 1200, 1000)).toBe(0.5);
  });
  it('os modelos existem (2 arredondados + ouro vermelho e prata, F-440) e o ajuste salvo chega ao vídeo', () => {
    expect(MODELOS_DE_TEXTO).toHaveLength(11);
    const i = impactoResolvido({ modeloDeTexto: 'letras-arredondadas', ajusteAbertura: { tamanho: 1.4, x: 0.3 } }, 'mercado', 'Loja');
    expect(i.ajusteAbertura).toEqual({ tamanho: 1.4, x: 0.3 });
  });
});
