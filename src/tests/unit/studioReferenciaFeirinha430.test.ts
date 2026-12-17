// F-430: encarte "Feirinha do Hortifrúti" fiel à referência do dono (docs/studio/referencias/feirinha-1-99.spec.json).
// Reprova se: algum elemento não for editável, o texto do balão sair do centro, a logo deixar de ser camada trocável
// (e grande, o destaque), a grade deixar de ser 4x4, o rodapé sumir ou qualquer imagem/fundo for esticado.
import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import path from 'node:path';
import { arranjoDoBalao, type Medir } from '@/lib/studio/balao';
import { ENCARTES_OFICIAIS, documentoDoEncarteOficial, formatosDoEncarte } from '@/lib/studio/encartesOficiais';
import { TAMANHO_DOC } from '@/lib/studio/documento';

const medir: Medir = (t, tam) => ({ largura: t.length * tam * 0.5, sobe: tam * 0.75, desce: 0 });
const e = ENCARTES_OFICIAIS.find((x) => x.id === 'feirinha-do-hortifruti-a4')!;
const lista = Array.from({ length: 16 }, (_, i) => ({ nome: `Produto ${i} 1kg`, preco: 1.99 + i, precoDe: null, unidade: i % 2 ? 'KG' : null, imagem: { url: `/studio/fotos/p${i}.webp` } }));
const centro = (c: { x: number; w: number; y: number; h: number }) => ({ cx: c.x + c.w / 2, cy: c.y + c.h / 2 });

describe('F-430: Feirinha do Hortifrúti igual à referência', () => {
  it('existe nos 4 tamanhos pedidos', () => {
    expect(e).toBeTruthy();
    expect(formatosDoEncarte(e)).toEqual(expect.arrayContaining(['a4', 'a4-h', '16:9', '9:16']));
  });

  it.each(['a4', 'a4-h', '16:9', '9:16'] as const)('%s: editável, logo destaque trocável, 4x4, rodapé e nada esticado', async (f) => {
    const d = documentoDoEncarteOficial(e, lista as never, { quantos: 16 }, f);
    const { w: W, h: H } = TAMANHO_DOC[f];

    // tudo editável: só o fundo fica travado
    for (const c of d.camadas) {
      expect(c.visivel, `${f} ${c.nome} invisível`).toBe(true);
      if (c.nome !== 'Fundo oficial') expect(c.bloqueada, `${f} ${c.nome} travada`).toBe(false);
    }

    // logo: UMA camada de imagem trocável, grande (destaque) e, em pé, centrada no topo
    const logos = d.camadas.filter((c) => c.nome === 'Logo do encarte');
    expect(logos, f).toHaveLength(1);
    const logo = logos[0];
    expect(logo).toMatchObject({ tipo: 'imagem', src: e.logoPadrao.url, ajuste: 'conter', bloqueada: false });
    expect((logo.w * logo.h) / (W * H), `${f}: logo pequena`).toBeGreaterThanOrEqual(0.08);
    if (H > W) {
      expect(Math.abs(centro(logo).cx / W - 0.5), `${f}: logo fora do centro`).toBeLessThanOrEqual(0.06);
      expect((logo.y + logo.h) / H, `${f}: logo não está no topo`).toBeLessThanOrEqual(0.32);
    }

    // grade 4x4 de cartões
    const placas = d.camadas.filter((c) => /^Placa \d+$/.test(c.nome));
    expect(placas, f).toHaveLength(16);
    expect(new Set(placas.map((p) => Math.round(p.x))).size, `${f}: colunas`).toBe(4);
    expect(new Set(placas.map((p) => Math.round(p.y))).size, `${f}: linhas`).toBe(4);

    // balão de preço: texto e valor centrados
    const baloes = d.camadas.filter((c) => /^Preço \d+$/.test(c.nome));
    expect(baloes, f).toHaveLength(16);
    for (const b of baloes) {
      expect(b.tipo).toBe('selo');
      if (b.tipo !== 'selo') continue;
      const a = arranjoDoBalao({ ...b, w: b.w, h: b.h }, medir);
      const fim = a.sufixo ? a.sufixo.x + a.sufixo.w : a.valor.x + a.valor.w;
      const ini = a.moeda ? a.moeda.x : a.valor.x;
      expect(Math.abs((ini + fim) / 2), `${f} ${b.nome}: fora do centro`).toBeLessThanOrEqual(b.w * 0.02);
    }

    // textos da placa, do oval e da faixa: centrados e editáveis (camadas de texto, não pintados no fundo)
    for (const nome of ['Texto da placa', 'Texto do oval', 'Faixa de madeira — texto']) {
      const t = d.camadas.find((c) => c.nome === nome);
      expect(t, `${f}: falta ${nome}`).toMatchObject({ tipo: 'texto', alinhamento: 'center', bloqueada: false });
    }
    // os textos da placa e do oval ficam acima da logo grande (nunca escondidos por ela)
    const ordem = (n: string) => d.camadas.findIndex((c) => c.nome === n);
    expect(ordem('Texto da placa')).toBeGreaterThan(ordem('Logo do encarte'));
    expect(ordem('Texto do oval')).toBeGreaterThan(ordem('Logo do encarte'));

    // rodapé presente até o fim da arte, com endereço, WhatsApp e pagamento
    const rodape = d.camadas.find((c) => c.nome === 'Rodapé')!;
    expect(rodape, f).toBeTruthy();
    expect((rodape.y + rodape.h) / H, `${f}: rodapé não chega ao fim`).toBeGreaterThanOrEqual(0.9);
    for (const n of ['Rodapé — endereço', 'Rodapé — telefone', 'Rodapé — aceitamos']) expect(d.camadas.some((c) => c.nome === n), `${f}: falta ${n}`).toBe(true);
    // com os dados do cliente, telefone e endereço viram camadas de texto editáveis dentro do rodapé
    const cheio = documentoDoEncarteOficial(e, lista as never, { quantos: 16, telefone: '(81) 99999-1234', endereco: 'Rua das Flores, 10 – Centro' }, f);
    for (const [n, t] of [['Telefone', '(81) 99999-1234'], ['Endereço', 'Rua das Flores, 10 – Centro']]) {
      const c = cheio.camadas.find((x) => x.nome === n)!;
      expect(c, `${f}: falta ${n}`).toMatchObject({ tipo: 'texto', texto: t, bloqueada: false });
      expect(c.y >= rodape.y - 1 && c.y + c.h <= rodape.y + rodape.h + 1, `${f} ${n} fora do rodapé`).toBe(true);
    }

    // nada esticado: toda imagem com "conter", e o fundo do tamanho exato do formato
    for (const c of d.camadas) if (c.tipo === 'imagem' && c.nome !== 'Fundo oficial') expect(c.ajuste, `${f} ${c.nome} pode esticar`).toBe('conter');
    const fundo = d.camadas.find((c) => c.nome === 'Fundo oficial')!;
    expect(fundo).toMatchObject({ tipo: 'imagem', x: 0, y: 0, w: W, h: H });
    if (fundo.tipo === 'imagem') {
      const m = await sharp(path.join(process.cwd(), 'public', fundo.src)).metadata();
      expect([m.width, m.height], `${f}: fundo com proporção diferente (esticaria)`).toEqual([W, H]);
    }
  });
});
