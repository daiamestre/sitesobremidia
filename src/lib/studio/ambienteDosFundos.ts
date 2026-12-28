// F-481 (pedido do dono): o efeito PARADO de cada fundo recriado das referências — pontos de luz, estrelas douradas piscando,
// luz de sirene e LED pulsando. Fica logo na frente do fundo e atrás do produto. Tudo por fórmula do instante t: o vídeo gravado
// sai igual à prévia. Só LUZ (sem objeto desenhado); as brasas são a filmagem real.
export type TipoDeAmbiente = 'ouro-piscando' | 'ouro-caindo' | 'poucos-pontos' | 'sirene' | 'led';
export interface AmbienteDoFundo { tipo: TipoDeAmbiente; /** cor da luz do LED (#rrggbb) */ cor?: string }

const sorte = (a: number, b: number) => { const n = Math.sin(a * 91.7 + b * 263.3) * 43758.5453; return n - Math.floor(n); };
const alfa = (cor: string, a: number) => `${cor}${Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0')}`;

function ponto(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cor: string, a: number) {
  if (a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alfa('#ffffff', a)); g.addColorStop(0.2, alfa(cor, a * 0.9)); g.addColorStop(0.5, alfa(cor, a * 0.3)); g.addColorStop(1, alfa(cor, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
/** reflexo de luz em cruz, fino e suave nas pontas (como o brilho de uma lâmpada na câmera) */
function lampejo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cor: string, a: number) {
  if (a <= 0.02) return;
  ponto(ctx, x, y, r * 0.55, cor, a);
  for (const [sx, sy] of [[1, 0.05], [0.05, 1]]) { ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ponto(ctx, 0, 0, r, cor, a); ctx.restore(); }
}
/** uma mancha de luz grande (sirene, LED) */
function mancha(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cor: string, a: number, W: number, H: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alfa(cor, a)); g.addColorStop(0.45, alfa(cor, a * 0.42)); g.addColorStop(1, alfa(cor, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

export function desenharAmbiente(ctx: CanvasRenderingContext2D, am: AmbienteDoFundo, t: number, W: number, H: number) {
  const k = Math.min(W, H) / 1080;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (am.tipo === 'sirene') {
    // dois giros por segundo e meio, um lado de cada vez, como o giroflex
    const f = t * Math.PI * 2 / 1.5, e = Math.pow(Math.max(0, Math.sin(f)), 1.6), d = Math.pow(Math.max(0, -Math.sin(f)), 1.6);
    mancha(ctx, 0, H * 0.3, Math.max(W, H) * 0.6, '#ff2a10', 0.62 * e, W, H);
    mancha(ctx, W, H * 0.3, Math.max(W, H) * 0.6, '#ff2a10', 0.62 * d, W, H);
  } else if (am.tipo === 'led') {
    const a = 0.2 + 0.13 * Math.sin(t * 2.6) + 0.05 * Math.sin(t * 7.3);
    mancha(ctx, W / 2, H * 0.42, Math.max(W, H) * 0.55, am.cor ?? '#ff2a10', a * 1.6, W, H);
  } else {
    const caindo = am.tipo === 'ouro-caindo', n = am.tipo === 'poucos-pontos' ? 14 : caindo ? 54 : 40;
    for (let i = 0; i < n; i++) {
      const ciclo = 5 + sorte(i, 2) * 6, c = caindo ? (t / ciclo + sorte(i, 3)) % 1 : 0;
      const x = sorte(i, 4) * W + Math.sin(t * (0.4 + sorte(i, 5) * 0.5) + i) * (caindo ? 26 : 8) * k;
      const y = caindo ? -30 * k + c * (H + 60 * k) : sorte(i, 6) * H;
      const pisca = Math.pow(0.5 + 0.5 * Math.sin(t * (1.6 + sorte(i, 7) * 2.6) + i * 2.1), 2);
      const vida = caindo ? Math.min(1, c / 0.1, (1 - c) / 0.15) : 1;
      ponto(ctx, x, y, (14 + sorte(i, 8) * 30) * k, i % 3 ? '#ffc44d' : '#ffe9b0', vida * (0.2 + 0.75 * pisca));
      if (i % 5 === 0 && am.tipo === 'ouro-piscando') lampejo(ctx, x, y, (80 + sorte(i, 9) * 90) * k, '#ffd56a', pisca * 0.95);
    }
  }
  ctx.restore();
}
