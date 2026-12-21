// F-439: as capas do robô diário são os PALCOS e os ENCARTES do próprio Studio, desenhados pelo mesmo motor do site.
// ORDEM DO DONO (20/12/2026): nada de layout inventado; nome em cima do produto e balão de preço na lateral, como o sistema já faz.
// Este arquivo vira public/studio/motor/capas-do-robo.js: node scripts/studio/gerar-motor-das-capas.mjs
import type { Documento, FormatoDoc } from '../documento';
import { imagem, TAMANHO_DOC } from '../documento';
import { desenharDocumento, prepararDocumento } from '../desenhar';
import { duracaoDoVideo } from '../animacao';
import type { ProdutoNoPalco } from '../palco';
import { documentoDoEncarte, modelosDoSegmento, projetoDoModeloDeVideo, tamanhosDoEncarte } from './modelosDeVideo';

const SEGUNDOS = 6;
/** o encarte inteiro entra até aqui e fica parado até o fim, para dar tempo de ler */
const ENCARTE_PRONTO_EM = 4.2;

type Cena = { doc: Documento; imgs: Awaited<ReturnType<typeof prepararDocumento>>; inicio: number; dura: number; ritmo: number; fim: number };
let cenas: Cena[] = [];
const tela = document.createElement('canvas');

const LOGO_DA_CASA = '/logo-3d-white.png';
const dia = (soma: number) => new Date(Date.now() - 3 * 36e5 + soma * 864e5).toISOString().slice(5, 10).split('-').reverse().join('/');

/** Os espaços que o cliente preenche ("sua logo", datas, contato) vão com os dados da própria Sobre Mídia. */
function preencher(doc: Documento): Documento {
  const trocar = (x: string) => x.replace('DE 00/00 A 00/00', `DE ${dia(0)} A ${dia(6)}`).replace('Seu endereço aqui', 'sobremidias.com.br').replace('(00) 00000-0000', '@sobremidiadesigner');
  return { ...doc, camadas: doc.camadas.map((c) => {
    if (c.tipo === 'vaga') return { ...imagem('Sua logo', LOGO_DA_CASA, c.x, c.y, c.w, c.h, { ajuste: 'conter' }), animacao: c.animacao };
    return c.tipo === 'texto' ? { ...c, texto: trocar(c.texto) } : c;
  }) };
}

export const modelos = (seg: string) => modelosDoSegmento(seg).map(({ id, nome, tipo }) => ({ id, nome, tipo, formatos: tipo === 'encarte' ? tamanhosDoEncarte(id, seg) : ['9:16'] }));

/** As cenas do palco que já existe no Studio: dois produtos, um por cena. */
function cenasDoPalco(seg: string, id: string, produtos: ProdutoNoPalco[]): Documento[] {
  const nomes = new Set(produtos.map((p) => p.nome));
  const clipes = projetoDoModeloDeVideo(id, seg, produtos.slice(0, 2)).clipes;
  return clipes.filter((c) => c.documento && nomes.has(c.nome)).map((c) => c.documento as Documento);
}

/** Prepara a capa. Encarte: todos os produtos juntos, em qualquer tamanho que o encarte já tenha. */
export async function montar(seg: string, id: string, produtos: ProdutoNoPalco[], formato: FormatoDoc = '9:16', largura = 720) {
  const doEncarte = id.startsWith('encarte-');
  const docs = (doEncarte ? [documentoDoEncarte(id, seg, produtos, formato) as Documento] : cenasDoPalco(seg, id, produtos)).map(preencher);
  if (!docs.length) throw new Error(`Modelo sem cena: ${id}`);
  const dura = SEGUNDOS / docs.length;
  cenas = await Promise.all(docs.map(async (doc, i) => {
    const fim = duracaoDoVideo(doc);
    return { doc, imgs: await prepararDocumento(doc), inicio: i * dura, dura, fim, ritmo: doEncarte && fim > ENCARTE_PRONTO_EM ? fim / ENCARTE_PRONTO_EM : 1 };
  }));
  const t = TAMANHO_DOC[docs[0].formato];
  tela.width = largura; tela.height = Math.round((t.h * largura) / t.w);
  return { segundos: SEGUNDOS, largura: tela.width, altura: tela.height, cenas: cenas.length };
}

/** Um quadro em JPEG. `pronto`: a primeira cena com tudo na tela (é a foto da capa). */
export function quadro(tempo: number, pronto = false): string {
  const c = pronto ? cenas[0] : cenas.filter((x) => x.inicio <= tempo + 1e-6).pop()!;
  const t = pronto ? c.fim : Math.min((tempo - c.inicio) * c.ritmo, c.fim);
  const ctx = tela.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, tela.width, tela.height);
  desenharDocumento(ctx, c.doc, c.imgs, tela.width / TAMANHO_DOC[c.doc.formato].w, null, t);
  return tela.toDataURL('image/jpeg', 0.93);
}
