// FÁBRICA DIÁRIA DE POSTAGENS (F-404, refeita na F-435).
// Todo dia cria 4 peças sobre o NOSSO sistema — 1 reel, 1 imagem de feed, 1 vídeo de story e 1 imagem de
// story — e manda para o dono aprovar em /workspace/postagens. Nada é publicado sem a aprovação dele.
//   1. pega a receita (gancho, ritmo, estrutura) de um vídeo de concorrente que dá para adaptar e a de um
//      vídeo nosso que deu certo (scripts/ops/analisar-concorrentes.mjs e desempenho-postagens.mjs);
//   2. lê o que o dono aprovou, o que recusou (e por quê) e os pedidos dele;
//   3. escreve o roteiro do dia com a mesma fórmula e o nosso assunto;
//   4. monta tudo SÓ com material nosso: modelos do Studio na TV, telas do passo a passo e recortes do
//      catálogo. Nunca banco de imagens, nunca imagem de IA, nunca imagem, logo ou texto do concorrente.
// Uso: node scripts/ops/fabrica-diaria.mjs [--sem-enviar] [--forcar] [--saida pasta]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { rest, enviarArquivo, iaTexto } from './redes-comum.mjs';
import { FFMPEG } from './analisar-video.mjs';
import { licoes } from './desempenho-postagens.mjs';
import { criarVideo } from '../studio/criar-video.mjs';
import { ASSUNTOS, PRODUTOS, criarCapas, segmentoDoDia } from './capas-do-dia.mjs';

const args = process.argv.slice(2);
const tem = (n) => args.includes(`--${n}`);
const arg = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const SEM_ENVIAR = tem('sem-enviar');
const PASTA = arg('saida') || fs.mkdtempSync(path.join(os.tmpdir(), 'fabrica-'));
fs.mkdirSync(PASTA, { recursive: true });
const log = (...m) => console.log('[fábrica]', ...m);

const NOSSO_PERFIL = 'sobremidiadesigner';
const TRILHAS = ['comercial-animado', 'varejo-dinamico', 'ukulele-feliz', 'festa-boa', 'mega-promocao', 'grande-liquidacao'];
const LOGO = 'public/logo-3d-white.png';
const SOBRE = `SOBRE MÍDIA: mídia indoor (TVs dentro de comércios de qualquer segmento) e o SISTEMA que controla essas telas, para QUALQUER segmento (mercado, farmácia, padaria, adega, pet shop, açougue, beleza, loja). No sistema o dono do comércio cria sozinho, em poucos toques, vídeos no palco de ofertas, cartazes e encartes do segmento dele, para a TV da loja: escolhe o modelo e o fundo, coloca o nome da loja, cola a lista de produtos (a foto de cada produto entra sozinha), escolhe locutor e música e toca em "Criar meu vídeo". O vídeo fica pronto com foto e preço de cada produto e já entra na TV da loja.
Público: donos de comércio de qualquer segmento. NUNCA falar de outdoor, painel de LED na rua ou mídia externa: só mídia indoor.`;

const ADIANTAR = Number(process.argv[process.argv.indexOf('--adiantar') + 1]) || 0; // só para teste: simula daqui a N dias
const DIA = Math.floor((Date.now() - 3 * 36e5) / 864e5) + ADIANTAR; // dia de Brasília

const FONTE = 'public/studio/fontes/Fredoka.ttf'; // a nuvem não tem a Segoe UI: a letra vai junto, igual à das capas

function assuntoDoDia() {
  const seg = segmentoDoDia(DIA); const a = ASSUNTOS[DIA % ASSUNTOS.length];
  return { seg, tipo: a.tipo, texto: `${a.texto} (para ${seg.nome})` };
}

// ---------- utilidades ----------
function rodar(bin, a) {
  return new Promise((ok, erro) => {
    const p = spawn(bin, a, { stdio: ['ignore', 'ignore', 'pipe'] });
    let fim = '';
    p.stderr.on('data', (d) => { fim = (fim + d).slice(-1500); });
    p.on('error', erro);
    p.on('close', (c) => (c === 0 ? ok() : erro(new Error(`${path.basename(bin)} saiu com ${c}: ${fim.slice(-400)}`))));
  });
}
const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();
function comDestaque(texto, destaque) {
  const t = limpo(texto); const d = limpo(destaque);
  const i = d ? t.toLowerCase().indexOf(d.toLowerCase()) : -1;
  if (i < 0) return esc(t);
  return `${esc(t.slice(0, i))}<span class='destaque'>${esc(t.slice(i, i + d.length))}</span>${esc(t.slice(i + d.length))}`;
}
// Maior letra em que o texto cabe na caixa sem cortar palavra (a letra é bem pesada: ~0,62 da altura por caractere).
function ajustar(texto, { w, h, max, min = 40 }) {
  const palavras = limpo(texto).split(' ');
  for (let f = max; f >= min; f -= 2) {
    const larg = (s) => s.length * f * 0.62;
    if (palavras.some((p) => larg(p) > w)) continue;
    let linhas = 1; let atual = '';
    for (const p of palavras) {
      const junto = atual ? `${atual} ${p}` : p;
      if (larg(junto) > w) { linhas += 1; atual = p; } else atual = junto;
    }
    if (linhas * f * 1.18 <= h) return f;
  }
  return min;
}
const urlLocal = (f) => pathToFileURL(path.resolve(f)).href;

// ---------- 1. receitas ----------
async function jaRodouHoje() {
  const hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  return (await rest(`redes_postagens?select=id&origem=eq.fabrica&criado_em=gte.${hoje}T03:00:00Z&limit=1`)).length > 0;
}

const daParaAdaptar = (a) => a && !a.erro_ia && a.adaptavel !== false && !/^n/i.test(String(a.adaptavel ?? 'sim'));

