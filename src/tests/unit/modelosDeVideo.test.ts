// F-438/F-439: o vídeo por segmento usa SÓ os palcos e encartes que já existem no Studio, e o nome do produto segue a regra do dono.
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { SEGMENTOS_DE_VIDEO, modelosDoSegmento, projetoDoModeloDeVideo } from '@/lib/studio/video/modelosDeVideo';
import { fundosDoSegmento } from '@/lib/studio/palco';
import { encartesDoSegmento } from '@/lib/studio/encartesOficiais';
import { duracaoTotal } from '@/lib/studio/video/linha';

const todos = SEGMENTOS_DE_VIDEO.flatMap((s) => modelosDoSegmento(s.id).map((m) => ({ s, m })));
const camadas = (p: ReturnType<typeof projetoDoModeloDeVideo>) => p.clipes.flatMap((c) => c.documento?.camadas ?? []);

describe('modelos de vídeo por segmento', () => {
  it('só oferece palcos e encartes que já existem, em todos os segmentos', () => {
    for (const s of SEGMENTOS_DE_VIDEO) {
      const pasta = s.trilha ?? 'mercado';
      const existentes = [...fundosDoSegmento(pasta).map((f) => `palco-${f.id}`), ...encartesDoSegmento(pasta).map((e) => `encarte-${e.id}`)];
      const ids = modelosDoSegmento(s.id).map((m) => m.id);
      expect(ids.some((i) => i.startsWith('palco-')), s.id).toBe(true);
      expect(ids.filter((i) => !existentes.includes(i)), s.id).toEqual([]);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('todo modelo monta um vídeo em pé, com abertura e fim, sem arte proibida e com arquivos que existem', () => {
    const faltando = new Set<string>();
    for (const { s, m } of todos) {
      const p = projetoDoModeloDeVideo(m.id, s.id);
      expect(p.formato, m.id).toBe('9:16');
      expect(p.clipes.length, `${s.id} ${m.id}`).toBeGreaterThanOrEqual(2);
      expect(Number.isFinite(duracaoTotal(p)) && duracaoTotal(p) > 3, `${s.id} ${m.id}`).toBe(true);
      const tudo = JSON.stringify(p);
      expect(tudo, `${s.id} ${m.id}`).not.toMatch(/\/studio\/fotos\/|\/studio\/logos\/ofertas-|pixabay|pexels/i);
      expect(tudo, `${s.id} ${m.id}`).toContain(s.logos[0].src);
      for (const [, src] of tudo.matchAll(/"(\/studio\/[^"?]+)"/g)) if (!existsSync(`public${src}`)) faltando.add(src);
    }
    expect([...faltando]).toEqual([]);
  });

  it('no palco o nome do produto fica em cima dele, com a letra padrão (não a 3D)', () => {
    for (const { s, m } of todos.filter((x) => x.m.tipo === 'palco' && x.s.produtos.length)) {
      const nomes = camadas(projetoDoModeloDeVideo(m.id, s.id)).filter((c) => c.nome === 'Nome do produto');
      expect(nomes, `${s.id} ${m.id}`).toHaveLength(s.produtos.length);
      for (const n of nomes) expect(n).toMatchObject({ fonte: 'poppins', acimaDoProduto: true });
    }
  });

  it('cada vídeo aberto é novo e um pedido desconhecido não quebra', () => {
    const { s, m } = todos[0];
    expect(projetoDoModeloDeVideo(m.id, s.id).clipes[0].id).not.toBe(projetoDoModeloDeVideo(m.id, s.id).clipes[0].id);
    expect(modelosDoSegmento('nao-existe')).toEqual([]);
    expect(projetoDoModeloDeVideo('nao-existe', 'nao-existe').clipes.length).toBeGreaterThan(1);
  });
});
