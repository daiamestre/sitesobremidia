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
  | 'chacoalhar' | 'chacoalhar-forte' | 'puxar' | 'tela-zonza' | 'embacar-e-focar' | 'soco-de-zoom' | 'clarao'
  | 'troca-de-impacto' | 'tremor-continuo' | 'esticar' | 'calor';

export interface EfeitoDeTela {
  efeito: IdEfeitoDeTela;
  /** segundo (do clipe) em que começa */ em: number;
  /** duração em segundos (padrão do catálogo) */ dur?: number;
  /** 1 = como na referência; 0,5 = metade; 2 = o dobro */ forca?: number;
  /** só para `puxar` e `esticar`: para onde a tela é puxada */ direcao?: 'cima' | 'baixo' | 'esquerda' | 'direita';
}

export const EFEITOS_DE_TELA: { id: IdEfeitoDeTela; nome: string; dur: number; descricao: string }[] = [
  { id: 'chacoalhar', nome: 'Chacoalhar a tela', dur: 0.3, descricao: 'A tela toda treme em saltos curtos que vão diminuindo (batida, logo chegando).' },
  { id: 'chacoalhar-forte', nome: 'Chacoalhar forte com borrão', dur: 0.32, descricao: 'Saltos grandes de um lado para o outro com rastro de movimento, como câmera sacudida.' },
  { id: 'puxar', nome: 'Puxar o fundo', dur: 0.2, descricao: 'A tela é puxada para um lado com rastro e volta no lugar (transição de chicote).' },
  { id: 'tela-zonza', nome: 'Tela zonza', dur: 0.6, descricao: 'Imagem dobrada (fantasma), balançando e embaçada, como tontura depois do impacto.' },
  { id: 'embacar-e-focar', nome: 'Embaçar e voltar o foco', dur: 0.6, descricao: 'A tela some no borrão e volta a ficar nítida aos poucos.' },
  { id: 'soco-de-zoom', nome: 'Soco de zoom', dur: 0.25, descricao: 'A tela dá um zoom de soco e volta ao tamanho, com borrão de movimento.' },
  { id: 'esticar', nome: 'Esticar o fundo (nítido)', dur: 0.18, descricao: 'O fundo é puxado e esticado para um lado, inclinando de leve, NÍTIDO (sem borrão nem zoom): chama a próxima logo.' },
  { id: 'clarao', nome: 'Clarão branco', dur: 0.14, descricao: 'Flash branco na batida que apaga em poucos quadros.' },
  { id: 'troca-de-impacto', nome: 'Troca de impacto (padrão dos concorrentes)', dur: 0.6, descricao: 'Clarão + puxão da tela + tremor + embaçado que volta ao foco: a troca de produto/cena usada em todos os vídeos de referência.' },
  { id: 'calor', nome: 'Calor do fogo (imagem turva)', dur: 1.2, descricao: 'A tela toda tremula em ondas finas e fica turva, como o ar sobre o asfalto quente, enquanto o fogo passa.' },
  { id: 'tremor-continuo', nome: 'Tremor contínuo', dur: 2.5, descricao: 'Tela tremendo baixinho o tempo todo (texto ou logo em destaque vibrando).' },
];

