// F-438/F-439: o vídeo por segmento usa SÓ os palcos e encartes que já existem no Studio, e o nome do produto segue a regra do dono.
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { SEGMENTOS_DE_VIDEO, ESTILOS_DOS_CONCORRENTES, TROCAS_DE_IMPACTO, logoDoEstilo, modelosDoSegmento, projetoDoModeloDeVideo, amostraDoModelo, movimentoDoModelo, projetoNoModelo } from '@/lib/studio/video/modelosDeVideo';
import { fundosDoSegmento, type MovimentoDoPalco } from '@/lib/studio/palco';
import { encartesDoSegmento } from '@/lib/studio/encartesOficiais';
import { chaveCanonica } from '@/lib/tabloide/chave';
import { duracaoTotal } from '@/lib/studio/video/linha';
import { exemploDaRelampago } from '@/lib/studio/video/ofertaRelampago';

const todos = SEGMENTOS_DE_VIDEO.flatMap((s) => modelosDoSegmento(s.id).map((m) => ({ s, m })));
const camadas = (p: ReturnType<typeof projetoDoModeloDeVideo>) => p.clipes.flatMap((c) => c.documento?.camadas ?? []);

describe('modelos de vídeo por segmento', () => {
  it('só oferece palcos e encartes que já existem, em todos os segmentos', () => {
    for (const s of SEGMENTOS_DE_VIDEO) {
      const pasta = s.trilha ?? 'mercado';
      const existentes = [...fundosDoSegmento(pasta).map((f) => `palco-${f.id}`), ...encartesDoSegmento(pasta).map((e) => `encarte-${e.id}`)];
      const ids = modelosDoSegmento(s.id).filter((m) => m.tipo !== 'estilo').map((m) => m.id);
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
      const estilo = ESTILOS_DOS_CONCORRENTES.find((e) => e.id === m.id);
      expect(tudo, `${s.id} ${m.id}`).toContain(estilo ? logoDoEstilo(estilo, s).url : s.logos[0].src);
      for (const [, src] of tudo.matchAll(/"(\/studio\/[^"?]+)"/g)) if (!existsSync(`public${src}`)) faltando.add(src);
    }
    expect([...faltando]).toEqual([]);
  }, 60000);

  it('no palco o nome do produto fica em cima dele, com a letra padrão (não a 3D)', () => {
    for (const { s, m } of todos.filter((x) => x.m.tipo === 'palco' && x.s.produtos.length)) {
      const nomes = camadas(projetoDoModeloDeVideo(m.id, s.id)).filter((c) => c.nome === 'Nome do produto');
      expect(nomes, `${s.id} ${m.id}`).toHaveLength((exemploDaRelampago(s.id).produtos.length ? exemploDaRelampago(s.id) : s).produtos.length);
      for (const n of nomes) expect(n).toMatchObject({ fonte: 'poppins', acimaDoProduto: true });
    }
  }, 60000);

  it('F-442: pelo menos 5 modelos de impacto em todo segmento, cada troca com filmagem real e estrondo', () => {
    expect(ESTILOS_DOS_CONCORRENTES.length).toBeGreaterThanOrEqual(5);
    for (const s of SEGMENTOS_DE_VIDEO) {
      const estilos = modelosDoSegmento(s.id).filter((m) => m.tipo === 'estilo');
      expect(estilos.length, s.id).toBeGreaterThanOrEqual(s.id === 'farmacia' ? 2 : 5); // F-535 (dono): farmácia só com os dois dela, por enquanto
      for (const m of estilos) {
        const e = ESTILOS_DOS_CONCORRENTES.find((x) => x.id === m.id)!;
        const p = projetoDoModeloDeVideo(m.id, s.id);
        const trocas = camadas(p).filter((c) => c.id.startsWith(`troca-${e.troca}-`));
        // F-452: o modelo do concreto troca com a logo passando em toda entrada de produto (imersão); a chacoalha (F-462) ficou guardada
        if (e.troca === 'cacos') {
          const produtos = p.clipes.filter((c) => c.documento?.camadas.some((x) => x.nome === 'Produto')).length;
          expect(camadas(p).filter((c) => c.nome === 'Logo passando na troca').length, `${s.id} ${m.id}`).toBe(produtos);
        }
        // F-463: no Natal a troca é o giro em mosaico com a chuva de estrelas, uma em cada entrada de produto
        else if (e.troca === 'natal') {
          const produtos = p.clipes.filter((c) => c.documento?.camadas.some((x) => x.nome === 'Produto')).length;
          expect(produtos, `${s.id} ${m.id}`).toBeGreaterThan(0);
          expect(camadas(p).filter((c) => c.nome === 'Estrelas da troca (efeito)').length, `${s.id} ${m.id}`).toBe(produtos);
        }
        // F-483: na Oferta Relâmpago a passada vertical borrada é desenhada dentro da cena; entre os clipes o corte é seco, para o fundo ficar parado
        else if (e.id === 'video-oferta-relampago' || e.id === 'video-farma-ofertas') {
          const produtos = p.clipes.filter((c) => c.documento?.camadas.some((x) => x.nome === 'Produto'));
          // segmento sem produto pronto (moda): abertura e fechamento; o usuário põe os produtos dele
          expect(p.clipes.length, `${s.id} ${m.id}`).toBeGreaterThanOrEqual(2);
          expect(produtos.length, `${s.id} ${m.id}`).toBeGreaterThanOrEqual(s.produtos.length ? 2 : 0);
          expect(produtos.every((c) => c.transicao?.tipo === 'corte'), `${s.id} ${m.id}`).toBe(true);
        }
        // F-464: no encarte a troca é a faixa diagonal que cruza a tela (referência r08), não a filmagem da explosão
        else if (e.troca === 'explosao') {
          const produtos = p.clipes.filter((c) => c.documento?.camadas.some((x) => x.nome === 'Produto')).length;
          expect(camadas(p).filter((c) => c.nome === 'Faixa da passagem').length, `${s.id} ${m.id}`).toBeGreaterThanOrEqual(Math.max(2, produtos));
          expect(trocas.length, `${s.id} ${m.id}`).toBe(0);
        }
        else expect(trocas.length, `${s.id} ${m.id}`).toBeGreaterThanOrEqual(2);
        for (const c of p.clipes) { const ids = (c.documento?.camadas ?? []).map((x) => x.id); expect(new Set(ids).size, `${m.id} ${c.nome}`).toBe(ids.length); }
        for (const t of trocas) expect(t).toMatchObject({ tipo: 'efeito', efeito: TROCAS_DE_IMPACTO[e.troca].efeito });
        if (e.id === 'video-farma-ofertas') { expect(p.sons?.some((x) => x.som === 'impacto') ?? false).toBe(false); continue; } // F-534 (dono): sem som de batida; o resto está no teste dele
        expect(p.sons?.some((x) => x.som === 'impacto'), m.id).toBe(true);
        if (e.id === 'video-oferta-relampago') continue; // F-483: a logo dela entra com a coreografia medida da referência
        const logo = p.clipes[0].documento!.camadas.find((c) => c.nome === 'Logo do início');
        expect(logo?.animacao?.tipo, m.id).toBe(e.entradaDaLogo);
      }
    }
  }, 30_000);

  it('F-443: cada modelo de impacto abre do seu jeito (efeitos e transição próprios) e o do concreto quebra concreto preto', () => {
    const assinaturas = new Set<string>();
    for (const e of ESTILOS_DOS_CONCORRENTES) {
      const p = projetoDoModeloDeVideo(e.id, 'mercado');
      const d = p.clipes[0].documento!;
      const efeitos = d.camadas.filter((c) => c.tipo === 'efeito' && !c.id.startsWith('troca-')).map((c) => (c as { efeito: string }).efeito).sort();
      const temVidro = efeitos.some((x) => x.startsWith('vidro') || x === 'estilhacos') || !!d.efeitos?.quebra;
      // F-450: nenhum modelo quebra vidro a toda hora; o do concreto abre com o concreto preto quebrando
      expect(temVidro, e.id).toBe(false);
      // F-461: o concreto quebra com a parede 3D do Blender (atrás) e os pedaços vêm para a frente da logo
      if (e.troca === 'cacos') expect(['parede-explodindo', 'concreto-voando'].every((x) => efeitos.includes(x)), e.id).toBe(true);
      for (const nome of ['Brasas (efeito)', 'Fogo no chão (efeito)', 'Explosão do preço (efeito)']) expect(d.camadas.some((c) => c.nome === nome), e.id).toBe(false);
      assinaturas.add(`${efeitos.join(',')}|${TROCAS_DE_IMPACTO[e.troca].tipo}|${e.entradaDaLogo}`);
      if (e.id === 'video-farma-ofertas') continue; // F-534: movimento próprio, conferido no teste dele
      // F-483: a Oferta Relâmpago tem coreografia própria (medida da referência); os tempos dela estão no teste dela
      if (e.id === 'video-oferta-relampago') { expect(p.sons?.some((x) => x.som === 'impacto')).toBe(true); continue; }
      const batida = d.camadas.find((c) => c.nome === 'Logo do início')!.animacao!;
      if (e.troca !== 'confete') expect(p.sons?.some((x) => (x.som === 'impacto' || (e.troca === 'cacos' && x.som === 'concreto')) && Math.abs(x.em - (batida.atraso + batida.duracao - 0.03)) < (e.troca === 'cacos' ? 0.05 : 0.01)), e.id).toBe(true);
    }
    expect(assinaturas.size).toBe(ESTILOS_DOS_CONCORRENTES.length);
  });

  it('cada vídeo aberto é novo e um pedido desconhecido não quebra', () => {
    const { s, m } = todos[0];
    expect(projetoDoModeloDeVideo(m.id, s.id).clipes[0].id).not.toBe(projetoDoModeloDeVideo(m.id, s.id).clipes[0].id);
    expect(modelosDoSegmento('nao-existe')).toEqual([]);
    expect(projetoDoModeloDeVideo('nao-existe', 'nao-existe').clipes.length).toBeGreaterThan(1);
  });

  it('F-444: no Palco, cada modelo tem amostra gravada, muda o movimento e volta ao Impacto Animado sem perder nada', () => {
    const antes: MovimentoDoPalco = { transicao: 'zoom', balao: undefined, impacto: { trilha: 'minha' } as MovimentoDoPalco['impacto'] };
    const produtos = [{ nome: 'Arroz', preco: 24.9, precoDe: null, unidade: null, imagem: null }, { nome: 'Feijão', preco: 8.9, precoDe: null, unidade: null, imagem: null }];
    for (const e of ESTILOS_DOS_CONCORRENTES) {
      const a = amostraDoModelo(e.id);
      expect(existsSync(`public${a.video}`) && existsSync(`public${a.poster}`), e.id).toBe(true);
      const m = movimentoDoModelo(e.id, antes, antes);
      expect(m.transicao, e.id).toBe(TROCAS_DE_IMPACTO[e.troca].tipo);
      expect(m.balao, e.id).toBe(e.balao);
      expect((m.impacto as Record<string, unknown>).trilha, e.id).toBe('minha');
      const volta = movimentoDoModelo(null, m, antes);
      expect(volta.transicao).toBe('zoom');
      expect(volta.balao).toBeUndefined();
      const p = projetoNoModelo(e.id, produtos, '9:16', {}, 'mercado');
      expect(p.clipes.length, e.id).toBeGreaterThanOrEqual(2);
      expect(duracaoTotal(p) > 3, e.id).toBe(true);
    }
    expect(projetoNoModelo(null, produtos, '9:16', {}, 'mercado').clipes.length).toBeGreaterThan(0);
  });

  it('F-444: os modelos novos seguem o passo a passo — logo da pessoa e textos ficam os dela; a troca de cena é sempre a do modelo (F-449)', () => {
    const minhaLogo = { id: 'minha', nome: 'Minha logo', url: '/minha-logo.png', largura: 800, altura: 600 };
    const produtos = [{ nome: 'Arroz', preco: 24.9, precoDe: null, unidade: null, imagem: null }, { nome: 'Feijão', preco: 8.9, precoDe: null, unidade: null, imagem: null }, { nome: 'Café', preco: 14.9, precoDe: null, unidade: null, imagem: null }];
    for (const e of ESTILOS_DOS_CONCORRENTES) {
      const base = movimentoDoModelo(e.id, {}, {});
      const movimento: MovimentoDoPalco = { ...base, transicoes: { [chaveCanonica('Arroz')]: 'circulo' } };
      const p = projetoNoModelo(e.id, produtos, '9:16', { movimento, logoDoPalco: minhaLogo, titulo: 'SUPER TESTE', loja: 'Mercado Teste' }, 'mercado');
      const tudo = JSON.stringify(p);
      expect((p.clipes[0].documento!.camadas.find((c) => c.nome === (e.id === 'video-oferta-relampago' ? 'Logo da promoção' : 'Logo do início')) as { src?: string } | undefined)?.src, e.id).toBe('/minha-logo.png');
      expect(tudo.includes('/minha-logo.png'), e.id).toBe(true);
      expect(p.clipes.some((c) => c.transicao?.tipo === 'circulo'), e.id).toBe(false);
      expect(p.estiloTravado, e.id).toBe(e.nome);
    }
  });
});

