// F-489 (pedido do dono): todas as opções do passo a passo funcionam juntas, em todos os modelos, fundos, formatos e segmentos.
import { describe, it, expect } from 'vitest';
import { ESTILOS_DOS_CONCORRENTES, SEGMENTOS_DE_VIDEO, movimentoDoModelo, projetoNoModelo, textosDoModelo } from '@/lib/studio/video/modelosDeVideo';
import { ESTILOS_DE_BALAO, TRANSICOES_DO_CARROSSEL, chaveDaFala, fundoServeNoFormato, fundosDoSegmento, type OpcoesDoPalco, type SegmentoDoStudio } from '@/lib/studio/palco';
import { TAMANHO_DOC, type FormatoDoc } from '@/lib/studio/documento';
import type { ImpactoDoPalco } from '@/lib/studio/impacto';
import { duracaoTotal } from '@/lib/studio/video/linha';

const FORMATOS: FormatoDoc[] = ['9:16', '16:9'];
const pastaDe = (s: (typeof SEGMENTOS_DE_VIDEO)[number]) => (fundosDoSegmento(s.id as SegmentoDoStudio).some((f) => (f.segmento ?? 'mercado') === s.id) ? s.id : s.trilha ?? 'mercado') as SegmentoDoStudio;
const produtosDe = (s: (typeof SEGMENTOS_DE_VIDEO)[number], n = 3) => (s.produtos.length ? s.produtos : [0, 1, 2].map((i) => ({ nome: `Produto ${i + 1}`, preco: 19.9 + i, unidade: 'UN', src: `/p${i}.webp`, w: 400, h: 600 }))).slice(0, n)
  .map((p) => ({ nome: p.nome, preco: p.preco, precoDe: p.preco + 5, unidade: p.unidade, imagem: { url: p.src, fonte: 'MARCA', recortada: true } }));
const logo = { id: 'logo-x', nome: 'Logo X', url: '/logo-X.webp', largura: 1500, altura: 1000 };
const base = (id: string, seg: SegmentoDoStudio, fundo: unknown): OpcoesDoPalco => ({
  fundo: fundo as never, logoDoPalco: logo, logoDaLoja: { url: '/loja-X.webp', nome: 'Loja X' }, loja: 'Loja X', textoBotao: 'BOTAO X',
  movimento: movimentoDoModelo(id, { impacto: { textoAbertura: 'ABERTURA X', textoFechamento: 'FECHAMENTO X' } }, {}, { anterior: null, balao: false }),
});
const semId = (p: unknown) => JSON.stringify(p, (k, v) => (k === 'id' ? undefined : v));
const comImpacto = (o: OpcoesDoPalco, i: Partial<ImpactoDoPalco>): OpcoesDoPalco => ({ ...o, movimento: { ...o.movimento, impacto: { ...o.movimento?.impacto, ...i } } });
const comMov = (o: OpcoesDoPalco, m: object): OpcoesDoPalco => ({ ...o, movimento: { ...o.movimento, ...m } });

