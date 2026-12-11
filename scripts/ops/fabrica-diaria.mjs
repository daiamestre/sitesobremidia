// F-410 — Fábrica diária de postagens (SOBRE MÍDIA).
// Todo dia cria 4 peças NOVAS e deixa AGUARDANDO aprovação do dono em /workspace/postagens:
//   feed: 1 vídeo (Reels 9:16) + 1 imagem (4:5)   ·   stories: 1 vídeo (9:16) + 1 imagem (9:16)
// Como: pega a "receita" dos vídeos de concorrentes mais engajados (analisados quadro a quadro por
// analisar-concorrentes.mjs) + as referências que o dono mandou (texto e imagem), e recria a MESMA
// estrutura (gancho, ritmo de cortes, texto na tela, chamada final) para a SOBRE MÍDIA.
// Direito autoral: copia só a estrutura e o ritmo. Imagens e vídeos vêm do Pexels/Pixabay (licença livre).
//
// Uso: node scripts/ops/fabrica-diaria.mjs [--sem-enviar] [--forcar] [--saida pasta]
//   --sem-enviar  gera os arquivos e não grava nada no banco (teste)
//   --forcar      gera mesmo se a fábrica já rodou hoje
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { rest, enviarArquivo, iaTexto } from './redes-comum.mjs';
import { FFMPEG } from './analisar-video.mjs';
import { criarVideo } from '../studio/criar-video.mjs';

const args = process.argv.slice(2);
const tem = (n) => args.includes(`--${n}`);
const arg = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const SEM_ENVIAR = tem('sem-enviar');
const PASTA = arg('saida') || fs.mkdtempSync(path.join(os.tmpdir(), 'fabrica-'));
const log = (...m) => console.log('[fábrica]', ...m);

const TRILHAS = ['comercial-animado', 'varejo-dinamico', 'ukulele-feliz', 'festa-boa', 'mega-promocao', 'grande-liquidacao'];
const LOGO = 'public/logo-3d-white.png';
const SOBRE = `SOBRE MÍDIA: mídia indoor (TVs dentro de comércios: mercados, farmácias e padarias) e o SISTEMA que controla essas telas.
No sistema o dono do comércio cria sozinho, em poucos toques, vídeos de ofertas para a TV da loja: escolhe o modelo e o fundo,
coloca o nome da loja, cola a lista de produtos (a foto de cada produto entra sozinha), escolhe locutor e música e toca em
"Criar meu vídeo". O vídeo fica pronto com foto e preço de cada produto e já entra na TV da loja.
Público: donos de mercado, farmácia e padaria. NUNCA falar de outdoor, painel de LED na rua ou mídia externa: só mídia indoor.`;
// Um assunto por dia, sempre sobre o funcionamento do sistema (pedido do dono, F-411).
const SEGMENTOS = [
  { nome: 'mercado', busca: 'supermarket aisle shoppers' },
  { nome: 'farmácia', busca: 'pharmacy store interior' },
  { nome: 'padaria', busca: 'bakery shop bread counter' },
];
const ASSUNTOS = [
  'como criar em 1 minuto um vídeo de ofertas para a TV da loja, passo a passo',
  'a foto do produto entra sozinha: é só colar a lista de produtos e preços',
  'locutor e música no vídeo de ofertas, sem contratar ninguém',
  'trocar as ofertas da TV da loja do celular, na hora',
  'a TV da loja vendendo sozinha: o cliente vê a oferta enquanto compra',
  'vídeo pronto com foto e preço de cada produto, feito pelo sistema',
];
function assuntoDoDia(d = new Date()) {
  const n = Math.floor(d.getTime() / 864e5);
  const seg = SEGMENTOS[n % SEGMENTOS.length];
  return { seg, texto: `${ASSUNTOS[n % ASSUNTOS.length]} (para ${seg.nome})` };
}

