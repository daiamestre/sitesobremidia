// SOBRE MÍDIA STUDIO — F-319 (pedido do dono, 16/11/2026): EFEITOS REAIS, iguais aos do concorrente e melhores.
// O fogo, as explosões, a fumaça, as brasas, o raio, o vidro estilhaçando e o confete são FILMAGENS de verdade em fundo preto
// (Pixabay, licença de uso comercial gratuito — fichas em docs/licencas/EFEITOS_PIXABAY.md), aplicadas por cima da arte no
// modo "tela" (screen): o preto some e só a luz do fogo fica. Cada efeito é um ELEMENTO da arte (camada "efeito"): o
// cliente toca nele e move, aumenta, gira, troca, muda a hora em que aparece, repete ou apaga.
//
// O mesmo desenho serve à tela do editor, à prévia e ao MP4: na prévia o vídeo do efeito toca acompanhando o relógio; ao
// exportar, cada quadro espera o efeito chegar no instante EXATO (posicionarEfeitos) — o MP4 sai igual ao que se viu.
import type { Camada, CamadaEfeito, Documento } from './documento';
import { DecodificadorDeEfeito } from './video/decodificarEfeito';
import { aparelhoFraco } from './regente';

export type GrupoDoEfeito = 'explosao' | 'fogo' | 'fumaca' | 'faiscas' | 'raio' | 'vidro' | 'festa' | 'metal';
export interface EfeitoReal {
  id: string; nome: string; grupo: GrupoDoEfeito;
  /** duração do arquivo (s) */
  dur: number;
  /** filmagem em laço (fogo, brasas, raio): pode repetir sem emenda */
  laco: boolean;
  /** largura ÷ altura do arquivo */
  proporcao: number;
  autor: string; pagina: string;
}
const e = (id: string, nome: string, grupo: GrupoDoEfeito, dur: number, laco: boolean, autor: string, pixabay: number): EfeitoReal =>
  ({ id, nome, grupo, dur, laco, proporcao: 16 / 9, autor, pagina: `https://pixabay.com/videos/id-${pixabay}/` });

