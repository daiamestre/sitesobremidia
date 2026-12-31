// F-530 (pedido do dono): todos os produtos da lista entram no vídeo (até 10), com a foto e o preço da lista.
import { describe, it, expect } from 'vitest';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { fundoServeNoFormato, fundosDoSegmento, type SegmentoDoStudio } from '@/lib/studio/palco';
import type { FormatoDoc } from '@/lib/studio/documento';
import { MAXIMO_NO_VIDEO, ehAmostra, textoComPendentes } from '@/components/studio/ProdutosComFotos';
import { lerLista, mesclarListas } from '@/lib/tabloide/parseProdutos';
import { codigoNoTexto } from '@/lib/tabloide/codigoLido';

const pasta = SEGMENTOS_DE_VIDEO.find((s) => s.produtos.length >= 3)!.id as SegmentoDoStudio;
const NOMES = ['Arroz Camil', 'Feijao Kicaldo', 'Cafe Pilao', 'Oleo Soya', 'Leite Italac', 'Acucar Uniao', 'Macarrao Adria', 'Sabao Omo', 'Biscoito Trakinas', 'Molho Quero'];
const lista = NOMES.map((nome, i) => ({ id: `p${i}`, nome, preco: 11.37 + i * 3, precoDe: i % 2 ? 20.41 + i * 3 : null, unidade: 'un', imagem: { url: `/foto-${i}.webp`, fonte: 'MARCA', recortada: true } }));
const limpo = (t: string) => t.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

describe('F-530: todos os produtos no vídeo', () => {
  for (const f of ['9:16', '16:9'] as FormatoDoc[]) for (const id of [null, ...ESTILOS_DOS_CONCORRENTES.map((e) => e.id)]) for (const n of [1, 5, 10]) it(`${id ?? 'original'} ${f} ${n}`, () => {
    const fundo = fundosDoSegmento(pasta).find((x) => fundoServeNoFormato(x.id, f));
    const p = projetoNoModelo(id, lista.slice(0, n) as never, f, { fundo: fundo as never, logoDoPalco: null, logoDaLoja: null, loja: 'Loja', textoBotao: 'X', movimento: movimentoDoModelo(id, {} as never, {}, { anterior: null, balao: false }) } as never, pasta);
    const cenas = p.clipes.map((c) => limpo(JSON.stringify(c)));
    lista.slice(0, n).forEach((x, i) => {
      const suas = cenas.filter((c) => c.includes(`/FOTO-${i}.WEBP`));
      expect(suas.length, `foto de ${x.nome}`).toBeGreaterThan(0);
      const s = suas.join(' ');
      for (const parte of limpo(x.nome).split(' ')) expect(s).toContain(parte);
      const [r, c] = x.preco.toFixed(2).split('.');
      // o que se lê no preço, na ordem das camadas: "23" + ",37" (selo ou textos soltos)
      const lido = [...s.matchAll(/"(?:TEXTO|VALOR|SUFIXO)":"([^"]*)"/g)].map((m) => m[1]).join('');
      expect(lido, `preço de ${x.nome}`).toMatch(new RegExp(`(?<!\\d)${r},${c}(?!\\d)`));
    });
    const extra = cenas.join(' ');
    for (let i = n; i < 10; i++) expect(extra).not.toContain(`/FOTO-${i}.WEBP`);
  });
});

describe('F-530: lista', () => {
  const cesta = 'Arroz Camil 5kg 24,90\nCafé Pilão 500g 15,90';
  it('limite de 10', () => expect(MAXIMO_NO_VIDEO).toBe(10));
  it('reconhece a amostra', () => {
    expect(ehAmostra('', cesta)).toBe(true); expect(ehAmostra(cesta, cesta)).toBe(true);
    expect(ehAmostra('Leite Italac 1L 4,99', cesta)).toBe(false); expect(ehAmostra(`${cesta}\nLeite Italac 1L 4,99`, cesta)).toBe(false);
  });
  it('não perde o que foi digitado', () => {
    const l = lerLista(cesta);
    expect(textoComPendentes(`${cesta}\nLeite Italac 1L 4,99`, cesta, l)).toContain('Leite Italac');
  });
  it('mantém foto extra e código e não repete id', () => {
    const [a] = lerLista(cesta); const velho = { ...a, codigo: '7891000100103', imagensExtras: [{ url: 'x' }] };
    const n = mesclarListas([velho as never], lerLista(`${cesta}\nArroz Camil 5kg 25,90`));
    expect(n[0].codigo).toBe('7891000100103'); expect(n[0].imagensExtras).toHaveLength(1);
    expect(new Set(n.map((p) => p.id)).size).toBe(n.length);
  });
  it('lê peso, litro, tamanho e preço', () => {
    for (const [t, nome, preco] of [['Arroz Camil 5kg 24,90', /camil.*5 ?kg/i, 24.9], ['Leite Italac 1L 4,99', /italac.*1 ?l/i, 4.99], ['Coca-Cola 2 litros 9,50', /coca.*2 ?l/i, 9.5], ['Fralda Pampers M 40 un 39,90', /pampers.*m/i, 39.9], ['Café Pilão 500g de 18,90 por 15,90', /pil.o.*500 ?g/i, 15.9]] as const) {
      const [p] = lerLista(t); expect(`${p.nome} ${p.unidade ?? ''} ${JSON.stringify(p)}`).toMatch(nome); expect(p.preco).toBe(preco);
    }
  });
  it('código de barras e QR', () => {
    const ean = '7891000100103';
    for (const t of [ean, `0${ean}`, `https://id.gs1.org/01/0${ean}/10/L1`, `(01)0${ean}(17)270101`, `010${ean}17270101`, `https://loja.com.br/p/${ean}?x=1`]) expect(codigoNoTexto(t)).toBe(ean);
    for (const t of ['https://site.com', '7891000100104', 'WIFI:S:casa;;', 'tel 81999998888']) expect(codigoNoTexto(t)).toBeNull();
  });
});