async function escolherReceitas(aprendido) {
  const desde = new Date(Date.now() - 12 * 864e5).toISOString();
  const [posts, feitas] = await Promise.all([
    rest('redes_concorrentes_posts?select=id,link,legenda,engajamento,analise,redes_concorrentes(usuario,segmento)&analise=not.is.null&order=engajamento.desc&limit=80'),
    rest(`redes_postagens?select=receita&origem=eq.fabrica&criado_em=gte.${desde}`),
  ]);
  const usados = new Set(); const vezes = {};
  for (const { receita: r } of feitas) { if (r?.post_id) usados.add(r.post_id); if (r?.concorrente) vezes[r.concorrente] = (vezes[r.concorrente] || 0) + 1; }
  const servem = posts.filter((p) => p.redes_concorrentes?.segmento !== 'outdoor' && daParaAdaptar(p.analise));
  const livres = (lista) => { const l = lista.filter((p) => !usados.has(p.id)); return l.length ? l : lista; };
  // Perfil menos usado primeiro; dentro dele, o post com mais resultado.
  const porVez = (a, b) => (vezes[a.redes_concorrentes.usuario] || 0) - (vezes[b.redes_concorrentes.usuario] || 0) || b.engajamento - a.engajamento;
  const deles = livres(servem.filter((p) => p.redes_concorrentes?.usuario !== NOSSO_PERFIL)).sort(porVez);
  // Nossos: primeiro as peças aprovadas (da que mais rendeu para a que menos rendeu), depois os reels antigos do perfil.
  const nossas = [
    ...aprendido.melhores.filter((p) => p.receita?.estilo?.gancho).map((p) => ({ id: p.id, link: null, analise: { resumo: p.receita.estilo.assunto, ...p.receita.estilo }, redes_concorrentes: { usuario: NOSSO_PERFIL } })),
    ...servem.filter((p) => p.redes_concorrentes?.usuario === NOSSO_PERFIL),
  ];
  const a = deles[0] || nossas[0];
  if (!a) throw new Error('nenhum vídeo estudado serve de receita; rode analisar-concorrentes.mjs --analisar 5');
  const b = livres(nossas).find((p) => p.id !== a.id) || deles.find((p) => p.redes_concorrentes.usuario !== a.redes_concorrentes.usuario) || deles[1] || a;
  const jaDito = [...new Set(feitas.map((f) => f.receita?.tema).filter(Boolean))].slice(0, 12);
  return { par: DIA % 3 === 2 ? [b, a] : [a, b], jaDito }; // a cada 3 dias o reel segue um vídeo nosso
}

async function descreverImagem(urlImg) {
  if (!process.env.GEMINI_API_KEY) return null;
  try {
    const img = await fetch(urlImg, { signal: AbortSignal.timeout(60_000) });
    if (!img.ok) return null;
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({ contents: [{ parts: [
        { inline_data: { mime_type: img.headers.get('content-type') || 'image/jpeg', data: Buffer.from(await img.arrayBuffer()).toString('base64') } },
        { text: 'Descreva em português, em até 60 palavras, o estilo desta arte de rede social: cores, onde fica o texto, tamanho das letras, clima. Só a descrição.' },
      ] }] }),
    });
    return (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch { return null; }
}

async function lerReferencias() {
  const refs = await rest('redes_referencias?select=id,texto,imagem_url&ativo=eq.true&order=criado_em.desc&limit=6');
  const linhas = [];
  for (const r of refs) {
    if (r.texto) linhas.push(`- Pedido do dono: ${r.texto}`);
    if (r.imagem_url) { const d = await descreverImagem(r.imagem_url); if (d) linhas.push(`- Estilo de imagem de referência: ${d}`); }
  }
  return { refs, texto: linhas.join('\n') };
}

// O ritmo do vídeo estudado vira o ritmo do nosso (com piso para dar tempo de ler).
function duracoes(analise, { maxCenas, alvo }) {
  const q = analise?.quadros || {};
  const base = (Array.isArray(q.tomadas_s) && q.tomadas_s.length ? q.tomadas_s : [q.tomada_media_s || 2.8]).map(Number).filter((n) => n > 0);
  const d = []; let total = 0;
  for (let i = 0; d.length < maxCenas && total < alvo; i += 1) {
    const s = Math.round(Math.min(3.5, Math.max(2.2, base[i % base.length] || 2.8)) * 10) / 10;
    d.push(s); total += s;
  }
  while (d.length < 4) d.push(2.6);
  return d;
}

// ---------- 2. roteiro ----------
const VISUAIS = ['tv', 'varias_tvs', 'encartes', 'celular_passo', 'produtos', 'so_texto'];
const PASSOS = ['modelo', 'lista', 'locutor', 'criar', 'pronto'];
// "Clique aqui" não existe em vídeo nem em imagem; e só a foto entra sozinha, o preço é a loja que informa.
const PROIBIDO = /outdoor|led na rua|mídia externa|R\$|\bgr[aá]tis\b|gratuit|garanti|meenu|concorrente|\bclica|\bclique|\blink\b|inclus[oa]|\bminutos?\b|\bsegundos?\b|\breal\b|\breais\b|pre[cç]os?( \S+)? entra/i;

const resumo = (p) => ({
  perfil: p.redes_concorrentes?.usuario === NOSSO_PERFIL ? 'NOSSO vídeo que deu certo' : 'vídeo de outra empresa',
  do_que_se_trata: p.analise.resumo, gancho: p.analise.gancho, por_que_funciona: p.analise.por_que, estrutura: p.analise.estrutura,
  textos: p.analise.textos, chamada_final: p.analise.chamada_final, como_adaptar: p.analise.como_adaptar, tema_para_nos: p.analise.tema_para_nos,
  modelo: p.analise.modelo ? { nome: p.analise.modelo.nome, abertura: p.analise.modelo.abertura, repete: p.analise.modelo.repete_por_produto, encerramento: p.analise.modelo.encerramento } : undefined,
  tomadas: (p.analise.tomadas || []).slice(0, 10).map((t) => ({ mostra: t.mostra, texto_na_tela: t.texto_na_tela, camera: t.movimento, entrada: t.entrada, efeitos: t.efeitos, passa_para_a_proxima: t.saida })),
});

