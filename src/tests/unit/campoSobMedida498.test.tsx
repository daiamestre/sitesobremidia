import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CampoDaFrase } from '@/components/studio/AjusteDasFrases';
import { letraQueCabe } from '@/lib/studio/letraQueCabe';

const linhas = (valor: string, sugestao = 'LOJA\nOFERTAS') => Number(/rows="(\d+)"/.exec(renderToStaticMarkup(
  <CampoDaFrase titulo="Texto do início" valor={valor} sugestao={sugestao} ajuste={{}} idTeste="t" aoTexto={() => {}} aoAjuste={() => {}} />))?.[1]);

describe('F-498: campo do texto sob medida', () => {
  it.each([['PREÇO', 1], ['PREÇO\nMEGA BAIXO!', 2], ['A\nB\nC\nD\nE', 5], ['PREÇO\n', 2]])('%j ocupa %i linha(s)', (t, n) => expect(linhas(t)).toBe(n));
  it('vazio, segue o tamanho da sugestão', () => expect(linhas('')).toBe(2));
  it('frase que cabe fica em 16; comprida diminui até caber, nunca abaixo de 9', () => {
    expect(letraQueCabe(269, 200)).toBe(16);
    expect((417 / 16) * letraQueCabe(269, 417)).toBeLessThanOrEqual(269);
    expect(letraQueCabe(269, 2000)).toBe(9);
    expect(letraQueCabe(0, 300)).toBe(16);
  });
});
