// F-504 a F-507 (pedido do dono): fundo em degradê, cor e tamanho do texto tocado, lista "Modelos de Textos" e telas sem texto explicativo.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEGRADES, degradeDoSrc, srcDoDegrade } from '@/lib/studio/degrades';
import { caixaDoGrupo, comEstilos, grupoDaCamada, soToque } from '@/lib/studio/video/posicoesPorProduto';
import { texto, type Documento } from '@/lib/studio/documento';

describe('F-504 a F-507 edição dos textos', () => {
  it('cada degradê vai e volta pelo endereço, nos dois formatos', () => {
    expect(DEGRADES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(DEGRADES.map((d) => d.id)).size).toBe(DEGRADES.length);
    for (const d of DEGRADES) for (const f of ['9:16', '16:9'] as const) expect(degradeDoSrc(srcDoDegrade(d.id, f))?.id).toBe(d.id);
    expect(degradeDoSrc('/studio/fundos/x.webp')).toBeFalsy();
  });
  it('a cor escolhida muda só o texto tocado e o tamanho cresce em volta do centro', () => {
    const camadas = [texto('Frase da abertura', 'OFERTA', 200, 300, 400), texto('Outra coisa', 'X', 0, 0, 100)];
    const p = { clipes: [{ documento: { largura: 1080, altura: 1920, formato: '9:16', camadas } as unknown as Documento }] } as never as Parameters<typeof comEstilos>[0];
    const g = grupoDaCamada('Frase da abertura')!;
    expect(g).toBe('frase-inicio');
    expect(comEstilos(p, {})).toBe(p);
    const d0 = p.clipes[0].documento!, n = comEstilos(p, { [g]: { cor: '#00ff00', escala: 1.5 } }).clipes[0].documento!;
    expect(JSON.stringify(n.camadas[0])).toContain('#00ff00');
    expect(n.camadas[1]).toBe(d0.camadas[1]);
    const a = caixaDoGrupo(d0, g)!, b = caixaDoGrupo(n, g)!;
    expect(b.w).toBeGreaterThan(a.w);
    expect(b.x + b.w / 2).toBeCloseTo(a.x + a.w / 2, 0);
  });
  it('faixa e letreiro só tocam; frase e preço arrastam', () => {
    expect(['faixa', 'letreiro'].every(soToque)).toBe(true);
    expect(['frase-inicio', 'frase-fim', 'preco'].some(soToque)).toBe(false);
  });
  it('telas compactas: botão Modelos de Textos e nada de texto explicativo', () => {
    const t = ['PainelDeImpacto', 'PalcoDeOfertas', 'TextosDoVideo'].map((a) => readFileSync(`src/components/studio/${a}.tsx`, 'utf8')).join('\n');
    expect(t).toContain('Modelos de Textos');
    for (const x of ['escreva o que quiser', 'Tocar de novo tira', 'Ajustar a frase', 'grande no centro)']) expect(t).not.toContain(x);
  });
});
