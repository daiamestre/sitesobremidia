/**
 * F-483 — Cenário do modelo Oferta Relâmpago: fundo, onda dourada, rodapé, selos e fitas.
 * Tudo vetorial e tingido pelas duas cores do usuário; as medidas vieram do vídeo de referência, quadro a quadro.
 */
const limitar = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

/** Clareia (q>0) ou escurece (q<0) uma cor #rrggbb. */
export function tom(cor: string, q: number): string {
  const h = /^#?([0-9a-f]{6})$/i.exec(cor)?.[1] ?? '254b93';
  return `#${[0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16);
    return limitar(q >= 0 ? v + (255 - v) * q : v * (1 + q)).toString(16).padStart(2, '0');
  }).join('')}`;
}

export const svg = (w: number, h: number, dentro: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" data-fixo="1" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${dentro}</svg>`)}`;

const parada = (o: number, cor: string, a = 1) => `<stop offset="${o}" stop-color="${cor}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`;

/** Cor da campanha: clara no miolo e escura nas bordas de cima. */
export function fundoOficial(W: number, H: number, cor1: string): string {
  return svg(W, H, `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${W * 0.55}" cy="${H * 0.22}" r="${Math.max(W, H) * 0.62}">${parada(0, tom(cor1, 0.02))}${parada(0.5, cor1)}${parada(1, tom(cor1, -0.2))}</radialGradient><linearGradient id="t" x1="0" y1="0" x2="0" y2="1">${parada(0, tom(cor1, -0.4), 0.3)}${parada(0.16, tom(cor1, -0.3), 0)}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#t)"/>`);
}

type Ponto = [number, number];
/** Duas curvas de Bézier: posição ao longo da borda (0–1) e profundidade (fração da altura). */
const FORMAS: Record<'repouso' | 'morro' | 'abre', Ponto[]> = {
  repouso: [[0, 0.502], [0.12, 0.512], [0.22, 0.512], [0.32, 0.495], [0.5, 0.465], [0.7, 0.42], [1, 0.412]],
  morro: [[0, 0.28], [0.12, 0.245], [0.25, 0.235], [0.36, 0.24], [0.58, 0.25], [0.8, 0.38], [1, 0.45]],
  abre: [[0, 0.682], [0.12, 0.697], [0.22, 0.697], [0.32, 0.678], [0.5, 0.64], [0.7, 0.592], [1, 0.585]],
};
export type FormaDaOnda = keyof typeof FORMAS;

function amostra(p: Ponto[]): Ponto[] {
  const r: Ponto[] = [];
  for (const i of [0, 3]) {
    for (let n = i ? 1 : 0; n <= 20; n++) {
      const t = n / 20, m = 1 - t;
      const b = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
      r.push([0, 1].map((e) => b.reduce((s, v, j) => s + v * p[i + j][e], 0)) as Ponto);
    }
  }
  return r;
}

/** Quanto a imagem da onda é mais alta que a tela, para ela poder subir sem abrir buraco embaixo. */
export const SOBRA_DA_ONDA = 1.5;

/**
 * Onda dourada. `q` mistura a forma `de` com a de repouso (0 = `de`, 1 = repouso).
 * No deitado ela vira o painel da direita.
 */
export function onda(W: number, H: number, cor2: string, deitado: boolean, de: FormaDaOnda = 'repouso', q = 1): string {
  const pontos = amostra(FORMAS.repouso.map((p, i) => [FORMAS[de][i][0] + (p[0] - FORMAS[de][i][0]) * q, FORMAS[de][i][1] + (p[1] - FORMAS[de][i][1]) * q] as Ponto));
  const Hs = deitado ? H : Math.round(H * SOBRA_DA_ONDA);
  const n = (v: number) => v.toFixed(1);
  const linha = (d0: number, d1 = d0) => pontos.map(([a, d]) => {
    const e = (d0 + (d1 - d0) * a) * H;
    return deitado ? `${n(d * W + e)},${n((1 - a) * H)}` : `${n(a * W)},${n(d * H + e)}`;
  });
  const area = (d0: number, d1 = d0) => `M${linha(d0, d1).join('L')}L${deitado ? `${W},0L${W},${H}` : `${W},${Hs}L0,${Hs}`}Z`;
  const faixa = (a0: number, a1: number, b0: number, b1: number) => `M${linha(a0, a1).join('L')}L${linha(b0, b1).reverse().join('L')}Z`;
  const gx = deitado ? W * 0.74 : W * 0.5, gy = deitado ? H * 0.5 : H * 0.7, gr = deitado ? W * 0.36 : H * 0.42;
  const px = deitado ? W * 0.54 : W * 0.06, py = deitado ? H * 0.94 : H * 0.79, pr = deitado ? H * 0.42 : W * 0.4;
  const passo = Math.round(Math.min(W, H) * 0.0165);
  return svg(W, Hs, `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${gx}" cy="${gy}" r="${gr}">${parada(0, tom(cor2, 0.4))}${parada(0.3, tom(cor2, 0.06))}${parada(0.7, cor2)}${parada(1, tom(cor2, -0.04))}</radialGradient>`
    + `<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n(H * 0.011)}"/></filter>`
    + `<pattern id="p" width="${passo}" height="${passo}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="${passo / 2}" cy="${passo / 2}" r="${n(passo * 0.3)}" fill="#f08a00"/></pattern>`
    + `<radialGradient id="m" gradientUnits="userSpaceOnUse" cx="${px}" cy="${py}" r="${pr}">${parada(0, '#fff', 0.7)}${parada(0.55, '#fff', 0.32)}${parada(1, '#fff', 0)}</radialGradient><mask id="k"><rect width="${W}" height="${Hs}" fill="url(#m)"/></mask>`
    + `<linearGradient id="b" x1="0" y1="0" x2="1" y2="0">${parada(0, '#e9b13a')}${parada(0.35, '#fff3c4')}${parada(0.7, '#d99a12')}${parada(1, '#ffe08a')}</linearGradient></defs>`
    + `<path d="${area(-0.008)}" fill="#04122e" opacity=".42" filter="url(#s)"/><path d="${area(-0.0118)}" fill="url(#b)"/><path d="${area(-0.0096)}" fill="#fff"/><path d="${area(0)}" fill="url(#g)"/>`
    + `<g mask="url(#k)"><path d="${area(0)}" fill="url(#p)"/></g>`
    + `<path d="${faixa(0.04, 0.058, 0.072, 0.088)}" fill="#fff" opacity=".26"/><path d="${faixa(0.03, 0.024, 0.035, 0.03)}" fill="#fff" opacity=".34"/>`);
}

/** Onda de baixo, na cor da campanha, com borda branca e dourada. */
export function rodape(W: number, H: number, cor1: string, deitado: boolean): string {
  const [e, d] = deitado ? [0.915, 0.9] : [0.884, 0.862];
  const c = (v: number) => `M0,${H * (e + v)}C${W * 0.28},${H * (e + v + 0.022)} ${W * 0.62},${H * (d + v + 0.03)} ${W},${H * (d + v)}`;
  const area = (v: number) => `${c(v)}L${W},${H}L0,${H}Z`;
  return svg(W, H, `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="${H * d}" x2="0" y2="${H}">${parada(0, tom(cor1, 0.12))}${parada(0.45, cor1)}${parada(1, tom(cor1, -0.35))}</linearGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="0">${parada(0, '#ffe08a')}${parada(0.5, '#d99a12')}${parada(1, '#fff3c4')}</linearGradient><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${H * 0.007}"/></filter></defs>`
    + `<path d="${area(-0.006)}" fill="#3a2500" opacity=".35" filter="url(#s)"/><path d="${area(-0.0068)}" fill="url(#b)"/><path d="${area(-0.005)}" fill="#fff"/><path d="${area(0)}" fill="url(#g)"/><path d="${area(0.032)}" fill="#fff" opacity=".1"/><path d="${area(0.05)}" fill="url(#g)" opacity=".85"/>`);
}

/** Selo de estrela com borda vermelha grossa e brilhante (17 pontas irregulares). */
export function seloEstrela(): string {
  const n = 14;
  const forma = (dx = 0, dy = 0) => Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2 + 0.09;
    const r = i % 2 ? 122 : 180;
    return `${(200 + dx + Math.cos(a) * r).toFixed(1)},${(200 + dy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
  const contorno = (dx: number, dy: number, cor: string, largura: number, extra = '') => `<polygon points="${forma(dx, dy)}" fill="none" stroke="${cor}" stroke-width="${largura}" stroke-linejoin="round" ${extra}/>`;
  return svg(400, 400, `<defs><linearGradient id="r" x1="0" y1="0" x2=".5" y2="1">${parada(0, '#ff6a2a')}${parada(0.4, '#f0360f')}${parada(1, '#c41606')}</linearGradient><radialGradient id="a" cx=".48" cy=".45" r=".5">${parada(0, '#fff21a')}${parada(0.6, '#ffe50a')}${parada(1, '#ffc814')}</radialGradient></defs>`
    + `<polygon points="${forma(3, 6)}" fill="#a01205" stroke="#a01205" stroke-width="22" stroke-linejoin="round"/>`
    + `<polygon points="${forma()}" fill="url(#a)"/>` + contorno(0, 0, 'url(#r)', 22) + contorno(-2, -3, '#ffb48c', 4, 'opacity=".75"'));
}

/** Fita com as pontas dobradas para trás. `cor` tinge o corpo; as dobras ficam mais escuras. */
export function fita(cor = '#ffc21a'): string {
  return svg(800, 190, `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">${parada(0, tom(cor, 0.35))}${parada(0.35, cor)}${parada(1, tom(cor, -0.12))}</linearGradient><linearGradient id="d" x1="0" y1="0" x2="1" y2="0">${parada(0, tom(cor, -0.22))}${parada(1, tom(cor, -0.42))}</linearGradient></defs>`
    + `<path d="M2,62L112,52L112,176L2,184L36,122Z" fill="url(#d)"/><path d="M798,62L688,52L688,176L798,184L764,122Z" fill="url(#d)"/><path d="M62,146L112,176L112,140Z" fill="${tom(cor, -0.62)}"/><path d="M738,146L688,176L688,140Z" fill="${tom(cor, -0.62)}"/>`
    + `<path d="M62,18Q400,-6 738,18L738,146Q400,124 62,146Z" fill="url(#g)"/><path d="M62,18Q400,-6 738,18L738,26Q400,3 62,26Z" fill="#fff" opacity=".6"/><path d="M62,138Q400,116 738,138L738,146Q400,124 62,146Z" fill="${tom(cor, -0.35)}" opacity=".55"/>`);
}

/** Anel de luz que abre no impacto. */
export const aro = () => svg(400, 400, `<defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs><circle cx="200" cy="200" r="168" fill="none" stroke="#fff" stroke-width="26" opacity=".55" filter="url(#s)"/><circle cx="200" cy="200" r="168" fill="none" stroke="#fff" stroke-width="7"/>`);

/** Luz branca e macia atrás do preço. */
export const brilho = () => svg(400, 300, `<defs><radialGradient id="g">${parada(0, '#fff', 0.95)}${parada(0.45, '#fffbe0', 0.6)}${parada(1, '#fff4b0', 0)}</radialGradient></defs><ellipse cx="200" cy="150" rx="200" ry="150" fill="url(#g)"/>`);

/** Faísca de quatro pontas sobre a moeda. */
export const estrelinha = () => svg(200, 200, `<defs><radialGradient id="g">${parada(0, '#fff', 0.95)}${parada(1, '#fff', 0)}</radialGradient></defs><circle cx="100" cy="100" r="60" fill="url(#g)" opacity=".7"/><path d="M100,4Q106,94 196,100Q106,106 100,196Q94,106 4,100Q94,94 100,4Z" fill="#fff"/>`);
