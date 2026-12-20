// F-434: no rodapé dos encartes (Feirinha, Roleta, Açougue), o endereço e as formas de pagamento nunca ficam maiores que o
// telefone. Reprova se, com endereço curto ou vazio, a letra do endereço passar de 85% da letra do telefone.
import { describe, it, expect } from 'vitest';
import { ENCARTES_OFICIAIS, documentoDoEncarteOficial, formatosDoEncarte } from '@/lib/studio/encartesOficiais';

const lista = Array.from({ length: 12 }, (_, i) => ({ nome: `Produto ${i}`, preco: 1.99 + i, precoDe: null, unidade: null, imagem: { url: `/studio/fotos/p${i}.webp` } }));
const modelos = ENCARTES_OFICIAIS.filter((e) => e.feirinha || e.roleta || e.acougue);
const casos = modelos.flatMap((e) => formatosDoEncarte(e).flatMap((f) => [
  [e.id, f, {}], [e.id, f, { telefone: '(81) 99999-0000', endereco: 'Rua A, 10' }],
] as const));

describe('F-434: endereço nunca maior que o telefone no rodapé', () => {
  it('há modelos com rodapé em partes', () => expect(modelos.length).toBeGreaterThanOrEqual(3));
  it.each(casos)('%s %s %j', (id, f, dados) => {
    const e = modelos.find((x) => x.id === id)!;
    const c = documentoDoEncarteOficial(e, lista as never, { quantos: 12, ...dados }, f).camadas as { nome: string; tamanho?: number }[];
    const tam = (re: RegExp) => c.find((x) => re.test(x.nome) && x.tamanho)?.tamanho ?? 0;
    const tel = tam(/^(Rodapé — telefone|Telefone)$/), end = tam(/^(Rodapé — endereço|Endereço)$/), pag = tam(/^Rodapé — formas de pagamento$/);
    expect(tel).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(0);
    expect(end).toBeLessThanOrEqual(Math.ceil(tel * 0.85));
    if (pag) expect(pag).toBeLessThanOrEqual(Math.ceil(tel * 0.85));
  });
});