/** A galeria de efeitos reais (os arquivos ficam em /studio/efeitos/<id>.mp4 e o pôster em <id>.webp). */
export const EFEITOS_REAIS: EfeitoReal[] = [
  e('explosao-fogo', 'Explosão de fogo', 'explosao', 4.5, false, 'Nico_NCO', 16640),
  e('explosao-cogumelo', 'Explosão gigante', 'explosao', 4, false, 'Nico_NCO', 16642),
  e('explosao-pequena', 'Explosão rápida', 'explosao', 3, false, 'Nico_NCO', 16646),
  e('bola-de-fogo', 'Bola de fogo (tela cheia)', 'explosao', 3.2, false, 'Jacques_Barrette', 9049),
  e('onda-de-energia', 'Onda de energia', 'explosao', 3.5, false, 'olenchic', 212968),
  e('fogo-subindo', 'Fogo subindo', 'fogo', 5, true, 'u_q72e381w5k', 127967),
  e('parede-de-fogo', 'Parede de fogo', 'fogo', 6, true, 'Joe_hackney', 106366),
  e('linha-de-fogo', 'Linha de fogo', 'fogo', 5, true, 'Joe_hackney', 385499),
  e('brasas', 'Brasas subindo', 'faiscas', 6, true, 'osmo_create', 102550),
  e('fumaca-subindo', 'Fumaça / poeira', 'fumaca', 4.2, false, 'Sety_SB_Films', 36098),
  e('raio', 'Raio', 'raio', 4, true, 'uxcsani', 368086),
  e('vidro-rachando', 'Vidro rachando', 'vidro', 3, false, 'iwsky', 273108),
  e('vidro-estilhacos', 'Vidro estilhaçando', 'vidro', 2.2, false, 'MrWashingt0n', 385648),
  e('estilhacos', 'Cacos voando (batida)', 'vidro', 1.8, false, 'MrWashingt0n', 385648),
  e('confete', 'Chuva de confete', 'festa', 3.5, false, 'hirken8', 121983),
  // F-445 (pedido do dono, 21/12/2026): os efeitos que faltavam para ficar igual aos concorrentes
  e('clarao-impacto', 'Clarão de impacto', 'explosao', 1.4, false, 'snetta', 136826),
  e('faiscas-batida', 'Faíscas da batida', 'faiscas', 2, false, 'iwsky', 273113),
  e('explosao-fumaca', 'Explosão com fumaça', 'explosao', 8.4, false, '3DContentStore', 230873),
  e('vidro-moldura', 'Moldura de vidro estilhaçando', 'vidro', 6.4, false, 'MrWashingt0n', 385632),
  e('porta-de-aco', 'Porta de aço subindo', 'metal', 7, false, 'olenchic', 166613),
  e('corrente', 'Correntes balançando', 'metal', 4, true, '3DContentStore', 232045),
  // criado no próprio sistema (scripts/studio/efeitos/explosao-em-anel.py): bola clara → anel de fogo → fumaça em círculo,
  // grupo fumaça para não levar o esmaecer redondo das explosões (que cortaria o anel)
  // F-452: bola de fogo de rolos 3D (tipo couve-flor) que abre em círculo e vira anel de fumaça cinza enchendo o vídeo
  // (scripts/studio/efeitos/bola-de-fogo-anel.py, feito por código, sem material de terceiros). Quadrado 1:1, 1,8 s.
  { id: 'bola-de-fogo-anel', nome: 'Bola de fogo que vira anel de fumaça', grupo: 'fumaca', dur: 1.8, laco: false, proporcao: 1, autor: 'SOBRE MÍDIA', pagina: '' },
  { id: 'explosao-em-anel', nome: 'Explosão em anel (fumaça em círculo)', grupo: 'fumaca', dur: 0.8, laco: false, proporcao: 16 / 9, autor: 'SOBRE MÍDIA', pagina: '' },
  // F-455 (dono): versão GRANDE para a logo do estabelecimento (scripts/studio/efeitos/explosao-em-anel-grande.py): bola de fogo
  // creme gigante → anel de fogo laranja cobrindo a tela → fumaça cinza densa com brasas vermelhas, abre no centro e some (1,8 s).
  { id: 'explosao-em-anel-grande', nome: 'Explosão grande (fogo e fumaça na tela toda)', grupo: 'fumaca', dur: 1.8, laco: false, proporcao: 16 / 9, autor: 'SOBRE MÍDIA', pagina: '' },
  // F-458 (dono): parede de concreto 3D ultra realista renderizada no Blender (scripts/studio/efeitos/parede-explodindo.py):
  // 70 pedaços grossos explodem do centro para a câmera; vídeo com cor em cima e transparência embaixo (mistura 'alfa').
  { id: 'parede-explodindo', nome: 'Parede de concreto explodindo (3D)', grupo: 'fumaca', dur: 1.5, laco: false, proporcao: 16 / 9, autor: 'SOBRE MÍDIA', pagina: '' },
  // F-461 (dono): pedaços grandes da parede 3D que vêm PARA A FRENTE da logo depois da batida (scripts/studio/efeitos/concreto-voando.py).
  { id: 'concreto-voando', nome: 'Concreto voando para a frente (3D)', grupo: 'fumaca', dur: 1.2, laco: false, proporcao: 16 / 9, autor: 'SOBRE MÍDIA', pagina: '' },
  // F-483: moeda de ouro 3D girando (scripts/studio/objetos/objetos3d.py): cor em cima, transparência embaixo (mistura 'alfa')
  { id: 'moeda-girando', nome: 'Moeda de ouro girando (3D)', grupo: 'festa', dur: 0.8, laco: true, proporcao: 1, autor: 'SOBRE MÍDIA', pagina: '' },
  // F-463 (dono): estrelas e papéis dourados que explodem do centro (scripts/studio/efeitos/natal-vermelho.py estouro).
  { id: 'estrelas-douradas', nome: 'Estrelas douradas explodindo (3D)', grupo: 'festa', dur: 1.3, laco: false, proporcao: 1, autor: 'SOBRE MÍDIA', pagina: '' },
  // F-462 (dono): anel de fogo 3D laranja com fumaça (Mantaflow no Blender: scripts/studio/efeitos/fogo-3d-anel.py), a logo fica no furo.
  { id: 'fogo-3d-anel', nome: 'Anel de fogo 3D (fumaça em círculo)', grupo: 'fumaca', dur: 1.2, laco: false, proporcao: 16 / 9, autor: 'SOBRE MÍDIA', pagina: '' },
];
export const efeitoPorId = (id: string | null | undefined) => EFEITOS_REAIS.find((x) => x.id === id) ?? null;
/** sobe quando os arquivos mudam (o aparelho não fica com a filmagem antiga guardada) */
const VERSAO = 10;
export const arquivoDoEfeito = (id: string) => `/studio/efeitos/${id}.mp4?v=${VERSAO}`;
/** F-526: a mesma filmagem em tamanho de prévia (menos da metade da largura) — só para a tela; o vídeo final usa a cheia.
 *  Gerada por scripts/studio/efeitos-leves.sh. */
