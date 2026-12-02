import { describe, expect, it } from 'vitest';
import { letraComoNumero, MEDIDAS, MENOR, montarBloco, papeisDasLinhas, recolorir } from '@/lib/studio/letrasDeImagem';

const m = MEDIDAS['oferta-amarela'];
const alturaMedia = (b: ReturnType<typeof montarBloco>, papel: string) => {
  const ls = b.letras.filter((l) => l.papel === papel);
  return ls.reduce((s, l) => s + l.h, 0) / ls.length;
};

describe('F-373: cores das letras do dono e frase principal maior', () => {
  it('regra automática: frase forte maior, frase de ligação menor', () => {
    expect(papeisDasLinhas(['OFERTAS', 'DA SEMANA'])).toEqual(['p', 's']);
    expect(papeisDasLinhas(['PICANHA', 'R$ 39,90'])).toEqual(['s', 'p']);
    expect(papeisDasLinhas(['SUPER', 'OFERTA'])).toEqual(['n', 'n']);
    expect(papeisDasLinhas(['OFERTAS'])).toEqual(['n']);
  });
  it('o dono escolhe: todas iguais ou uma linha como principal', () => {
    expect(papeisDasLinhas(['OFERTAS', 'DA SEMANA'], 'igual')).toEqual(['n', 'n']);
    expect(papeisDasLinhas(['SUPER', 'OFERTA', 'HOJE'], 1)).toEqual(['s', 'p', 's']);
    expect(papeisDasLinhas(['SUPER', 'OFERTA'], 5)).toEqual(['n', 'n']);
  });
  it('a frase principal sai maior que as menores', () => {
    const b = montarBloco(['OFERTAS', 'DA SEMANA'], m);
    expect(alturaMedia(b, 'p') / alturaMedia(b, 's')).toBeGreaterThan(1 / MENOR - 0.01);
  });
  it('sem hierarquia o bloco fica como antes', () => {
    const a = montarBloco(['SUPER', 'OFERTA'], m), b = montarBloco(['SUPER', 'OFERTA'], m, { destaque: 'auto' });
    expect(b).toEqual(a);
    expect(a.letras.every((l) => l.papel === 'n')).toBe(true);
  });
  it('pinta: amarelo vira a cor da letra, vermelho vira o contorno, branco fica', () => {
    const d = new Uint8ClampedArray([255, 230, 0, 255, 244, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0]);
    recolorir(d, [0, 120, 255], [0, 160, 0]);
    expect(d[2]).toBeGreaterThan(200); expect(d[0]).toBeLessThan(60); // letra azul
    expect(d[5]).toBeGreaterThan(120); expect(d[4]).toBeLessThan(60); // contorno verde
    expect([...d.slice(8, 12)]).toEqual([255, 255, 255, 255]); // branco intacto
  });
  it('Ç, @, # e & existem e saem na frase (cedilha presa embaixo do C)', () => {
    const b = montarBloco(['AÇÚCAR @LOJA #1 & CIA'], m);
    for (const ch of ['Ç', '@', '#', '&']) expect(b.letras.some((l) => l.ch === ch)).toBe(true);
    expect(m.letras['Ç'].b).toBeLessThan(-40);
    expect(Math.abs(m.letras['Ç'].w - m.letras.C.w * m.letras.C.e)).toBeLessThanOrEqual(1);
  });
  it('o R do R$ é pintado como número; R de palavra continua letra', () => {
    const b = montarBloco(['PICANHA R$ 49,90', 'CARNE'], m);
    const marcadas = b.letras.map((l, i) => (letraComoNumero(b.letras, i) ? l.ch : '')).join('');
    expect(marcadas).toBe('R');
    const c = montarBloco(['GUARANÁ'], m);
    expect(c.letras.some((_, i) => letraComoNumero(c.letras, i))).toBe(false);
  });
  it('borda suave rosada (branco com vermelho) não deixa fio vermelho quando o contorno muda', () => {
    const d = new Uint8ClampedArray([255, 205, 205, 255]);
    recolorir(d, null, [255, 255, 255]);
    expect(d[0] - d[1]).toBeLessThan(8); // sem tom rosado
  });
});
