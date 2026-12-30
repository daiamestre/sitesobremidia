import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { amostraDaLetra, nomeEmLinhas } from '@/components/studio/LetraReal';
import { MODELOS_DE_TEXTO, impactoResolvido } from '@/lib/studio/impacto';
import { fraseDeLetras } from '@/lib/studio/palco';

describe('F-497: a lista de textos mostra a letra real do vídeo', () => {
  const i = impactoResolvido({}, 'mercado', 'Loja');
  it.each(MODELOS_DE_TEXTO.map((m) => [m.id, m.nome] as const))('%s usa o mesmo estilo e as mesmas cores da frase do vídeo', (id, nome) => {
    const a = amostraDaLetra(id, nome, i, '#0a9a50', '#0a7a33');
    const v = fraseDeLetras('x', nomeEmLinhas(nome), { x: 0, y: 0, w: 900, h: 400 }, { w: 1080, h: 1920 }, '#0a9a50', { ...i, modeloDeTexto: id }, {}, '', '#0a7a33');
    if (a.tipo !== 'texto' || v.tipo !== 'texto') throw new Error('não é texto');
    expect(a.estilo3d).toBeTruthy();
    expect([a.estilo3d, a.opcoesLetras, a.texto]).toEqual([v.estilo3d, v.opcoesLetras, v.texto]);
    expect(a.texto.replace('\n', ' ').toUpperCase()).toBe(nome.toUpperCase());
  });
  it('não sobra letra imitada em CSS na lista', () => {
    const f = readFileSync('src/components/studio/PainelDeImpacto.tsx', 'utf8');
    expect(f).not.toContain('VISUAL_DO_MODELO');
    expect(f).toContain('<LetraReal modelo={m.id}');
  });
});