export const arquivoDaPrevia = (id: string) => `/studio/efeitos/previa/${id}.mp4?v=${VERSAO}`;
export const posterDoEfeito = (id: string) => `/studio/efeitos/${id}.webp?v=${VERSAO}`;
export const NOMES_DOS_GRUPOS: Record<GrupoDoEfeito, string> = {
  explosao: 'Explosões', fogo: 'Fogo', fumaca: 'Fumaça', faiscas: 'Brasas e faíscas', raio: 'Raio', vidro: 'Vidro quebrando', festa: 'Festa', metal: 'Metal (porta e corrente)',
};

/**
 * O instante dentro da filmagem para o tempo `t` da arte (null = o efeito não aparece agora) e a transparência
 * (entra e sai suave nos efeitos que repetem).
 */
export function instanteNoEfeito(c: Pick<CamadaEfeito, 'efeito' | 'inicio' | 'velocidade' | 'repetir' | 'duracao' | 'desde'>, t: number, totalDaArte = Infinity): { local: number; alfa: number } | null {
  const ef = efeitoPorId(c.efeito);
  if (!ef) return null;
  const v = Math.max(0.1, c.velocidade ?? 1);
  const s = t - (c.inicio ?? 0);
  if (s < 0) return null;
  if (c.repetir) {
    const fim = c.duracao && c.duracao > 0 ? c.duracao : Math.max(0, totalDaArte - (c.inicio ?? 0));
    if (s >= fim) return null;
    const alfa = Math.min(1, s / 0.3, (fim - s) / 0.3);
    return { local: (s * v) % ef.dur, alfa: Math.max(0, alfa) };
  }
  // F-446: 'duracao' também corta o efeito que não repete (antes era ignorada); o fim some em 0,15 s, sem corte seco
  const d0 = Math.max(0, Math.min(ef.dur - 0.1, c.desde ?? 0));
  const fim = Math.min((ef.dur - 0.02 - d0) / v, c.duracao && c.duracao > 0 ? c.duracao : Infinity);
  if (s >= fim) return null;
  return { local: d0 + s * v, alfa: Math.max(0, Math.min(1, (fim - s) / 0.15)) };
}

// ───────────────────────────── os vídeos dos efeitos (no máximo 8 tocando ao mesmo tempo; os parados são devolvidos)
interface Tocador { v: HTMLVideoElement; usado: number; ultimo: number | null; quando: number; pausa: number; mirado: boolean; pronto: Promise<void> }
const POR_TELA = new WeakMap<object, Map<string, Tocador>>();
const TODOS = new Set<{ dono: object; chave: string; t: Tocador }>();
// F-524: a chama e os véus dela são a mesma filmagem no mesmo instante: um vídeo só serve a todos
const chaveDe = (c: CamadaEfeito) => `${c.id.replace(/-veu\d*$/, '')}|${c.efeito}|${c.inicio ?? 0}|${c.velocidade ?? 1}|${c.desde ?? 0}`;
const LIMITE = 12;
const dono = (ctx: CanvasRenderingContext2D | null | undefined): object => (ctx?.canvas as object) ?? TODOS;

function soltar(item: { dono: object; chave: string; t: Tocador }) {
  const { v } = item.t;
  v.pause(); v.removeAttribute('src'); try { v.load(); } catch { /* sem efeito */ }
  POR_TELA.get(item.dono)?.delete(item.chave);
  TODOS.delete(item);
}

function tocador(donoDaTela: object, c: CamadaEfeito): Tocador | null {
  if (typeof document === 'undefined') return null;
  let mapa = POR_TELA.get(donoDaTela);
  if (!mapa) { mapa = new Map(); POR_TELA.set(donoDaTela, mapa); }
  const chave = (EXATO ? 'cheio|' : '') + chaveDe(c);
  const achado = mapa.get(chave);
  if (achado) { achado.usado = performance.now(); return achado; }
  // devolve os que ninguém desenha há 1,5 s; se ainda passar do limite, o mais antigo
  const agora = performance.now();
  for (const it of [...TODOS]) if (agora - it.t.usado > 4000) { soltar(it); }
  if (TODOS.size >= LIMITE) { const velho = [...TODOS].sort((a, b) => a.t.usado - b.t.usado)[0]; if (velho) soltar(velho); }
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = !!c.repetir;
  v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  const pronto = new Promise<void>((ok) => {
    const fim = () => { clearTimeout(limite); ok(); };
    const limite = setTimeout(ok, 6000);
    v.addEventListener('loadeddata', fim, { once: true });
    v.addEventListener('error', fim, { once: true });
  });
  v.addEventListener('loadeddata', () => avisar(), { once: true });
  v.src = EXATO ? arquivoDoEfeito(c.efeito) : arquivoDaPrevia(c.efeito);
  const t: Tocador = { v, usado: agora, ultimo: null, quando: 0, pausa: 0, mirado: false, pronto };
  mapa.set(chave, t);
  TODOS.add({ dono: donoDaTela, chave, t });
  return t;
}

