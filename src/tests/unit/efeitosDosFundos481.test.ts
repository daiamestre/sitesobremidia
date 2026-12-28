// F-481: cada fundo recriado tem o seu efeito e a sua troca; o que a pessoa escolheu e os modelos de vídeo não mudam.
import { describe, expect, it } from 'vitest';
import { FUNDOS_DO_PALCO, projetoDoCarrossel, type OpcoesDoPalco } from '@/lib/studio/palco';
import { EFEITOS_DOS_FUNDOS, comEfeitosDoFundo, efeitosDoFundo } from '@/lib/studio/video/efeitosDosFundos';
import { ESTILOS_DOS_CONCORRENTES, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { TRANSICOES } from '@/lib/studio/video/efeitos';
import { chaveCanonica } from '@/lib/tabloide/chave';
import { inicios } from '@/lib/studio/video/linha';

const produtos = ['Arroz Teste 5kg', 'Feijão Teste 1kg', 'Café Teste 500g'].map((nome, i) => ({ id: `p${i}`, nome, preco: 9.9 + i, imagem: '/logo-3d.png' })) as never as Parameters<typeof projetoDoCarrossel>[0];
const base = FUNDOS_DO_PALCO[0];
const com = (id: string, movimento: OpcoesDoPalco['movimento'] = {}): OpcoesDoPalco => ({ fundo: { ...base, id }, textoBotao: base.botoes[0], movimento });
const semId = (p: unknown) => JSON.stringify(p, (k, v) => (k === 'id' ? undefined : v));

describe('F-481: efeitos e trocas dos fundos', () => {
  it('os dois tipos do fundo usam os mesmos efeitos e fundo comum não muda', () => {
    expect(efeitosDoFundo('natal-verde-2')).toBe(efeitosDoFundo('natal-verde-1'));
    for (const f of FUNDOS_DO_PALCO) expect(efeitosDoFundo(f.id), f.id).toBeNull();
    const o = com(base.id), p = projetoDoCarrossel(produtos, '9:16', o);
    expect(comEfeitosDoFundo(p, base.id, o, '9:16')).toBe(p);
  });
  it('cada fundo troca todas as cenas sem tirar som nem fala do lugar', () => {
    for (const [id, e] of Object.entries(EFEITOS_DOS_FUNDOS)) for (const formato of ['9:16', '16:9'] as const) {
      const o = com(`${id}-1`), antes = projetoDoCarrossel(produtos, formato, o), copia = semId(antes), p = comEfeitosDoFundo(antes, `${id}-1`, o, formato);
      expect(semId(antes), id).toBe(copia);
      inicios(p.clipes).forEach((t, k) => expect(t, `${id} ${k}`).toBeCloseTo(inicios(antes.clipes)[k], 2));
      for (const c of p.clipes.slice(0, -1)) { expect(c.transicao.tipo, id).not.toBe('faixa'); expect(TRANSICOES.map((t) => t.id)).toContain(c.transicao.tipo); if (e.troca) expect(c.transicao).toEqual(e.troca); }
      for (const c of p.clipes) {
        const nomes = c.documento!.camadas.map((x) => x.nome), ids = c.documento!.camadas.map((x) => x.id);
        expect(new Set(ids).size, id).toBe(ids.length);
        if (e.brasas) { expect(nomes).toContain('Brasas do cenário'); if (nomes.includes('Produto')) expect(nomes.indexOf('Brasas do cenário')).toBeLessThan(nomes.indexOf('Produto')); }
        if (e.ambiente) expect(c.documento!.efeitos?.ambiente).toEqual(e.ambiente);
      }
    }
  });
  it('a troca escolhida à mão fica: a de todos e a de um produto só', () => {
    for (const id of ['natal-laranja-1', 'black-fogo-fitas-1']) {
      const todos = projetoNoModelo(null, produtos, '9:16', com(id, { transicao: 'dissolver' }), 'mercado');
      expect(todos.clipes.slice(0, -1).every((c) => c.transicao.tipo === 'dissolver')).toBe(true);
      expect(todos.clipes.some((c) => c.documento?.camadas.some((x) => /^troca-/.test(x.id)))).toBe(false);
      const chave = chaveCanonica('Arroz Teste 5kg');
      const um = projetoNoModelo(null, produtos, '9:16', com(id, { transicoes: { [chave]: 'zoom' } }), 'mercado');
      expect(um.clipes.find((c) => c.nome === 'Arroz Teste 5kg')!.transicao.tipo).toBe('zoom');
      expect(um.clipes.find((c) => c.nome === 'Feijão Teste 1kg')!.transicao.tipo).not.toBe('faixa');
    }
  });
  it('com modelo de vídeo, o fundo novo não põe efeito nenhum', () => {
    for (const e of ESTILOS_DOS_CONCORRENTES) expect(semId(projetoNoModelo(e.id, produtos, '9:16', com('natal-laranja-1'), 'mercado')), e.id).not.toMatch(/"ambiente"|tranco-dourado/);
  });
});