function rodar(bin, a) {
  return new Promise((ok, falha) => {
    const p = spawn(bin, a, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
    p.on('error', falha);
    p.on('close', (c) => (c === 0 ? ok() : falha(new Error(`ffmpeg ${c}: ${err.slice(-500)}`))));
  });
}

const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function comDestaque(texto, destaque) {
  const t = esc(texto);
  const d = esc(destaque).trim();
  if (!d || !t.toLowerCase().includes(d.toLowerCase())) return t;
  const i = t.toLowerCase().indexOf(d.toLowerCase());
  return `${t.slice(0, i)}<span class='destaque'>${t.slice(i, i + d.length)}</span>${t.slice(i + d.length)}`;
}

// ---------- 1. receitas e referências ----------
async function jaRodouHoje() {
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // dia de Brasília
  const r = await rest(`redes_postagens?select=id&origem=eq.fabrica&criado_em=gte.${hoje}T03:00:00Z&limit=1`);
  return r.length > 0;
}

async function escolherReceitas() {
  const posts = await rest('redes_concorrentes_posts?select=id,link,legenda,engajamento,analise,redes_concorrentes(usuario)&analise=not.is.null&order=engajamento.desc&limit=30');
  const usados = await rest(`redes_postagens?select=receita&origem=eq.fabrica&criado_em=gte.${new Date(Date.now() - 10 * 864e5).toISOString()}`);
  const jaUsado = new Set(usados.map((u) => u.receita?.post_id).filter(Boolean));
  const livres = posts.filter((p) => !jaUsado.has(p.id) && !p.analise?.erro_ia);
  const lista = livres.length >= 2 ? livres : posts; // se acabou, recomeça pelos melhores
  if (!lista.length) throw new Error('Nenhum vídeo de concorrente analisado ainda. Rode: node scripts/ops/analisar-concorrentes.mjs --analisar 5');
  const a = lista[0];
  const b = lista.find((p) => p.id !== a.id && p.redes_concorrentes?.usuario !== a.redes_concorrentes?.usuario)
    || lista.find((p) => p.id !== a.id) || a;
  return [a, b];
}

async function descreverImagem(urlImg) {
  if (!process.env.GEMINI_API_KEY) return null;
  try {
    const r = await fetch(urlImg);
    if (!r.ok) return null;
    const b64 = Buffer.from(await r.arrayBuffer()).toString('base64');
    const tipo = r.headers.get('content-type') || 'image/jpeg';
    const g = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: tipo, data: b64 } }, { text: 'Descreva em português, em até 60 palavras, o estilo desta arte de rede social: cores, tipo de foto, onde fica o texto, tamanho das letras, clima. Só a descrição.' }] }] }),
    });
    const j = await g.json();
    return j.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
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

// ---------- 2. ritmo (cortes) da receita ----------
function duracoes(analise, { maxCenas, alvo }) {
  const tomadas = (analise?.quadros?.tomadas_s || []).filter((t) => t > 0);
  const media = analise?.quadros?.tomada_media_s || 2.5;
  const base = tomadas.length ? tomadas : Array(maxCenas).fill(media);
  const out = [];
  let soma = 0;
  for (const t of [...base, ...base]) {
    if (out.length >= maxCenas || soma >= alvo) break;
    const d = Math.round(Math.min(3.5, Math.max(1.8, t)) * 10) / 10;
    out.push(d); soma += d;
  }
  while (out.length < 3) out.push(2.5);
  return out;
}