// ───────────────────────────── os pôsteres (o efeito na arte parada e enquanto o vídeo ainda carrega)
const POSTERES = new Map<string, HTMLImageElement>();
function poster(id: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let i = POSTERES.get(id);
  if (!i) { i = new Image(); i.src = posterDoEfeito(id); POSTERES.set(id, i); }
  return i.complete && i.naturalWidth ? i : null;
}

/** quem redesenha quando um efeito parado termina de chegar ao ponto (a prévia pausada mostra o quadro certo) */
const OUVINTES = new Set<() => void>();
export function aoEfeitoPronto(f: () => void): () => void { OUVINTES.add(f); return () => { OUVINTES.delete(f); }; }
let avisando = 0;
const avisar = () => { if (avisando) return; avisando = requestAnimationFrame(() => { avisando = 0; OUVINTES.forEach((f) => f()); }); };

/** Ao exportar, o MP4 espera cada efeito chegar ao quadro exato; na prévia ele só acompanha o relógio. */
let EXATO = false;
// na exportação, cada camada de efeito tem o seu decodificador (WebCodecs) e o quadro atual dele
const DECS = new Map<string, Promise<DecodificadorDeEfeito | null>>();
const QUADROS = new Map<string, VideoFrame>();
let idDono = 0;
const IDS = new WeakMap<object, number>();
const chaveExata = (ctx: CanvasRenderingContext2D, c: CamadaEfeito) => { const d = dono(ctx); let n = IDS.get(d); if (n == null) { n = ++idDono; IDS.set(d, n); } return `${n}|${c.id}|${c.efeito}`; };
export function modoExatoDosEfeitos(ligado: boolean) {
  EXATO = ligado;
  if (!ligado) { for (const p of DECS.values()) void p.then((d) => d?.fechar()); DECS.clear(); QUADROS.clear(); }
}

/**
 * A imagem do efeito para desenhar agora (o quadro do vídeo; o pôster na arte parada ou enquanto carrega), já com a
 * transparência das bordas do tempo. null = nada a desenhar.
 */
export function quadroDoEfeito(ctx: CanvasRenderingContext2D, c: CamadaEfeito, tempo: number | undefined, totalDaArte: number): { fonte: CanvasImageSource; w: number; h: number; alfa: number } | null {
  if (tempo === undefined) {
    const p = poster(c.efeito);
    return p ? { fonte: p, w: p.naturalWidth, h: p.naturalHeight, alfa: 1 } : null;
  }
  const no = instanteNoEfeito(c, tempo, totalDaArte);
  if (EXATO && no) {
    const q = QUADROS.get(chaveExata(ctx, c));
    if (q) return { fonte: q, w: q.displayWidth, h: q.displayHeight, alfa: no.alfa };
  }
  const mapa = POR_TELA.get(dono(ctx));
  const existente = mapa?.get((EXATO ? 'cheio|' : '') + chaveDe(c));
  if (!no) {
    if (existente && !existente.v.paused && performance.now() - existente.quando > 120) existente.v.pause();
    return null;
  }
  const t = tocador(dono(ctx), c);
  if (!t) return null;
  const v = t.v;
  if (!EXATO) {
    // a prévia: o relógio andou um pouco desde o último desenho = está tocando; parado ou pulando = vai direto ao ponto
    const ritmo = Math.max(0.1, c.velocidade ?? 1);
    // o efeito que repete dá a volta tocando, sem parar para voltar ao começo
    const volta = c.repetir ? v.duration || efeitoPorId(c.efeito)?.dur || 0 : 0;
    const andou = t.ultimo == null ? 0 : no.local - t.ultimo + (volta && no.local < t.ultimo - volta / 2 ? volta : 0);
    // já esperava no ponto de entrada: começa tocando, sem saltar
    const entrando = t.mirado && Math.abs(no.local - v.currentTime) < 0.25 * Math.max(1, ritmo);
    const andando = entrando || (andou > 0 && andou < 0.6 * Math.max(1, ritmo));
    // F-524: a mesma camada pintada de novo no mesmo instante não é uma pausa (pausar e voltar ao ponto travava o efeito)
    const agora = performance.now();
    const repetido = !entrando && andou === 0 && t.ultimo != null && !v.paused && agora - t.quando < 90;
    if (!repetido) t.quando = agora;
    t.ultimo = no.local; t.mirado = false;
    if (repetido) { /* segue tocando */ } else if (andando) {
      // F-524: o vídeo toca na velocidade da camada e corrige o atraso acelerando de leve; pular de ponto trava a imagem,
      // então só quando se perdeu de vez
      let falta = no.local - v.currentTime;
      if (volta && Math.abs(falta) > volta / 2) falta -= Math.sign(falta) * volta;
      if (Math.abs(falta) > 0.6 * Math.max(1, ritmo) && !v.seeking) v.currentTime = no.local;
      else { const r = Math.min(4, Math.max(0.25, ritmo * (1 + Math.max(-0.25, Math.min(0.25, falta))))); if (Math.abs(v.playbackRate - r) > 0.03) v.playbackRate = r; }
      if (v.paused) void v.play().catch(() => undefined);
      // ninguém desenhou mais (prévia pausada): o efeito também para
      clearTimeout(t.pausa); t.pausa = window.setTimeout(() => { if (!v.paused) v.pause(); }, 400);
    } else {
      if (!v.paused) v.pause();
      if (Math.abs(v.currentTime - no.local) > 0.04 && !v.seeking) { v.addEventListener('seeked', avisar, { once: true }); v.currentTime = no.local; }
    }
  }
  if (v.readyState >= 2 && v.videoWidth) return { fonte: v, w: v.videoWidth, h: v.videoHeight, alfa: no.alfa };
  const p = poster(c.efeito);
  return p && !EXATO ? { fonte: p, w: p.naturalWidth, h: p.naturalHeight, alfa: no.alfa * 0.6 } : null;
}