const BALOES = Object.keys(ESTILOS_DE_BALAO).map((id) => ({ id }));
/** cada escolha do passo a passo, uma por uma */
const ESCOLHAS: Record<string, (o: OpcoesDoPalco, nomes: string[]) => OpcoesDoPalco> = {
  semFundoNemLogo: (o) => ({ ...o, logoDoPalco: null, logoDaLoja: null }),
  textoBotao: (o) => ({ ...o, textoBotao: 'OUTRO BOTAO' }),
  loja: (o) => ({ ...o, loja: 'Outra Loja' }),
  soLogo: (o) => ({ ...o, soLogo: true }),
  segundos: (o) => ({ ...o, segundos: 7 }),
  local: (o) => ({ ...o, local: 'RUA X, 10' }),
  cores: (o) => ({ ...o, cores: { cor1: '#112233', cor2: '#445566' } }),
  locucao: (o, n) => ({ ...o, locucao: { abertura: { url: '/a.mp3', dur: 4 }, fechamento: { url: '/f.mp3', dur: 4 }, ofertas: Object.fromEntries(n.map((x, i) => [chaveDaFala(x), { url: `/o${i}.mp3`, dur: 5 }])) } }),
  ajusteDoProduto: (o) => ({ ...o, ajustes: Object.fromEntries(FORMATOS.map((f) => [f, { Produto: { x: TAMANHO_DOC[f].w * 0.2, y: TAMANHO_DOC[f].h * 0.35 }, 'Nome do produto': { x: 40 }, Preço: { x: 50 } }])) as never }),
  ...Object.fromEntries(BALOES.map((b) => [`balao:${b.id}`, (o: OpcoesDoPalco) => comMov(o, { balao: b.id })])),
  ...Object.fromEntries(TRANSICOES_DO_CARROSSEL.map((t) => [`troca:${t.id}`, (o: OpcoesDoPalco) => comMov(o, { transicao: t.id })])),
  ...Object.fromEntries(([
    ['semTrilha', { trilha: null }], ['volumeTrilha', { volumeTrilha: 0.13 }], ['semSons', { sons: false }], ['sirene', { sirene: false }], ['semDinheiro', { dinheiro: false }],
    ['semVinhetas', { vinhetas: false }], ['inicioLoja', { inicio: 'loja' }], ['inicioPromocao', { inicio: 'promocao' }], ['fimLoja', { fim: 'loja' }], ['fimOfertas', { fim: 'ofertas' }],
    ['semCapsula', { capsula: false }], ['textoCapsula', { textoCapsula: 'CAPSULA X' }], ['textoAbertura', { textoAbertura: 'OUTRA ABERTURA' }], ['textoFechamento', { textoFechamento: 'OUTRO FIM' }],
    ['semFrase', { modeloDeTexto: null }], ['modeloDeTexto', { modeloDeTexto: 'super-ofertas' }], ['fonte', { modeloDeTexto: 'arredondadas-3d', fonteDoTexto: 'baloo' }],
    ['coresDoTexto', { corTexto1: '#010203', bordaTexto1: '#040506', corTexto2: '#070809', bordaTexto2: '#0a0b0c' }],
    ['ajusteAbertura', { ajusteAbertura: { tamanho: 0.6, x: 0.4, y: 0.4, quebra: 0, alinhamento: 'left' } }], ['ajusteFechamento', { ajusteFechamento: { tamanho: 0.6, x: 0.4, y: 0.4, quebra: 0, alinhamento: 'left' } }],
    ['desligado', { desligado: true }], ['chamas', { chamas: false }], ['estrelas', { estrelas: false }], ['camera', { camera: false }], ['explosao', { explosao: false }], ['reais', { reais: false }], ['queda', { queda: true }], ['fogoNaLogo', { fogoNaLogo: true }],
  ] as [string, Partial<ImpactoDoPalco>][]).map(([n, i]) => [n, (o: OpcoesDoPalco) => comImpacto(o, i)])),
};