// ---------- 3. texto pela IA ----------
async function roteirizar(recFeed, recStory, nFeed, nStory, refsTexto) {
  const resumo = (p) => JSON.stringify({
    perfil: p.redes_concorrentes?.usuario, gancho: p.analise.gancho, por_que: p.analise.por_que, estrutura: p.analise.estrutura,
    textos: p.analise.textos, chamada_final: p.analise.chamada_final, tema_para_nos: p.analise.tema_para_nos,
    tomadas: (p.analise.tomadas || []).slice(0, 10).map((t) => ({ mostra: t.mostra, texto_na_tela: t.texto_na_tela })),
  });
  const prompt = `${SOBRE}

Você é o diretor de criação da SOBRE MÍDIA. Recrie para a SOBRE MÍDIA a MESMA fórmula dos vídeos de concorrentes abaixo
(mesmo tipo de gancho, mesma estrutura, mesmo jeito de escrever na tela, mesma chamada final), mas com tema e texto NOSSOS.
Nunca cite o concorrente. Português do Brasil, frases curtas e fortes, sem promessas falsas, sem preços.
ASSUNTO DE HOJE (obrigatório): ${assuntoDoDia().texto}. Mostre o sistema funcionando e o vídeo pronto passando na TV da loja.
Só mídia indoor: nada de outdoor, rua ou painel de LED.
${refsTexto ? `\nO DONO PEDIU (tem prioridade sobre a fórmula):\n${refsTexto}\n` : ''}
RECEITA DO VÍDEO DO FEED: ${resumo(recFeed)}
RECEITA DO VÍDEO DO STORY: ${resumo(recStory)}

Responda SÓ este JSON:
{
 "tema": "tema do dia em 5 palavras",
 "video_feed": {
   "legenda": "legenda do Reels, até 500 caracteres, com 1 pergunta ou chamada e 5 a 8 hashtags no fim",
   "cenas": [ ${nFeed - 1} itens: {"texto": "até 7 palavras na tela", "destaque": "1 ou 2 palavras do texto", "busca": "busca em INGLÊS de vídeo vertical de banco de imagens que combine (ex.: '${assuntoDoDia().seg.busca}'; sempre DENTRO de loja, nunca rua)"} ],
   "chamada": "chamada final, até 6 palavras"
 },
 "video_story": {
   "cenas": [ ${nStory - 1} itens no mesmo formato ],
   "chamada": "até 5 palavras"
 },
 "imagem_feed": {"titulo": "até 6 palavras", "destaque": "1 ou 2 palavras do título", "sub": "até 14 palavras", "chamada": "até 4 palavras", "busca": "busca em INGLÊS de foto vertical", "legenda": "até 400 caracteres + 5 a 8 hashtags"},
 "imagem_story": {"titulo": "até 6 palavras", "destaque": "1 ou 2 palavras", "sub": "até 12 palavras", "chamada": "até 4 palavras", "busca": "busca em INGLÊS de foto vertical"}
}
A primeira cena de cada vídeo é o GANCHO: tem de prender nos primeiros 2 segundos, como na receita.`;
  const j = await iaTexto(prompt, { json: true });
  if (!j?.video_feed?.cenas?.length || !j?.imagem_feed?.titulo) throw new Error('A IA não devolveu o roteiro completo.');
  return j;
}

// ---------- 4. imagens e vídeos livres ----------
async function baixar(u, destino) {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`download ${r.status}`);
  fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
  return destino;
}

const usadosMidia = new Set();
async function buscarVideo(busca, pagina = 1) {
  if (process.env.PEXELS_API_KEY) {
    try {
      const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(busca)}&orientation=portrait&size=medium&per_page=15&page=${pagina}`, { headers: { Authorization: process.env.PEXELS_API_KEY } });
      const j = await r.json();
      for (const v of j.videos || []) {
        if (usadosMidia.has(`px${v.id}`) || v.duration < 3) continue;
        const arq = (v.video_files || []).filter((f) => f.file_type === 'video/mp4' && f.link?.startsWith('https') && f.width >= 540 && f.width <= 1440 && f.height > f.width)
          .sort((a, b) => Math.abs(a.width - 1080) - Math.abs(b.width - 1080))[0];
        if (arq) { usadosMidia.add(`px${v.id}`); return arq.link; }
      }
    } catch { /* tenta o Pixabay */ }
  }
  if (process.env.PIXABAY_API_KEY) {
    try {
      const r = await fetch(`https://pixabay.com/api/videos/?key=${process.env.PIXABAY_API_KEY}&q=${encodeURIComponent(busca)}&safesearch=true&video_type=film&per_page=30`);
      const j = await r.json();
      for (const v of j.hits || []) {
        if (usadosMidia.has(`pb${v.id}`)) continue;
        const arq = v.videos?.medium?.url || v.videos?.small?.url;
        if (arq) { usadosMidia.add(`pb${v.id}`); return arq; }
      }
    } catch { /* sem vídeo */ }
  }
  return null;
}

