// F-427: MODELOS DE VÍDEO PARA REDES E ANÚNCIOS (padrão das referências do dono: cortes de 2–3 s, título gigante Anton
// entrando com mola, pílulas amarelas, logo forte, som de impacto em cada corte e trilha animada).
// Só ESTILO e RITMO: nada de marca de terceiro, sem fundo de fogo e sem preço. O usuário troca textos, fotos e logo no editor.
import { texto, imagem, type Camada } from '../documento';
import type { Animacao } from '../animacao';
import type { SomNoVideo } from '../impacto';
import { idNovo, inicios, novoClipe, projetoVazio, type Clipe, type ProjetoDeVideo, type Sobreposicao, type TipoDeTransicao } from './linha';

export interface ModeloDeVideo { id: 'agencia-vitrine' | 'supermercado-vender-mais'; nome: string; descricao: string; formato: '9:16'; duracao: number }

export const MODELOS_DE_VIDEO: ModeloDeVideo[] = [
  { id: 'agencia-vitrine', nome: 'Vitrine da sua empresa', descricao: 'Reel de 10 s: título gigante, 3 vantagens e a sua logo no palco neon.', formato: '9:16', duracao: 10 },
  { id: 'supermercado-vender-mais', nome: 'Supermercado: venda mais', descricao: 'Reel de ~19 s com cortes rápidos por setor (açougue, hortifrúti, cesta) e chamada no fim.', formato: '9:16', duracao: 19 },
];

const W = 1080;
const AMARELO = '#ffd21f';
const VERMELHO = '#e3262e';
const SOMBRA = { cor: 'rgba(0,0,0,.65)', desfoque: 22, dx: 0, dy: 8 };

const clipe = (src: string, nome: string, duracao: number, trans: TipoDeTransicao, zoomPara = 1.12): Clipe =>
  novoClipe('imagem', src, nome, { duracao, zoomDe: 1, zoomPara, transicao: { tipo: trans, duracao: 0.3 } });

const sob = (c: Camada, de: number, ate: number, animacao: Animacao): Sobreposicao => ({ ...c, de, ate, animacao } as Sobreposicao);

/** título gigante em Anton, última linha amarela */
const titulo = (t: string, y: number, tamanho = 130) =>
  texto('Título', t, 60, y, W - 120, { fonte: 'anton', tamanho, maiusculas: true, alinhamento: 'center', entrelinha: 1.02, corUltimaLinha: AMARELO, contorno: { cor: '#000000', largura: 6 }, sombra: SOMBRA });

/** pílula amarela com texto preto (vantagem / chamada) */
const pilula = (t: string, y: number, tamanho = 56, cor = AMARELO, corTexto = '#111111') =>
  texto('Pílula', t, 140, y, W - 280, { fonte: 'anton', tamanho, maiusculas: true, alinhamento: 'center', cor: corTexto, fundo: { cor, raio: 40, margem: 26, cheio: true }, sombra: SOMBRA });

const trilha = (nome: string, src: string, d: number) =>
  ({ id: idNovo('a'), nome, src, duracaoArquivo: d, em: 0, inicio: 0, fim: d, volume: 0.8, somEntra: 0.3, somSai: 1.5, repetir: true });

function agenciaVitrine(): ProjetoDeVideo {
  const p = projetoVazio('9:16');
  p.clipes = [
    clipe('/studio/palco/palco-neon-vermelho-v.webp', 'Palco neon', 4, 'flash'),
    clipe('/studio/fotos/bf-celulares.webp', 'Celular', 3, 'zoom', 1.18),
    clipe('/studio/palco/palco-neon-vermelho-v.webp', 'Palco final', 3.6, 'flash'),
  ];
  const [a, b, c] = inicios(p.clipes);
  const fim = c + 3.6;
  p.sobreposicoes = [
    sob(titulo('CRIAMOS VÍDEOS\nPROFISSIONAIS\nPARA SUA LOJA', 260), a, b + 0.2, { tipo: 'mola-esquerda', atraso: 0.1, duracao: 0.6, depois: 'respirar', saida: { tipo: 'esquerda', duracao: 0.25 } }),
    sob(pilula('MAIS VENDAS', 1000), a + 1.0, b + 0.2, { tipo: 'estourar', atraso: 0, duracao: 0.4, depois: 'pulsar' }),
    sob(pilula('MAIS CLIENTES', 1150), a + 1.5, b + 0.2, { tipo: 'estourar', atraso: 0, duracao: 0.4, depois: 'pulsar' }),
    sob(pilula('MAIS DESTAQUE', 1300), a + 2.0, b + 0.2, { tipo: 'estourar', atraso: 0, duracao: 0.4, depois: 'pulsar' }),
    sob(titulo('NAS REDES\nE NA TV DA LOJA', 1380, 110), b, c + 0.2, { tipo: 'chegar-gigante', atraso: 0.1, duracao: 0.5, saida: { tipo: 'sumir', duracao: 0.2 } }),
    sob(imagem('Sua logo', '/logo-3d-white.png', 240, 560, 600, 600, { sombra: SOMBRA }), c, fim, { tipo: 'martelo', atraso: 0.1, duracao: 0.6, depois: 'flutuar' }),
    sob(pilula('PEÇA JÁ O SEU VÍDEO', 1400, 64, VERMELHO, '#ffffff'), c + 0.9, fim, { tipo: 'zoom-de-longe', atraso: 0, duracao: 0.5, depois: 'pulsar' }),
  ];
  p.audios = [trilha('Mega promoção', '/studio/trilhas/mega-promocao.mp3', 99.7)];
  p.sons = [
    { som: 'whoosh', em: a + 0.1 }, { som: 'impacto', em: a + 0.6 }, { som: 'brilho', em: a + 1.0 },
    { som: 'whoosh', em: b }, { som: 'impacto', em: c + 0.6 }, { som: 'brilho', em: c + 1.0 },
  ] satisfies SomNoVideo[];
  return p;
}