// ───────────────────────────── o RECORTE DO PRETO (luma key) feito pela placa de vídeo (WebGL)
// No modo "tela" o fogo sobre um fundo vermelho vira uma névoa clara. O recorte transforma o preto da filmagem em
// transparência (a opacidade de cada ponto = o brilho dele) e mantém a cor: o fogo fica laranja vivo POR CIMA da arte e a
// fumaça fica cinza de verdade — como nos vídeos do concorrente. Sem WebGL, cai no modo "tela".
interface Recorte { tela: HTMLCanvasElement; gl: WebGLRenderingContext; parte: WebGLUniformLocation | null; janela: WebGLUniformLocation | null; bordas: WebGLUniformLocation | null; radial: WebGLUniformLocation | null; empilhado: WebGLUniformLocation | null }
let RECORTE: Recorte | null | undefined;
function criarRecorte(): Recorte | null {
  try {
    const tela = document.createElement('canvas');
    const gl = tela.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true, antialias: false }) as WebGLRenderingContext | null;
    if (!gl) return null;
    const sh = (tipo: number, src: string) => { const s = gl.createShader(tipo)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 uv; uniform vec4 parte; void main(){ uv = (p + 1.0) * 0.5; uv.y = 1.0 - uv.y; uv = mix(parte.xy, parte.zw, uv); gl_Position = vec4(p, 0.0, 1.0); }'));
    // opacidade = o BRILHO do ponto (o miolo claro do fogo fica sólido, as bordas e a fumaça ficam transparentes; o preto quase
    // puro, que é ruído da filmagem, some) e a cor é a do fogo em brilho cheio; tudo pré-multiplicado
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec2 uv; uniform sampler2D v; uniform vec4 janela; uniform vec4 bordas; uniform float radial; uniform float empilhado;' +
      // as BORDAS da caixa esfumadas (o fogo nunca termina numa linha reta): janela = a parte da filmagem que aparece na caixa
      'float borda(float d, float w){ return w <= 0.0 ? 1.0 : smoothstep(0.0, w, d); }' +
      'void main(){ vec3 c = texture2D(v, uv).rgb; float m = max(c.r, max(c.g, c.b)); float l = dot(c, vec3(0.299, 0.587, 0.114));' +
      ' float a = smoothstep(0.04, 0.8, l) * smoothstep(0.03, 0.1, m);' +
      ' vec2 q = (uv - janela.xy) / max(janela.zw - janela.xy, vec2(0.0001));' +
      ' a *= borda(q.x, bordas.x) * borda(1.0 - q.x, bordas.y) * borda(q.y, bordas.z) * borda(1.0 - q.y, bordas.w);' +
      // explosões: o fogo some em ELIPSE até as bordas da caixa (nunca vira um retângulo de fogo)
      ' if (radial > 0.0) a *= 1.0 - smoothstep(0.55, 1.0, length((q - 0.5) * 2.0));' +
      ' vec3 cor = c / max(m, 0.001);' +
      // F-458: modo 'alfa' — a filmagem traz a COR em cima e a OPACIDADE embaixo (pedaços escuros de concreto não somem como o preto)
      ' if (empilhado > 0.0) { cor = texture2D(v, vec2(uv.x, uv.y * 0.5)).rgb; a = texture2D(v, vec2(uv.x, 0.5 + uv.y * 0.5)).r * borda(q.x, bordas.x) * borda(1.0 - q.x, bordas.y) * borda(q.y, bordas.z) * borda(1.0 - q.y, bordas.w); }' +
      ' gl_FragColor = vec4(cor * a, a); }'));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const r: Recorte = { tela, gl, parte: gl.getUniformLocation(prog, 'parte'), janela: gl.getUniformLocation(prog, 'janela'), bordas: gl.getUniformLocation(prog, 'bordas'), radial: gl.getUniformLocation(prog, 'radial'), empilhado: gl.getUniformLocation(prog, 'empilhado') };
    return recorteTransparente(r) ? r : null;
  } catch { return null; }
}

