// SOBRE MÍDIA STUDIO — F-446 (pedido do dono): EFEITOS DE TELA PADRÃO, tirados dos vídeos dos concorrentes quadro a quadro
// (detector em scripts do Claude: deslocamento da tela, nitidez, brilho e cortes de cada quadro). Valem para QUALQUER
// modelo de vídeo: o clipe lista { efeito, em, dur?, forca?, direcao? } em `efeitos.tela` e o desenho aplica sobre a tela
// inteira já pronta (fundo, logo, produtos e textos juntos), como o concorrente faz na edição.
//
// Medidas da referência (vídeo de fogo, 30 quadros/s, tela de 1080 px de largura):
//  - chacoalhar-forte: saltos de até 24% da largura e 26% da altura em 3 quadros, com borrão de movimento (3,07–3,33 s)
//  - embacar-e-focar: a tela some no borrão (nitidez 1–5%) e volta a ficar nítida em ~0,6 s (0,33–1,1 s e 3,07–3,7 s)
//  - puxar: deslize de 12–30% da tela num quadro, com rastro, e volta (0,37 s, 0,47 s, 3,97 s)
//  - clarao: tela branca na batida que apaga em 3–4 quadros (0,10 s, 2,83 s, 3,83 s)
// Levantamento de 21 vídeos de concorrentes (fogo, vidro, onda, cinema, encarte, festa): a troca de cena padrão de todos é
// CORTE + CLARÃO (2 quadros) + EMBAÇADO (0,3–0,7 s) + PUXÃO de 50–110 px (3–5 quadros) + TREMOR de 8–11 px (3 quadros)
// → virou o efeito `troca-de-impacto`. Tremor contínuo baixo atrás do texto (v33: 0,3–2,9 s) → `tremor-continuo`.

export type IdEfeitoDeTela =
  | 'chacoalhar' | 'batida-de-preco' | 'chacoalhar-forte' | 'puxar' | 'tela-zonza' | 'embacar-e-focar' | 'soco-de-zoom' | 'clarao'
  | 'troca-de-impacto' | 'tremor-continuo' | 'esticar' | 'calor' | 'concreto-quebrando' | 'imersao' | 'giro-sair' | 'giro-entrar'
  | 'pontos-de-luz' | 'estrelas-piscando' | 'luz-de-sirene';

export interface EfeitoDeTela {
  efeito: IdEfeitoDeTela;
  /** segundo (do clipe) em que começa */ em: number;
  /** duração em segundos (padrão do catálogo) */ dur?: number;
  /** 1 = como na referência; 0,5 = metade; 2 = o dobro */ forca?: number;
  /** só para `puxar` e `esticar`: para onde a tela é puxada */ direcao?: 'cima' | 'baixo' | 'esquerda' | 'direita';
  /** só para `concreto-quebrando`: altura do impacto (fração da altura da tela; padrão 0,46) — atrás da logo */ y?: number;
}

export const EFEITOS_DE_TELA: { id: IdEfeitoDeTela; nome: string; dur: number; descricao: string }[] = [
  { id: 'chacoalhar', nome: 'Chacoalhar a tela', dur: 0.3, descricao: 'A tela toda treme em saltos curtos que vão diminuindo (batida, logo chegando).' },
  { id: 'batida-de-preco', nome: 'Batida do preço', dur: 0.2, descricao: 'Golpe curto da câmera no quadro em que o preço bate (medido na referência: 0,73% → −0,51% → 0,21% da largura).' },
  { id: 'chacoalhar-forte', nome: 'Chacoalhar forte com borrão', dur: 0.32, descricao: 'Saltos grandes de um lado para o outro com rastro de movimento, como câmera sacudida.' },
  { id: 'puxar', nome: 'Puxar o fundo', dur: 0.2, descricao: 'A tela é puxada para um lado com rastro e volta no lugar (transição de chicote).' },
  { id: 'tela-zonza', nome: 'Tela zonza', dur: 0.6, descricao: 'Imagem dobrada (fantasma), balançando e embaçada, como tontura depois do impacto.' },
  { id: 'embacar-e-focar', nome: 'Embaçar e voltar o foco', dur: 0.6, descricao: 'A tela some no borrão e volta a ficar nítida aos poucos.' },
  { id: 'soco-de-zoom', nome: 'Soco de zoom', dur: 0.25, descricao: 'A tela dá um zoom de soco e volta ao tamanho, com borrão de movimento.' },
  { id: 'esticar', nome: 'Esticar o fundo (nítido)', dur: 0.18, descricao: 'O fundo é puxado e esticado para um lado, inclinando de leve, NÍTIDO (sem borrão nem zoom): chama a próxima logo.' },
  { id: 'clarao', nome: 'Clarão branco', dur: 0.14, descricao: 'Flash branco na batida que apaga em poucos quadros.' },
  { id: 'troca-de-impacto', nome: 'Troca de impacto (padrão dos concorrentes)', dur: 0.6, descricao: 'Clarão + puxão da tela + tremor + embaçado que volta ao foco: a troca de produto/cena usada em todos os vídeos de referência.' },
  { id: 'concreto-quebrando', nome: 'Concreto preto quebrando', dur: 0.9, descricao: 'A parede de concreto preto atrás da logo racha a partir do ponto da batida e estoura em placas 3D que voam para a câmera, com poeira cinza, preenchendo a tela toda (sem fogo).' },
  { id: 'imersao', nome: 'Imersão (puxa o fundo para trás)', dur: 0.45, descricao: 'A cena inteira é puxada para o fundo com rastro de zoom (túnel) e volta ao lugar: a troca limpa do concorrente, sem chacoalhar nem esticar.' },
  { id: 'giro-sair', nome: 'Giro que leva a cena', dur: 0.26, descricao: 'A cena inteira encolhe, inclina e gira num redemoinho espelhado, saindo da tela' },
  { id: 'giro-entrar', nome: 'Giro que traz a cena', dur: 0.5, descricao: 'A cena chega gigante e inclinada, com rastro, e endireita no lugar' },
  { id: 'calor', nome: 'Calor do fogo (imagem turva)', dur: 1.2, descricao: 'A tela toda tremula em ondas finas e fica turva, como o ar sobre o asfalto quente, enquanto o fogo passa.' },
  { id: 'pontos-de-luz', nome: 'Pontos de luz dourada', dur: 60, descricao: 'Pontos de luz desfocados flutuando devagar atrás dos produtos.' },
  { id: 'estrelas-piscando', nome: 'Brilhos piscando', dur: 60, descricao: 'Brilhos dourados que acendem e apagam atrás dos produtos.' },
  { id: 'luz-de-sirene', nome: 'Luz de sirene', dur: 60, descricao: 'A luz laranja do giroflex varre o fundo, pulsando.' },
  { id: 'tremor-continuo', nome: 'Tremor contínuo', dur: 2.5, descricao: 'Tela tremendo baixinho o tempo todo (texto ou logo em destaque vibrando).' },
];

