// F-487 (pedido do dono): em QUALQUER modelo a pessoa troca logo da promoção, logo da loja, fundo, balão e textos,
// e o que ela escolheu entra no lugar da peça do modelo, com os mesmos movimentos e tempos.
import { describe, it, expect } from 'vitest';
import { ESTILOS_DOS_CONCORRENTES, projetoNoModelo, movimentoDoModelo } from '@/lib/studio/video/modelosDeVideo';
import { fundosDoSegmento, type OpcoesDoPalco } from '@/lib/studio/palco';
import type { FormatoDoc } from '@/lib/studio/documento';
import { duracaoTotal } from '@/lib/studio/video/linha';

const produtos = ['Arroz Tio João 5kg', 'Feijão Kicaldo 1kg', 'Café Santa Clara 250g'].map((nome, i) => ({ nome, preco: [21.9, 7.49, 12.35][i], foto: `/p${i}.webp`, fotoUrl: `/p${i}.webp`, imagem: `/p${i}.webp`, imagemUrl: `/p${i}.webp` })) as never[];
const logo = (x: string) => ({ id: `logo-${x}`, nome: `Logo ${x}`, url: `/logo-${x}.webp`, largura: 1500, altura: 1000 });
const fundo = fundosDoSegmento('mercado')[0];
const opcoes = (x: string, id: string, formato: FormatoDoc, balao: string): OpcoesDoPalco => ({
  fundo, logoDoPalco: logo(x), logoDaLoja: { url: `/loja-${x}.webp`, nome: 'Loja' }, loja: `Loja ${x}`, textoBotao: `BOTAO ${x}`,
  ajustes: { [formato]: { 'Fundo oficial': { src: `/fundo-${x}.webp` } } } as never,
  movimento: { ...movimentoDoModelo(id, { balao: balao as never }, {}, { anterior: null, balao: true }) },
});
export const montar = (id: string, f: FormatoDoc, x: string, balao: string) => projetoNoModelo(id, produtos as never, f, opcoes(x, id, f, balao), 'mercado');
const forma = (p: ReturnType<typeof montar>) => p.clipes.map((c) => `${c.duracao}|${(c.documento?.camadas ?? []).map((k) => `${k.tipo}:${k.nome}:${JSON.stringify((k as never as { animacao?: unknown }).animacao ?? null)}`).join(',')}`);

describe('peças da pessoa em todos os modelos', () => {
  for (const e of ESTILOS_DOS_CONCORRENTES) for (const f of ['9:16', '16:9'] as FormatoDoc[]) {
    it(`${e.id} ${f}`, () => {
      const a = montar(e.id, f, 'AAA', 'placa-amarela'), b = montar(e.id, f, 'BBB', 'placa-amarela');
      const j = JSON.stringify(b), erros: string[] = [];
      for (const peca of ['/logo-BBB', '/loja-BBB', '/fundo-BBB']) if (!j.includes(peca)) erros.push(`${peca} não aparece`);
      if (j.includes('AAA')) erros.push('sobrou AAA');
      const padroes = [...new Set(j.match(/\/studio\/(logos|fundos)[^"]+/g) ?? [])];
      if (padroes.length) erros.push(`do modelo: ${padroes.join(' ')}`);
      const cenas = b.clipes.map((c) => { const t = JSON.stringify(c); return ['logo', 'loja', 'fundo'].map((k) => t.split(`/${k}-BBB`).length - 1).join('/'); });
      if (duracaoTotal(a) !== duracaoTotal(b) || forma(a).join() !== forma(b).join().split('BBB').join('AAA')) erros.push('movimentos mudaram');
      if (process.env.VER) console.log(e.id, f, cenas.join(' '), '|', erros.join('; ').slice(0, 330));
      else expect(erros).toEqual([]);
    });
  }
});

describe('balão da pessoa em todos os modelos', () => {
  const limpa = (c: object) => JSON.stringify({ ...c, id: '' });
  const precos = (p: ReturnType<typeof montar>) => p.clipes.map((c) => (c.documento?.camadas ?? []).filter((k) => /^Preço( \d)?$/.test(k.nome)).map(limpa).join('|'));
  for (const e of ESTILOS_DOS_CONCORRENTES) for (const f of ['9:16', '16:9'] as FormatoDoc[]) {
    it(`${e.id} ${f}`, () => {
      const a = precos(montar(e.id, f, 'AAA', 'placa-verde')), b = precos(montar(e.id, f, 'AAA', 'estrela-azul'));
      expect(a.some(Boolean)).toBe(true);
      a.forEach((x, i) => { if (x) expect(x, `cena ${i}`).not.toBe(b[i]); });
    });
  }
});

describe('uma só logo da loja por cena', () => {
  for (const e of ESTILOS_DOS_CONCORRENTES) for (const f of ['9:16', '16:9'] as FormatoDoc[]) {
    it(`${e.id} ${f}`, () => {
      montar(e.id, f, 'AAA', 'placa-verde').clipes.forEach((c, i) => {
        const n = (c.documento?.camadas ?? []).filter((k) => JSON.stringify(k).includes('/loja-AAA')).length;
        // a Relâmpago fecha em duas metades: a placa pequena sai antes de a logo grande entrar
        expect(n, `cena ${i}`).toBeLessThanOrEqual(e.id === 'video-oferta-relampago' && i === 4 ? 2 : 1);
      });
    });
  }
});

describe('balão padrão e balões dos modelos novos', () => {
  for (const e of ESTILOS_DOS_CONCORRENTES) it(e.id, () => {
    const sem = (p: ReturnType<typeof montar>) => JSON.stringify(p).replace(/"id":"[^"]*"/g, '');
    // F-531: o balão que veio do modelo (sem a marca da pessoa) não muda a cena; o de mesmo nome escolhido por ela entra como escolhido
    const doModelo = opcoes('AAA', e.id, '9:16', null as never);
    doModelo.movimento = { ...doModelo.movimento, balao: e.balao, balaoDaPessoa: undefined };
    expect(sem(montar(e.id, '9:16', 'AAA', null as never))).toBe(sem(projetoNoModelo(e.id, produtos as never, '9:16', doModelo, 'mercado')));
    for (const [b, marca] of [['circulo-preto', '"aroDentro":"#ff2b2b"'], ['etiqueta-preta', '"formato":"etiqueta"'], ['placa-natal', '"placa":"/studio/palco/placa-natal']] as const)
      if (b !== e.balao) expect(JSON.stringify(montar(e.id, '9:16', 'AAA', b)), b).toContain(marca);
  });
});
