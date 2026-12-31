// F-528 (pedido do dono): a cápsula de oferta aceita o nome que o usuário quiser e cresce junto, sem sair da tela.
import { describe, it, expect } from 'vitest';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { fundoServeNoFormato, fundosDoSegmento, type SegmentoDoStudio } from '@/lib/studio/palco';
import { TAMANHO_DOC, type FormatoDoc } from '@/lib/studio/documento';

const seg = SEGMENTOS_DE_VIDEO.find((s) => s.produtos.length >= 3)!;
const produtos = seg.produtos.slice(0, 3).map((p) => ({ nome: p.nome, preco: p.preco, unidade: p.unidade, imagem: { url: p.src, fonte: 'MARCA', recortada: true } }));
const capsulas = (id: string, f: FormatoDoc, textoCapsula: string) => {
  const fundo = fundosDoSegmento(seg.id as SegmentoDoStudio).find((x) => fundoServeNoFormato(x.id, f));
  const p = projetoNoModelo(id, produtos as never, f, { fundo: fundo as never, logoDoPalco: null, logoDaLoja: null, loja: 'Loja', textoBotao: 'X',
    movimento: movimentoDoModelo(id, { impacto: { textoCapsula, capsula: true } }, {}, { anterior: null, balao: false }) } as never, seg.id as SegmentoDoStudio);
  return p.clipes.flatMap((c) => (c.documento?.camadas ?? []).filter((k) => k.nome === 'Botão' && k.visivel)) as { x: number; w: number; tamanho: number; texto: string }[];
};

describe('F-528: cápsula de oferta', () => {
  for (const f of ['9:16', '16:9'] as FormatoDoc[]) for (const { id } of ESTILOS_DOS_CONCORRENTES) it(`${id} ${f}`, () => {
    const W = TAMANHO_DOC[f].w, curta = capsulas(id, f, 'OFERTA'), media = capsulas(id, f, 'OFERTA IMPERDÍVEL HOJE'), longa = capsulas(id, f, 'SOMENTE NESTE FINAL DE SEMANA NA LOJA 12');
    if (process.env.VER) console.log(id, f, [curta, media, longa].map((l) => l.slice(0, 1).map((k) => `${(k.x / W).toFixed(2)}+${(k.w / W).toFixed(2)} t${k.tamanho}`)).join(' | '));
    expect(media.length).toBe(curta.length);
    media.forEach((k, i) => expect(k.w).toBeGreaterThan(curta[i].w));
    for (const k of [...curta, ...media, ...longa]) {
      expect(k.x).toBeGreaterThanOrEqual(0); expect(k.x + k.w).toBeLessThanOrEqual(W + 1);
      expect(k.tamanho * 0.5 * k.texto.length).toBeLessThanOrEqual(k.w);
    }
  });
});
