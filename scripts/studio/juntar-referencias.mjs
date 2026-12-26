// F-464 (pedido do dono): junta o ESTUDO quadro a quadro dos vídeos dos concorrentes (../referencias-de-video/estudo) em
//  - docs/studio/referencias/videos.json  → tudo o que foi estudado (cenas, trocas com o tempo, clarões, cores, som, fecho)
//  - docs/studio/referencias/VIDEOS.md    → o resumo que os agentes leem primeiro
//  - src/lib/studio/video/referenciasDeVideo.ts → a tabela curta que o motor de criação usa no sistema
// Usamos a técnica e a estrutura; logos, cenários, frases e áudio são sempre os nossos.
// Vídeo novo: ponha o rNN.mp4 na pasta, rode scripts/ops/analisar-video.mjs, acrescente a linha em CURADORIA e rode este.
import fs from 'node:fs';
import path from 'node:path';

const PASTA = path.resolve(process.argv[2] ?? '../referencias-de-video/estudo');
const SEM_OFERTA = ['r13', 'r14', 'r15', 'r17', 'r23', 'r30']; // divulgação de agência: ficam no estudo, não inspiram oferta
// id: [temas, segmentos, troca nossa mais próxima, balão nosso, entrada da logo, o que ainda falta para ficar igual]
const CURADORIA = {
  r03: [['natal'], ['mercado'], 'natal', 'placa-vermelha', 'martelo', ''],
  r05: [['natal'], ['eletronicos'], 'energia', 'placa-vermelha', 'cair-do-ceu', 'cenas do Papai Noel feitas por IA paga'],
  r07: [['fecha-mes'], ['mercado'], 'fogo', 'placa-amarela', 'martelo', 'portas de aço abrindo'],
  r08: [['blackfriday'], ['mercado'], 'explosao', 'placa-amarela', 'chegar-gigante', 'passada diagonal vermelha'],
  r18: [['ano-novo', 'natal'], ['pet'], 'energia', 'placa-vermelha', 'subir', ''],
  r19: [['inauguracao'], ['geral'], 'energia', 'placa-amarela', 'cair-do-ceu', 'feixes de luz'],
  r20: [['natal'], ['moda'], 'natal', 'placa-amarela', 'martelo', 'faixa de texto correndo'],
  r21: [['natal'], ['moveis'], 'natal', 'placa-vermelha', 'martelo', ''],
  r22: [['natal'], ['mercado'], 'natal', 'oval-vermelho', 'subir', 'pano vermelho passando'],
  r24: [['natal'], ['eletronicos'], 'natal', 'placa-vermelha', 'chegar-gigante', ''],
  r25: [['natal', 'fim-de-ano'], ['mercado'], 'natal', 'placa-vermelha', 'chegar-gigante', ''],
  r26: [['blackfriday'], ['eletronicos'], 'energia', 'oval-preto', 'cair-do-ceu', ''],
  r27: [['blackfriday'], ['acougue'], 'cinema', 'placa-amarela', 'cair-do-ceu', 'logo pendurada em correntes'],
  r28: [['geral'], ['mercado'], 'explosao', 'placa-vermelha', 'chegar-gigante', 'emoji atravessando a tela'],
  r29: [['blackfriday'], ['geral'], 'cacos', 'placa-amarela', 'chegar-gigante', ''],
  r31: [['blackfriday'], ['construcao'], 'fogo', 'placa-amarela', 'martelo', 'preço "de / por"'],
  r32: [['blackfriday'], ['geral'], 'energia', 'placa-amarela', 'cair-do-ceu', 'estouro de gelo'],
  r33: [['blackfriday'], ['geral'], 'cinema', 'placa-amarela', 'martelo', ''],
  r34: [['inauguracao'], ['mercado'], 'energia', 'placa-vermelha', 'cair-do-ceu', 'imagem aérea da loja'],
  r35: [['geral'], ['hortifruti', 'mercado'], 'cacos', 'oval-preto', 'martelo', ''],
  r36: [['blackfriday'], ['moveis'], 'energia', 'placa-vermelha', 'cair-do-ceu', 'coluna de texto repetido'],
  r37: [['geral'], ['mercado', 'lanches'], 'explosao', 'placa-vermelha', 'chegar-gigante', 'estouro de tinta'],
  r38: [['fecha-mes'], ['mercado'], 'cacos', 'oval-preto', 'martelo', ''],
};