/**
 * F-350: prova que o preto recortado fica TRANSPARENTE de verdade ao ir para a arte (em alguns aparelhos, como o iPhone, a
 * tela da placa de vídeo pode chegar opaca e pintaria o fundo da arte de preto). Se não ficar, o recorte não é usado.
 */
function recorteTransparente(r: Recorte): boolean {
  try {
    const preto = document.createElement('canvas'); preto.width = 4; preto.height = 4;
    const pp = preto.getContext('2d'); if (!pp) return false;
    pp.fillStyle = '#000'; pp.fillRect(0, 0, 4, 4);
    const { tela, gl } = r;
    tela.width = 4; tela.height = 4;
    gl.uniform4f(r.parte, 0, 0, 1, 1); gl.uniform4f(r.janela, 0, 0, 1, 1); gl.uniform4f(r.bordas, 0, 0, 0, 0); gl.uniform1f(r.radial, 0); gl.uniform1f(r.empilhado, 0);
    gl.viewport(0, 0, 4, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, preto);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const prova = document.createElement('canvas'); prova.width = 4; prova.height = 4;
    const pc = prova.getContext('2d', { willReadFrequently: true }); if (!pc) return false;
    pc.fillStyle = '#ff0000'; pc.fillRect(0, 0, 4, 4);
    pc.drawImage(tela, 0, 0, 4, 4);
    const [vr, vg, vb] = pc.getImageData(2, 2, 1, 1).data;
    return vr > 200 && vg < 60 && vb < 60;
  } catch { return false; }
}

/**
 * F-350 (pedido do dono, 20/11/2026): no iPhone/Safari o FUNDO da arte ficava PRETO. As brasas, o fogo etc. são filmagens
 * em fundo preto misturadas no modo "clarear"/"tela" (o preto some); só que o Safari ignora o modo de mistura ao desenhar um
 * <video> direto no canvas, e a filmagem cobria o fundo de preto. Em TODO navegador (sem adivinhar qual é: iPad, Chrome do
 * iPhone, navegador do Instagram…) o quadro do vídeo passa antes por uma tela comum (a "ponte") e só ela é misturada —
 * mistura de tela com tela todos respeitam. Prova: SIMULAR_IPHONE=1 node scripts/ops/testar-fundo-do-video.mjs
 */
let PONTE: HTMLCanvasElement | null = null;
export function precisaDePonte(fonte: CanvasImageSource): boolean {
  return (typeof HTMLVideoElement !== 'undefined' && fonte instanceof HTMLVideoElement) || (typeof VideoFrame !== 'undefined' && fonte instanceof VideoFrame);
}
// F-526: na prévia só passa a PARTE da filmagem que aparece na caixa (a deitada na arte em pé copiava 5x mais do que mostrava)
function pelaPonte(fonte: CanvasImageSource, w: number, h: number, limite: number, parte: Parte): CanvasImageSource {
  if (typeof document === 'undefined') return fonte;
  if (!PONTE) PONTE = document.createElement('canvas');
  const s = Math.min(1, Math.max(256, Math.min(1280, limite)) / w);
  const pw = parte[2] - parte[0], ph = parte[3] - parte[1];
  const cw = Math.max(2, Math.round(w * s * pw)), ch = Math.max(2, Math.round(h * s * ph));
  if (PONTE.width !== cw || PONTE.height !== ch) { PONTE.width = cw; PONTE.height = ch; }
  const c = PONTE.getContext('2d');
  if (!c) return fonte;
  c.globalCompositeOperation = 'copy';
  try { c.drawImage(fonte, w * parte[0], h * parte[1], w * pw, h * ph, 0, 0, cw, ch); } catch { return fonte; }
  return PONTE;
}
type Parte = [number, number, number, number];
const TUDO: Parte = [0, 0, 1, 1];
/** o quadro do efeito com o preto já transparente (null = sem WebGL) */
export function recortarPreto(fonte: CanvasImageSource, w: number, h: number, janela: [number, number, number, number] = [0, 0, 1, 1], bordas: [number, number, number, number] = [0, 0, 0, 0], radial = false, limite = 1280, empilhado = false, parte: Parte = TUDO): HTMLCanvasElement | null {
  if (RECORTE === undefined) RECORTE = typeof document === 'undefined' ? null : criarRecorte();
  if (!RECORTE) return null;
  const { tela, gl } = RECORTE;
  // F-524: na prévia, a placa só pinta a PARTE da filmagem que aparece na caixa (a deitada numa arte em pé sobrava 4x)
  gl.uniform4f(RECORTE.parte, ...parte);
  gl.uniform4f(RECORTE.janela, ...janela); gl.uniform4f(RECORTE.bordas, ...bordas); gl.uniform1f(RECORTE.radial, radial ? 1 : 0); gl.uniform1f(RECORTE.empilhado, empilhado ? 1 : 0);
  const s = Math.min(1, Math.max(256, Math.min(1280, limite)) / w);
  const cw = Math.max(2, Math.round(w * s * (parte[2] - parte[0]))), ch = Math.max(2, Math.round(h * s * (parte[3] - parte[1])));
  if (tela.width !== cw || tela.height !== ch) { tela.width = cw; tela.height = ch; }
  try {
    gl.viewport(0, 0, cw, ch);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte as TexImageSource);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return tela;
  } catch { return null; }
}

