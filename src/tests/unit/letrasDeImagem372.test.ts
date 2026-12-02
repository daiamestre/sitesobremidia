import { describe, expect, it } from 'vitest';
import { MEDIDAS, arranjarLinha, montarBloco, quebrarParaBloco } from '@/lib/studio/letrasDeImagem';
import { ESTILOS_TEXTO_3D } from '@/lib/studio/texto3d';

const m = MEDIDAS['oferta-amarela'];

describe('F-372: texto com as letras originais do dono, no estilo da foto', () => {
  it('tem o alfabeto, os números, os sinais e os acentos', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%$+-!.,:/?ÁÀÂÃÉÊÍÓÔÕÚÇ') expect(m.letras[ch], ch).toBeTruthy();
  });
  it('todas as letras têm a mesma altura (o M não fica menor)', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') { const h = m.letras[ch].h * m.letras[ch].e; expect(h, ch).toBeGreaterThan(195); expect(h, ch).toBeLessThan(215); }
  });
  it('a frase sai na ordem e minúscula vira maiúscula', () => {
    const { postas } = arranjarLinha('são joão 19,90', m);
    expect(postas.map((p) => p.ch).join('')).toBe('SÃOJOÃO19,90');
    postas.slice(1).forEach((p, i) => expect(p.x).toBeGreaterThan(postas[i].x));
  });
  it('letras altas (mais altas que largas), juntas e subindo para a direita', () => {
    const b = montarBloco(['SUPER', 'OFERTA'], m);
    const oferta = b.letras.slice(5);
    expect(oferta.find((l) => l.ch === 'F')!.h).toBeGreaterThan(oferta.find((l) => l.ch === 'F')!.w * 1.4);
    expect(oferta[5].y + oferta[5].h).toBeLessThan(oferta[0].y + oferta[0].h);
    oferta.slice(1).forEach((l, i) => expect(l.x).toBeLessThan(oferta[i].x + oferta[i].w));
  });
  it('quebra sozinha em bloco e não separa R$ do preço', () => {
    expect(quebrarParaBloco('super oferta', m)).toEqual(['SUPER', 'OFERTA']);
    expect(quebrarParaBloco('só hoje R$ 9,90', m).some((l) => l.endsWith('R$'))).toBe(false);
    expect(quebrarParaBloco('a\nb', m)).toEqual(['A', 'B']);
  });
  it('é um modelo de texto do Studio', () => {
    expect(ESTILOS_TEXTO_3D.find((e) => e.id === 'oferta-amarela')?.letras).toBe('oferta-amarela');
  });
});
