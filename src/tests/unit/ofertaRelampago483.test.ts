import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { ID_OFERTA_RELAMPAGO, coresDoSegmento } from '@/lib/studio/video/ofertaRelampago';
import { modelosDoSegmento, projetoDoModeloDeVideo, projetoNoModelo, textosDoModelo } from '@/lib/studio/video/modelosDeVideo';
import { TEXTOS_DA_RELAMPAGO } from '@/lib/studio/video/textosDoVideo';

const produtos = ['Arroz', 'Feijão', 'Café'].map((nome, i) => ({ nome, preco: 8.9 + i, precoDe: null, unidade: null, imagem: null }));
const logo = (id: string) => ({ id, nome: id, url: `/${id}.png`, largura: 800, altura: 600 });

const fonte = (c: object) => ('src' in c ? (c.src as string | undefined) : undefined);

describe('F-483: Oferta Relâmpago', () => {
  it('cada segmento nasce com as suas cores', () => {
    const cores = ['mercado', 'padaria', 'hortifruti'].map((s) => JSON.stringify(coresDoSegmento(s)));
    expect(new Set(cores).size).toBe(3);
  });

  it('cada cor escolhida pela pessoa muda o seu pedaço do fundo', () => {
    type No = { nome?: string; camadas?: No[] } & Record<string, unknown>;
    const desenho = (nome: string, cor1: string, cor2: string) => {
      const achados: string[] = [];
      const andar = (n: unknown): void => {
        if (Array.isArray(n)) return n.forEach(andar);
        if (!n || typeof n !== 'object') return;
        if ((n as No).nome === nome) { const { id: _id, ...resto } = n as No; achados.push(JSON.stringify(resto)); }
        Object.values(n).forEach(andar);
      };
      andar(projetoNoModelo(ID_OFERTA_RELAMPAGO, produtos, '9:16', { cores: { cor1, cor2 } }, 'mercado'));
      expect(achados.length, nome).toBeGreaterThan(0);
      return achados.join();
    };
    const [a, b] = ['#123abc', '#fe45dc'];
    expect(desenho('Fundo oficial', b, b)).not.toBe(desenho('Fundo oficial', a, b));
    expect(desenho('Onda do fundo', a, a)).not.toBe(desenho('Onda do fundo', a, b));
    // a cor 2 é só da onda: não mexe nos raios
    expect(desenho('Fundo oficial', a, a)).toBe(desenho('Fundo oficial', a, b));
  });

  it('as duas logos são da pessoa: a da campanha e a da loja, com o nome e o endereço', () => {
    for (const formato of ['9:16', '16:9'] as const) {
      const p = JSON.stringify(projetoNoModelo(ID_OFERTA_RELAMPAGO, produtos, formato, { logoDoPalco: logo('campanha'), logoDaLoja: logo('loja'), loja: 'Mercado Teste', local: 'Rua Um, 10' } as never, 'mercado'));
      for (const x of ['/campanha.png', '/loja.png', 'Rua Um, 10']) expect(p, `${formato} ${x}`).toContain(x);
      // na TV fica só a logo da loja (dono, 29/12)
      if (formato === '9:16') expect(p.toUpperCase()).toContain('MERCADO TESTE');
      else expect(p.toUpperCase()).not.toContain('MERCADO TESTE');
    }
  });

  it('os objetos são os do segmento, misturados com moedas, e todo arquivo existe', () => {
    const fontes = (s: string) => [...new Set(JSON.stringify(projetoDoModeloDeVideo(ID_OFERTA_RELAMPAGO, s)).match(/\/studio\/(?:objetos|recortes)\/[^"]+/g) ?? [])];
    const por = ['mercado', 'padaria', 'hortifruti'].map(fontes);
    for (const lista of por) {
      expect(lista.some((x) => x.includes('moeda'))).toBe(true);
      for (const f of lista) expect(existsSync(`public${f}`), f).toBe(true);
    }
    expect(new Set(por.map((l) => l.filter((x) => !x.includes('moeda')).sort().join())).size).toBe(3);
  });

  it('todo texto do vídeo pode ser trocado pela pessoa', () => {
    const textos = Object.fromEntries(TEXTOS_DA_RELAMPAGO.map((c) => [c.chave, `Zq${c.chave.slice(0, 5)}`]));
    const montar = (precoDe: number | null) => JSON.stringify(projetoNoModelo(ID_OFERTA_RELAMPAGO, produtos.map((x) => ({ ...x, precoDe })), '9:16', { textos, local: 'Rua Um, 10' } as never, 'mercado')).toUpperCase();
    const tudo = montar(20) + montar(null);
    for (const c of TEXTOS_DA_RELAMPAGO) expect(tudo, c.chave).toContain(textos[c.chave].toUpperCase());
  });

  it('só a logo da loja: o nome não aparece; sem logo, o nome continua', () => {
    const montar = (extra: object) => JSON.stringify(projetoNoModelo(ID_OFERTA_RELAMPAGO, produtos, '9:16', { loja: 'Mercado Teste', soLogo: true, ...extra } as never, 'mercado')).toUpperCase();
    expect(montar({ logoDaLoja: logo('loja') })).not.toContain('MERCADO TESTE');
    expect(montar({})).toContain('MERCADO TESTE');
  });

  it('na TV os 3 produtos aparecem juntos; em pé, um de cada vez como na referência', () => {
    const comFoto = produtos.map((p, i) => ({ ...p, imagem: { url: `https://x/${i}.png`, fonte: 'OPENFOODFACTS' as const } }));
    // em pé: cada produto tem a sua própria cena, sozinho (só o encerramento junta os três)
    const cenas = projetoNoModelo(ID_OFERTA_RELAMPAGO, comFoto, '9:16', {}, 'mercado').clipes
      .map((c) => (c.documento?.camadas ?? []).map((x) => fonte(x)).filter((u): u is string => !!u?.startsWith('https://x/')));
    expect(cenas.slice(0, -1).every((c) => c.length === 1)).toBe(true);
    expect(new Set(cenas.slice(0, -1).flat()).size).toBe(3);
    const tv = JSON.stringify(projetoNoModelo(ID_OFERTA_RELAMPAGO, comFoto, '16:9', {}, 'mercado'));
    for (const i of [0, 1, 2]) expect(tv).toContain(`https://x/${i}.png`);
  });

  it('os modelos deitados têm as mesmas cenas, trocas e sons do formato em pé', () => {
    for (const m of modelosDoSegmento('mercado')) {
      const [v, h] = (['9:16', '16:9'] as const).map((f) => projetoNoModelo(m.id, produtos, f, {}, 'mercado'));
      const cenas = (p: typeof v) => p.clipes.map((c) => ({ tipo: c.tipo, transicao: c.transicao, efeitos: (c.documento as { efeitosDeTela?: unknown[] } | undefined)?.efeitosDeTela?.length }));
      expect(cenas(h), m.id).toEqual(cenas(v));
    }
  });

  it('Queima de Estoque e Concreto quebrando na TV: o preço fica no meio, na frente do produto', () => {
    for (const id of ['video-explosao-de-fogo', 'video-vidro-quebrando']) {
      const p = projetoNoModelo(id, produtos.map((x, i) => ({ ...x, imagem: { url: `https://x/${i}.png`, fonte: 'OPENFOODFACTS' as const } })), '16:9', {}, 'mercado');
      const docs = p.clipes.map((c) => c.documento).filter((d) => d?.camadas.some((c) => c.nome === 'Preço') && d.camadas.some((c) => fonte(c)?.startsWith('https://x/')));
      expect(docs.length, id).toBeGreaterThan(0);
      for (const d of docs) {
        const i = d!.camadas.findIndex((c) => c.nome === 'Preço'), preco = d!.camadas[i];
        expect(Math.abs(preco.x + preco.w / 2 - 960), id).toBeLessThan(40);
        expect(i, id).toBeGreaterThan(d!.camadas.map((c) => !!fonte(c)?.startsWith('https://x/')).lastIndexOf(true));
      }
    }
  });

  it('a faixa e o letreiro dos outros modelos também aceitam a frase da pessoa', () => {
    let comCampo = 0;
    for (const m of modelosDoSegmento('mercado')) {
      const campos = textosDoModelo(m.id, produtos, '9:16', {}, 'mercado');
      if (m.id === ID_OFERTA_RELAMPAGO || !campos.length) continue;
      comCampo++;
      const textos = Object.fromEntries(campos.map((c) => [c.chave, `Zq ${c.chave}`]));
      const p = JSON.stringify(projetoNoModelo(m.id, produtos, '9:16', { textos }, 'mercado')).toUpperCase();
      for (const c of campos) expect(p, `${m.id} ${c.chave}`).toContain(textos[c.chave].toUpperCase());
    }
    expect(comCampo).toBeGreaterThan(0);
  });
});