/** efeitos compostos viram os efeitos simples, nos tempos medidos na referência */
function expandir(lista: EfeitoDeTela[]): EfeitoDeTela[] {
  const out: EfeitoDeTela[] = [];
  for (const e of lista) {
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

interface Pose { dx: number; dy: number; zoom: number; rot: number; borrar: number; rastroX: number; rastroY: number; fantasma: number; clarear: number; esticarX: number; esticarY: number; ondular: number; calor: number; aquecer: number }

/** como a tela fica neste instante somando todos os efeitos ativos (medidas em fração da tela) */
export function poseDaTela(lista: EfeitoDeTela[], t: number): Pose | null {
  const p: Pose = { dx: 0, dy: 0, zoom: 0, rot: 0, borrar: 0, rastroX: 0, rastroY: 0, fantasma: 0, clarear: 0, esticarX: 0, esticarY: 0, ondular: 0, calor: 0, aquecer: 0 };
  let ativo = false;
  for (const e of expandir(lista)) {
    const dur = e.dur ?? PADRAO[e.efeito] ?? 0.3, u = (t - e.em) / dur, f = e.forca ?? 1;
    if (!(u >= 0 && u < 1)) continue;
    ativo = true;
    const cai = (1 - u) * (1 - u);
    const q = Math.floor((t - e.em) * 30); // muda a cada quadro, como na referência
    switch (e.efeito) {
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
      case 'tremor-continuo': { p.dx += salto(q) * 0.006 * f; p.dy += salto(q + 50) * 0.006 * f; break; }
    }
  }
  return ativo ? p : null;
}

let reserva: HTMLCanvasElement | null = null;

/** aplica os efeitos de tela sobre o que já está desenhado em `ctx` (chamar no FIM do quadro) */
export function aplicarEfeitosDeTela(ctx: CanvasRenderingContext2D, lista: EfeitoDeTela[] | null | undefined, t: number) {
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
  const zoom = (1 + p.zoom) * cobrir;
  const copia = (ox: number, oy: number, z: number, alfa: number) => {
    ctx.globalAlpha = alfa;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(W / 2 + (p.dx + ox) * W, H / 2 + (p.dy + oy) * H); ctx.rotate(p.rot); ctx.scale(z, z);
    // esticar: preso na borda de trás, a imagem se estica para o lado puxado (cresce, então nunca mostra borda)
    if (p.esticarX) { const ax = -Math.sign(p.esticarX) * W / 2; ctx.translate(ax, 0); ctx.scale(1 + Math.abs(p.esticarX), 1); ctx.translate(-ax, 0); }
    if (p.esticarY) { const ay = -Math.sign(p.esticarY) * H / 2; ctx.translate(0, ay); ctx.scale(1, 1 + Math.abs(p.esticarY)); ctx.translate(0, -ay); }
    ctx.drawImage(reserva!, -W / 2, -H / 2);
  };
  ctx.filter = p.borrar > 0.0005 ? `blur(${(p.borrar * m).toFixed(1)}px)` : 'none';
  ctx.clearRect(0, 0, W, H);
  // rastro de movimento: média de cópias ao longo do caminho (a primeira inteira, as outras pesando 1/(i+1))
  const n = p.rastroX + p.rastroY > 0.002 ? 6 : 1;
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) - 0.5 : 0;
    copia(s * p.rastroX * Math.sign(p.dx || 1), s * p.rastroY * Math.sign(p.dy || 1), zoom, 1 / (i + 1));
  }
  if (p.fantasma > 0.001) { copia(p.fantasma, p.fantasma * 0.4, zoom * (1 + p.fantasma), 0.45); copia(-p.fantasma, -p.fantasma * 0.3, zoom, 0.3); }
  ctx.filter = 'none';
  // ondular (esticar): faixas da tela correm de lado em onda, como as fitas tortas da referência; nítido, sem borrão
  if (p.ondular > 0.002) {
    r.setTransform(1, 0, 0, 1, 0, 0); r.clearRect(0, 0, W, H); r.drawImage(cv, 0, 0);
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const fx = Math.max(2, Math.round(H / 240)), a = p.ondular * W, k2 = 1 + (2 * a) / W;
    for (let y = 0; y < H; y += fx) {
      const o = a * Math.sin((y / H) * Math.PI * 7 + t * 9);
      ctx.drawImage(reserva!, 0, y, W, fx, o - a, y, W * k2, fx);
    }
  }
  // F-445 calor (v24 nas trocas de fogo): faixas finas da tela ondulam em ondas que sobem, cada uma de um jeito, como o ar quente
  if (p.calor > 0.01) {
    r.setTransform(1, 0, 0, 1, 0, 0); r.clearRect(0, 0, W, H); r.drawImage(cv, 0, 0);
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
    const fx = Math.max(2, Math.round(H / 480)), a = 0.011 * W * Math.min(1.5, p.calor), cresce = 1 + (4 * a) / W;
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