/** Pinta o efeito (a origem já está no centro da camada): cobre a caixa, no modo de mistura escolhido. */
export function desenharEfeito(ctx: CanvasRenderingContext2D, c: CamadaEfeito, tempo: number | undefined, totalDaArte: number) {
  const q = quadroDoEfeito(ctx, c, tempo, totalDaArte);
  if (!q || q.alfa <= 0) return;
  // F-458: no modo 'alfa' a filmagem tem o dobro da altura (cor em cima, opacidade embaixo)
  // F-463: o PÔSTER (imagem parada enquanto a filmagem carrega) não é empilhado: lido como empilhado, ele cobria a arte inteira
  const parada = typeof HTMLImageElement !== 'undefined' && q.fonte instanceof HTMLImageElement;
  const emp = c.mistura === 'alfa' && !parada, qh = emp ? q.h / 2 : q.h;
  const r = Math.max(c.w / q.w, c.h / qh);
  // F-445: 'esticado' estica a filmagem deitada para o alto (a largura fica só N× a caixa): labareda alta e NÍTIDA em vez de ampliada 8×
  const [dw, dh] = c.esticado ? [c.w * Math.max(1, c.esticado), c.h] : [q.w * r, qh * r];
  // a âncora: o fogo nasce embaixo (a base da filmagem fica na base da caixa); o resto, pelo meio
  const y0 = c.ancora === 'baixo' ? c.h / 2 - dh : c.ancora === 'cima' ? -c.h / 2 : -dh / 2;
  const modo = c.mistura === 'alfa' && !emp ? 'chave' : c.mistura ?? 'chave';
  // a parte da filmagem que cai dentro da caixa (em 0..1) e quanto esfumar cada borda (a da base fica firme no fogo do chão)
  const u0 = (dw - c.w) / 2 / dw, v0 = (-c.h / 2 - y0) / dh;
  const janela: [number, number, number, number] = [u0, v0, 1 - u0, v0 + c.h / dh];
  const f = 0.14;
  // F-320: a base também esfuma (com a base firme, o fogo atrás da logo terminava numa LINHA reta embaixo do nome). O fogo do
  // chão passa da beirada da tela, então o esfumado dele fica fora da tela.
  const bordas: [number, number, number, number] = [f, f, c.ancora === 'cima' ? f * 0.5 : f, c.densa && c.densa > 1 ? 0 : f];
  const tamanhoNaTela = dw * Math.abs(ctx.getTransform().a) * (!EXATO && aparelhoFraco() ? 0.6 : 1);
  const parte: Parte = EXATO ? TUDO : [Math.max(0, janela[0]), Math.max(0, janela[1]), Math.min(1, janela[2]), Math.min(1, janela[3])];
  const recortado = modo === 'chave' || modo === 'clara' || emp ? recortarPreto(q.fonte, q.w, qh, janela, bordas, !emp && efeitoPorId(c.efeito)?.grupo === 'explosao', tamanhoNaTela, emp, parte) : null;
  if (emp && !recortado) return; // sem WebGL o efeito empilhado não aparece (nunca a máscara à mostra)
  // (o recorte é feito no tamanho em que o efeito APARECE na tela — o efeito pequeno do preço custa pouco no tablet)
  // F-350: o vídeo passa pela ponte antes da mistura — no iPhone, sem ela, o preto da filmagem cobria o fundo da arte
  const fonte = recortado ?? (precisaDePonte(q.fonte) ? pelaPonte(q.fonte, q.w, q.h, tamanhoNaTela, parte) : q.fonte);
  ctx.save();
  ctx.beginPath(); ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.clip();
  ctx.globalCompositeOperation = modo === 'clara' ? 'screen' : recortado ? 'source-over' : ((modo === 'chave' ? 'screen' : modo) as GlobalCompositeOperation);
  ctx.globalAlpha *= q.alfa;
  if (c.espelhar) ctx.scale(-1, 1);
  // F-445: o fogo denso (troca do modelo de fogo) é pintado 2-3 vezes: a labareda fica opaca e cobre o texto, como na referência
  for (let i = 0, n = recortado ? Math.max(1, Math.min(4, Math.round(c.densa ?? 1))) : 1; i < n; i++) {
    if (fonte !== q.fonte) ctx.drawImage(fonte, -dw / 2 + dw * parte[0], y0 + dh * parte[1], dw * (parte[2] - parte[0]), dh * (parte[3] - parte[1]));
    else ctx.drawImage(fonte, -dw / 2, y0, dw, dh);
  }
  ctx.restore();
}

