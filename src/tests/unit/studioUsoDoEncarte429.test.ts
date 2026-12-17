import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ENCARTES_OFICIAIS, formatosDoEncarte, opcaoPadraoDoUso, opcoesDoUso, temEscolhaDeUso } from '@/lib/studio/encartesOficiais';

// F-429 — antes de editar, o usuário escolhe: Impressão (A4) ou Stories / telas e redes.
const feirinha = ENCARTES_OFICIAIS.find((e) => e.id === 'feirinha-do-hortifruti-a4')!;
const formatos = (uso: 'impressao' | 'telas') => opcoesDoUso(feirinha, uso).flatMap((g) => g.itens.map((o) => o.formato));

describe('F-429 — escolha do uso do encarte', () => {
  it('a Feirinha tem A4, A4 deitado, 16:9 e 9:16 com fundo próprio (nunca esticado)', () => {
    expect(formatosDoEncarte(feirinha).sort()).toEqual(['16:9', '9:16', 'a4', 'a4-h'].sort());
    expect(temEscolhaDeUso(feirinha)).toBe(true);
  });
  it('impressão mostra só A4; telas mostra só TV, totem e stories', () => {
    expect(new Set(formatos('impressao'))).toEqual(new Set(['a4', 'a4-h']));
    expect(new Set(formatos('telas'))).toEqual(new Set(['16:9', '9:16']));
    expect(opcaoPadraoDoUso(feirinha, 'impressao')).toBe('a4');
    expect(opcaoPadraoDoUso(feirinha, 'telas')).toBe('totem');
  });
  it('encarte sem tamanho de impressão não pede a escolha', () => {
    for (const e of ENCARTES_OFICIAIS.filter((x) => !formatosDoEncarte(x).some((f) => f.startsWith('a')))) expect(temEscolhaDeUso(e)).toBe(false);
  });
  it('a tela pergunta antes de editar', () => {
    const tela = fs.readFileSync('src/components/studio/EncarteOficial.tsx', 'utf8');
    expect(tela).toContain('Para que é o encarte?');
    expect(tela).toContain('data-testid={`encarte-uso-${u}`}');
    expect(tela).toContain('if (escolheUso && !uso)');
  });
});