describe('F-449: Queima de Estoque serve a qualquer segmento e fica no seu estilo', () => {
  it('construção e móveis existem e têm o Queima de Estoque', () => {
    for (const id of ['mercado', 'acougue', 'hortifruti', 'construcao', 'farmacia', 'moveis']) {
      const s = SEGMENTOS_DE_VIDEO.find((x) => x.id === id)!;
      expect(s, id).toBeTruthy();
      expect(modelosDoSegmento(s.id).some((m) => m.nome === 'Queima de Estoque'), id).toBe(id !== 'farmacia'); // F-535: a farmácia tem só os 3 modelos que o dono escolheu
    }
  });
  it('todo modelo escolhido vem travado no seu estilo (transições fixas)', () => {
    expect(projetoDoModeloDeVideo('video-explosao-de-fogo', 'moveis').estiloTravado).toBe('Queima de Estoque');
    for (const m of modelosDoSegmento('mercado')) expect(projetoDoModeloDeVideo(m.id, 'mercado').estiloTravado, m.id).toBeTruthy();
  });
  it('no passo a passo a troca de cena é sempre a do modelo, mesmo se a pessoa mudar', () => {
    const e = ESTILOS_DOS_CONCORRENTES.find((x) => x.id === 'video-explosao-de-fogo')!;
    const base = projetoDoModeloDeVideo(e.id, 'mercado');
    expect(base.estiloTravado).toBe('Queima de Estoque');
    expect(TROCAS_DE_IMPACTO[e.troca].tipo).toBeTruthy();
  });
});

describe('F-449: Queima de Estoque com cortes de carne e hortifrúti', () => {
  it('açougue e hortifrúti saem no modelo com os produtos do catálogo', () => {
    for (const seg of ['acougue', 'hortifruti']) {
      const s = SEGMENTOS_DE_VIDEO.find((x) => x.id === seg)!;
      expect(s.produtos.length, seg).toBeGreaterThan(0);
      const p = projetoDoModeloDeVideo('video-explosao-de-fogo', seg);
      expect(p.estiloTravado, seg).toBe('Queima de Estoque');
      const arquivo = String([exemploDaRelampago(seg).produtos[0]?.imagem?.url, ...Object.values(s.produtos[0])].find((v) => typeof v === 'string' && /\.(png|webp)$/i.test(v)) ?? '').split('/').pop()!;
      expect(arquivo && JSON.stringify(p).includes(arquivo), `${seg}: ${arquivo}`).toBe(true);
    }
  });
});
