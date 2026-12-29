/**
 * P-34 (pedido do dono, 16/11/2026): o vídeo de ofertas no padrão do concorrente que gera vídeos com IA — trilha que abaixa
 * sob a voz, sirene/whoosh/impacto, chamas, estrelas, câmera na mão, explosão no preço, faixa diagonal, abertura e fechamento,
 * e o vídeo entregue pronto no fim do passo a passo.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { FUNDOS_DO_PALCO, chaveDaCena, chaveDaFala, palcoDoProduto, projetoDoCarrossel, transicaoDoProduto, vinhetaDoPalco } from '@/lib/studio/palco';
import { SONS, TRILHAS, impactoResolvido, MODELOS_DE_TEXTO, trilhaDoSegmento } from '@/lib/studio/impacto';
import { MUSICA_SOB_A_VOZ, fatorDaVoz, inicios, type FaixaDeAudio } from '@/lib/studio/video/linha';
import { estadoNoTempo } from '@/lib/studio/animacao';
import type { Camada } from '@/lib/studio/documento';

const prod = (nome: string, preco: number) => ({ nome, preco, precoDe: null as number | null, unidade: 'UN', imagem: { url: 'https://x/y.png', fonte: 'OPENFOODFACTS' as const } });
const produtos = [prod('Arroz Camil 1kg', 4.99), prod('Feijão Camil 1kg', 6.49), prod('Óleo Soya 900ml', 7.99)];
const o = { fundo: FUNDOS_DO_PALCO[0], textoBotao: 'OFERTAS', loja: 'Mercado Bom Preço', movimento: {} };
const comFrase = { impacto: { modeloDeTexto: 'oferta-amarela' } };

describe('P-34: vídeo com impacto', () => {
  it('tudo já vem LIGADO, com a trilha do segmento; o cliente desliga ou troca', () => {
    const i = impactoResolvido(undefined, 'mercado', 'Mercado Bom Preço');
    // F-353 (ordem do dono): sem fogo no fundo e no preço
    expect(i).toMatchObject({ ligado: true, chamas: false, estrelas: true, camera: true, explosao: false, sons: true, sirene: true, vinhetas: true });
    expect(i.trilha?.id).toBe('varejo-dinamico');
    expect(i.textoAbertura).toBe('MERCADO BOM PREÇO\nOFERTAS IMPERDÍVEIS');
    expect(trilhaDoSegmento('farmacia').id).toBe('ukulele-feliz');
    // regra do dono: só trilhas gratuitas do Pixabay, com a licença registrada
    expect(fs.readFileSync('docs/licencas/TRILHAS_PIXABAY.md', 'utf8')).toContain('Pixabay Content License');
    for (const t of TRILHAS) expect(fs.readFileSync('docs/licencas/TRILHAS_PIXABAY.md', 'utf8')).toContain(`${t.id}.mp3`);
    expect(impactoResolvido({ desligado: true }, 'mercado').trilha).toBeNull();
    expect(impactoResolvido({ trilha: null }, 'mercado').trilha).toBeNull();
  });

  it('a arte do produto: chamas, estrelas, câmera e explosão; produto com MOLA alternando os lados; preço ESTOURA', () => {
    const d0 = palcoDoProduto(produtos[0], '9:16', { ...o, indice: 0 });
    const d1 = palcoDoProduto(produtos[1], '9:16', { ...o, indice: 1 });
    // F-319: com os efeitos REAIS (padrão), as chamas e a explosão desenhadas dão lugar às filmagens
    expect(d0.efeitos).toEqual({ chamas: false, estrelas: true, camera: true, explosao: false });
    // F-353: brasas, fogo no chão e explosão do preço não existem mais
    expect(d0.camadas.filter((c) => c.tipo === 'efeito').map((c) => c.nome)).not.toEqual(expect.arrayContaining(['Brasas (efeito)']));
    expect(d0.camadas.some((c) => ['Brasas (efeito)', 'Fogo no chão (efeito)', 'Explosão do preço (efeito)'].includes(c.nome))).toBe(false);
    expect(palcoDoProduto(produtos[0], '9:16', { ...o, movimento: { impacto: { reais: false } } }).efeitos).toEqual({ chamas: false, estrelas: true, camera: true, explosao: false });
    expect(d0.camadas.find((c) => c.nome === 'Produto')?.animacao?.tipo).toBe('mola-esquerda');
    expect(d1.camadas.find((c) => c.nome === 'Produto')?.animacao?.tipo).toBe('mola-direita');
    expect(d0.camadas.find((c) => c.nome === 'Preço')?.animacao?.tipo).toBe('estourar');
    // o que o cliente escolheu à mão continua valendo; desligado = o palco de antes
    expect(palcoDoProduto(produtos[0], '9:16', { ...o, movimento: { preco: 'zoom' } }).camadas.find((c) => c.nome === 'Preço')?.animacao?.tipo).toBe('zoom');
    expect(palcoDoProduto(produtos[0], '9:16', { ...o, movimento: { impacto: { desligado: true } } }).efeitos).toBeUndefined();
  });

  it('o preço estoura: passa do ponto, leva o soco e assenta', () => {
    const c = { animacao: { tipo: 'estourar', atraso: 0.9, duracao: 0.5 }, w: 200, h: 200 } as unknown as Camada;
    expect(estadoNoTempo(c, 0.8).escala).toBeLessThan(0.01);
    const pico = Math.max(...[1.1, 1.15, 1.2, 1.25].map((t) => estadoNoTempo(c, t).escala));
    expect(pico).toBeGreaterThan(1.1);
    expect(estadoNoTempo(c, 1.4).escala).toBeCloseTo(1, 1);
  });

  it('abertura e fechamento: a frase grande e a logo chegando gigante, sem produto nem preço', () => {
    const ab = vinhetaDoPalco('abertura', produtos[0], '9:16', { ...o, movimento: comFrase }, 2.8);
    const nomes = ab.camadas.map((c) => c.nome);
    expect(nomes).toContain('Frase da abertura');
    expect(nomes).not.toContain('Produto');
    expect(nomes).not.toContain('Preço');
    // F-353 (padrão do dono): o vídeo COMEÇA com a logo da PROMOÇÃO caindo e batendo no fundo (a mesma batida para toda logo)
    expect(ab.camadas.find((c) => c.nome === 'Logo do início')).toMatchObject({ src: o.fundo.logoPadrao.url, animacao: { tipo: 'martelo' } });
    expect(nomes).not.toContain('Logo do palco');
    // PADRÃO DO DONO: a frase é o texto chapado grande (Anton), não imagem 3D
    expect((ab.camadas.find((c) => c.nome === 'Frase da abertura') as { texto: string }).texto).toBe('MERCADO BOM PREÇO\nOFERTAS IMPERDÍVEIS');
    expect((ab.camadas.find((c) => c.nome === 'Fundo oficial') as { src: string }).src).toContain('-st.webp');
    const fe = vinhetaDoPalco('fechamento', produtos[0], '9:16', { ...o, movimento: comFrase }, 3.4);
    expect((fe.camadas.find((c) => c.nome === 'Frase do fechamento') as { texto: string }).texto).toBe('APROVEITE!\nMERCADO BOM PREÇO');
    // F-436: o 2º modelo (letras arredondadas) mostra a mesma frase
    const fe2 = vinhetaDoPalco('fechamento', produtos[0], '9:16', { ...o, movimento: { impacto: { modeloDeTexto: 'letras-arredondadas' } } }, 3.4);
    expect((fe2.camadas.find((c) => c.nome === 'Frase do fechamento') as { texto: string }).texto).toContain('MERCADO BOM PREÇO');
  });

  it('F-380: modelo de texto selecionável — sem modelo, nem a frase do início nem a do fim; prévia com a listra', () => {
    expect(MODELOS_DE_TEXTO.map((m) => m.id)).toEqual(['oferta-amarela', 'prata-3d', 'bold-3d', 'charlie', 'cinema-3d', 'luz-3d', 'pipoca', 'cursiva', 'fofinho', 'super-ouro', 'bombom', 'ouro-real', 'quadrinhos', 'aco-polido', 'papel-3d', 'neon', 'brasa', 'leite', 'italico-limpo', 'letras-arredondadas']);
    for (const t of ['abertura', 'fechamento'] as const) {
      const sem = vinhetaDoPalco(t, produtos[0], '9:16', o, 3).camadas.map((c) => c.nome);
      expect(sem.some((n) => n.startsWith('Frase'))).toBe(false);
      const com = vinhetaDoPalco(t, produtos[0], '9:16', { ...o, movimento: comFrase }, 3).camadas.map((c) => c.nome);
      expect(com.some((n) => n.startsWith('Frase'))).toBe(true);
    }
    const painel = fs.readFileSync('src/components/studio/PainelDeImpacto.tsx', 'utf8');
    expect(painel).toContain('data-testid="modelos-de-texto"');
    expect(painel).not.toContain('assistente-frases-3d');
    expect(fs.readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8')).toContain('<PreviaDoMotor') /* F-487: a prévia é o vídeo de verdade, já com a troca do modelo */;
  });

  it('o vídeo: abertura → produtos → fechamento, faixa diagonal, a trilha e os efeitos sonoros no tempo certo', () => {
    const p = projetoDoCarrossel(produtos, '9:16', { ...o, movimento: comFrase });
    expect(p.clipes.map((c) => c.nome)).toEqual(['Abertura', ...produtos.map((x) => x.nome), 'Fechamento']);
    expect(transicaoDoProduto({}, 'x')).toBe('faixa');
    expect(p.clipes[1].transicao.tipo).toBe('faixa');
    const trilha = p.audios.find((a) => a.id.startsWith('trilha-'));
    expect(trilha).toMatchObject({ src: '/studio/trilhas/varejo-dinamico.mp3', repetir: true, abaixarComVoz: true, fim: 115 });
    const sons = p.sons ?? [];
    const ini = inicios(p.clipes);
    // F-320: a subida da logo começa junto com a sirene, no início da abertura
    expect(sons.slice(0, 2).map((s) => s.som).sort()).toEqual(['sirene', 'subida']);
    expect(sons.filter((s) => s.som === 'whoosh')).toHaveLength(p.clipes.length - 1);
    expect(sons.filter((s) => s.som === 'impacto')).toHaveLength(1); // a LOGO batendo no centro
    expect(sons.filter((s) => s.som === 'concreto').length).toBe(1 + produtos.length); // a frase da abertura + cada preço = parede de concreto
    expect(sons.some((s) => s.som === 'caixa' && s.em > ini[ini.length - 1])).toBe(true);
    // sem efeitos sonoros / sem trilha
    const quieto = projetoDoCarrossel(produtos, '9:16', { ...o, movimento: { impacto: { sons: false, trilha: null } } });
    expect(quieto.sons).toBeUndefined();
    expect(quieto.audios.some((x) => x.id.startsWith('trilha-'))).toBe(false);
  });

  it('com locução: a fala de abertura vai na ABERTURA e a trilha abaixa para 30% sob a voz, sem degrau', () => {
    const fala = { url: 'https://r2/fala.mp3', dur: 2 };
    const p = projetoDoCarrossel(produtos, '9:16', { ...o, locucao: { abertura: fala, fechamento: fala, ofertas: { [chaveDaFala(produtos[0].nome)]: fala } } });
    const ini = inicios(p.clipes);
    const ab = p.audios.find((a) => a.nome === 'Locução · abertura')!;
    expect(ab.em).toBeLessThan(ini[1]);
    const voz: FaixaDeAudio[] = p.audios;
    expect(fatorDaVoz(voz, ab.em + 1)).toBe(MUSICA_SOB_A_VOZ);
    expect(fatorDaVoz(voz, ab.em - 0.1)).toBeGreaterThan(MUSICA_SOB_A_VOZ);
    expect(fatorDaVoz(voz, ab.em - 0.1)).toBeLessThan(1);
    expect(fatorDaVoz(voz, ab.em - 1)).toBe(1);
  });

  it('a biblioteca está no site (trilhas e sons nossos) e o motor mistura tudo com limitador', () => {
    for (const t of TRILHAS) expect(fs.existsSync(`public${t.src}`)).toBe(true);
    for (const s of Object.values(SONS)) expect(fs.existsSync(`public${s.src.split("?")[0]}`)).toBe(true);
    const motor = fs.readFileSync('src/lib/studio/video/motor.ts', 'utf8');
    expect(motor).toContain('createDynamicsCompressor');
    expect(motor).toContain('fatorDaVoz(p.audios, t)');
    expect(motor).toContain('this.agendarSons()');
    const desenho = fs.readFileSync('src/lib/studio/desenhar.ts', 'utf8');
    expect(desenho).toContain('desenharExplosaoAtras');
    expect(desenho).toContain('aplicarCamera');
  });

  it('o passo a passo tem a trilha e os efeitos e ENTREGA o vídeo pronto no fim', () => {
    const palco = fs.readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');
    // F-353: a música e o som de dinheiro ficam na etapa do locutor
    expect(palco).toMatch(/<MusicaDoVideo semDinheiro=\{modeloDeVideo === ID_OFERTA_RELAMPAGO\} impacto=\{movimento\.impacto\}/);
    expect(palco).toContain('data-testid="palco-impacto"');
    expect(palco).toMatch(/setPedidoDeVideo\(\(n\) => n \+ 1\); lateral\.current/);
    expect(fs.readFileSync('src/pages/studioai/VideoEditorPage.tsx', 'utf8')).toContain("a.id.startsWith('trilha-')");
  });
  it('depois de criado, TUDO da abertura e do fechamento se edita, só naquela cena (logo, frase, entrada, saída, movimento)', () => {
    const ajustes = { '9:16': {
      [chaveDaCena('Logo do início', 'abertura')]: { w: 999, animacao: { tipo: 'zoom' as const, atraso: 0, duracao: 0.5, saida: { tipo: 'sumir' as const, duracao: 0.4 } } },
      [chaveDaCena('Frase da abertura', 'abertura')]: { y: 123, opacidade: 0.9 },
    } };
    const ab = vinhetaDoPalco('abertura', produtos[0], '9:16', { ...o, movimento: comFrase, ajustes }, 2.8);
    expect(ab.camadas.find((c) => c.nome === 'Logo do início')).toMatchObject({ w: 999, animacao: { tipo: 'zoom', saida: { tipo: 'sumir' } } });
    expect(ab.camadas.find((c) => c.nome === 'Frase da abertura')).toMatchObject({ y: 123, opacidade: 0.9 });
    // o fechamento e os produtos não mudam
    const fe = vinhetaDoPalco('fechamento', produtos[0], '9:16', { ...o, ajustes }, 3.4);
    expect(fe.camadas.find((c) => c.nome === 'Logo do início')?.w).not.toBe(999);
    expect(palcoDoProduto(produtos[0], '9:16', { ...o, ajustes }).camadas.find((c) => c.nome === 'Logo do palco')?.w).not.toBe(999);
    const palco = fs.readFileSync('src/components/studio/PalcoDeOfertas.tsx', 'utf8');
    expect(palco).toContain('palco-cena-');
    expect(palco).toContain("if (nome === 'Abertura' || nome === 'Fechamento')");
  });
  it('F-382: sem logo 3D da campanha — "campanha" vira a logo da promoção; o fogo sai POR TRÁS da logo na batida', () => {
    const ab = vinhetaDoPalco('abertura', produtos[0], '9:16', { ...o, movimento: { impacto: { inicio: 'campanha', campanha: 'queima-de-estoque', fogoNaLogo: true } } }, 2.8);
    const nomes = ab.camadas.map((c) => c.nome);
    expect(nomes).not.toContain('Logo da campanha');
    const logo = ab.camadas.find((c) => c.nome === 'Logo do início') as { src: string; animacao: { tipo: string } };
    expect(logo.src.startsWith('logo3d:')).toBe(false);
    expect(logo.animacao.tipo).toBe('martelo');
    // F-374: cacos de verdade ATRÁS da logo
    expect(nomes.indexOf('Cacos da batida (efeito)')).toBeGreaterThanOrEqual(0);
    expect(nomes.indexOf('Cacos da batida (efeito)')).toBeLessThan(nomes.indexOf('Logo do início'));
    expect(nomes.indexOf('Fumaça da batida (efeito)')).toBeLessThan(nomes.indexOf('Logo do início'));
    // F-382: explosão de fogo e bola de fogo só POR TRÁS da logo (na frente davam a listra e o fogo cortado)
    expect(nomes.indexOf('Fogo na logo (efeito)')).toBeGreaterThanOrEqual(0);
    expect(nomes.indexOf('Fogo na logo (efeito)')).toBeLessThan(nomes.indexOf('Logo do início'));
    expect(nomes.indexOf('Chamas na frente da logo (efeito)')).toBeLessThan(nomes.indexOf('Logo do início'));
    expect(nomes).not.toContain('Explosão do preço (efeito)');
    // F-353: o padrão começa com a logo da PROMOÇÃO caindo (mesma batida); a logo 3D da campanha só quando o cliente escolhe
    const padrao = vinhetaDoPalco('abertura', produtos[0], '9:16', o, 2.8);
    expect(padrao.camadas.some((c) => c.nome === 'Logo da campanha')).toBe(false);
    expect(padrao.camadas.find((c) => c.nome === 'Logo do início')?.animacao?.tipo).toBe('martelo');
    // começar com a logo da LOJA do cliente
    const daLoja = vinhetaDoPalco('abertura', produtos[0], '9:16', { ...o, logoDaLoja: { url: '/minha.png' }, movimento: { impacto: { inicio: 'loja' } } }, 2.8);
    expect((daLoja.camadas.find((c) => c.nome === 'Logo do início') as { src: string }).src).toBe('/minha.png');
    // sem fogo na logo por padrão (vídeo de referência)
    expect(padrao.camadas.some((c) => c.nome === 'Fogo na logo (efeito)')).toBe(false);
    const p = projetoDoCarrossel(produtos, '9:16', o);
    const s0 = (p.sons ?? []).filter((x) => x.em < 2).map((x) => x.som);
    expect(s0).toEqual(expect.arrayContaining(['sirene', 'subida', 'impacto']));
  });
  it('pedido do dono: a faixa ALERTA DE OFERTA passa para a DIREITA e a placa do fundo não tem mais "YOUR LOGO"', () => {
    const d = palcoDoProduto(produtos[0], '9:16', o);
    expect(d.camadas.find((c) => c.nome === 'Faixa 1')).toMatchObject({ letreiro: { sentido: 'direita' } });
    expect(fs.readFileSync('src/lib/studio/desenhar.ts', 'utf8')).toContain("l.sentido === 'direita'");
  });
  it('F-382: cápsula liga/desliga, texto próprio alarga, cores e tamanho das frases', () => {
    const nomesDe = (imp: object) => palcoDoProduto(produtos[0], '16:9', { ...o, movimento: { impacto: imp } }).camadas;
    expect(nomesDe({ capsula: false }).some((c) => c.nome === 'Botão')).toBe(false);
    const curto = nomesDe({}).find((c) => c.nome === 'Botão') as { w: number; texto: string };
    const longo = nomesDe({ textoCapsula: 'promoção de aniversário' }).find((c) => c.nome === 'Botão') as { w: number; texto: string };
    expect(longo.texto).toBe('PROMOÇÃO DE ANIVERSÁRIO');
    expect(longo.w).toBeGreaterThan(curto.w);
    expect(impactoResolvido({ corTexto1: '#00ff00', bordaTexto2: 'vermelho' }, undefined).corTexto1).toBe('#00ff00');
    expect(impactoResolvido({ bordaTexto2: 'vermelho' }, undefined).bordaTexto2).toBeNull();
  });
});