/** efeitos compostos viram os efeitos simples, nos tempos medidos na referência */
function expandir(lista: EfeitoDeTela[]): EfeitoDeTela[] {
  const out: EfeitoDeTela[] = [];
  for (const e of lista) {
    if (e.efeito === 'concreto-quebrando') {
      // F-450 (v18): o estouro do concreto vem com clarão curto, chacoalhão e um embaçado rápido
      const f = e.forca ?? 1;
      out.push(e, { efeito: 'clarao', em: e.em, dur: 0.06, forca: 0.3 * f }, { efeito: 'soco-de-zoom', em: e.em, dur: 0.22, forca: 0.45 * f },
        { efeito: 'embacar-e-focar', em: e.em + 0.02, dur: 0.3, forca: 0.3 * f });
      continue;
    }
    if (e.efeito !== 'troca-de-impacto') { out.push(e); continue; }
    const f = e.forca ?? 1, k = (e.dur ?? 0.6) / 0.6;
    out.push({ efeito: 'clarao', em: e.em, dur: 0.1, forca: f });
    out.push({ efeito: 'puxar', em: e.em + 0.03, dur: 0.14, forca: 0.35 * f, direcao: e.direcao ?? 'baixo' });
    out.push({ efeito: 'chacoalhar', em: e.em + 0.17, dur: 0.12, forca: 0.9 * f });
    out.push({ efeito: 'embacar-e-focar', em: e.em, dur: 0.6 * k, forca: 0.6 * f });
  }
  return out;
}

const PADRAO = Object.fromEntries(EFEITOS_DE_TELA.map((e) => [e.id, e.dur])) as Record<IdEfeitoDeTela, number>;

/** saltos sempre iguais (o vídeo sai idêntico a cada gravação) */
function salto(n: number) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }

interface Pose { dx: number; dy: number; zoom: number; rot: number; borrar: number; rastroX: number; rastroY: number; fantasma: number; clarear: number; esticarX: number; esticarY: number; ondular: number; calor: number; aquecer: number; zoomRastro: number; giroRastro: number; espelho: boolean }

