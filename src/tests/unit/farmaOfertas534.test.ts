import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ID_FARMA_OFERTAS } from '@/lib/studio/video/farmaOfertas';
import { estiloDoModelo, fundoDoEstilo, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';

const produtos = ['Dorflex', 'Shampoo'].map((nome) => ({ nome, preco: 18.9, precoDe: null, unidade: null, imagem: { url: '/studio/recortes/dorflex-gotas.webp' } })) as never;
const logoDaLoja = { id: 'l', nome: 'Loja', url: '/minha-loja.png', largura: 800, altura: 400 };
const montar = (lugarDaLoja?: 'baixo' | 'cima') => projetoNoModelo(ID_FARMA_OFERTAS, produtos, '9:16', { fundo: fundoDoEstilo(estiloDoModelo(ID_FARMA_OFERTAS)!, 'farmacia', '9:16'), logoDaLoja, movimento: { ...movimentoDoModelo(ID_FARMA_OFERTAS, {}, {}), lugarDaLoja } }, 'farmacia');
const daCena = (p: ReturnType<typeof montar>, nome: string, k = 1) => p.clipes[k].documento!.camadas.find((c) => c.nome === nome)!;

describe('F-534: Farma Ofertas', () => {
  it('logo do estabelecimento embaixo por padrão, ou em cima, sempre à direita, sem fundo e com movimento', () => {
    for (const [lugar, de, ate] of [[undefined, 0.85, 0.96], ['baixo', 0.85, 0.96], ['cima', 0, 0.1]] as const) {
      const l = daCena(montar(lugar), 'Logo do estabelecimento');
      expect(l.x).toBeGreaterThan(1080 * 0.6); expect(l.y).toBeGreaterThanOrEqual(1920 * de); expect(l.y + l.h).toBeLessThanOrEqual(1920 * ate);
      expect(new Set(l.animacao!.quadros!.map((q) => q.s)).size).toBeGreaterThan(3);
    }
  });
  it('o produto fica sempre na frente do balão de preço, em pé e na TV, no balão do modelo e no da pessoa', () => {
    for (const f of ['9:16', '16:9'] as const) for (const balao of [undefined, 'splash-amarelo'] as const) {
      const m = { ...movimentoDoModelo(ID_FARMA_OFERTAS, {}, {}), ...(balao ? { balao, balaoDaPessoa: true } : {}) } as never;
      const p = projetoNoModelo(ID_FARMA_OFERTAS, produtos, f, { logoDaLoja, movimento: m }, 'farmacia');
      for (const c of p.clipes.slice(1, -1)) { const nomes = c.documento!.camadas.map((x) => x.nome), produto = nomes.indexOf('Produto'); nomes.forEach((x, i) => { if (/^(Placa do preço|Preço|Cifrão|Centavos|Nome do produto)/.test(x)) expect(produto, `${f} ${x}`).toBeGreaterThan(i); }); }
    }
  });
  it('comprimidos e porcentagens: discretos, atrás da logo, do produto e do preço, com arquivo no projeto', () => {
    for (const f of ['9:16', '16:9'] as const) for (const c of projetoNoModelo(ID_FARMA_OFERTAS, produtos, f, { logoDaLoja, movimento: movimentoDoModelo(ID_FARMA_OFERTAS, {}, {}) }, 'farmacia').clipes) {
      const cs = c.documento!.camadas, pecas = cs.filter((x) => x.nome === 'Peça flutuando (efeito)') as { src: string; w: number }[];
      expect(pecas).toHaveLength(3); const ultima = cs.map((x) => x.nome).lastIndexOf('Peça flutuando (efeito)');
      cs.forEach((x, i) => { if (/^(Logo|Produto|Placa|Preço|Nome|Frase|Letreiro)/.test(x.nome)) expect(i, x.nome).toBeGreaterThan(ultima); });
      for (const p of pecas) { expect(existsSync(`public${p.src}`), p.src).toBe(true); expect(p.w / (f === '9:16' ? 1080 : 1920)).toBeLessThanOrEqual(0.36); }
      const l = pecas.map((p) => p.w).sort((x, y) => y - x); expect(l[0] / l[1]).toBeGreaterThan(1.5);
    }
  });
  it('o pulso da logo é só na troca de produto, no instante em que ele para; fora disso ela só flutua, sem parar', () => {
    const p = montar(), produto = daCena(p, 'Produto').animacao!.quadros!, logo = daCena(p, 'Logo do palco').animacao!.quadros!;
    const para = produto.find((q) => q.dx === 0)!.t, grandes = logo.filter((q) => q.s! > 1.02);
    expect(grandes[0].t - para).toBeGreaterThan(0); expect(grandes[0].t - para).toBeLessThan(0.05); expect(grandes.at(-1)!.t - para).toBeLessThan(1);
    expect(Math.max(...logo.map((q) => q.s!))).toBeGreaterThan(1.2);
    const calma = logo.filter((q) => q.t > 2).map((q) => q.dy!); expect(Math.max(...calma) - Math.min(...calma)).toBeGreaterThan(20);
    for (const [k, nome] of [[0, 'Logo do início'], [p.clipes.length - 1, 'Logo do palco']] as const) expect(daCena(p, nome, k).animacao!.quadros!.filter((q) => q.t > 0.5 && q.s! > 1.02)).toEqual([]);
    // na virada da cena a logo continua de onde estava
    const fim = logo.at(-1)!, comeco = (daCena(p, 'Logo do palco', 2)).animacao!.quadros![0]; expect(Math.abs(fim.dy! - comeco.dy!)).toBeLessThan(1);
    expect(daCena(p, 'Palco (efeito)').animacao ?? null).toBeNull();
  });
  it('F-535: o nome mora no balão e não desce para a foto quando o produto é baixo e largo (caía em cima do preço antigo)', () => {
    for (const f of ['9:16', '16:9'] as const) for (const c of projetoNoModelo(ID_FARMA_OFERTAS, produtos, f, { logoDaLoja, movimento: movimentoDoModelo(ID_FARMA_OFERTAS, {}, {}) }, 'farmacia').clipes)
      expect(c.documento!.camadas.filter((x) => x.acompanhaProdutoLargo)).toEqual([]);
    const outro = projetoNoModelo('video-explosao-de-fogo', produtos, '9:16', { movimento: movimentoDoModelo('video-explosao-de-fogo', {}, {}) }, 'mercado');
    expect(outro.clipes.some((c) => c.documento!.camadas.some((x) => x.acompanhaProdutoLargo))).toBe(true);
  });
  it('F-535: o preço fica numa etiqueta com triângulo e furo à esquerda, inteira à vista ao lado do produto, com o texto no corpo dela', () => {
    for (const f of ['9:16', '16:9'] as const) for (const c of projetoNoModelo(ID_FARMA_OFERTAS, produtos, f, { logoDaLoja, movimento: movimentoDoModelo(ID_FARMA_OFERTAS, {}, {}) }, 'farmacia').clipes.slice(1, -1)) {
      const cs = c.documento!.camadas, e = cs.find((x) => x.nome === 'Placa do preço final')! as unknown as { x: number; w: number; forma: string; ponta: number }, p = cs.find((x) => x.nome === 'Produto')!, n = cs.find((x) => x.nome === 'Nome do produto')!;
      expect(e.forma).toBe('etiqueta'); expect(p.x + p.w, f).toBeLessThanOrEqual(e.x);
      expect(n.x, f).toBeGreaterThanOrEqual(e.x + e.ponta * 0.85); expect(n.x + n.w).toBeLessThanOrEqual(e.x + e.w);
    }
  });
});
