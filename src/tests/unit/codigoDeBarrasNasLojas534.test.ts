/** F-534 — a pessoa digita o código de barras: só vale o item com o MESMO código, e o Worker procura pelo EAN. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { opcoesDaLoja, termoDaLoja, type ItemDaLoja } from '@/lib/tabloide/buscaNasLojas';

const item = (titulo: string, codigo: string | null): ItemDaLoja => ({ titulo, marca: '', foto: `https://x.vteximg.com.br/${encodeURIComponent(titulo)}.jpg`, loja: 'Loja', pagina: '', codigo, secao: '' } as ItemDaLoja);

describe('F-534: código de barras nas lojas', () => {
  it('fica só o item do mesmo código, com ou sem zeros na frente', () => {
    const itens = [item('Pomada Minancora 30g', '7896044600091'), item('Creme Minancora', '7896044600107'), item('Sem código', null)];
    expect(opcoesDaLoja('7896044600091', itens).map((i) => i.titulo)).toEqual(['Pomada Minancora 30g']);
    expect(opcoesDaLoja('07896044600091', itens)).toHaveLength(1);
    expect(opcoesDaLoja('7890000000000', itens)).toHaveLength(0);
    expect(termoDaLoja('7896044600091')).toBe('7896044600091');
  });
  it('o Worker procura pelo código quando são só números', () => {
    const w = fs.readFileSync('cloudflare/tabloide-ia/worker.js', 'utf8');
    expect(w).toContain('fq=alternateIds_Ean:');
    expect(w).toContain('/^[0-9]{8,14}$/.test(q)');
  });
  it('foto que chegou sem fundo de verdade é recortada; falha de leitura não vira aprovação', () => {
    const f = fs.readFileSync('src/lib/tabloide/imagens.ts', 'utf8');
    expect(f).toContain('if (semFundo !== false) return semFundo ? { ...imagem, recortada: true } : imagem;');
  });
});
