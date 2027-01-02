// F-531 (pedido do dono): o balão do passo a passo é o do próprio modelo de vídeo, nunca o de outro.
import { describe, it, expect } from 'vitest';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, comBalaoCerto, estiloDoModelo, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { docDoBalaoDoProjeto } from '@/lib/studio/video/balaoDaPessoa';
import { ESTILOS_DE_BALAO, fundoServeNoFormato, fundosDoSegmento, type EstiloDeBalao, type MovimentoDoPalco, type SegmentoDoStudio } from '@/lib/studio/palco';
import type { Camada, FormatoDoc } from '@/lib/studio/documento';

const seg = SEGMENTOS_DE_VIDEO.find((s) => s.produtos.length >= 3)!;
const produtos = seg.produtos.slice(0, 3).map((p) => ({ nome: p.nome, preco: p.preco, unidade: p.unidade, imagem: { url: p.src, fonte: 'MARCA', recortada: true } }));
const projeto = (id: string | null, f: FormatoDoc, movimento: MovimentoDoPalco) => {
  const fundo = fundosDoSegmento(seg.id as SegmentoDoStudio).find((x) => fundoServeNoFormato(x.id, f));
  return projetoNoModelo(id, produtos as never, f, { fundo: fundo as never, logoDoPalco: null, logoDaLoja: null, loja: 'Loja', textoBotao: 'X', movimento } as never, seg.id as SegmentoDoStudio);
};
type S = Extract<Camada, { tipo: 'selo' }>;
const cara = (c: Camada) => { const s = c as S; return JSON.stringify([s.nome, s.tipo, s.formato, s.cor, s.corFim, s.placa, s.valor, s.corValor]); };
const daCena = (p: ReturnType<typeof projeto>) => p.clipes.flatMap((c) => c.documento?.camadas ?? []).find((c) => c.tipo === 'selo' && /^Preço( \d+)?$/.test(c.nome));
const ids = [null, ...ESTILOS_DOS_CONCORRENTES.map((e) => e.id)];
const semEscolha = { anterior: null, balao: false };

describe('F-531: balão do modelo no passo a passo', () => {
  for (const f of ['9:16', '16:9'] as FormatoDoc[]) for (const id of ids) {
    it(`${id ?? 'original'} ${f}: o cartão é o balão da cena`, () => {
      const p = projeto(id, f, movimentoDoModelo(id, {}, {}, semEscolha));
      const d = docDoBalaoDoProjeto(p)!;
      expect(d.camadas.length).toBeGreaterThan(0);
      const selo = daCena(p);
      if (selo) expect(d.camadas.map(cara)).toContain(cara(selo));
      else for (const n of ['Preço', 'Cifrão', 'Centavos']) expect(d.camadas.map((c) => c.nome)).toContain(n);
      for (const c of d.camadas.filter((k) => k.tipo !== 'texto')) {
        expect(c.x).toBeGreaterThanOrEqual(-1); expect(c.y).toBeGreaterThanOrEqual(-1);
        expect(c.x + c.w).toBeLessThanOrEqual(1921); expect(c.y + c.h).toBeLessThanOrEqual(1081);
      }
    });
    it(`${id ?? 'original'} ${f}: o balão da pessoa entra na cena e no cartão`, () => {
      const nomes = [...new Set([id === 'video-farma-ofertas' ? null : estiloDoModelo(id)?.balao, // F-534: a placa dele é desenhada na cena, não é um selo
        id === 'video-oferta-relampago' ? 'placa-vermelha' : null, 'oval-vermelho'])].filter(Boolean) as EstiloDeBalao[];
      for (const balao of nomes) {
        const p = projeto(id, f, movimentoDoModelo(id, { balao, balaoDaPessoa: true }, {}, semEscolha));
        const selo = daCena(p) as S;
        expect(selo.formato).toBe((ESTILOS_DE_BALAO[balao] as { formato?: string }).formato ?? 'placa');
        expect(docDoBalaoDoProjeto(p)!.camadas.map(cara)).toEqual([cara(selo)]);
      }
    });
  }
  it('balão de outro modelo guardado no fundo não vira escolha da pessoa', () => {
    const sobra = movimentoDoModelo('video-festa-de-ofertas', {}, {}, semEscolha);
    const m = movimentoDoModelo('video-explosao-de-cinema', comBalaoCerto(sobra, null), {}, semEscolha);
    expect(m.balao).toBe(estiloDoModelo('video-explosao-de-cinema')!.balao); expect(m.balaoDaPessoa).toBeUndefined();
  });
  it('o balão da pessoa atravessa a troca de modelo e o rascunho antigo', () => {
    const m = movimentoDoModelo('video-explosao-de-cinema', { balao: 'placa-verde', balaoDaPessoa: true }, {}, semEscolha);
    expect([m.balao, m.balaoDaPessoa]).toEqual(['placa-verde', true]);
    expect(comBalaoCerto({ balao: 'placa-verde' }, 'video-explosao-de-cinema', true).balaoDaPessoa).toBe(true);
  });
});