async function buscarFoto(busca) {
  if (!process.env.PEXELS_API_KEY) return null;
  try {
    const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(busca)}&orientation=portrait&per_page=15`, { headers: { Authorization: process.env.PEXELS_API_KEY } });
    const j = await r.json();
    for (const f of j.photos || []) {
      if (usadosMidia.has(`pf${f.id}`)) continue;
      usadosMidia.add(`pf${f.id}`);
      return f.src?.large2x || f.src?.portrait;
    }
  } catch { /* sem foto */ }
  return null;
}

// Recorta o clipe já no tamanho da cena (9:16) e com quadros-chave curtos: o motor busca cada quadro rápido.
async function prepararClipe(busca, dur, nome) {
  const buscas = [busca, busca.split(' ').slice(0, 2).join(' '), 'business people city'];
  for (const b of buscas) {
    const u = await buscarVideo(b);
    if (!u) continue;
    try {
      const bruto = await baixar(u, path.join(PASTA, `${nome}-bruto.mp4`));
      const saida = path.join(PASTA, `${nome}.mp4`);
      await rodar(FFMPEG, ['-y', '-ss', '0.3', '-i', bruto, '-t', String(dur + 1), '-an', '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-g', '6', '-pix_fmt', 'yuv420p', saida]);
      fs.rmSync(bruto, { force: true });
      return saida;
    } catch (e) { log(`clipe "${b}" falhou: ${e.message.slice(0, 120)}`); }
  }
  return null;
}

// ---------- 5. montagem ----------
const CAMERAS = ['zoom-in', 'pan-esq', 'zoom-out', 'pan-dir'];
const ANIMS = ['pop', 'sobe-forte', 'esq', 'zoom', 'dir', 'desce'];

async function montarVideo(nome, cenasIA, chamada, durs, trilha) {
  const cenas = [];
  for (const [i, c] of cenasIA.slice(0, durs.length - 1).entries()) {
    const d = durs[i];
    const clipe = await prepararClipe(c.busca || 'shopping people', d, `${nome}-c${i + 1}`);
    cenas.push({
      duracao_s: d, camera: CAMERAS[i % CAMERAS.length], cor: '#0b1020', ...(clipe ? { fundoVideo: clipe } : {}),
      efeito: i === 0 ? 'brilho' : undefined,
      camadas: [{ tipo: 'texto', classe: i === 0 ? 'mega' : 'titulo', texto: comDestaque(c.texto, c.destaque), x: '50%', y: i === 0 ? '44%' : '40%', anim: ANIMS[i % ANIMS.length], inicio: 0.1, palavras: true, ...(i === 0 ? { enfase: 'pulsa' } : {}) }],
    });
  }
  cenas.push({
    duracao_s: durs[durs.length - 1] < 2.8 ? 3 : durs[durs.length - 1], camera: 'zoom-in', cor: '#0b1020', marca: false, efeito: 'brilho',
    camadas: [
      { tipo: 'imagem', src: LOGO, x: '50%', y: '34%', w: '52%', anim: 'pop', inicio: 0.1, sombra: true },
      { tipo: 'texto', classe: 'titulo', texto: esc(chamada || 'Sua marca nas nossas telas'), x: '50%', y: '58%', anim: 'sobe', inicio: 0.4 },
      { tipo: 'pilula', texto: 'Chame no direct', x: '50%', y: '74%', anim: 'girar', inicio: 0.8, enfase: 'flutua' },
    ],
  });
  const roteiro = { titulo: nome, formato: '9:16', fps: 30, trilha: `public/studio/trilhas/${trilha}.mp3`, cenas };
  const r = await criarVideo(roteiro, { saida: path.join(PASTA, nome), log: () => {} });
  log(`${nome}: ${r.info.duracao}s, ${(r.info.tamanho / 1e6).toFixed(1)} MB`);
  return r.video;
}

async function montarImagem(nome, peca, formato) {
  const u = await buscarFoto(peca.busca || 'shopping mall people') || await buscarFoto('city street people');
  const foto = u ? await baixar(u, path.join(PASTA, `${nome}-foto.jpg`)) : null;
  const story = formato === '9:16';
  const logo = pathToFileURL(path.resolve(LOGO)).href;
  // Um bloco só (coluna flexível): nada se sobrepõe, o texto quebra dentro da largura.
  const caixa = `width:${story ? 86 : 84}%;max-width:${story ? 86 : 84}%;text-align:center;line-height:1.08`;
  const html = `<div style="${caixa};display:flex;flex-direction:column;align-items:center;gap:${story ? '.7em' : '.5em'}">`
    + `<img src="${logo}" style="width:${story ? '3.6em' : '3em'};filter:drop-shadow(0 6px 18px rgba(0,0,0,.5));margin-bottom:.4em">`
    + `<div style="font-size:${story ? '1.5em' : '1.3em'};font-weight:900;letter-spacing:-.02em;text-shadow:0 4px 18px rgba(0,0,0,.55)">${comDestaque(peca.titulo, peca.destaque)}</div>`
    + (peca.sub ? `<div style="font-size:.72em;font-weight:500;opacity:.96;text-shadow:0 3px 12px rgba(0,0,0,.6)">${esc(peca.sub)}</div>` : '')
    + `<div class="pilula" style="white-space:normal;font-size:.7em;margin-top:.5em;max-width:100%">${esc(peca.chamada || 'Fale com a gente')}</div>`
    + `</div>`;
  const roteiro = {
    titulo: nome, formato, fps: 30,
    cenas: [{
      duracao_s: 3, camera: 'parado', marca: false, cor: '#0b1020', ...(foto ? { fundo: foto } : {}),
      camadas: [{ tipo: 'html', html, x: '50%', y: '50%', anim: 'aparece', inicio: 0 }],
    }],
  };
  const r = await criarVideo(roteiro, { saida: path.join(PASTA, nome), gerarVideo: false, log: () => {} });
  const jpg = path.join(PASTA, `${nome}.jpg`); // o Instagram só aceita JPEG
  await rodar(FFMPEG, ['-y', '-i', r.cenasPng[0], '-q:v', '2', jpg]);
  return jpg;
}

// ---------- 6. principal ----------
async function principal() {
  if (!SEM_ENVIAR && !tem('forcar') && await jaRodouHoje()) { log('Já criei as postagens de hoje. Use --forcar para criar de novo.'); return; }
  const [recFeed, recStory] = await escolherReceitas();
  const { refs, texto: refsTexto } = await lerReferencias();
  const dFeed = duracoes(recFeed.analise, { maxCenas: 8, alvo: 22 });
  const dStory = duracoes(recStory.analise, { maxCenas: 5, alvo: 12 });
  log(`receitas: @${recFeed.redes_concorrentes?.usuario} (${dFeed.length} cenas) e @${recStory.redes_concorrentes?.usuario} (${dStory.length} cenas); ${refs.length} referência(s) do dono`);

  const ia = await roteirizar(recFeed, recStory, dFeed.length, dStory.length, refsTexto);
  log(`tema do dia: ${ia.tema}`);
  const dia = new Date().getDate();
  const vFeed = await montarVideo('reels-feed', ia.video_feed.cenas, ia.video_feed.chamada, dFeed, TRILHAS[dia % TRILHAS.length]);
  const vStory = await montarVideo('video-story', ia.video_story?.cenas?.length ? ia.video_story.cenas : ia.video_feed.cenas, ia.video_story?.chamada, dStory, TRILHAS[(dia + 3) % TRILHAS.length]);
  const iFeed = await montarImagem('imagem-feed', ia.imagem_feed, '4:5');
  const iStory = await montarImagem('imagem-story', ia.imagem_story || ia.imagem_feed, '9:16');

  if (SEM_ENVIAR) { log(`Teste: arquivos em ${PASTA}`); return { PASTA, ia }; }

  const carimbo = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const receita = (p) => ({ post_id: p.id, concorrente: p.redes_concorrentes?.usuario, link: p.link, gancho: p.analise.gancho, por_que: p.analise.por_que, tema: ia.tema, referencias: refs.map((r) => r.id) });
  const linhas = [
    { formato: 'feed', legenda: ia.video_feed.legenda, video_url: await enviarArquivo(`fabrica/${carimbo}-reels.mp4`, vFeed, 'video/mp4'), receita: receita(recFeed) },
    { formato: 'feed', legenda: ia.imagem_feed.legenda || ia.video_feed.legenda, imagem_url: await enviarArquivo(`fabrica/${carimbo}-feed.jpg`, iFeed, 'image/jpeg'), receita: receita(recFeed) },
    { formato: 'story', legenda: `Story: ${ia.tema}`, video_url: await enviarArquivo(`fabrica/${carimbo}-story.mp4`, vStory, 'video/mp4'), receita: receita(recStory) },
    { formato: 'story', legenda: `Story: ${ia.tema}`, imagem_url: await enviarArquivo(`fabrica/${carimbo}-story.jpg`, iStory, 'image/jpeg'), receita: receita(recFeed) },
  ].map((l) => ({ plataformas: ['facebook', 'instagram'], origem: 'fabrica', criado_por: 'claude', ...l }));
  await rest('redes_postagens', { method: 'POST', body: linhas, prefer: 'return=minimal' });
  if (refs.length) await rest(`redes_referencias?id=in.(${refs.map((r) => r.id).join(',')})`, { method: 'PATCH', body: { usado_em: new Date().toISOString() } });
  log('4 postagens criadas (2 feed + 2 stories), aguardando o dono aprovar em /workspace/postagens.');
  if (!arg('saida')) fs.rmSync(PASTA, { recursive: true, force: true });
}

principal().catch((e) => { console.error('[fábrica] ERRO:', e.message); process.exit(1); });
