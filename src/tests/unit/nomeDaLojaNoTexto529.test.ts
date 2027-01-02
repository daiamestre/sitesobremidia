// F-529 (pedido do dono): o nome da loja vira o texto do início e do fim, e o que a pessoa escreve vale exatamente.
import { describe, it, expect } from 'vitest';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, frasesPadrao, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { fundoServeNoFormato, fundosDoSegmento, type SegmentoDoStudio } from '@/lib/studio/palco';
import type { FormatoDoc } from '@/lib/studio/documento';

const seg = SEGMENTOS_DE_VIDEO.find((s) => s.produtos.length >= 3)!, pasta = seg.id as SegmentoDoStudio;
const produtos = seg.produtos.slice(0, 3).map((p) => ({ nome: p.nome, preco: p.preco, unidade: p.unidade, imagem: { url: p.src, fonte: 'MARCA', recortada: true } }));
const limpo = (t: string) => t.toUpperCase().replace(/\s+/g, ' ');
const textos = (id: string | null, f: FormatoDoc, impacto: object) => {
  const fundo = fundosDoSegmento(pasta).find((x) => fundoServeNoFormato(x.id, f));
  const p = projetoNoModelo(id, produtos as never, f, { fundo: fundo as never, logoDoPalco: null, logoDaLoja: null, loja: 'Mercado Pai Filho', textoBotao: 'X',
    movimento: movimentoDoModelo(id, { impacto } as never, {}, { anterior: null, balao: false }) } as never, pasta);
  return p.clipes.map((c) => limpo((c.documento?.camadas ?? []).filter((k) => k.visivel).map((k) => (k as { texto?: string }).texto ?? '').join(' ')));
};

describe('F-529: o nome da loja nunca fica atrás da logo do início', () => {
  for (const f of ['9:16', '16:9'] as FormatoDoc[]) for (const id of [null, ...ESTILOS_DOS_CONCORRENTES.map((e) => e.id)]) it(`${id ?? 'original'} ${f}`, () => {
    const p = projetoNoModelo(id, produtos as never, f, { fundo: fundosDoSegmento(pasta).find((x) => fundoServeNoFormato(x.id, f)) as never, logoDoPalco: null, logoDaLoja: null, loja: 'Mercado Pai Filho', textoBotao: 'X',
      movimento: movimentoDoModelo(id, { impacto: { modeloDeTexto: 'oferta-amarela' } } as never, {}, { anterior: null, balao: false }) } as never, pasta);
    const cs = (p.clipes[0].documento?.camadas ?? []).filter((k) => k.visivel), H = f === '9:16' ? 1920 : 1080;
    const logo = cs.find((k) => k.nome === 'Logo do início'), frase = cs.find((k) => k.nome === 'Frase da abertura');
    if (!logo || !frase) return;
    // F-534: na TV do Farma Ofertas a frase fica AO LADO da logo, não embaixo
    if (frase.x < logo.x + logo.w) expect(frase.y).toBeGreaterThanOrEqual(logo.y + logo.h - H * 0.03); // 0,03: margem vazia da caixa da logo
    expect(frase.y + frase.h).toBeLessThanOrEqual(H);
  });
});

describe('F-529: nome da loja no texto do início e do fim', () => {
  for (const f of ['9:16', '16:9'] as FormatoDoc[]) for (const id of [null, ...ESTILOS_DOS_CONCORRENTES.map((e) => e.id)]) it(`${id ?? 'original'} ${f}`, () => {
    const t = textos(id, f, { modeloDeTexto: 'oferta-amarela' });
    if (process.env.VER) console.log(id, f, JSON.stringify(t).slice(0, 400));
    expect(t.slice(0, 2).join(' ')).toContain('PAI FILHO');
    expect(t.at(-1)).toContain('PAI FILHO');
    if (id === 'video-oferta-relampago') return;
    const p = frasesPadrao(id, pasta, 'Mercado Pai Filho');
    expect(t.join(' ')).toContain(limpo(p.textoAbertura)); expect(t.join(' ')).toContain(limpo(p.textoFechamento));
    const meu = textos(id, f, { modeloDeTexto: 'oferta-amarela', textoAbertura: 'SO HOJE AQUI', textoFechamento: 'VOLTE SEMPRE' }).join(' ');
    expect(meu).toContain('SO HOJE AQUI'); expect(meu).toContain('VOLTE SEMPRE'); expect(meu).not.toContain(limpo(p.textoAbertura));
  });
});