function supermercadoVenderMais(): ProjetoDeVideo {
  const p = projetoVazio('9:16');
  const cenas: { src: string; nome: string; d: number; t: TipoDeTransicao; tit: string; pil?: string }[] = [
    { src: '/studio/palco/alerta-de-oferta-v.webp', nome: 'Abertura', d: 2.6, t: 'flash', tit: 'SEU MERCADO\nPODE VENDER\nMUITO MAIS' },
    { src: '/studio/fotos/bf-mercado.webp', nome: 'Mercado', d: 2.4, t: 'zoom', tit: 'O CLIENTE\nVÊ E COMPRA', pil: 'NA HORA' },
    { src: '/studio/fotos/acougue-picanha.webp', nome: 'Açougue', d: 2.4, t: 'deslizar-esquerda', tit: 'AÇOUGUE', pil: 'EM DESTAQUE' },
    { src: '/studio/fotos/hortifruti.webp', nome: 'Hortifrúti', d: 2.4, t: 'deslizar-esquerda', tit: 'HORTIFRÚTI', pil: 'SEMPRE FRESCO' },
    { src: '/studio/fotos/mercado-cesta-basica.webp', nome: 'Cesta', d: 2.4, t: 'deslizar-esquerda', tit: 'CESTA BÁSICA', pil: 'NA TELA DA LOJA' },
    { src: '/studio/fotos/mercado-padaria.webp', nome: 'Padaria', d: 2.4, t: 'zoom', tit: 'PADARIA', pil: 'TODO DIA' },
    { src: '/studio/palco/palco-neon-vermelho-v.webp', nome: 'Marca', d: 3, t: 'flash', tit: 'VÍDEOS PRONTOS\nPARA REDES E TV' },
    { src: '/studio/palco/palco-neon-vermelho-v.webp', nome: 'Chamada', d: 3.4, t: 'flash', tit: '' },
  ];
  p.clipes = cenas.map((s) => clipe(s.src, s.nome, s.d, s.t));
  const ini = inicios(p.clipes);
  const fimDe = (i: number) => ini[i] + cenas[i].d;
  p.sobreposicoes = [];
  p.sons = [];
  cenas.forEach((s, i) => {
    const de = ini[i];
    const ate = i === cenas.length - 1 ? fimDe(i) : fimDe(i) - 0.1;
    p.sons!.push({ som: i === 0 ? 'sirene' : 'whoosh', em: de });
    if (s.tit) {
      const y = s.pil ? 1180 : 300;
      p.sobreposicoes.push(sob(titulo(s.tit, y, s.tit.includes('\n') ? 120 : 140), de, ate, { tipo: i % 2 ? 'mola-direita' : 'chegar-gigante', atraso: 0.05, duracao: 0.5, saida: { tipo: 'sumir', duracao: 0.15 } }));
      p.sons!.push({ som: 'impacto', em: de + 0.45 });
    }
    if (s.pil) p.sobreposicoes.push(sob(pilula(s.pil, 1560), de + 0.5, ate, { tipo: 'estourar', atraso: 0, duracao: 0.35, depois: 'pulsar' }));
  });
  // logo do mercado na abertura (o usuário troca pela dele) e chamada final
  p.sobreposicoes.push(sob(imagem('Logo do mercado', '/studio/logos/ofertas-acougue.webp', 190, 1080, 700, 490, { sombra: SOMBRA }), ini[0] + 0.7, fimDe(0) - 0.1, { tipo: 'zoom-de-longe', atraso: 0, duracao: 0.5, depois: 'pulsar' }));
  const u = cenas.length - 1;
  p.sobreposicoes.push(
    sob(imagem('Sua logo', '/logo-3d-white.png', 240, 480, 600, 600, { sombra: SOMBRA }), ini[u], fimDe(u), { tipo: 'martelo', atraso: 0.05, duracao: 0.6, depois: 'flutuar' }),
    sob(pilula('PEÇA JÁ O SEU VÍDEO', 1250, 64, VERMELHO, '#ffffff'), ini[u] + 0.8, fimDe(u), { tipo: 'zoom-de-longe', atraso: 0, duracao: 0.5, depois: 'pulsar' }),
  );
  p.sons.push({ som: 'impacto', em: ini[u] + 0.6 }, { som: 'brilho', em: ini[u] + 0.9 });
  p.audios = [trilha('Varejo dinâmico', '/studio/trilhas/varejo-dinamico.mp3', 117.1)];
  return p;
}

export function projetoDoModeloDeVideo(id: ModeloDeVideo['id']): ProjetoDeVideo {
  return id === 'agencia-vitrine' ? agenciaVitrine() : supermercadoVenderMais();
}
