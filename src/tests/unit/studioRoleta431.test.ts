// F-431: encarte "Roleta de Ofertas" (referência do dono). Reprova se: algum elemento não for editável, a logo da
// roleta deixar de ser camada trocável, sumir a data da promoção, a frase do papel rasgado ou uma das 3 partes do
// rodapé (endereço, contato, formas de pagamento), o balão sair do centro ou qualquer imagem/fundo for esticado.
import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import path from 'node:path';
import { arranjoDoBalao, type Medir } from '@/lib/studio/balao';
import { ENCARTES_OFICIAIS, documentoDoEncarteOficial, formatosDoEncarte } from '@/lib/studio/encartesOficiais';
import { TAMANHO_DOC } from '@/lib/studio/documento';

const medir: Medir = (t, tam) => ({ largura: t.length * tam * 0.5, sobe: tam * 0.75, desce: 0 });
const e = ENCARTES_OFICIAIS.find((x) => x.id.startsWith('roleta-de-ofertas'))!;
const lista = Array.from({ length: 12 }, (_, i) => ({ nome: `Produto ${i} 1kg`, preco: 1.99 + i, precoDe: null, unidade: null, imagem: { url: `/studio/fotos/p${i}.webp` } }));

describe('F-431: Roleta de Ofertas', () => {
  it('existe em A4, 9:16, 16:9 e 4:5', () => {
    expect(e).toBeTruthy();
    expect(formatosDoEncarte(e)).toEqual(expect.arrayContaining(['a4', '9:16', '16:9', '4:5']));
  });

  it.each(['a4', '9:16', '16:9', '4:5'] as const)('%s: editável, logo trocável, data, frase, rodapé em 3 partes e nada esticado', async (f) => {
    const d = documentoDoEncarteOficial(e, lista as never, { quantos: 12 }, f);
    const { w: W, h: H } = TAMANHO_DOC[f];

    for (const c of d.camadas) {
      expect(c.visivel, `${f} ${c.nome} invisível`).toBe(true);
      if (c.nome !== 'Fundo oficial') expect(c.bloqueada, `${f} ${c.nome} travada`).toBe(false);
    }

    // logo da roleta: camada de imagem trocável
    const logos = d.camadas.filter((c) => c.nome === 'Logo do encarte');
    expect(logos, f).toHaveLength(1);
    expect(logos[0]).toMatchObject({ tipo: 'imagem', src: e.logoPadrao.url, ajuste: 'conter', bloqueada: false });

    // data da promoção e frase do papel rasgado: textos editáveis
    expect(d.camadas.find((c) => c.nome === 'Data da promoção'), f).toMatchObject({ tipo: 'texto', bloqueada: false });
    const frase = d.camadas.find((c) => c.nome === 'Frase do papel')!;
    expect(frase, f).toMatchObject({ tipo: 'texto', bloqueada: false });
    expect(frase.rot, f).toBe(-15);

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