// A composição aprendida quadro a quadro vira movimento no nosso vídeo: como o texto entra, como a câmera anda e onde tem clarão.
const ENTRADAS = { pop: 'pop', sobe: 'sobe-forte', desce: 'desce', esquerda: 'chicote-esq', direita: 'chicote-dir', zoom: 'zoom', giro: 'girar', borrado: 'zoom-blur', explos: 'impacto' };
const CAMERAS = { 'zoom-in': 'zoom-in', 'zoom-out': 'zoom-out', pan: 'pan-esq', drone: 'zoom-out', parado: 'parado' };
export function ritmoDaReferencia(analise, i, total) {
  const tomadas = analise?.tomadas || [];
  if (!tomadas.length) return {};
  const t = tomadas[Math.min(tomadas.length - 1, Math.floor((i / Math.max(1, total)) * tomadas.length))];
  const entrada = String(t.entrada || '').toLowerCase(); const efeitos = `${(Array.isArray(t.efeitos) ? t.efeitos : []).join(' ')} ${t.saida || ''}`.toLowerCase();
  const chave = Object.keys(ENTRADAS).find((k) => entrada.includes(k));
  const claroes = analise.quadros?.quadro_a_quadro?.claroes_s || [];
  return {
    anim: chave && ENTRADAS[chave],
    camera: CAMERAS[Object.keys(CAMERAS).find((k) => String(t.movimento || '').includes(k))],
    flash: i > 0 && (/explos|clar[aã]o|flash/.test(efeitos) || claroes.some((s) => Math.abs(s - (t.inicio_s ?? -9)) < 0.4)),
    brilho: /brilho|neon|fa[ií]sca/.test(efeitos),
  };
}

function textoAprendido({ melhores, recusadas }, jaDito) {
  const l = [];
  for (const p of melhores) l.push(`- APROVADA${p.receita?.desempenho?.pontos ? ` (${p.receita.desempenho.pontos} pontos de resultado)` : ''}: ${p.receita?.estilo?.assunto || p.receita?.tema || limpo(p.legenda).slice(0, 120)}${p.receita?.estilo?.gancho ? ` | gancho: ${p.receita.estilo.gancho}` : ''}`);
  for (const r of recusadas) l.push(`- RECUSADA pelo dono: ${limpo(r.motivo_recusa).slice(0, 200)} (não repetir esse erro)`);
  if (jaDito.length) l.push(`- Temas dos últimos dias (faça uma abordagem diferente): ${jaDito.join(' | ')}`);
  return l.join('\n') || '(ainda sem histórico)';
}

function problema(ia, seg) {
  if (!ia?.video_feed?.cenas?.length || !ia?.video_story?.cenas?.length || !ia?.imagem_feed?.titulo || !ia?.imagem_story?.titulo) return 'roteiro incompleto';
  const ruim = JSON.stringify(ia).match(PROIBIDO);
  if (ruim) return `usou "${ruim[0]}"`;
  const curta = [...ia.video_feed.cenas, ...ia.video_story.cenas].find((c) => !limpo(c.texto) || limpo(c.texto).split(' ').length > 12);
  if (curta) return `frase de cena vazia ou comprida: "${curta.texto || ''}"`;
  return seg ? null : 'sem segmento';
}

async function roteirizar({ feed, story, nFeed, nStory, refsTexto, aprendizado, assunto }) {
  const prompt = `Você é o diretor de criação da SOBRE MÍDIA e escreve em português do Brasil.
${SOBRE}

ASSUNTO OBRIGATÓRIO DE HOJE: ${assunto.texto}

Estudamos dois vídeos. Recrie a MESMA FÓRMULA de cada um (tipo de gancho, ordem das ideias, ritmo, jeito de chamar para a ação), com o NOSSO sistema, o assunto de hoje e textos NOVOS. Nunca copie frase deles, nunca cite outra empresa.
VÍDEO A (fórmula do reel): ${JSON.stringify(resumo(feed)).slice(0, 4500)}
VÍDEO B (fórmula do story): ${JSON.stringify(resumo(story)).slice(0, 3500)}

PEDIDOS DO DONO (prioridade):
${refsTexto || '(nenhum hoje)'}

O QUE JÁ APRENDEMOS:
${aprendizado}

Cada cena tem um "visual", escolhido pelo que o vídeo estudado mostra naquele momento e pelo texto da cena:
- "tv": a TV da loja passando um vídeo de ofertas feito no sistema
- "varias_tvs": três modelos de vídeo lado a lado (variedade de modelos)
- "encartes": encartes prontos do sistema, de vários segmentos e em todos os tamanhos (TV deitada, TV em pé, story, feed, quadrado e folha para imprimir); não diga que é só A4
- "celular_passo": tela do sistema no celular; diga o "passo": modelo (escolher o modelo), lista (colar a lista de produtos), locutor (escolher locutor e música), criar (tocar em Criar meu vídeo), pronto (vídeo pronto na TV)
${assunto.seg.produtos.length ? '- "produtos": a lista de produtos ganhando a foto sozinha\n' : ''}- "so_texto": só a frase grande (bom para pergunta ou virada)
Regras: a 1ª cena é o GANCHO e precisa parar a pessoa em 2 segundos: pergunta que incomoda, surpresa ou promessa de mostrar algo (nunca uma frase de propaganda como "sua loja precisa de..."). A chamada final convida a chamar no direct ou conhecer o sistema; nunca "clique aqui" nem "link". Não prometa tempo nem valor (nada de "um minuto", "segundos", "menos de um real"): diga "poucos toques". Só a FOTO entra sozinha: o preço quem informa é a loja. Varie os visuais. O texto da cena tem que combinar com o visual. Frases curtas, concretas, de quem conversa com o dono da loja. Sem preço, sem número inventado, sem promessa de resultado, sem a palavra grátis, sem emoji nas cenas.

Responda SÓ em JSON:
{"tema":"tema do dia em até 8 palavras",
"video_feed":{"legenda":"até 500 caracteres, começa com gancho, 1 pergunta ou convite, 5 a 8 hashtags no fim","cenas":[{"texto":"até 7 palavras","destaque":"1 a 3 palavras que estão no texto","visual":"...","passo":"só em celular_passo"}] (exatamente ${nFeed - 1} cenas),"chamada":"até 6 palavras"},
"video_story":{"cenas":[mesmo formato] (exatamente ${nStory - 1} cenas),"chamada":"até 5 palavras"},
"imagem_feed":{"titulo":"até 7 palavras","destaque":"1 a 3 palavras do título","itens":["3 vantagens de até 4 palavras cada"],"chamada":"até 4 palavras","legenda":"até 400 caracteres + hashtags"},
"imagem_story":{"titulo":"até 7 palavras","destaque":"...","sub":"até 12 palavras","chamada":"até 4 palavras"}}`;
  let aviso = ''; const recusas = [];
  for (let t = 1; t <= 6; t += 1) {
    const ia = await iaTexto(prompt + aviso, { json: true });
    const p = problema(ia, assunto.seg);
    if (!p) return arrumar(ia, assunto.seg);
    log(`roteiro ${t} recusado: ${p}`);
    if (!recusas.includes(p)) recusas.push(p);
    aviso = `\n\nATENÇÃO: as respostas anteriores foram recusadas porque: ${recusas.join('; ')}. Não repita nenhum desses erros.`;
  }
  throw new Error('a IA não entregou um roteiro válido');
}

