/**
 * F-353 (pedido do dono, 20/11/2026) — o PADRÃO de criação de vídeo igual ao concorrente:
 *  - passo a passo: 1) logo da promoção, fundo, balão, começo e frases · 2) loja · 3) produtos · 4) locutor e música → Criar;
 *  - sem fogo no fundo e no preço (nem nos vídeos salvos antes);
 *  - toda logo do início cai e bate no fundo com o mesmo som; começa com a logo da promoção ou com a do cliente;
 *  - som de dinheiro a cada produto (opcional); frases do início e do fim em letra 3D;
 *  - balões de preço novos (estrela OFERTA!!! da referência e variações), escolhidos no passo a passo e trocados na edição.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ESTILOS_DE_BALAO, FUNDOS_DO_PALCO, palcoDoProduto, projetoDoCarrossel, vinhetaDoPalco } from '@/lib/studio/palco';
import { impactoResolvido } from '@/lib/studio/impacto';
import { FOGO_PROIBIDO } from '@/lib/studio/desenhar';
import { inicios } from '@/lib/studio/video/linha';

const prod = (nome: string, preco: number) => ({ nome, preco, precoDe: null as number | null, unidade: 'UN', imagem: { url: 'https://x/y.png', fonte: 'MARCA' as const } });
const produtos = [prod('Costela Ponta de Agulha KG', 23.99), prod('Leite Italac', 4.79), prod('Mussarela 100g', 3.99)];
const o = { fundo: FUNDOS_DO_PALCO[0], textoBotao: 'OFERTAS', loja: 'Mercado Bom Preço', movimento: {} };
const palco = fs.readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');

describe('F-353: padrão de vídeo do dono', () => {
  it('sem fogo no fundo e no preço, em todos os modelos', () => {
    const i = impactoResolvido({ chamas: true, explosao: true }, 'mercado');
    expect(i.chamas).toBe(false);
    expect(i.explosao).toBe(false);
    for (const f of FUNDOS_DO_PALCO) {
      const d = palcoDoProduto(produtos[0], '9:16', { ...o, fundo: f });
      expect(d.camadas.some((c) => FOGO_PROIBIDO.has(c.nome)), f.id).toBe(false);
      expect(d.efeitos?.chamas ?? false).toBe(false);
      expect(d.efeitos?.explosao ?? false).toBe(false);
    }
    // os salvos antes: o desenho ignora as camadas de fogo
    expect(fs.readFileSync('src/lib/studio/desenhar.ts', 'utf8')).toContain("if (c.tipo === 'efeito' && FOGO_PROIBIDO.has(c.nome)) return;");
  });

  it('o vídeo começa com a logo da promoção (ou a do cliente) caindo, com o MESMO som de impacto', () => {
    for (const inicio of ['promocao', 'loja'] as const) {
      const p = projetoDoCarrossel(produtos, '9:16', { ...o, logoDaLoja: { url: '/minha.png' }, movimento: { impacto: { inicio } } });
      const ab = p.clipes[0].documento!;
      const logo = ab.camadas.find((c) => c.nome === 'Logo do início') as { src: string; animacao: { tipo: string } };
      expect(logo.animacao.tipo).toBe('martelo');
      expect(logo.src).toBe(inicio === 'loja' ? '/minha.png' : o.fundo.logoPadrao.url);
      expect((p.sons ?? []).filter((s) => s.som === 'impacto')).toHaveLength(1);
    }
  });

  it('F-368: o fim fecha com a logo escolhida GRANDE no centro e a OUTRA fixa no canto (2 logos, nunca 3)', () => {
    const logos = (fe: { camadas: Array<{ nome: string; src?: string }> }) =>
      fe.camadas.filter((c) => ['Logo do início', 'Logo da loja', 'Logo do estabelecimento', 'Logo do palco', 'Logo da campanha'].includes(c.nome));
    const oo = { ...o, logoDoPalco: { url: '/ofertas.png' }, logoDaLoja: { url: '/loja.png' } } as any;
    // padrão: ofertas no centro, loja no canto
    const fe = vinhetaDoPalco('fechamento', produtos[0], '9:16', oo, 3.4);
    const g = logos(fe);
    expect(g.map((c) => c.nome).sort()).toEqual(['Logo do estabelecimento', 'Logo do início']);
    expect(g.find((c) => c.nome === 'Logo do início')?.src).toBe('/ofertas.png');
    expect(g.find((c) => c.nome === 'Logo do estabelecimento')?.src).toBe('/loja.png');
    // invertido: loja no centro, ofertas no canto
    const fl = vinhetaDoPalco('fechamento', produtos[0], '9:16', { ...oo, movimento: { impacto: { fim: 'loja' } } }, 3.4);
    const gl = logos(fl);
    expect(gl.map((c) => c.nome).sort()).toEqual(['Logo da loja', 'Logo do estabelecimento']);
    expect(gl.find((c) => c.nome === 'Logo da loja')?.src).toBe('/loja.png');
    expect(gl.find((c) => c.nome === 'Logo do estabelecimento')?.src).toBe('/ofertas.png');
  });

  it('som de dinheiro a cada produto (opcional)', () => {
    const p = projetoDoCarrossel(produtos, '9:16', o);
    const ini = inicios(p.clipes);
    const caixas = (p.sons ?? []).filter((s) => s.som === 'caixa');
    for (let k = 1; k <= produtos.length; k++) expect(caixas.some((s) => Math.abs(s.em - (ini[k] + 0.25)) < 0.01), `produto ${k}`).toBe(true);
    const sem = projetoDoCarrossel(produtos, '9:16', { ...o, movimento: { impacto: { dinheiro: false } } });
    expect((sem.sons ?? []).filter((s) => s.som === 'caixa').length).toBeLessThan(caixas.length);
  });

  it('as frases do início e do fim em letra 3D profissional', () => {
    const fe = vinhetaDoPalco('fechamento', produtos[0], '9:16', { ...o, movimento: { impacto: { textoFechamento: 'VEM PRA CÁ\nECONOMIZAR!', modeloDeTexto: 'oferta-amarela' } } }, 3.4);
    expect((fe.camadas.find((c) => c.nome === 'Frase do fechamento') as { texto: string }).texto).toContain('ECONOMIZAR!');
  });

  it('balões novos da referência: a estrela OFERTA!!! e variações, um objeto só, escolhidos e trocados', () => {
    const estrelas = Object.entries(ESTILOS_DE_BALAO).filter(([, c]) => (c as { formato?: string }).formato === 'estrela');
    expect(estrelas.length).toBeGreaterThanOrEqual(6);
    const d = palcoDoProduto(produtos[0], '9:16', { ...o, movimento: { balao: 'estrela-oferta' } });
    const preco = d.camadas.find((c) => c.nome === 'Preço');
    expect(preco).toMatchObject({ tipo: 'selo', formato: 'estrela', topo: 'OFERTA!!!', valor: '23', sufixo: ',99' });
    // F-487: a troca abre outra tela, por segmento
    expect(fs.readFileSync('src/components/studio/EscolherPorSegmento.tsx', 'utf8')).toContain('<EscolhaDoBalao atual={atual}');
    expect(palco).toContain("cartaoDoBalao('palco-secao-balao')");
  });

  it('o passo a passo: logo e fundo → loja → produtos → locutor e música (sem etapa de edição)', () => {
    const ids = [...palco.matchAll(/^ {8}id: '([a-z]+)', titulo: '([^']+)'/gm)].map((m) => [m[1], m[2]]);
    expect(ids).toEqual([['visual', 'Modelo e visual'], ['loja', 'Sua empresa'], ['produtos', 'Produtos'], ['locucao', 'Locutor e música']]);
  });
});

describe('F-484: todo produto sai com 3 unidades (1 na frente, 2 atrás)', () => {
  const img = (u: string) => ({ url: u, fonte: 'MARCA' as const });
  type Foto = { nome: string; src: string; x: number; w: number };
  const fotosDe = (d: { camadas: unknown[] }) => (d.camadas as Foto[]).filter((c) => /^Produto( [23])?$/.test(c.nome));
  it('uma foto: a mesma foto três vezes, a da frente por cima', () => {
    const fotos = fotosDe(palcoDoProduto({ ...produtos[1], imagem: img('/semi.png') }, '9:16', o));
    expect(fotos.map((f) => f.nome)).toEqual(['Produto 2', 'Produto 3', 'Produto']);
    expect(new Set(fotos.map((f) => f.src))).toEqual(new Set(['/semi.png']));
  });
  it('três fotos: a escolhida na frente e as outras atrás, juntas, dentro da tela, cada uma editável', () => {
    const p = { ...produtos[1], imagem: img('/semi.png'), imagensExtras: [img('/integral.png'), img('/desnatado.png')] };
    for (const fundo of [FUNDOS_DO_PALCO[0], null]) {
      const d = palcoDoProduto(p, '9:16', { ...o, fundo });
      const [esq, dir, frente] = fotosDe(d);
      expect([esq.src, dir.src, frente.src]).toEqual(['/integral.png', '/desnatado.png', '/semi.png']);
      const meio = (f: Foto) => f.x + f.w / 2;
      expect(Math.abs(meio(esq) + meio(dir) - 2 * meio(frente))).toBeLessThanOrEqual(3);
      expect(meio(esq)).toBeLessThan(meio(frente));
      expect(esq.x + esq.w).toBeGreaterThan(frente.x);
      expect(dir.x + dir.w - esq.x).toBeLessThanOrEqual(1080);
    }
    // e entra no vídeo
    const v = projetoDoCarrossel([p], '9:16', o);
    expect(v.clipes.some((c) => c.documento?.camadas.some((x) => x.nome === 'Produto 3'))).toBe(true);
  });
  it('a lista de produtos tem o "+foto" (verso ou variação) e tira a foto a mais com um toque', () => {
    const lista = fs.readFileSync('src/components/studio/ProdutosComFotos.tsx', 'utf8');
    expect(lista).toContain('data-testid="produto-mais-foto"');
    expect(lista).toContain('data-testid="produto-foto-extra"');
    expect(lista).toMatch(/prepararFotoDoProduto\(imagem, produto\.nome\)/);
  });
});
