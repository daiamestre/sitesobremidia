// F-432: encarte "Açougue – Qualidade em Cada Corte" (fundo do dono). Reprova se: algum elemento não for editável, a logo da
// placa deixar de ser camada trocável, sumir o cartão da data ou uma das 3 partes do rodapé (endereço, contato, formas de
// pagamento), o balão sair do centro, o encarte não for do açougue ou qualquer imagem/fundo for esticado.
import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import path from 'node:path';
import { arranjoDoBalao, type Medir } from '@/lib/studio/balao';
import { ENCARTES_OFICIAIS, documentoDoEncarteOficial, ehModeloComplementar, formatosDoEncarte } from '@/lib/studio/encartesOficiais';
import { TAMANHO_DOC } from '@/lib/studio/documento';

const medir: Medir = (t, tam) => ({ largura: t.length * tam * 0.5, sobe: tam * 0.75, desce: 0 });
const e = ENCARTES_OFICIAIS.find((x) => x.id === 'acougue-qualidade-em-cada-corte')!;
const lista = Array.from({ length: 12 }, (_, i) => ({ nome: `Produto ${i} 1kg`, preco: 1.99 + i, precoDe: null, unidade: null, imagem: { url: `/studio/fotos/p${i}.webp` } }));

describe('F-432: Açougue – Qualidade em Cada Corte', () => {
  it('existe em A4, na pasta do açougue, como modelo complementar com logo de açougue', () => {
    expect(e).toBeTruthy();
    expect(formatosDoEncarte(e)).toEqual(['9:16', '16:9', 'a4']);
    expect(e.segmento).toBe('acougue');
    expect(ehModeloComplementar(e)).toBe(true);
    expect(e.logoPadrao.id).toBe('promocao-ofertao-da-carne');
  });

  it.each(['a4', '9:16', '16:9'] as const)('%s: editável, logo trocável, cartão da data, rodapé em 3 partes e nada esticado', async (f) => {
    const d = documentoDoEncarteOficial(e, lista as never, { quantos: 12 }, f);
    const { w: W, h: H } = TAMANHO_DOC[f];

    for (const c of d.camadas) {
      expect(c.visivel, `${f} ${c.nome} invisível`).toBe(true);
      if (c.nome !== 'Fundo oficial') expect(c.bloqueada, `${f} ${c.nome} travada`).toBe(false);
    }

    // logo da placa: camada de imagem trocável
    const logos = d.camadas.filter((c) => c.nome === 'Logo do encarte');
    expect(logos, f).toHaveLength(1);
    expect(logos[0]).toMatchObject({ tipo: 'imagem', src: e.logoPadrao.url, ajuste: 'conter', bloqueada: false });

    // cartão da data (vermelho, borda amarela) e a data editável por cima dele
    const cartao = d.camadas.find((c) => c.nome === 'Cartão da data')!;
    expect(cartao, f).toMatchObject({ tipo: 'forma', bloqueada: false });
    const data = d.camadas.find((c) => c.nome === 'Data da promoção')!;
    expect(data, f).toMatchObject({ tipo: 'texto', bloqueada: false });
    expect(d.camadas.indexOf(data)).toBeGreaterThan(d.camadas.indexOf(cartao));
    expect(data.x >= cartao.x && data.x + data.w <= cartao.x + cartao.w, `${f}: data fora do cartão`).toBe(true);

    // produtos com balão de preço centrado
    const baloes = d.camadas.filter((c) => /^Preço \d+$/.test(c.nome));
    expect(baloes.length, f).toBe(12);
    for (const b of baloes) {
      if (b.tipo !== 'selo') throw new Error(`${f} ${b.nome} não é selo`);
      const a = arranjoDoBalao({ ...b, w: b.w, h: b.h }, medir);
      const fim = a.sufixo ? a.sufixo.x + a.sufixo.w : a.valor.x + a.valor.w;
      const ini = a.moeda ? a.moeda.x : a.valor.x;
      expect(Math.abs((ini + fim) / 2), `${f} ${b.nome}: fora do centro`).toBeLessThanOrEqual(b.w * 0.02);
    }

    // rodapé em 3 partes, na ordem: endereço, contato, pagamento
    const ordem = ['Rodapé — endereço', 'Rodapé — telefone', 'Rodapé — formas de pagamento'].map((n) => d.camadas.find((c) => c.nome === n));
    for (const c of ordem) expect(c, f).toMatchObject({ tipo: 'texto', bloqueada: false });
    expect(ordem[0]!.x < ordem[1]!.x && ordem[1]!.x < ordem[2]!.x, `${f}: ordem do rodapé`).toBe(true);
    const cheio = documentoDoEncarteOficial(e, lista as never, { quantos: 12, telefone: '(81) 99999-1234', endereco: 'Rua das Flores, 10' }, f);
    expect(cheio.camadas.find((c) => c.nome === 'Telefone')).toMatchObject({ tipo: 'texto', texto: '(81) 99999-1234' });
    expect(cheio.camadas.find((c) => c.nome === 'Endereço')).toMatchObject({ tipo: 'texto', texto: 'Rua das Flores, 10' });

    // nada esticado
    for (const c of d.camadas) if (c.tipo === 'imagem' && c.nome !== 'Fundo oficial') expect(c.ajuste, `${f} ${c.nome} pode esticar`).toBe('conter');
    const fundo = d.camadas.find((c) => c.nome === 'Fundo oficial')!;
    expect(fundo).toMatchObject({ tipo: 'imagem', x: 0, y: 0, w: W, h: H });
    if (fundo.tipo === 'imagem') {
      const m = await sharp(path.join(process.cwd(), 'public', fundo.src)).metadata();
      expect([m.width, m.height], `${f}: fundo com proporção diferente`).toEqual([W, H]);
    }
  });
});