// A tela mostrada tem de ser a da frase: quem manda é o texto da cena, não o palpite da IA.
function passoDoTexto(texto) {
  const s = limpo(texto).toLowerCase();
  if (/foto/.test(s)) return 'foto';
  if (/locut|narra|\bvoz|vozes|m[uú]sica|trilha/.test(s)) return 'locutor';
  if (/lista|\bcol(e|ar|a)\b|digit/.test(s)) return 'lista';
  if (/modelo|layout|\btema\b/.test(s)) return 'modelo';
  if (/pronto|rodando|no ar\b/.test(s)) return 'pronto';
  if (/toque|\bcri(e|ar)\b|bot[aã]o/.test(s)) return 'criar';
  return '';
}

// Garante visual que existe, sem três iguais seguidos, e os passos do sistema sempre na ordem.
function arrumar(ia, seg) {
  for (const v of [ia.video_feed, ia.video_story]) {
    let passo = -1;
    v.cenas.forEach((c, i) => {
      if (!VISUAIS.includes(c.visual) || (c.visual === 'produtos' && !seg.produtos.length)) c.visual = 'tv';
      if (i > 1 && c.visual === v.cenas[i - 1].visual && c.visual === v.cenas[i - 2].visual && c.visual !== 'celular_passo') c.visual = c.visual === 'tv' ? 'varias_tvs' : 'tv';
      if (c.visual === 'celular_passo') {
        const certo = passoDoTexto(c.texto);
        const quer = PASSOS.indexOf(certo);
        if (certo === 'foto' && seg.produtos.length) { c.visual = 'produtos'; return; }
        if (quer <= passo) { c.visual = v.cenas[i - 1]?.visual === 'tv' ? 'varias_tvs' : 'tv'; return; }
        passo = quer;
        c.passo = PASSOS[passo];
      }
    });
    // Ordem do dono: todo vídeo mostra os encartes prontos do sistema; os modelos, segmentos e tamanhos mudam todo dia até passar por todos.
    if (!v.cenas.some((c) => c.visual === 'encartes')) {
      const meio = v.cenas.slice(1);
      const troca = ['varias_tvs', 'tv', 'so_texto'].map((x) => meio.find((c) => c.visual === x)).find(Boolean) || meio.find((c) => c.visual === 'produtos') || meio.at(-1);
      if (troca) troca.visual = 'encartes';
    }
  }
  return ia;
}

// ---------- 3. material nosso ----------
// Modelos do Studio do segmento do dia. Natal só até 25/12 e Black Friday só em novembro.
// Só palcos (um produto grande): o encarte em grade começa vazio e numa cena de 3 s fica parecendo defeito.