/** como a tela fica neste instante somando todos os efeitos ativos (medidas em fração da tela) */
export function poseDaTela(lista: EfeitoDeTela[], t: number): Pose | null {
  const p: Pose = { dx: 0, dy: 0, zoom: 0, rot: 0, borrar: 0, rastroX: 0, rastroY: 0, fantasma: 0, clarear: 0, esticarX: 0, esticarY: 0, ondular: 0, calor: 0, aquecer: 0, zoomRastro: 0, giroRastro: 0, espelho: false };
  let ativo = false;
  for (const e of expandir(lista)) {
    if (LUZES_DO_FUNDO.has(e.efeito)) continue; // só acendem o fundo: a tela não se mexe
    const dur = e.dur ?? PADRAO[e.efeito] ?? 0.3, u = (t - e.em) / dur, f = e.forca ?? 1;
    if (!(u >= 0 && u < 1)) continue;
    ativo = true;
    const cai = (1 - u) * (1 - u);
    const q = Math.floor((t - e.em) * 30); // muda a cada quadro, como na referência
    switch (e.efeito) {
      case 'batida-de-preco': { // F-483: tabela medida quadro a quadro (30 fps)
        p.dx += ([0.0073, -0.0051, 0.0021, 0.001, 0.0004][q] ?? 0) * f; p.dy += ([-0.0016, -0.001, -0.0006, -0.0004][q] ?? 0) * f; break;
      }
      case 'chacoalhar': {
        p.dx += salto(q) * 0.035 * f * cai; p.dy += salto(q + 50) * 0.03 * f * cai; p.rot += salto(q + 90) * 0.012 * f * cai;
        p.rastroX += Math.abs(salto(q)) * 0.012 * f * cai; p.borrar += 0.004 * f * cai; break;
      }
      case 'chacoalhar-forte': {
        const ax = salto(q) * 0.22 * f * cai, ay = salto(q + 50) * 0.24 * f * cai;
        p.dx += ax; p.dy += ay; p.rot += salto(q + 90) * 0.03 * f * cai;
        p.rastroX += Math.abs(ax) * 0.6; p.rastroY += Math.abs(ay) * 0.6; p.borrar += 0.012 * f * cai; break;
      }
      case 'puxar': {
        const ida = Math.sin(Math.PI * u) * 0.26 * f, d = e.direcao ?? 'baixo';
        const sx = d === 'esquerda' ? -1 : d === 'direita' ? 1 : 0, sy = d === 'cima' ? -1 : d === 'baixo' ? 1 : 0;
        p.dx += sx * ida; p.dy += sy * ida; p.rastroX += Math.abs(sx) * ida * 0.8; p.rastroY += Math.abs(sy) * ida * 0.8; break;
      }
      case 'tela-zonza': {
        const k = u < 0.25 ? u / 0.25 : (1 - u) / 0.75;
        p.fantasma += 0.045 * f * k; p.rot += Math.sin(u * Math.PI * 3) * 0.02 * f * k; p.zoom += 0.06 * f * k;
        p.dx += Math.sin(u * Math.PI * 4) * 0.015 * f * k; p.borrar += 0.01 * f * k; break;
      }
      case 'embacar-e-focar': { p.borrar += 0.03 * f * Math.pow(1 - u, 1.6); p.zoom += 0.04 * f * cai; break; }
      case 'soco-de-zoom': { const k = u < 0.2 ? u / 0.2 : Math.pow((1 - u) / 0.8, 2); p.zoom += 0.14 * f * k; p.borrar += 0.005 * f * k; p.fantasma += 0.02 * f * k; break; }
      case 'clarao': { p.clarear = Math.max(p.clarear, Math.min(1, 0.9 * f) * cai); break; }
      case 'esticar': {
        // sobe rápido e SEGURA esticado até o corte (referência v24, 2,74–2,83 s)
        const k = Math.sin((Math.PI / 2) * Math.min(1, u / 0.55)), d = e.direcao ?? 'direita', s = 0.55 * f * k;
        if (d === 'direita') p.esticarX += s; else if (d === 'esquerda') p.esticarX -= s; else if (d === 'baixo') p.esticarY += s; else p.esticarY -= s;
        p.ondular += 0.035 * f * k; p.rot += 0.012 * f * k; break;
      }
      case 'calor': { const k = Math.sin(Math.PI * Math.min(1, Math.max(0, u))); p.calor += f * k; p.borrar += 0.007 * f * k; p.aquecer += f * k * k; break; }
      case 'imersao': {
        // F-451 (v18): puxa a cena para o fundo depressa, com rastro de zoom em túnel, e volta suave
        const k = u < 0.3 ? Math.sin((Math.PI / 2) * (u / 0.3)) : Math.pow((1 - u) / 0.7, 2);
        p.zoom -= 0.2 * f * k; p.zoomRastro += 0.065 * f * k; p.borrar += 0.004 * f * k; break;
      }
      case 'giro-sair': {
        // F-463 (r03, 6,85 s): a composição toda encolhe e inclina, depois rodopia com borrão concêntrico; em volta, a própria cena espelhada
        const a = Math.min(1, u / 0.4), b = Math.max(0, (u - 0.4) / 0.6);
        p.espelho = true; p.zoom += -0.24 * f * a + 0.5 * f * b * b; p.rot += 0.09 * f * a + 1.15 * f * b * b;
        p.giroRastro += 0.34 * f * b; p.zoomRastro += 0.03 * f * b; p.borrar += 0.003 * f * b; break;
      }
      case 'giro-entrar': {
        // F-463 (r03, 7,1 s): vem gigante e torta (-20°), com rastro de zoom, e assenta passando um pouquinho do ponto
        const k = Math.pow(1 - u, 3), volta = Math.sin(Math.PI * Math.max(0, (u - 0.55) / 0.45)) * 0.012;
        p.espelho = true; p.zoom += 1.9 * f * k - volta * f; p.rot += -0.42 * f * Math.pow(1 - u, 2.4) + volta * f;
        p.zoomRastro += 0.085 * f * k; p.giroRastro += 0.12 * f * k; p.borrar += 0.006 * f * k; break;
      }
      case 'tremor-continuo': { p.dx += salto(q) * 0.006 * f; p.dy += salto(q + 50) * 0.006 * f; break; }
    }
  }
  return ativo ? p : null;
}

