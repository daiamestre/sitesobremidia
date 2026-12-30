// F-502 (pedido do dono): logo, preço, nome, cápsula e produto se arrastam em qualquer modelo, com uma posição para cada produto.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { fundoServeNoFormato, fundosDoSegmento, type OpcoesDoPalco, type SegmentoDoStudio } from '@/lib/studio/palco';
import { cenaDoVideo, comPosicoes, deslocarGrupo, dentroDaTela, caixaDoGrupo, guardarPosicao, lugarDoGrupo } from '@/lib/studio/video/posicoesPorProduto';
import type { FormatoDoc } from '@/lib/studio/documento';
import type { Clipe } from '@/lib/studio/video/linha';

const FORMATOS: FormatoDoc[] = ['9:16', '16:9'];
const seg = SEGMENTOS_DE_VIDEO.find((s) => s.id === 'mercado')!;
const produtos = seg.produtos.slice(0, 3).map((p) => ({ nome: p.nome, preco: p.preco, precoDe: p.preco + 5, unidade: p.unidade, imagem: { url: p.src, fonte: 'MARCA', recortada: true } }));
const logo = { id: 'logo-x', nome: 'Logo X', url: '/logo-X.webp', largura: 1500, altura: 1000 };
const projeto = (id: string, formato: FormatoDoc) => {
  const fundo = fundosDoSegmento('mercado' as SegmentoDoStudio).find((f) => fundoServeNoFormato(f.id, formato));
  const o: OpcoesDoPalco = { fundo: fundo as never, logoDoPalco: logo, logoDaLoja: { url: '/loja-X.webp', nome: 'Loja X' }, loja: 'Loja X', textoBotao: 'BOTAO X', movimento: movimentoDoModelo(id, { impacto: { textoAbertura: 'A', textoFechamento: 'F' } }, {}, { anterior: null, balao: false }) };
  return projetoNoModelo(id, produtos as never, formato, o, 'mercado' as SegmentoDoStudio);
};

describe('F-502 cada elemento no lugar que a pessoa quer, produto por produto', () => {
  for (const e of ESTILOS_DOS_CONCORRENTES) for (const formato of FORMATOS) it(`${e.id} ${formato}`, () => {
    const p = projeto(e.id, formato), doc = (c: Clipe) => c.documento!, nomes = p.clipes.map((c) => c.nome ?? '');
    expect(comPosicoes(p, {}, e.id)).toBe(p);
    const meio = p.clipes.map((_, i) => i).slice(1, -1);
    expect(meio.length).toBeGreaterThan(0);
    for (const i of meio) for (const g of ['produto', 'nome', 'preco']) {
      const achou = caixaDoGrupo(doc(p.clipes[i]), g) ?? caixaDoGrupo(doc(p.clipes[i]), `${g}#1`);
      expect(achou, `${g} na cena ${i}`).not.toBeNull();
    }
    const alvo = meio[0], g = caixaDoGrupo(doc(p.clipes[alvo]), 'preco') ? 'preco' : 'preco#1';
    const q = dentroDaTela(doc(p.clipes[alvo]), g, { x: 40, y: -60 });
    const pos = guardarPosicao({}, cenaDoVideo(e.id, formato, nomes, alvo), g, q);
    const n = comPosicoes(p, pos, e.id);
    expect(lugarDoGrupo(doc(n.clipes[alvo]), g)).toEqual(q);
    n.clipes.forEach((c, i) => { if (i !== alvo) expect(doc(c)).toEqual(doc(p.clipes[i])); });
    expect(deslocarGrupo(doc(p.clipes[alvo]), g, { x: 1, y: 1 }).camadas.length).toBe(doc(p.clipes[alvo]).camadas.length);
  });
  it('voltar ao lugar apaga só aquela cena', () => {
    const t = guardarPosicao(guardarPosicao({}, 'a', 'preco', { x: 1, y: 2 }), 'b', 'logo', { x: 3, y: 4 });
    expect(guardarPosicao(t, 'a', null)).toEqual({ b: { logo: { x: 3, y: 4 } } });
  });
  it('a criação salva volta com as posições', () => {
    expect(readFileSync('src/pages/studioai/AcervoPage.tsx', 'utf8')).toContain('posicoes: d.posicoes ?? {}');
  });
});