// Uma ou três TVs em pé sobre o próprio modelo desfocado. Sem dur = imagem parada.
// Fundos que o dono enviou (public/studio/palco). Um por dia; farmácia usa o dela e dezembro usa os de Natal.
let fundoHoje = 'palco-neon-vermelho';
function escolherFundo(seg) {
  const mes = new Date(DIA * 864e5).getUTCMonth() + 1;
  const lista = /farm/.test(seg.nome) ? ['saude-em-oferta']
    : mes === 12 && DIA % 2 ? ['natal-verde-dourado', 'natal-luzes-azul']
      : mes === 11 ? ['black-friday-fita', 'black-friday-fita-selos', 'palco-neon-vermelho']
        : ['palco-neon-vermelho', 'ofertas-fogo-vermelho', 'alerta-de-oferta'];
  return lista[Math.floor(DIA / 2) % lista.length];
}
// Encartes prontos do sistema (criarCapas devolve as folhas do dia, de vários segmentos e tamanhos).
// Cada cena pega as próximas três da fila, de segmentos diferentes. Com uma deitada: ela em cima e duas embaixo; senão, as três lado a lado.
// A da frente fica por último.
function triosDeFolhas(folhas) {
  const resto = [...folhas]; const trios = [];
  while (resto.length && trios.length < folhas.length) {
    const trio = [];
    for (const serve of [(f) => ['hortifruti', 'mercado', 'acougue'].includes(f.seg), (f) => f.razao >= 0.95 || !trio.some((x) => x.razao < 0.95), () => true]) {
      const i = resto.findIndex((f) => serve(f) && !trio.some((x) => x.seg === f.seg) && (f.razao >= 0.95 || !trio.some((x) => x.razao < 0.95)));
      if (i >= 0) trio.push(...resto.splice(i, 1));
    }
    if (!trio.length) break;
    // sobrou menos de três: completa com folhas em pé de outros segmentos
    for (const f of folhas) if (trio.length < 3 && f.razao >= 0.95 && !trio.some((x) => x.seg === f.seg)) trio.push(f);
    trios.push(trio);
  }
  return trios;
}
function comEncartes(folhas, giro, { topo, base }) {
  const trios = triosDeFolhas(folhas); if (!trios.length) return [];
  const trio = trios[giro % trios.length];
  const meio = (topo + base) / 2; const alto = base - topo;
  const caber = (f, w, h) => Math.min(w, h / f.razao);
  const deitada = trio.find((f) => f.razao < 0.95);
  if (deitada) {
    const dois = trio.filter((f) => f !== deitada);
    const w = caber(deitada, 880, alto * 0.46); const hd = w * deitada.razao; const sobra = alto - hd - 40;
    return [{ folha: deitada, w, x: 540, y: topo + hd / 2 }, ...dois.map((f, i) => { const l = caber(f, 450, sobra); return { folha: f, w: l, x: i ? 790 : 290, y: topo + hd + 40 + (l * f.razao) / 2 }; })];
  }
  const [f, e, d] = trio;
  return [e && { folha: e, w: caber(e, 430, alto * 0.72), x: 240, y: meio + 20 }, d && { folha: d, w: caber(d, 430, alto * 0.72), x: 840, y: meio + 20 }, { folha: f, w: caber(f, 600, alto), x: 540, y: meio }].filter(Boolean);
}
// Uma folha só, dentro da área
function umEncarte(folhas, giro, { w, h, x, y }) {
  const f = folhas[giro % folhas.length];
  return f ? [{ folha: f, w: Math.min(w, h / f.razao), x, y }] : [];
}
async function comporTvs(capas, destino, { w = 1080, h = 1920, dur, tvs = [] }) {
  const ext = dur ? 'mp4' : 'jpg';
  const entradas = [...(dur ? ['-loop', '1', '-framerate', '30'] : []), '-i', `public/studio/palco/${fundoHoje}-v-st.webp`,
    ...tvs.flatMap((t, i) => (t.folha ? [...(dur ? ['-loop', '1', '-framerate', '30'] : []), '-i', `${t.folha.base}.jpg`]
      : [...(dur ? ['-stream_loop', '-1'] : []), '-i', `${capas[i % capas.length]}.${ext}`]))];
  const par = (n) => Math.round(n / 2) * 2;
  let f = `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},drawbox=c=black@0.22:t=fill,format=yuv420p[b0]`;
  tvs.forEach((t, i) => {
    const tw = par(t.w); const th = par(tw * (t.folha ? t.folha.razao : 16 / 9)); const papel = !!t.folha?.papel;
    const b = par(papel ? 6 : tw * 0.026); const n = 4; // papel: filete branco; tela: moldura de TV
    f += `;[${i + 1}:v]scale=${tw}:${th},pad=${tw + 2 * b}:${th + 2 * b}:${b}:${b}:color=0x${papel ? 'ffffff' : '0a0b10'},pad=${tw + 2 * b + 2 * n}:${th + 2 * b + 2 * n}:${n}:${n}:color=0x${t.cor || (t.folha ? '20232e' : 'ff3b3b')}[t${i}]`
      + `;[b${i}][t${i}]overlay=${Math.round(t.x - tw / 2 - b - n)}:${Math.round(t.y - th / 2 - b - n)}${dur ? ':shortest=0' : ''}[b${i + 1}]`;
  });
  const saida = dur ? ['-t', String(dur + 0.6), '-an', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-g', '6', '-pix_fmt', 'yuv420p'] : ['-frames:v', '1', '-q:v', '2'];
  await rodar(FFMPEG, ['-y', ...entradas, '-filter_complex', f, '-map', `[b${tvs.length}]`, ...saida, destino]);
  return destino;
}

const TEXTO_BASE = 'font-weight:900;letter-spacing:-.015em;line-height:1.14;text-align:center;';
// Legenda grande. "caixa" = faixa preta atrás da frase; "limpa" = letra branca com sombra forte.
function legenda(c, { estilo, y, h, max, anim, w = 920 }) {
  const f = ajustar(c.texto, { w: estilo === 'caixa' ? w - 60 : w, h, max });
  const dentro = comDestaque(c.texto, c.destaque);
  const html = estilo === 'caixa'
    ? `<div style="${TEXTO_BASE}display:inline-block;background:rgba(6,7,12,.88);border-radius:.32em;padding:.28em .5em;box-shadow:0 14px 40px rgba(0,0,0,.45)">${dentro}</div>`
    : `<div style="${TEXTO_BASE}text-shadow:0 4px 0 rgba(0,0,0,.5),0 8px 26px rgba(0,0,0,.85)">${dentro}</div>`;
  return { tipo: 'texto', classe: 'texto', texto: html, w: `${w + 40}px`, tam: `${f}px`, x: '50%', y, anim, inicio: 0.08 };
}

// Telas do sistema (passo a passo), desenhadas em cqw: acompanham o tamanho do celular.
function telaDoPasso(passo, capas, seg) {
  const topo = (n, t) => `<div style="width:100%;text-align:left;font-size:4.6cqw;font-weight:700;color:#ff6b6b">PASSO ${n}</div><div style="width:100%;text-align:left;font-size:8.2cqw;font-weight:900;line-height:1.08;color:#fff;margin-bottom:3cqw">${t}</div>`;
  const botao = (t, cor = '#e5202b') => `<div style="width:100%;background:${cor};color:#fff;border-radius:4cqw;padding:4.6cqw 0;text-align:center;font-size:6.2cqw;font-weight:900;margin-top:3cqw">${t}</div>`;
  const tela = (h) => `<div style="position:absolute;inset:0;background:#0e1018;padding:15cqw 6cqw 8cqw;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.6cqw">${h}</div>`;
  const img = (c) => urlLocal(`${c}.jpg`);
  if (passo === 'modelo') {
    const g = [0, 1, 2, 3].map((i) => `<div style="position:relative;border-radius:3cqw;overflow:hidden;border:${i === 1 ? '1.4cqw solid #ff3b3b' : '1.4cqw solid #262a38'}"><img src="${img(capas[i % capas.length])}" style="width:100%;height:58cqw;object-fit:cover;display:block">${i === 1 ? '<div style="position:absolute;right:2cqw;top:2cqw;width:9cqw;height:9cqw;border-radius:50%;background:#ff3b3b;color:#fff;font-size:6cqw;font-weight:900;display:flex;align-items:center;justify-content:center">✓</div>' : ''}</div>`).join('');
    return tela(`${topo(1, 'Escolha o modelo')}<div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:3cqw">${g}</div>`);
  }
  if (passo === 'lista') {
    const itens = seg.produtos.slice(0, 5).map((p) => PRODUTOS[p][0]);
    return tela(`${topo(2, 'Cole a lista de produtos')}<div style="width:100%;background:#181b27;border:.8cqw solid #343a4e;border-radius:4cqw;padding:5cqw;text-align:left;font-size:5.6cqw;line-height:1.75;font-weight:600;color:#e9ecf6">${itens.map(esc).join('<br>')}<span style="color:#ff3b3b">|</span></div>${botao('Buscar as fotos')}`);
  }
  if (passo === 'locutor') {
    const l = (t, s, on) => `<div style="width:100%;display:flex;align-items:center;gap:4cqw;background:${on ? '#2a1218' : '#181b27'};border:.8cqw solid ${on ? '#ff3b3b' : '#343a4e'};border-radius:4cqw;padding:4.4cqw"><div style="width:11cqw;height:11cqw;border-radius:50%;background:${on ? '#ff3b3b' : '#343a4e'};display:flex;align-items:center;justify-content:center;font-size:5cqw;color:#fff">▶</div><div style="text-align:left"><div style="font-size:6cqw;font-weight:800;color:#fff">${t}</div><div style="font-size:4.2cqw;color:#a9b0c6">${s}</div></div></div>`;
    return tela(`${topo(3, 'Escolha a voz e a música')}${l('Locutor', 'Voz de oferta', true)}${l('Locutora', 'Voz animada', false)}${l('Música', 'Varejo animado', true)}`);
  }
  if (passo === 'criar') {
    return tela(`${topo(4, 'Toque e pronto')}<img src="${img(capas[1 % capas.length])}" style="width:62cqw;height:104cqw;object-fit:cover;border-radius:4cqw;border:1cqw solid #343a4e">${botao('Criar meu vídeo')}`);
  }
  return `<div style="position:absolute;inset:0;background:#000"><img src="${img(capas[1 % capas.length])}" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;left:6cqw;right:6cqw;bottom:9cqw;background:#12a150;color:#fff;border-radius:4cqw;padding:4.4cqw 0;text-align:center;font-size:6.2cqw;font-weight:900">✓ Vídeo na TV da loja</div></div>`;
}

// REGRA DO DONO (F-361): o nome fica SEMPRE EM CIMA do produto, a uma distância média, e acompanha o tamanho dele. Letra padrão do Palco de Ofertas.
function produtoNaCena(chave, i) {
  const [nome, url] = PRODUTOS[chave]; const recorte = url.startsWith('/') ? urlLocal(`public${url}`) : url;
  return { tipo: 'texto', classe: 'texto', w: '470px', tam: '42px', x: i % 2 ? '74%' : '26%', y: i < 2 ? '44%' : '72%', anim: i % 2 ? 'dir' : 'esq', inicio: 0.25 + i * 0.28,
    texto: `<div style="height:480px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end"><div style="flex:none;font-family:Nome,'Segoe UI',sans-serif;font-size:42px;font-weight:800;text-transform:uppercase;color:#fff;line-height:1.05;text-wrap:balance;text-shadow:0 5px 14px rgba(60,0,8,.65);margin-bottom:30px">${esc(nome)}</div><img src="${recorte}" style="flex:none;display:block;max-width:400px;max-height:350px;width:auto;height:auto;filter:drop-shadow(0 10px 14px #0008)"></div>` };
}

// ---------- 4. montagem ----------
async function montarVideo(nome, cenasIA, chamada, durs, { trilha, capas, folhas, giro = 0, seg, estilo, analise }) {
  const cenas = []; let k = 0; let g = DIA + giro;
  const anims = ['pop', 'sobe-forte', 'zoom', 'desce'];
  const faixa = { estilo, y: '17.2%', h: 290, max: 92 };
  for (const [i, c] of cenasIA.slice(0, durs.length - 1).entries()) {
    const d = durs[i]; const ref = ritmoDaReferencia(analise, i, durs.length - 1); const anim = ref.anim || anims[i % anims.length];
    const minhas = [0, 1, 2, 3].map((j) => capas[(k + j) % capas.length]);
    const tvs = c.visual === 'encartes' ? comEncartes(folhas, g++, { topo: 520, base: 1600 }) : c.visual === 'tv' ? [{ w: 590, x: 540, y: 1050 }]
      : c.visual === 'varias_tvs' ? [{ w: 370, x: 190, y: 1060, cor: '6b7080' }, { w: 370, x: 890, y: 1060, cor: '6b7080' }, { w: 510, x: 540, y: 1040 }] : c.visual === 'so_texto' ? [{ w: 270, x: 190, y: 1400, cor: 'ffd34d' }, { w: 270, x: 890, y: 1400, cor: 'ffd34d' }, { w: 330, x: 540, y: 1370, cor: 'ffd34d' }] : [];
    k += tvs.length === 3 ? 3 : 1;
    const fundoVideo = await comporTvs(minhas, path.join(PASTA, `${nome}-c${i + 1}.mp4`), { dur: d, tvs });
    const camadas = [];
    if (c.visual === 'so_texto') camadas.push(legenda(c, { estilo, y: '30%', h: 640, max: 150, anim }));
    else camadas.push(legenda(c, { ...faixa, anim }));
    if (c.visual === 'celular_passo') camadas.push({ tipo: 'celular', w: '47%', x: '50%', y: '56%', anim: i % 2 ? 'sobe-forte' : 'pop', inicio: 0.05, telas: [telaDoPasso(c.passo, minhas, seg)] });
    if (c.visual === 'produtos') seg.produtos.slice(0, 4).forEach((p, j) => camadas.push(produtoNaCena(p, j)));
    cenas.push({ duracao_s: c.visual === 'produtos' ? Math.max(d, 3) : d, camera: ref.camera || (tvs.length && i % 2 ? 'zoom-out' : 'zoom-in'), cor: '#0b1020', veu: false, fundoVideo, marca: false, flash: ref.flash || undefined, efeito: i === 0 || ref.brilho ? 'brilho' : undefined, camadas });
  }
  const fim = limpo(chamada) || 'Conheça o sistema';
  cenas.push({
    duracao_s: 3.2, camera: 'zoom-in', cor: '#0b1020', marca: false, veu: false, efeito: 'brilho',
    fundoVideo: await comporTvs([capas[0]], path.join(PASTA, `${nome}-fim.mp4`), { dur: 3.2 }),
    camadas: [
      { tipo: 'imagem', src: LOGO, x: '50%', y: '30%', w: '50%', anim: 'pop', inicio: 0.1, sombra: true },
      legenda({ texto: fim }, { estilo: 'limpa', y: '50%', h: 300, max: 104, anim: 'sobe' }),
      { tipo: 'botao', icone: 'megafone', texto: 'CHAME NO DIRECT', tam: '52px', x: '50%', y: '66%', anim: 'pop', inicio: 0.6, enfase: 'pulsa' },
    ],
  });
  const r = await criarVideo({ titulo: nome, formato: '9:16', fps: 30, fonte: FONTE, trilha: `public/studio/trilhas/${trilha}.mp3`, cenas }, { saida: path.join(PASTA, nome), log: () => {} });
  log(`${nome}: ${r.info.duracao}s, ${(r.info.tamanho / 1e6).toFixed(1)} MB (${cenasIA.map((c) => c.visual).join(', ')})`);
  return r.video;
}

async function montarImagem(nome, peca, formato, capas, folhas) {
  const story = formato === '9:16';
  const h = story ? 1920 : 1350;
  const p = (px) => `${((px / h) * 100).toFixed(2)}%`;
  const itens = (peca.itens || []).map(limpo).filter(Boolean).slice(0, 3);
  const lista = !story && itens.length === 3;
  // A imagem de feed e a de story mostram sempre os encartes prontos do sistema, um arranjo em cada.
  const [topo, base] = story ? [690, 1570] : [385, 1165];
  const tvs = lista ? umEncarte(folhas, DIA, { w: 490, h: base - topo, x: 285, y: 775 }) : comEncartes(folhas, DIA + (story ? 1 : 0), { topo, base });
  const fundo = await comporTvs(capas, path.join(PASTA, `${nome}-fundo.jpg`), { h, tvs });
  const fixo = { anim: 'aparece', inicio: 0 };
  const camadas = [
    { tipo: 'imagem', src: LOGO, x: '50%', y: p(story ? 205 : 88), w: story ? '24%' : '17%', ...fixo },
    { ...legenda({ texto: peca.titulo, destaque: peca.destaque }, { estilo: 'limpa', y: p(story ? 420 : 265), h: story ? 270 : 200, max: story ? 104 : 88, w: 960 }), ...fixo },
  ];
  if (story && peca.sub) camadas.push({ tipo: 'texto', classe: 'texto', texto: `<div style="text-align:center;font-weight:600;line-height:1.25;text-shadow:0 3px 14px rgba(0,0,0,.8)">${esc(limpo(peca.sub))}</div>`, w: '900px', tam: '42px', x: '50%', y: p(612), ...fixo });
  if (lista) itens.forEach((t, i) => camadas.push({ tipo: 'texto', classe: 'texto', w: '480px', tam: `${ajustar(t, { w: 340, h: 130, max: 50, min: 30 })}px`, x: '74%', y: p(590 + i * 180), ...fixo,
    texto: `<div style="display:flex;align-items:center;gap:26px;text-align:left;font-weight:800;line-height:1.14;text-shadow:0 3px 14px rgba(0,0,0,.8)"><span style="flex:none;width:76px;height:76px;border-radius:50%;background:#12a150;color:#fff;font-size:46px;display:flex;align-items:center;justify-content:center;text-shadow:none">✓</span><span>${esc(t)}</span></div>` }));
  camadas.push({ tipo: 'texto', classe: 'texto', w: '900px', tam: '48px', x: '50%', y: p(story ? 1665 : 1252), ...fixo,
    texto: `<div style="text-align:center"><span style="display:inline-block;background:#e5202b;color:#fff;font-weight:900;border-radius:999px;padding:.5em 1.1em;box-shadow:0 14px 40px rgba(0,0,0,.45)">${esc(limpo(peca.chamada) || 'Chame no direct')}</span></div>` });
  const r = await criarVideo({ titulo: nome, formato, fps: 30, fonte: FONTE, cenas: [{ duracao_s: 3, camera: 'parado', marca: false, veu: false, cor: '#0b1020', fundo, camadas }] }, { saida: path.join(PASTA, nome), gerarVideo: false, log: () => {} });
  const jpg = path.join(PASTA, `${nome}.jpg`); // o Instagram só aceita JPEG
  await rodar(FFMPEG, ['-y', '-i', r.cenasPng[0], '-q:v', '2', jpg]);
  return jpg;
}

// ---------- 5. principal ----------
async function principal() {
  if (!SEM_ENVIAR && !tem('forcar') && await jaRodouHoje()) { log('Já criei as postagens de hoje. Use --forcar para criar de novo.'); return; }
  const aprendido = await licoes();
  const { par: [recFeed, recStory], jaDito } = await escolherReceitas(aprendido);
  const { refs, texto: refsTexto } = await lerReferencias();
  const assunto = assuntoDoDia();
  const dFeed = duracoes(recFeed.analise, { maxCenas: 9, alvo: 24 });
  const dStory = duracoes(recStory.analise, { maxCenas: 5, alvo: 13 });
  log(`receitas: @${recFeed.redes_concorrentes?.usuario} (reel, ${dFeed.length} cenas) e @${recStory.redes_concorrentes?.usuario} (story, ${dStory.length} cenas); ${refs.length} pedido(s) do dono; ${aprendido.melhores.length} aprovada(s), ${aprendido.recusadas.length} recusada(s)`);

  const ia = await roteirizar({ feed: recFeed, story: recStory, nFeed: dFeed.length, nStory: dStory.length, refsTexto, aprendizado: textoAprendido(aprendido, jaDito), assunto });
  log(`tema do dia: ${ia.tema}`);
  fs.writeFileSync(path.join(PASTA, 'roteiro.json'), JSON.stringify(ia, null, 2));
  fundoHoje = escolherFundo(assunto.seg);
  const { capas, folhas } = await criarCapas(assunto.seg, { DIA, PASTA, rodar, tipo: assunto.tipo }); const outras = [...capas.slice(4), ...capas.slice(0, 4)];
  const comum = { seg: assunto.seg, folhas, estilo: DIA % 2 ? 'caixa' : 'limpa' };
  const vFeed = await montarVideo('reels-feed', ia.video_feed.cenas, ia.video_feed.chamada, dFeed, { ...comum, capas, analise: recFeed?.analise, trilha: TRILHAS[DIA % TRILHAS.length] });
  const vStory = await montarVideo('video-story', ia.video_story.cenas, ia.video_story.chamada, dStory, { ...comum, giro: 1, capas: outras, analise: recStory?.analise, trilha: TRILHAS[(DIA + 3) % TRILHAS.length] });
  const iFeed = await montarImagem('imagem-feed', ia.imagem_feed, '4:5', capas, folhas);
  const iStory = await montarImagem('imagem-story', ia.imagem_story, '9:16', outras, folhas);

  if (SEM_ENVIAR) { log(`Teste: arquivos em ${PASTA}`); return; }

  const carimbo = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const receita = (p, peca) => ({ post_id: p.id, concorrente: p.redes_concorrentes?.usuario, link: p.link, gancho: p.analise.gancho, por_que: p.analise.por_que, tema: ia.tema, assunto: assunto.texto, referencias: refs.map((r) => r.id), peca });
  const linhas = [
    { formato: 'feed', legenda: ia.video_feed.legenda, video_url: await enviarArquivo(`fabrica/${carimbo}-reels.mp4`, vFeed, 'video/mp4'), receita: receita(recFeed, { cenas: ia.video_feed.cenas, chamada: ia.video_feed.chamada }) },
    { formato: 'feed', legenda: ia.imagem_feed.legenda || ia.video_feed.legenda, imagem_url: await enviarArquivo(`fabrica/${carimbo}-feed.jpg`, iFeed, 'image/jpeg'), receita: receita(recFeed, { ...ia.imagem_feed, legenda: undefined }) },
    { formato: 'story', legenda: `Story: ${ia.tema}`, video_url: await enviarArquivo(`fabrica/${carimbo}-story.mp4`, vStory, 'video/mp4'), receita: receita(recStory, { cenas: ia.video_story.cenas, chamada: ia.video_story.chamada }) },
    { formato: 'story', legenda: `Story: ${ia.tema}`, imagem_url: await enviarArquivo(`fabrica/${carimbo}-story.jpg`, iStory, 'image/jpeg'), receita: receita(recStory, ia.imagem_story) },
  ].map((l) => ({ plataformas: ['facebook', 'instagram'], origem: 'fabrica', criado_por: 'claude', ...l }));
  await rest('redes_postagens', { method: 'POST', body: linhas, prefer: 'return=minimal' });
  if (refs.length) await rest(`redes_referencias?id=in.(${refs.map((r) => r.id).join(',')})`, { method: 'PATCH', body: { usado_em: new Date().toISOString() } });
  log('4 postagens criadas (reel, imagem de feed, vídeo e imagem de story), aguardando o dono aprovar em /workspace/postagens.');
  if (!arg('saida')) fs.rmSync(PASTA, { recursive: true, force: true });
}

principal().catch((e) => { console.error('[fábrica] ERRO:', e.message); process.exit(1); });