const efeitosDo = (d: Documento) => d.camadas.filter((c): c is CamadaEfeito => c.tipo === 'efeito' && c.visivel);

/** F-524: abre a filmagem dos efeitos que vão aparecer logo mais, para entrarem já em movimento (prévia). */
export function aquecerEfeitos(ctx: CanvasRenderingContext2D | null, camadas: Camada[], tempo: number) {
  if (EXATO || !ctx) return;
  for (const c of camadas) {
    if (c.tipo !== 'efeito' || !c.visivel) continue;
    const no = instanteNoEfeito(c, tempo);
    const t = no && tocador(dono(ctx), c);
    // já espera no ponto em que vai começar (uma vez só; quem está tocando não é mexido)
    if (!no || !t || t.mirado || !t.v.paused || t.v.readyState < 1 || performance.now() - t.quando < 500) continue;
    t.mirado = true;
    if (Math.abs(t.v.currentTime - no.local) > 0.04) t.v.currentTime = no.local;
  }
}

/** Carrega os pôsteres (a arte parada já sai com o efeito). */
export async function prepararEfeitos(d: Documento): Promise<void> {
  const ids = [...new Set(efeitosDo(d).map((c) => c.efeito))];
  await Promise.all(ids.map((id) => new Promise<void>((ok) => {
    if (typeof Image === 'undefined') return ok();
    const p = poster(id);
    if (p) return ok();
    const i = POSTERES.get(id)!;
    const fim = () => ok();
    i.addEventListener('load', fim, { once: true }); i.addEventListener('error', fim, { once: true });
    setTimeout(fim, 4000);
  })));
}

/** EXPORTAR: leva cada efeito que aparece no instante `tempo` ao quadro exato (e espera), para o desenho ser fiel. */
export async function posicionarEfeitos(ctx: CanvasRenderingContext2D | null, d: Documento, tempo: number, totalDaArte: number): Promise<void> {
  if (!ctx) return;
  await Promise.all(efeitosDo(d).map(async (c) => {
    const no = instanteNoEfeito(c, tempo, totalDaArte);
    if (!no) return;
    // o decodificador em sequência (rápido e exato); sem ele, o vídeo do efeito vai ao ponto
    if (EXATO) {
      const k = chaveExata(ctx, c);
      let p = DECS.get(k);
      if (!p) { p = DecodificadorDeEfeito.abrir(arquivoDoEfeito(c.efeito)); DECS.set(k, p); }
      const dec = await p;
      const q = dec ? await dec.quadroEm(no.local) : null;
      if (q) { QUADROS.set(k, q); return; }
      QUADROS.delete(k);
    }
    const t = tocador(dono(ctx), c);
    if (!t) return;
    await t.pronto;
    const v = t.v;
    if (!v.paused) v.pause();
    t.ultimo = no.local;
    if (Math.abs(v.currentTime - no.local) < 0.004 && v.readyState >= 2) return;
    await new Promise<void>((ok) => {
      const fim = () => { v.removeEventListener('seeked', fim); clearTimeout(limite); ok(); };
      const limite = setTimeout(fim, 3000);
      v.addEventListener('seeked', fim);
      v.currentTime = Math.min(no.local, Math.max(0, (v.duration || 99) - 0.01));
    });
  }));
}
