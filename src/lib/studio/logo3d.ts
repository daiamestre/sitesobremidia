// F-440 — os 12 estilos antigos de logo 3D (com pílula, arco, enfeites e fundo) foram APAGADOS por ordem do dono.
// O título/logo 3D agora é só TEXTO, nos dois modelos aprovados: "Texto ouro vermelho 3D" e "Texto prata 3D".
// O desenho é o mesmo motor dos modelos de texto do sistema (texto3d.ts): cor, borda, fonte e tamanho são editáveis.
import type { OpcoesDeLetras } from './letrasDeImagem';
import { modeloDeTextoAtual, textoDeMetalNaHora } from './texto3d';

export interface LinhaDoLogo { texto: string }
export interface ConfigLogo3D { estilo: string; linhas: LinhaDoLogo[]; op?: OpcoesDeLetras }

const PADRAO = 'ouro-vermelho-3d';
const molde = (estilo: string, ...textos: string[]): ConfigLogo3D => ({ estilo, linhas: textos.filter(Boolean).map((texto) => ({ texto })) });

export const ESTILOS_DE_LOGO: Array<{ id: string; nome: string; config: ConfigLogo3D }> = [
  { id: PADRAO, nome: 'Texto ouro vermelho 3D', config: molde(PADRAO, 'SUPER', 'OFERTAS') },
  { id: 'prata-3d', nome: 'Texto prata 3D', config: molde('prata-3d', 'SUPER', 'OFERTAS') },
];

/** Estilo do logo; os ids apagados (salvos em encartes antigos) caem no modelo que ficou no lugar. */
export const estiloPorId = (id: string | null | undefined) =>
  ESTILOS_DE_LOGO.find((e) => e.id === id) ?? ESTILOS_DE_LOGO.find((e) => e.id === modeloDeTextoAtual(id ?? '')) ?? ESTILOS_DE_LOGO[0];

export const clonarConfig = (c: ConfigLogo3D): ConfigLogo3D => JSON.parse(JSON.stringify(c)) as ConfigLogo3D;

/** Aceita a receita antiga guardada no documento ("logo3d:…", com pílula e pintura) e devolve a de agora. */
export function arrumarConfig(c: ConfigLogo3D): ConfigLogo3D {
  const linhas = (c?.linhas ?? []).map((l) => {
    const pilula = (l as LinhaDoLogo & { pilula?: { texto?: string } | null }).pilula?.texto;
    return { texto: [pilula, l.texto].filter(Boolean).join(' ').trim() };
  }).filter((l) => l.texto);
  return { estilo: estiloPorId(c?.estilo).id, linhas, ...(c?.op ? { op: c.op } : {}) };
}

const PEQUENAS = new Set(['DA', 'DO', 'DE', 'DAS', 'DOS', 'E', 'NO', 'NA', 'EM', 'PARA']);

/** Título do encarte em até 2 linhas equilibradas, sem deixar "DE" sozinho no fim da linha de cima. */
export function logoDoTitulo(titulo: string, estiloId: string): ConfigLogo3D {
  const palavras = titulo.trim().toUpperCase().split(/\s+/).filter(Boolean);
  const estilo = estiloPorId(estiloId).id;
  if (palavras.length < 2) return molde(estilo, palavras[0] ?? 'OFERTAS');
  let corte = 1, melhor = Infinity;
  for (let i = 1; i < palavras.length; i++) {
    const a = palavras.slice(0, i).join(' ').length, b = palavras.slice(i).join(' ').length;
    const n = Math.abs(a - b) + (PEQUENAS.has(palavras[i - 1]) ? 8 : 0);
    if (n < melhor) { melhor = n; corte = i; }
  }
  return molde(estilo, palavras.slice(0, corte).join(' '), palavras.slice(corte).join(' '));
}

/** As letras são formas do próprio sistema: não há fonte para baixar (mantido para quem espera antes de desenhar). */
export const carregarFontesDoLogo = (): Promise<void> => Promise.resolve();