const n1 = (x) => Math.round(Number(x || 0) * 10) / 10;
const curto = (t, m = 160) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, m);
const tudo = [];
const motor = [];
for (const arq of fs.readdirSync(PASTA).filter((f) => /^r\d+\.json$/.test(f)).sort()) {
  const id = arq.slice(0, -5);
  const j = JSON.parse(fs.readFileSync(path.join(PASTA, arq), 'utf8'));
  const q = j.quadros ?? {}; const qq = q.quadro_a_quadro ?? {};
  const tomadas = j.tomadas ?? [];
  const contagem = {};
  for (const t of qq.transicoes ?? []) contagem[t.tipo] = (contagem[t.tipo] ?? 0) + 1;
  const c = CURADORIA[id];
  if (!c && !SEM_OFERTA.includes(id)) console.warn(`${id}: sem linha em CURADORIA (fica só no estudo)`);
  tudo.push({
    id, duracao_s: n1(q.duracao_s), formato: q.formato, serve_para_oferta: !!c,
    temas: c?.[0] ?? [], segmentos: c?.[1] ?? [], no_nosso_motor: c ? { troca: c[2], balao: c[3], entrada_da_logo: c[4], falta: c[5] || null } : null,
    resumo: j.resumo, gancho: j.gancho, por_que_funciona: j.por_que, estrutura: j.estrutura, modelo: j.modelo,
    cenas: tomadas, trocas: (qq.transicoes ?? []).map((t) => [t.em_s, t.dura_s, t.tipo]), trocas_por_tipo: contagem,
    claroes_s: qq.claroes_s ?? [], movimento: qq.movimento ?? null, cortes_s: q.tempos_corte ?? [], textos: j.textos, cores: j.cores, audio: j.audio,
    fala: j.transcricao ?? null, chamada_final: j.chamada_final, como_adaptar: j.como_adaptar, o_que_nao_usar: j.o_que_nao_usar,
  });
  if (c) motor.push({
    id, temas: c[0], segmentos: c[1], duracao: n1(q.duracao_s), segundosPorCena: tomadas.length ? n1(q.duracao_s / tomadas.length) : 0,
    clarao: (qq.claroes_s ?? []).length > 0, troca: c[2], balao: c[3], entrada: c[4], falta: c[5],
  });
}
fs.mkdirSync('docs/studio/referencias', { recursive: true });
fs.writeFileSync('docs/studio/referencias/videos.json', `[\n${tudo.map((v) => JSON.stringify(v)).join(',\n')}\n]\n`);
const linha = (v) => `| ${v.id} | ${v.duracao_s} s | ${v.temas.join(', ') || 'divulgação'} | ${v.segmentos.join(', ') || '-'} | ${curto(v.resumo).replace(/\|/g, '/')} | ${v.no_nosso_motor?.troca ?? '-'} | ${v.no_nosso_motor?.falta ?? '-'} |`;
fs.writeFileSync('docs/studio/referencias/VIDEOS.md', `# Vídeos de referência estudados (gerado por scripts/studio/juntar-referencias.mjs)

Usamos a técnica e a estrutura. Logos, cenários, frases e áudio são sempre os nossos.
Cena por cena, cada troca com o tempo, clarões, cores, som e fala: \`docs/studio/referencias/videos.json\` (uma linha por vídeo; filtre pelo id).

| id | dura | data/tema | segmento | o que é | troca nossa | falta no nosso motor |
|---|---|---|---|---|---|---|
${tudo.map(linha).join('\n')}
`);
fs.writeFileSync('src/lib/studio/video/referenciasDeVideo.ts', `// GERADO por scripts/studio/juntar-referencias.mjs (não editar à mão): o que o motor de criação sabe de cada vídeo estudado.
import type { TipoDeAnimacao } from '../animacao';
import type { EstiloDeBalao } from '../palco';
import type { TrocaDeImpacto } from './modelosDeVideo';

export interface ReferenciaDeVideo {
  id: string; temas: string[]; segmentos: string[]; duracao: number; segundosPorCena: number; clarao: boolean;
  troca: TrocaDeImpacto; balao: EstiloDeBalao; entrada: TipoDeAnimacao; falta: string;
}
export const REFERENCIAS_DE_VIDEO: ReferenciaDeVideo[] = [
${motor.map((m) => `  ${JSON.stringify(m)},`).join('\n')}
];
`);
console.log(`${tudo.length} estudados, ${motor.length} servem de exemplo para oferta`);
