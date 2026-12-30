/** F-511 a F-513 (pedido do dono): balão sem fundo, miniaturas na proporção do vídeo e a ordem dos cartões. */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { docDoBalao } from '@/components/studio/EscolhaDoBalao';
import { ESTILOS_DE_BALAO, type EstiloDeBalao } from '@/lib/studio/palco';

const palco = fs.readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');

describe('cartões do passo 1', () => {
  it('a miniatura do balão não tem fundo e mostra a forma dele', () => {
    const forma = (e: Parameters<typeof docDoBalao>[0]) => { const d = docDoBalao(e); expect(d.fundo).toBe('transparent'); expect(d.camadas).toHaveLength(1); const c = d.camadas[0]; expect(c.w).toBeLessThanOrEqual(1920); expect(c.h).toBeLessThanOrEqual(1080); return c.w / c.h; };
    expect(forma(null)).toBeCloseTo(1);
    expect(forma('placa-vermelha')).toBeGreaterThan(1.8);
    for (const b of Object.keys(ESTILOS_DE_BALAO) as EstiloDeBalao[]) forma(b);
  });
  it('modelo, fundo, logo da promoção, logo do estabelecimento e balão, nesta ordem', () => {
    const pos = ["cartaoDoModelo('assistente-modelos')", "cartaoDoFundo('assistente-fundo')", "cartaoDaLogo('Logo da promoção'", "cartaoDaLogo('Logo do estabelecimento'", "cartaoDoBalao('assistente-balao')"].map((t) => palco.indexOf(t));
    expect(pos.every((p) => p > 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });
});