/** o que nunca pode acontecer num vídeo, seja qual for a combinação */
function defeitos(p: ReturnType<typeof projetoNoModelo>, f: FormatoDoc, fotos: string[]): string[] {
  const erros = new Set<string>(), { w: W, h: H } = TAMANHO_DOC[f];
  if (!(duracaoTotal(p) > 3 && duracaoTotal(p) < 90)) erros.add(`duração ${duracaoTotal(p)}`);
  p.clipes.forEach((c, i) => {
    if (!(c.duracao > 0)) erros.add(`cena ${i} sem duração`);
    const cam = c.documento?.camadas ?? [];
    for (const k of cam) {
      if (![k.x, k.y, k.w, k.h, k.opacidade].every(Number.isFinite) || k.w <= 0 || k.h <= 0) erros.add(`${k.nome} com medida inválida`);
      if (/^(Produto|Nome do produto|Preço)( \d+)?$/.test(k.nome) && k.visivel && (k.x + k.w / 2 < 0 || k.x + k.w / 2 > W || k.y + k.h / 2 < 0 || k.y + k.h / 2 > H)) erros.add(`${k.nome} fora da tela`);
      if (k.tipo === 'texto' && k.visivel && /undefined|null|NaN|\[object/.test(k.texto)) erros.add(`${k.nome}: ${k.texto}`);
    }
  });
  const t = JSON.stringify(p);
  for (const n of fotos) if (!t.includes(n)) erros.add(`produto ${n} sumiu`);
  return [...erros];
}
export const ver = process.env.VER;
const parte = process.env.PARTE;
const doFormato = (f: string) => !process.env.F || process.env.F === f;

describe.skipIf(parte !== '1')('cada escolha × modelo × formato × segmento', () => {
  for (const f of FORMATOS.filter(doFormato)) for (const e of ESTILOS_DOS_CONCORRENTES) it(`${e.id} ${f}`, () => {
    const erros: Record<string, Set<string>> = {}, semEfeito: Record<string, number> = {};
    const por = (k: string, s: string) => (erros[k] ??= new Set()).add(s);
    for (const s of SEGMENTOS_DE_VIDEO) {
      const pasta = pastaDe(s), prod = produtosDe(s), nomes = prod.map((p) => p.nome), fotos = prod.map((p) => p.imagem.url);
      const o = base(e.id, pasta, fundosDoSegmento(pasta).find((x) => fundoServeNoFormato(x.id, f)));
      const padrao = semId(projetoNoModelo(e.id, prod as never, f, o, pasta));
      for (const [n, muda] of Object.entries(ESCOLHAS)) {
        try {
          const p = projetoNoModelo(e.id, prod as never, f, muda(o, nomes), pasta);
          if (semId(p) === padrao) semEfeito[n] = (semEfeito[n] ?? 0) + 1;
          defeitos(p, f, fotos).forEach((x) => por(`${n}: ${x}`, s.id));
        } catch (err) { por(`${n}: ERRO ${(err as Error).message.slice(0, 80)}`, s.id); }
      }
      for (const campo of textosDoModelo(e.id, prod as never, f, o, pasta)) {
        const p = decodeURIComponent(JSON.stringify(projetoNoModelo(e.id, (campo.chave === 'estrela' ? prod.map((x) => ({ ...x, precoDe: undefined })) : prod) as never, f, { ...o, local: 'RUA X, 10', textos: { [campo.chave]: 'TROCADAX' } }, pasta)).replace(/%(?![0-9a-f]{2})/gi, '%25')).toUpperCase();
        if (!p.includes('TROCADAX')) por(`texto ${campo.chave} não troca`, s.id);
      }
    }
    if (ver) console.log(`## ${e.id} ${f}\nSEM: ${Object.entries(semEfeito).map(([k, v]) => `${k}${v < SEGMENTOS_DE_VIDEO.length ? `(${v})` : ''}`).join(' ')}\nERR: ${Object.entries(erros).map(([k, v]) => `${k} [${v.size}]`).join(' | ')}`);
    else expect(Object.entries(erros).map(([k, v]) => `${k}: ${[...v].join(',')}`)).toEqual([]);
  }, 900_000);
});

describe.skipIf(parte !== '2')('todos os fundos × balões × modelos × formatos × segmentos', () => {
  for (const f of FORMATOS.filter(doFormato)) for (const e of ESTILOS_DOS_CONCORRENTES) it(`${e.id} ${f}`, () => {
    const erros = new Set<string>(); let n = 0;
    const nomesDasEscolhas = Object.keys(ESCOLHAS).filter((k) => !/^(semFundoNemLogo|desligado|balao|troca|ajusteDoProduto)/.test(k));
    for (const s of SEGMENTOS_DE_VIDEO) {
      const pasta = pastaDe(s);
      for (const fundo of fundosDoSegmento(pasta).filter((x) => fundoServeNoFormato(x.id, f))) for (let v = 0; v < 2; v++) {
        // dois balões por fundo em cada segmento, andando na lista: nos 16 segmentos, todo fundo encontra todo balão
        const b = BALOES[(n + v) % BALOES.length];
        const q = (n % 3) + 1, prod = produtosDe(s, q), nomes = prod.map((p) => p.nome), fotos = prod.map((p) => p.imagem.url);
        let o = comMov(base(e.id, pasta, fundo), { balao: b.id });
        // cinco escolhas ao mesmo tempo, rodando a lista inteira: todas acabam cruzadas com todos os fundos e balões
        for (let k = 0; k < 5; k++) o = ESCOLHAS[nomesDasEscolhas[(n * 5 + k * 7) % nomesDasEscolhas.length]](o, nomes);
        n++;
        try {
          const p = projetoNoModelo(e.id, prod as never, f, o, pasta), j = JSON.stringify(p);
          defeitos(p, f, fotos).forEach((x) => erros.add(`${s.id}/${q}p: ${x}`));
          if (!j.includes('/logo-X')) erros.add(`${s.id}/${q}p/${fundo.id}: logo da promoção sumiu`);
          if (!j.includes('/loja-X')) erros.add(`${s.id}/${q}p/${fundo.id}: logo da loja sumiu`);
          const src = (fundo as { fundo?: string; src?: string; url?: string }); const arq = [src.fundo, src.src, src.url].find((x) => typeof x === 'string');
          if (arq && !o.cores && !j.includes(arq.split('/').pop()!.replace(/(-h)?\.\w+$/, ''))) erros.add(`${s.id}/${fundo.id}: fundo escolhido não aparece`);
        } catch (err) { erros.add(`${s.id}/${fundo.id}/${b.id}: ERRO ${(err as Error).message.slice(0, 80)}`); }
      }
    }
    if (ver) console.log(`## ${e.id} ${f} ${n} combinações, ${erros.size} erros: ${[...erros].slice(0, 6).join(' | ')}`);
    else expect([...erros]).toEqual([]);
  }, 900_000);
});

describe.skipIf(!!parte)('o que a pessoa move e aumenta na tela aparece no vídeo', () => {
  const camadas = (p: ReturnType<typeof projetoNoModelo>) => p.clipes.flatMap((c, i) => (c.documento?.camadas ?? []).map((k) => ({ ...k, cena: i })));
  for (const f of FORMATOS.filter(doFormato)) for (const e of ESTILOS_DOS_CONCORRENTES) it(`${e.id} ${f}`, () => {
    const s = SEGMENTOS_DE_VIDEO[0], pasta = pastaDe(s), prod = produtosDe(s), { w: W, h: H } = TAMANHO_DOC[f], erros: string[] = [];
    const o = base(e.id, pasta, fundosDoSegmento(pasta).find((x) => fundoServeNoFormato(x.id, f)));
    const antes = camadas(projetoNoModelo(e.id, prod as never, f, o, pasta));
    for (const nome of ['Produto', 'Nome do produto', 'Preço']) for (const [jeito, aj] of [['mover', { x: W * 0.12, y: H * 0.3 }], ['tamanho', { w: W * 0.22, h: H * 0.11 }]] as const) {
      const depois = camadas(projetoNoModelo(e.id, prod as never, f, { ...o, ajustes: { [f]: { [nome]: aj } } as never }, pasta));
      const dele = (l: typeof antes) => l.filter((k) => k.nome === nome || new RegExp(`^${nome} \\d$`).test(k.nome));
      const a = dele(antes), d = dele(depois);
      const mudou = a.filter((k, i) => d[i] && (jeito === 'mover' ? Math.hypot(d[i].x - k.x, d[i].y - k.y) > 5 : Math.abs(d[i].w - k.w) + Math.abs(d[i].h - k.h) > 5)).length;
      if (ver) console.log(`${e.id} ${f} ${nome} ${jeito}: ${mudou}/${a.length}`);
      if (!a.length || !mudou) erros.push(`${nome} não aceita ${jeito} (${a.length} camadas)`);
    }
    expect(erros).toEqual([]);
  });
});