export function desenharLogo3D(ctx: CanvasRenderingContext2D, W: number, H: number, cfg: ConfigLogo3D): void {
  if (!ctx.canvas.width || !ctx.canvas.height) return; // tela sem tamanho não derruba o desenho
  ctx.clearRect(0, 0, W, H);
  const c = arrumarConfig(cfg);
  if (!c.linhas.length) return;
  const w = Math.round(W * 0.94), h = Math.round(H * 0.9);
  const arte = textoDeMetalNaHora(c.linhas.map((l) => l.texto), c.estilo, w, h, c.op);
  if (arte) ctx.drawImage(arte, (W - w) / 2, (H - h) / 2, w, h);
}

/** PNG transparente do logo, aparado nas bordas. */
export async function logoParaPng(cfg: ConfigLogo3D, largura = 1800, altura = 1000): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = largura; c.height = altura;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Este navegador não consegue desenhar o logo.');
  desenharLogo3D(ctx, largura, altura, cfg);
  const px = ctx.getImageData(0, 0, largura, altura).data;
  let x0 = largura, y0 = altura, x1 = 0, y1 = 0;
  for (let y = 0; y < altura; y += 2) for (let x = 0; x < largura; x += 2) {
    if (px[(y * largura + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 <= x0 || y1 <= y0) throw new Error('Não foi possível gerar o PNG do logo.');
  const m = 12;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(largura, x1 + m); y1 = Math.min(altura, y1 + m);
  const f = document.createElement('canvas');
  f.width = x1 - x0; f.height = y1 - y0;
  f.getContext('2d')?.drawImage(c, x0, y0, f.width, f.height, 0, 0, f.width, f.height);
  const blob = await new Promise<Blob | null>((ok) => f.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Não foi possível gerar o PNG do logo.');
  return blob;
}

const MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
export const mesAtual = (d = new Date()) => MESES[d.getMonth()];

export interface CampanhaDeImpacto { id: string; nome: string; logo: (complemento: string) => ConfigLogo3D }
const campanha = (id: string, nome: string, textos: (m: string) => string[]): CampanhaDeImpacto => ({ id, nome, logo: (m) => molde(PADRAO, ...textos(m)) });

/** Campanhas prontas: só o texto, no modelo ouro vermelho. */
export const CAMPANHAS_DE_IMPACTO: CampanhaDeImpacto[] = [
  campanha('fecha-mes', 'Fecha Mês', (m) => ['FECHA MÊS', m || mesAtual()]),
  campanha('queima-de-estoque', 'Queima de Estoque', (m) => ['QUEIMA', 'DE ESTOQUE', m]),
  campanha('black-friday', 'Black Friday', (m) => ['BLACK', 'FRIDAY', m]),
  campanha('esquenta-black', 'Esquenta Black Friday', () => ['ESQUENTA', 'BLACK FRIDAY']),
  campanha('fim-de-semana', 'Fim de Semana da Economia', () => ['FIM DE SEMANA', 'DA ECONOMIA']),
  campanha('mega-saldao', 'Mega Saldão', (m) => ['MEGA', 'SALDÃO', m]),
  campanha('dia-de-economizar', 'O Dia de Economizar Chegou', () => ['O DIA DE', 'ECONOMIZAR', 'CHEGOU!']),
  campanha('aniversario', 'Aniversário', (m) => ['ANIVERSÁRIO', m || 'DE OFERTAS']),
  campanha('inauguracao', 'Inauguração', (m) => ['INAUGURAÇÃO', m]),
  campanha('so-hoje', 'Só Hoje', (m) => ['SÓ HOJE!', m]),
];
export const campanhaPorId = (id: string | null | undefined) => CAMPANHAS_DE_IMPACTO.find((c) => c.id === id) ?? null;

/** Endereço que o documento guarda: a receita do logo, desenhada na hora de mostrar. */
export const enderecoDoLogo3D = (cfg: ConfigLogo3D) => 'logo3d:' + encodeURIComponent(JSON.stringify(cfg));

export async function logoParaImagem(cfg: ConfigLogo3D, largura = 1600, altura = 1000): Promise<HTMLImageElement | null> {
  try {
    const blob = await logoParaPng(cfg, largura, altura);
    const url = URL.createObjectURL(blob);
    return await new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => ok(null);
      im.src = url;
    });
  } catch { return null; }
}