let reserva: HTMLCanvasElement | null = null;

/** A cena no meio e espelhada em volta (5 × 3), em meia resolução: montada uma vez por quadro, o rastro do giro só copia. */
let mosaico: HTMLCanvasElement | null = null;
function montarMosaico(W: number, H: number) {
  if (!mosaico) mosaico = document.createElement('canvas');
  const w = Math.round(W / 2), h = Math.round(H / 2);
  if (mosaico.width !== w * 5 || mosaico.height !== h * 3) { mosaico.width = w * 5; mosaico.height = h * 3; }
  const g = mosaico.getContext('2d')!;
  for (let gx = -2; gx <= 2; gx++) for (let gy = -1; gy <= 1; gy++) {
    g.setTransform(gx % 2 ? -1 : 1, 0, 0, gy ? -1 : 1, (gx + 2.5) * w, (gy + 1.5) * h);
    g.drawImage(reserva!, -w / 2, -h / 2, w, h);
  }
}

/** aplica os efeitos de tela sobre o que já está desenhado em `ctx` (chamar no FIM do quadro) */
export function aplicarEfeitosDeTela(ctx: CanvasRenderingContext2D, lista: EfeitoDeTela[] | null | undefined, t: number, leve = false) {
  if (!lista?.length) return;
  const p = poseDaTela(lista, t);
  if (!p) return;
  const cv = ctx.canvas, W = cv.width, H = cv.height, m = Math.min(W, H);
  if (!reserva) reserva = document.createElement('canvas');
  if (reserva.width !== W || reserva.height !== H) { reserva.width = W; reserva.height = H; }
  const r = reserva.getContext('2d')!;
  r.setTransform(1, 0, 0, 1, 0, 0); r.clearRect(0, 0, W, H); r.drawImage(cv, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // a tela andando nunca mostra borda: aumenta o bastante para cobrir o deslocamento
  const cobrir = 1 + 2 * Math.max(Math.abs(p.dx) + p.rastroX, Math.abs(p.dy) + p.rastroY) + Math.abs(p.rot) * 1.2 + p.fantasma * 2;
  const zoom = (1 + p.zoom) * (p.espelho ? 1 : cobrir);
  const copia = (ox: number, oy: number, z: number, alfa: number, giro = 0) => {
    ctx.globalAlpha = alfa;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(W / 2 + (p.dx + ox) * W, H / 2 + (p.dy + oy) * H); ctx.rotate(p.rot + giro); ctx.scale(z, z);
    // esticar: preso na borda de trás, a imagem se estica para o lado puxado (cresce, então nunca mostra borda)
    if (p.esticarX) { const ax = -Math.sign(p.esticarX) * W / 2; ctx.translate(ax, 0); ctx.scale(1 + Math.abs(p.esticarX), 1); ctx.translate(-ax, 0); }
    if (p.esticarY) { const ay = -Math.sign(p.esticarY) * H / 2; ctx.translate(0, ay); ctx.scale(1, 1 + Math.abs(p.esticarY)); ctx.translate(0, -ay); }
    // giro: a cena continua espelhada para todos os lados, então encolher e rodar nunca mostra borda preta
    if (p.espelho) ctx.drawImage(mosaico!, -2.5 * W, -1.5 * H, 5 * W, 3 * H);
    else ctx.drawImage(reserva!, -W / 2, -H / 2);
  };
  if (p.espelho) montarMosaico(W, H);
  ctx.filter = p.borrar > 0.0005 ? `blur(${(p.borrar * m).toFixed(1)}px)` : 'none';
  ctx.clearRect(0, 0, W, H);
  // rastro de movimento: média de cópias ao longo do caminho (a primeira inteira, as outras pesando 1/(i+1))
  // imersão: as cópias maiores vêm primeiro (cobrem a tela inteira, nunca aparece borda) e as menores por cima = túnel de zoom
  const n = p.giroRastro > 0.01 ? (leve ? 5 : 9) : p.rastroX + p.rastroY > 0.002 || p.zoomRastro > 0.002 ? (leve ? 4 : 6) : 1;
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) - 0.5 : 0;
    const z = zoom * (1 + (n > 1 ? ((n - 1 - i) / (n - 1)) * (p.giroRastro > 0.01 ? 8 : 5) : 0) * p.zoomRastro);
    copia(s * p.rastroX * Math.sign(p.dx || 1), s * p.rastroY * Math.sign(p.dy || 1), z, 1 / (i + 1), s * p.giroRastro);
  }
  if (p.fantasma > 0.001) { copia(p.fantasma, p.fantasma * 0.4, zoom * (1 + p.fantasma), 0.45); copia(-p.fantasma, -p.fantasma * 0.3, zoom, 0.3); }
  ctx.filter = 'none';
  // ondular (esticar): faixas da tela correm de lado em onda, como as fitas tortas da referência; nítido, sem borrão
  if (p.ondular > 0.002) {
    r.setTransform(1, 0, 0, 1, 0, 0); r.clearRect(0, 0, W, H); r.drawImage(cv, 0, 0);
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const fx = Math.max(2, Math.round(H / (leve ? 96 : 240))), a = p.ondular * W, k2 = 1 + (2 * a) / W;
    for (let y = 0; y < H; y += fx) {
      const o = a * Math.sin((y / H) * Math.PI * 7 + t * 9);
      ctx.drawImage(reserva!, 0, y, W, fx, o - a, y, W * k2, fx);
    }
  }
  // F-445 calor (v24 nas trocas de fogo): faixas finas da tela ondulam em ondas que sobem, cada uma de um jeito, como o ar quente
  if (p.calor > 0.01) {
    r.setTransform(1, 0, 0, 1, 0, 0); r.clearRect(0, 0, W, H); r.drawImage(cv, 0, 0);
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
    // F-526: na prévia as faixas são mais largas (240 faixas por quadro travavam o fogo no celular); o vídeo final usa as finas
    const fx = Math.max(2, Math.round(H / (leve ? 96 : 480))), a = 0.011 * W * Math.min(1.5, p.calor), cresce = 1 + (4 * a) / W;
    for (let y = 0; y < H; y += fx) {
      const v = y / H;
      const o = a * (0.6 * Math.sin(v * 61 - t * 14) + 0.3 * Math.sin(v * 137 + t * 9.3) + 0.25 * Math.sin(v * 23 - t * 5.1));
      const oy = a * 0.35 * Math.sin(v * 89 - t * 11);
      ctx.drawImage(reserva!, 0, Math.min(H - fx, Math.max(0, y + oy)), W, fx, o - 2 * a, y, W * cresce, fx);
    }
  }
  // F-447 (v24): no pico do fogo a tela inteira (até o topo) fica estourada de amarelo-laranja
  if (p.aquecer > 0.01) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(0.6, 0.4 * p.aquecer); ctx.fillStyle = '#ffa526'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  if (p.clarear > 0.01) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = p.clarear; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

