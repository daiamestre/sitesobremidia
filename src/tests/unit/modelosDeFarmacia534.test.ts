import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CORES_DA_FARMA_OFERTAS, ID_FARMA_OFERTAS, corFarmaDoSrc, srcDaCorFarma } from '@/lib/studio/video/farmaOfertas';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, amostraDoModelo, estilosDoSegmento, fundoDoEstilo, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import type { AjustesDoPalco } from '@/lib/studio/palco';

describe('F-535: Farma Ofertas é exclusivo da farmácia', () => {
  it('a farmácia tem só Impacto Animado (sempre o primeiro), Farma Ofertas e Oferta Relâmpago; os outros segmentos continuam com todos os gerais', () => {
    expect(estilosDoSegmento('farmacia').map((e) => e.id)).toEqual([ID_FARMA_OFERTAS, 'video-oferta-relampago']);
    expect(estilosDoSegmento('mercado')).toHaveLength(ESTILOS_DOS_CONCORRENTES.length - 1);
  });
  it('não aparece em nenhum outro segmento', () => {
    for (const s of SEGMENTOS_DE_VIDEO.filter((x) => x.id !== 'farmacia')) expect(estilosDoSegmento(s.id).map((e) => e.id), s.id).not.toContain(ID_FARMA_OFERTAS);
  });
  it('tem amostra gravada em pé e na TV', () => {
    for (const f of ['9:16', '16:9'] as const) { const a = amostraDoModelo(ID_FARMA_OFERTAS, f, 'farmacia')!; expect(existsSync(`public${a.video}`) && existsSync(`public${a.poster}`)).toBe(true); }
  });
});

describe('F-535: as cores do Farma Ofertas', () => {
  it('a original e mais 7, cada uma com a miniatura', () => {
    expect(CORES_DA_FARMA_OFERTAS).toHaveLength(8);
    for (const c of CORES_DA_FARMA_OFERTAS) expect(existsSync(`public/studio/palco/farma-ofertas${c.id ? `-${c.id}` : ''}-mini.webp`), c.id).toBe(true);
    expect(corFarmaDoSrc('/studio/palco/saude-em-oferta-v-st.webp')).toBeNull();
  });
  it.each(CORES_DA_FARMA_OFERTAS.map((c) => c.id))('cor "%s": troca parede, palco e placa nos dois formatos; a logo da campanha é a mesma', (cor) => {
    const produtos = [{ nome: 'Dorflex', preco: 18.9, precoDe: null, unidade: null, imagem: { url: '/studio/recortes/dorflex-gotas.webp' } }] as never;
    for (const f of ['9:16', '16:9'] as const) {
      const src = srcDaCorFarma(cor, f); expect(corFarmaDoSrc(src)).toBe(cor); expect(existsSync(`public${src}`), src).toBe(true);
      const fundo = fundoDoEstilo(ESTILOS_DOS_CONCORRENTES.find((e) => e.id === ID_FARMA_OFERTAS)!, 'farmacia', f), movimento = movimentoDoModelo(ID_FARMA_OFERTAS, {}, {});
      const monta = (ajustes: AjustesDoPalco) => projetoNoModelo(ID_FARMA_OFERTAS, produtos, f, { fundo, movimento, ajustes }, 'farmacia').clipes.map((c) => c.documento!.camadas as { nome: string; src?: string }[]);
      const cenas = monta({ [f]: { 'Fundo oficial': { src, visivel: true } } } as never), base = monta({});
      cenas.forEach((cs, k) => {
        const artes = cs.filter((c) => /farma-ofertas.*-(parede|palco)\.webp/.test(c.src ?? '')); expect(artes.length).toBeGreaterThanOrEqual(2);
        for (const a of artes) { expect(existsSync(`public${a.src}`), a.src).toBe(true); expect(a.src).toContain(`farma-ofertas${cor ? `-${cor}` : ''}${f === '16:9' ? '-h' : ''}-p`); }
        const logo = (x: typeof cs) => x.find((c) => /^Logo do (início|palco)$/.test(c.nome))?.src; expect(logo(cs)).toBe(logo(base[k]));
      });
    }
  });
  it('a escolha de cor está no passo a passo e no editor direto, só neste modelo', () => {
    const t = readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');
    expect(t.match(/\{coresDoModelo\}/g)).toHaveLength(2); expect(t).toContain('const coresDoModelo = modeloDeVideo === ID_FARMA_OFERTAS &&');
  });
});