/** F-450 (v18 quadro a quadro, pedido do dono): CONCRETO PRETO QUEBRANDO — 0,1 s antes da batida uma parede de concreto escuro
 * cobre a tela e racha com brilho vermelho; na batida estoura em placas que voam PARA A CÂMERA (crescem, giram e se afastam do
 * meio), com poeira cinza, e revelam o que está atrás. Desenhado em código (sem filmagem): vale para qualquer modelo. */
export function desenharConcretoQuebrando(ctx: CanvasRenderingContext2D, lista: EfeitoDeTela[] | null | undefined, t: number) {
  if (!lista?.length) return;
  for (const e of lista) {
    if (e.efeito !== 'concreto-quebrando') continue;
    const dur = e.dur ?? PADRAO[e.efeito], s = t - e.em;
    if (s < -0.1 || s > dur) continue;
    concreto(ctx, s, dur, e.forca ?? 1, Math.round(e.em * 100), e.y ?? 0.46);
  }
}

const LUZES_DO_FUNDO = new Set<IdEfeitoDeTela>(['pontos-de-luz', 'estrelas-piscando', 'luz-de-sirene']);

/** F-481: as luzes que dão vida ao fundo parado (logo depois do fundo, atrás de tudo). Só somam luz: o fundo não muda de cor. */
export function desenharLuzesDoFundo(ctx: CanvasRenderingContext2D, lista: EfeitoDeTela[] | null | undefined, t: number) {
  if (!lista?.some((e) => LUZES_DO_FUNDO.has(e.efeito))) return;
  const W = ctx.canvas.width, H = ctx.canvas.height, m = Math.min(W, H), TAU = Math.PI * 2, r = (n: number) => (salto(n) + 1) / 2;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  for (const e of lista) {
    const s = t - e.em, f = e.forca ?? 1;
    if (!LUZES_DO_FUNDO.has(e.efeito) || s < 0 || s > (e.dur ?? PADRAO[e.efeito])) continue;
    if (e.efeito === 'luz-de-sirene') {
      const pulso = 0.5 + 0.5 * Math.sin(s * TAU * 1.1), varre = W * (0.5 + 0.42 * Math.sin(s * TAU * 0.55));
      const g = ctx.createRadialGradient(varre, H * 0.12, 0, varre, H * 0.12, Math.hypot(W, H) * 0.62), a = f * (0.12 + 0.34 * pulso);
      g.addColorStop(0, `rgba(255,150,50,${a})`); g.addColorStop(0.45, `rgba(255,80,0,${a * 0.4})`); g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); continue;
    }
    if (e.efeito === 'pontos-de-luz') {
      for (let i = 0; i < Math.round(34 * f); i++) {
        const perto = r(i * 3 + 1) ** 3, raio = m * (0.004 + 0.022 * perto), px = (r(i * 5 + 2) + 0.02 * Math.sin(s * (0.5 + r(i)) + i)) * W;
        const py = ((r(i * 7 + 3) + s * (0.018 + 0.05 * perto)) % 1.08 - 0.04) * H, a = (0.7 - 0.4 * perto) * (0.35 + 0.65 * Math.sin(s * (0.9 + r(i * 11)) + i * 2.4) ** 2);
        const g = ctx.createRadialGradient(px, py, 0, px, py, raio); g.addColorStop(0, `rgba(255,240,200,${a})`); g.addColorStop(0.4, `rgba(255,196,90,${a * 0.7})`); g.addColorStop(1, 'rgba(255,180,60,0)');
        ctx.fillStyle = g; ctx.fillRect(px - raio, py - raio, raio * 2, raio * 2);
      }
      continue;
    }
    for (let i = 0; i < Math.round(14 * f); i++) {
      // cada brilho acende em lugares diferentes, com ponta fina em cruz (reflexo de lente)
      const ciclo = 1.3 + r(i * 13) * 1.4, volta = Math.floor(s / ciclo + r(i * 17)), u = (s / ciclo + r(i * 17)) % 1, a = Math.sin(Math.PI * u) ** 3;
      const n = i * 31 + volta * 97, px = r(n) * W, py = r(n + 9) * H, raio = m * (0.018 + 0.035 * r(n + 5)) * (0.6 + 0.4 * a);
      if (a < 0.03) continue;
      const g = ctx.createRadialGradient(px, py, 0, px, py, raio * 0.42); g.addColorStop(0, `rgba(255,255,240,${a})`); g.addColorStop(0.3, `rgba(255,214,120,${a * 0.6})`); g.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = g; ctx.fillRect(px - raio, py - raio, raio * 2, raio * 2);
      for (const [lx, ly] of [[1, 0.035], [0.035, 1]]) {
        ctx.save(); ctx.translate(px, py); ctx.scale(lx, ly); const b = ctx.createRadialGradient(0, 0, 0, 0, 0, raio); b.addColorStop(0, `rgba(255,250,225,${a})`); b.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = b; ctx.beginPath(); ctx.arc(0, 0, raio, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
  }
  ctx.restore();
}

function concreto(ctx: CanvasRenderingContext2D, s: number, dur: number, f: number, semente: number, yImpacto = 0.46) {
  // F-451 (dono): UMA batida, POR TRÁS da logo (desenhado logo depois do fundo). O fundo escuro É a parede: na batida abre a cratera,
  // as rachaduras correm do ponto do impacto até as bordas e os blocos de concreto preto (com espessura, borda lascada clara e
  // textura) voam PARA A CÂMERA, crescendo e passando de todas as bordas; pedrisco fino risca a tela. Nada de placa reta ou brilho de fogo.
  if (s < 0) return;
  const W = ctx.canvas.width, H = ctx.canvas.height, m = Math.min(W, H), u = m / 1080, diag = Math.hypot(W, H);
  const ox = W / 2, oy = H * yImpacto, p = Math.min(1, s / dur), TAU = Math.PI * 2;
  const r = (n: number) => (salto(semente * 13 + n) + 1) / 2;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 1) cratera e rachaduras na parede (abrem em 80 ms e somem devagar)
  const aR = (s < 0.03 ? s / 0.03 : 1) * (p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.45)) * Math.min(1, f);
  if (aR > 0.01) {
    ctx.globalAlpha = aR;
    const R0 = 0.3 * m * (0.55 + 0.45 * Math.min(1, s / 0.06));
    const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, R0 * 1.7);
    g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.5, 'rgba(6,6,6,0.65)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, R0 * 1.7, 0, TAU); ctx.fill();
    const alc = Math.min(1, s / 0.08), N = 18;
    const risco = (pts: number[][], w0: number) => {
      for (let k = 1; k < pts.length; k++) {
        const w = Math.max(0.8, w0 * (1 - k / pts.length)) * u;
        ctx.strokeStyle = 'rgba(0,0,0,0.95)'; ctx.lineWidth = w * 2.2;
        ctx.beginPath(); ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
        ctx.strokeStyle = 'rgba(175,170,162,0.42)'; ctx.lineWidth = Math.max(0.7, w * 0.45);
        ctx.beginPath(); ctx.moveTo(pts[k - 1][0] - w, pts[k - 1][1] - w); ctx.lineTo(pts[k][0] - w, pts[k][1] - w); ctx.stroke();
      }
    };
    for (let i = 0; i < N; i++) {
      let ang = (i / N) * TAU + salto(semente + i * 7) * 0.22, x = ox + Math.cos(ang) * R0 * 0.5, y = oy + Math.sin(ang) * R0 * 0.5;
      const L = (0.5 + 0.55 * r(i + 50)) * diag * 0.6 * alc, passos = 10, pts: number[][] = [[x, y]];
      for (let k = 0; k < passos; k++) {
        ang += salto(semente + i * 31 + k) * 0.32; x += Math.cos(ang) * L / passos; y += Math.sin(ang) * L / passos; pts.push([x, y]);
        if (k === 3 + (i % 3) && r(i * 9 + k) > 0.35) {
          let bx = x, by = y, ba = ang + (r(i + k) > 0.5 ? 0.7 : -0.7); const br: number[][] = [[bx, by]];
          for (let q = 0; q < 5; q++) { ba += salto(semente + i * 13 + q) * 0.4; bx += Math.cos(ba) * L / 16; by += Math.sin(ba) * L / 16; br.push([bx, by]); }
          risco(br, 3.5);
        }
      }
      risco(pts, 7);
    }
    // anel lascado em volta da cratera
    ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 5 * u; ctx.beginPath();
    for (let q = 0; q <= 40; q++) { const an = (q / 40) * TAU, rr = R0 * (1.05 + 0.12 * salto(semente + q * 3)); if (q) ctx.lineTo(ox + Math.cos(an) * rr, oy + Math.sin(an) * rr); else ctx.moveTo(ox + Math.cos(an) * rr, oy + Math.sin(an) * rr); }
    ctx.stroke();
  }
  // 2) F-456 (dono: "pedaços se despedaçando em 3D ultra realista"): blocos GROSSOS de parede em 3D de verdade — prisma extrudado
  // (face externa escura com poros + miolo partido mais claro nas laterais), girando no espaço com perspectiva e luz, voando para a câmera.
  const NB = 46, L3 = (() => { const v = [-0.4, -0.7, 0.6], n = Math.hypot(v[0], v[1], v[2]); return v.map((c) => c / n); })();
  const blocos: { z: number; desenha: () => void }[] = [];
  for (let b = 0; b < NB; b++) {
    const k = r(b * 3 + 1), t = s - 0.02 * r(b * 5 + 2);
    if (t <= 0) continue;
    const ang = (b / NB) * TAU + salto(semente + b * 17) * 0.5;
    const z = 1 + t * (1.2 + 5.5 * k * k);
    const dist = (0.04 + 0.22 * r(b * 7 + 3)) * m + (0.5 + 1.4 * k) * m * (1 - Math.exp(-t * 2.4)) * Math.sqrt(z);
    const x = ox + Math.cos(ang) * dist, y = oy + Math.sin(ang) * dist * 1.1 + 0.45 * H * t * t * (1 - k);
    const grande = b < 18;
    const tam = (grande ? 100 + 170 * r(b * 11 + 4) : 14 + 50 * Math.pow(r(b * 11 + 4), 2)) * u * z * f;
    const alfa = (t < 0.03 ? t / 0.03 : 1) * (p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4));
    if (alfa <= 0.01 || x < -tam * 2 || x > W + tam * 2 || y < -tam * 2 || y > H + tam * 2) continue;
    // forma: polígono irregular (frente) e o de trás um pouco menor e torto (parede partida não é prisma perfeito)
    const lados = 8 + Math.floor(r(b * 13 + 5) * 4), esp = tam * (0.45 + 0.3 * r(b * 41 + 7)), enc = 0.85 + 0.1 * r(b * 43 + 8);
    const frente: number[][] = [], tras: number[][] = [];
    for (let q = 0; q < lados; q++) {
      const an = (q / lados) * TAU + salto(semente + b * 29 + q) * 0.25, rr = tam * (q % 2 ? 0.62 + 0.38 * r(b * 31 + q) : 0.45 + 0.4 * r(b * 31 + q));
      frente.push([Math.cos(an) * rr, Math.sin(an) * rr, esp / 2]);
      const tw = salto(semente + b * 47 + q) * 0.12 * tam;
      tras.push([Math.cos(an) * rr * enc + tw, Math.sin(an) * rr * enc - tw, -esp / 2]);
    }
    // rotação: inclinação inicial + tombo no tempo (Rz -> Rx -> Ry)
    const az = salto(semente + b * 19) * 3 + t * salto(semente + b * 23) * 4;
    const ax = 0.35 + 0.5 * r(b * 53 + 9) + t * salto(semente + b * 59) * 5;
    const ay = (r(b * 61 + 10) - 0.5) * 1.2 + t * salto(semente + b * 67) * 5;
    const [cz, sz, cx, sx, cy, sy] = [Math.cos(az), Math.sin(az), Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay)];
    const gira = ([px, py, pz]: number[]) => {
      let X = px * cz - py * sz, Y = px * sz + py * cz, Z = pz;
      const Y2 = Y * cx - Z * sx; Z = Y * sx + Z * cx; Y = Y2;
      const X2 = X * cy + Z * sy; Z = -X * sy + Z * cy; X = X2;
      return [X, Y, Z];
    };
    const F = tam * 3.5;
    const fr = frente.map(gira), tr = tras.map(gira);
    const proj = ([X, Y, Z]: number[]) => { const e = F / Math.max(F * 0.3, F - Z); return [x + X * e, y + Y * e]; };
    const faces: { pts: number[][]; tipo: number }[] = [{ pts: fr, tipo: 0 }, { pts: [...tr].reverse(), tipo: 1 }];
    for (let q = 0; q < lados; q++) { const q2 = (q + 1) % lados; faces.push({ pts: [fr[q2], fr[q], tr[q], tr[q2]], tipo: 2 }); }
    const tom = 30 + Math.floor(22 * r(b * 37 + 6)), sem = b;
    blocos.push({ z: tam, desenha: () => {
      // rastro de movimento (borrão para fora)
      ctx.globalAlpha = alfa * 0.18; ctx.fillStyle = '#0a0a0a';
      ctx.beginPath(); fr.forEach((pt, q) => { const [X, Y] = proj(pt); const dx = -Math.cos(ang) * tam * 0.5, dy = -Math.sin(ang) * tam * 0.5; if (q) ctx.lineTo(X + dx, Y + dy); else ctx.moveTo(X + dx, Y + dy); }); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = alfa;
      const vis = faces.map((fc) => {
        let nx = 0, ny = 0, nz = 0, zc = 0; const P = fc.pts;
        for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); zc += a[2]; }
        const nn = Math.hypot(nx, ny, nz) || 1; return { ...fc, n: [nx / nn, ny / nn, nz / nn], zc: zc / P.length };
      }).filter((fc) => fc.n[2] < 0).sort((a, c) => a.zc - c.zc);
      for (const fc of vis) {
        const luz = 0.28 + 0.72 * Math.max(0, -(fc.n[0] * L3[0] + fc.n[1] * L3[1] + fc.n[2] * L3[2]));
        const pts2 = fc.pts.map(proj);
        const caminho = () => { ctx.beginPath(); pts2.forEach(([X, Y], q) => (q ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y))); ctx.closePath(); };
        const base = fc.tipo === 2 ? (72 + 26 * r(sem * 71 + fc.pts.length)) : tom;
        const c0 = Math.round(base * luz), quente = fc.tipo === 2 ? 4 : 2;
        ctx.fillStyle = `rgb(${c0 + quente},${c0 + Math.round(quente / 2)},${c0})`; caminho(); ctx.fill();
        if (fc.tipo !== 2) {
          // textura da face: poros e manchas de concreto
          ctx.save(); caminho(); ctx.clip();
          const [mx, my] = pts2.reduce((a, c) => [a[0] + c[0] / pts2.length, a[1] + c[1] / pts2.length], [0, 0]);
          const gm = ctx.createLinearGradient(mx - tam, my - tam, mx + tam, my + tam);
          gm.addColorStop(0, 'rgba(255,250,240,0.08)'); gm.addColorStop(1, 'rgba(0,0,0,0.3)'); ctx.fillStyle = gm; ctx.fillRect(mx - tam * 1.5, my - tam * 1.5, tam * 3, tam * 3);
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          for (let q = 0; q < 26; q++) { ctx.beginPath(); ctx.arc(mx + salto(sem * 7 + q) * tam * 0.6, my + salto(sem * 11 + q + 3) * tam * 0.6, Math.max(0.7, tam * (0.012 + 0.03 * r(sem * 5 + q))), 0, TAU); ctx.fill(); }
          ctx.fillStyle = 'rgba(160,155,148,0.18)';
          for (let q = 0; q < 18; q++) { ctx.beginPath(); ctx.arc(mx + salto(sem * 13 + q) * tam * 0.6, my + salto(sem * 17 + q + 5) * tam * 0.6, Math.max(0.6, tam * 0.015), 0, TAU); ctx.fill(); }
          ctx.restore();
        } else {
          // miolo partido: grão claro e sombras no lado quebrado
          ctx.save(); caminho(); ctx.clip();
          const [mx, my] = pts2.reduce((a, c) => [a[0] + c[0] / 4, a[1] + c[1] / 4], [0, 0]);
          const gl = ctx.createLinearGradient(mx, my - tam * 0.6, mx, my + tam * 0.6); gl.addColorStop(0, "rgba(255,248,235,0.12)"); gl.addColorStop(1, "rgba(0,0,0,0.38)"); ctx.fillStyle = gl; ctx.fillRect(mx - tam * 1.5, my - tam * 1.5, tam * 3, tam * 3);
          for (let q = 0; q < 18; q++) {
            ctx.fillStyle = q % 2 ? 'rgba(0,0,0,0.35)' : 'rgba(200,194,184,0.22)';
            ctx.beginPath(); ctx.arc(mx + salto(sem * 19 + q + fc.zc) * tam * 0.35, my + salto(sem * 23 + q) * tam * 0.35, Math.max(0.6, tam * (0.015 + 0.025 * r(sem * 29 + q))), 0, TAU); ctx.fill();
          }
          ctx.restore();
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = Math.max(0.8, tam * 0.012); caminho(); ctx.stroke();
      }
    } });
  }
  blocos.sort((a, c) => a.z - c.z).forEach((bl) => bl.desenha());
  // 3) pedrisco fino riscando a tela
  for (let q = 0; q < 110; q++) {
    const t = s - 0.01 * r(q + 900); if (t <= 0) continue;
    const ang = r(q + 1000) * TAU, v = (1.2 + 2.6 * r(q + 1100)) * m, d0 = v * (1 - Math.exp(-t * 3)) / 3 * 2.2;
    const x = ox + Math.cos(ang) * d0, y = oy + Math.sin(ang) * d0 + 0.5 * H * t * t, L = (14 + 30 * r(q + 1200)) * u * (1 + 2 * t);
    const a = (p < 0.5 ? 0.85 : Math.max(0, 0.85 * (1 - (p - 0.5) / 0.5)));
    if (a <= 0.01) continue;
    ctx.globalAlpha = a; ctx.strokeStyle = r(q + 1300) > 0.5 ? 'rgba(120,116,110,0.9)' : 'rgba(25,25,25,0.95)'; ctx.lineWidth = (1.5 + 3 * r(q + 1400)) * u;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * L, y - Math.sin(ang) * L); ctx.stroke();
  }
  ctx.restore();
}
