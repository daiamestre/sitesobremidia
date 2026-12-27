// SOBRE MÍDIA STUDIO — MODELOS DE TEXTO DO SISTEMA (o texto editável do passo a passo, do editor e dos vídeos).
//
// F-440 (ordem do dono): ficam só 4 modelos: oferta amarela, letras arredondadas, OURO + VERMELHO 3D e PRATA 3D.
// Os dois de metal são 3D de verdade (Three.js), mas usam a MESMA montagem dos outros (letrasDeImagem.montarBloco):
// por isso aceitam cor, tamanho, cor da borda, fonte, alinhamento e quebra de linha, e o campo mostra o que o vídeo grava.
//
// Como encaixa no resto: desenhar.ts é SÍNCRONO, mas o render 3D é ASSÍNCRONO. Por isso pré-renderizamos em
// prepararDocumento (async) e guardamos a imagem no cache; na hora de desenhar (síncrono) é só um drawImage.
// Em Node (testes) não há WebGL → devolve null sem quebrar.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { desenharComLetras, medidaDe, montarBloco, MEDIDAS, type LetraMontada, type OpcoesDeLetras } from './letrasDeImagem';

// ---------- geometria/material de um modelo ----------
/** medidas em "em" da fonte (o tamanho com que o visual foi aprovado) */
export type OpcaoGeo = {
  prof: number; // profundidade da extrusão
  bevT: number; // espessura do bisel
  bevS: number; // tamanho do bisel
  bevSeg: number; // segmentos do bisel (quanto mais, mais redondo)
  bevO: number; // deslocamento do bisel
  curva: number; // segmentos de curva da letra
};

export type LuzModelo = { amb: number; key: number; top: number; fill: number; fillCor?: number };

export type EstiloTexto3D = {
  id: string;
  nome: string;
  cores: string[]; // cor por LINHA, cicla (linha 0 = cores[0], linha 1 = cores[1]); as cores escolhidas pelo user entram no lugar
  geo: OpcaoGeo;
  metal: { metalness: number; roughness: number; clearcoat: number; clearcoatRoughness: number; envMapIntensity: number; reflectivity?: number };
  luz: LuzModelo; // luzes do modelo (pouca luz = cor forte; muita luz = metal brilhoso)
  rotX: number;
  rotY: number;
  rotZ: number;
  exposure: number;
  vivo?: boolean; // cor cheia, sem reflexo de metal nem ajuste de exposição: a cor escolhida é a cor que aparece
  contorno?: string; // contorno próprio do modelo (letra cheia)
  letras?: string; // F-372: modelo com o alfabeto do dono (letras recortadas da imagem); com ela, não usa o motor 3D
  antigo?: true; // F-477: fora da lista de escolha; vale só para arte já salva
};

// --- modelo PLÁSTICO (aprovado pelo dono: SUPER azul + OFERTA laranja, letras infladas, itálicas, brilho de plástico) ---
const GEO_PLASTICO: OpcaoGeo = { prof: 0.5, bevT: 0.09, bevS: 0.085, bevSeg: 11, bevO: 0, curva: 12 };
const PLASTICO = { metalness: 0.0, roughness: 0.52, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 0.4, reflectivity: 0.4 };
const LUZ_PLASTICO: LuzModelo = { amb: 0.14, key: 1.05, top: 0.5, fill: 0.22, fillCor: 0xdfe7ff };

// --- modelo METAL (ouro/prata de alta definição) ---
const GEO_PADRAO: OpcaoGeo = { prof: 0.4, bevT: 0.11, bevS: 0.17, bevSeg: 14, bevO: -0.015, curva: 14 };
const METAL_PADRAO = { metalness: 1.0, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 1.7 };
const LUZ_METAL: LuzModelo = { amb: 0.4, key: 2.6, top: 1.2, fill: 1.6, fillCor: 0xfff0d0 };
/** Letra cheia, de cor viva e brilho de verniz: lê bem de longe na TV (o metal cromado lavava a cor). */
const LUZ_CHEIA: LuzModelo = { amb: 1.75, key: 1.55, top: 0.9, fill: 0.25, fillCor: 0xffffff };
const GEO_CHEIA = { prof: 0.42, bevT: 0.05, bevS: 0.028, bevSeg: 4, bevO: -0.028, curva: 8 };

/** Os MODELOS salvos. Escolher um aqui = letras idênticas às fotos, pra qualquer frase. */
export const ESTILOS_TEXTO_3D: EstiloTexto3D[] = [
  {
    id: 'oferta-amarela', // F-372: letras ORIGINAIS da imagem do dono (amarelo com vermelho; números brancos)
    nome: 'Oferta amarela (letras originais)',
    letras: 'oferta-amarela',
    cores: ['#ffd000'],
    geo: GEO_PLASTICO,
    metal: PLASTICO,
    luz: LUZ_PLASTICO,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    exposure: 1,
  },
  {
    id: 'letras-arredondadas', // F-436: 2º modelo do dono (letras redondas 3D: uma cor na letra, outra na borda)
    nome: 'Letras arredondadas (cor e borda)',
    letras: 'letras-arredondadas',
    cores: ['#ffffff'],
    geo: GEO_PLASTICO,
    metal: PLASTICO,
    luz: LUZ_PLASTICO,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    exposure: 1,
  },
  {
    id: 'prata-3d', antigo: true,
    nome: 'Texto prata 3D',
    cores: ['#f3f4f6'],
    geo: GEO_PADRAO,
    metal: METAL_PADRAO,
    luz: LUZ_METAL,
    rotX: -0.07,
    rotY: 0.035,
    rotZ: 0,
    exposure: 1.1,
  },
  {
    id: 'ouro-vermelho-3d', antigo: true,
    nome: 'Texto ouro vermelho 3D',
    cores: ['#ffbf2e', '#ff3b30'],
    geo: GEO_PADRAO,
    metal: METAL_PADRAO,
    luz: LUZ_METAL,
    rotX: -0.07,
    rotY: 0.035,
    rotZ: 0,
    exposure: 1.1,
  },
  {
    id: 'fogo-3d', antigo: true,
    nome: 'Texto de fogo 3D',
    cores: ['#ffb400', '#ff3000'],
    geo: GEO_CHEIA,
    metal: PLASTICO,
    vivo: true,
    luz: LUZ_CHEIA,
    rotX: -0.12,
    rotY: 0,
    rotZ: 0,
    exposure: 1.05,
    contorno: '#2a0500',
  },
  {
    id: 'ouro-3d', antigo: true,
    nome: 'Texto ouro 3D',
    cores: ['#ffbe00', '#ffffff'],
    geo: GEO_CHEIA,
    metal: PLASTICO,
    vivo: true,
    luz: LUZ_CHEIA,
    rotX: -0.12,
    rotY: 0,
    rotZ: 0,
    exposure: 1.05,
    contorno: '#2b1400',
  },
  {
    id: 'aco-3d', antigo: true,
    nome: 'Texto aço 3D',
    cores: ['#ffffff', '#ff7a00'],
    geo: GEO_CHEIA,
    metal: PLASTICO,
    vivo: true,
    luz: LUZ_CHEIA,
    rotX: -0.12,
    rotY: 0,
    rotZ: 0,
    exposure: 1.05,
    contorno: '#10151d',
  },
  {
    id: 'azul-3d', antigo: true,
    nome: 'Texto azul 3D',
    cores: ['#ffffff', '#12a0ff'],
    geo: GEO_CHEIA,
    metal: PLASTICO,
    vivo: true,
    luz: LUZ_CHEIA,
    rotX: -0.12,
    rotY: 0,
    rotZ: 0,
    exposure: 1.05,
    contorno: '#04122f',
  },
  {
    id: 'verde-3d', antigo: true,
    nome: 'Texto verde 3D',
    cores: ['#ffd400', '#ffffff'],
    geo: GEO_CHEIA,
    metal: PLASTICO,
    vivo: true,
    luz: LUZ_CHEIA,
    rotX: -0.12,
    rotY: 0,
    rotZ: 0,
    exposure: 1.05,
    contorno: '#043014',
  },
  {
    id: 'vermelho-3d', antigo: true,
    nome: 'Texto vermelho 3D',
    cores: ['#ffffff', '#ffd000'],
    geo: GEO_CHEIA,
    metal: PLASTICO,
    vivo: true,
    luz: LUZ_CHEIA,
    rotX: -0.12,
    rotY: 0,
    rotZ: 0,
    exposure: 1.05,
    contorno: '#5c0006',
  },
  {
    id: 'rosa-3d', antigo: true,
    nome: 'Texto rosa 3D',
    cores: ['#ffffff', '#ff2f92'],
    geo: GEO_CHEIA,
    metal: PLASTICO,
    vivo: true,
    luz: LUZ_CHEIA,
    rotX: -0.12,
    rotY: 0,
    rotZ: 0,
    exposure: 1.05,
    contorno: '#3d0626',
  },
  // F-477: os textos aprovados pelo dono (desenhados em textosAprovados.ts, com qualquer texto)
  { id: 'bold-3d', nome: 'Texto impacto 3D', letras: 'bold-3d', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'charlie', nome: 'Texto cômico listrado', letras: 'charlie', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'cinema-3d', nome: 'Texto cinema 3D', letras: 'cinema-3d', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'luz-3d', nome: 'Texto letreiro de luz', letras: 'luz-3d', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'pipoca', nome: 'Texto pipoca 3D', letras: 'pipoca', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'cursiva', nome: 'Texto cursivo 3D', letras: 'cursiva', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'fofinho', nome: 'Texto fofinho 3D', letras: 'fofinho', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'super-ouro', nome: 'Texto super ouro 3D', letras: 'super-ouro', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'bombom', nome: 'Texto bombom 3D', letras: 'bombom', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'ouro-real', nome: 'Texto ouro real 3D', letras: 'ouro-real', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'quadrinhos', nome: 'Texto quadrinhos 3D', letras: 'quadrinhos', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'aco-polido', nome: 'Texto aço polido 3D', letras: 'aco-polido', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'papel-3d', nome: 'Texto papel 3D', letras: 'papel-3d', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'neon', nome: 'Texto neon', letras: 'neon', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'brasa', nome: 'Texto fogo 3D', letras: 'brasa', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'leite', nome: 'Texto leite 3D', letras: 'leite', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
  { id: 'italico-limpo', nome: 'Texto itálico limpo', letras: 'italico-limpo', cores: ['#ffffff'], geo: GEO_PLASTICO, metal: PLASTICO, luz: LUZ_PLASTICO, rotX: 0, rotY: 0, rotZ: 0, exposure: 1 },
];

/** Modelos apagados do sistema (F-440): a arte salva com um deles abre com o modelo que ficou. */
const PRATEADOS = new Set(['metal-cromado', 'prata']);
export function modeloDeTextoAtual(id: string | undefined): string | undefined {
  if (!id || ESTILOS_TEXTO_3D.some((e) => e.id === id)) return id;
  return PRATEADOS.has(id) ? 'prata-3d' : 'ouro-vermelho-3d';
}
export function estiloTexto3D(id: string | undefined): EstiloTexto3D | undefined {
  const atual = modeloDeTextoAtual(id);
  return atual ? ESTILOS_TEXTO_3D.find((e) => e.id === atual) : undefined;
}

// ---------- ambiente só-navegador ----------
function temNavegador(): boolean {
  return typeof document !== 'undefined' && typeof WebGLRenderingContext !== 'undefined';
}

// ---------- traço da letra (JSON, Y pra baixo, maiúscula = 200) -> shapes (Y pra cima, maiúscula = 1) ----------
const POR_UNIDADE = 200;
const EM_EM_MAIUSCULAS = 1 / 0.7; // 1 "em" da Fredoka em alturas de maiúscula: mantém o relevo do visual aprovado

function shapesDoTraco(d: string): THREE.Shape[] {
  const sp = new THREE.ShapePath();
  let ax = NaN, ay = NaN; // ponto atual: ponto repetido quebra a face da letra (É, Ê)
  for (const [, c, nums] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const v = nums.trim().split(/[\s,]+/).filter(Boolean).map(Number).map((n, i) => (i % 2 ? -n : n) / POR_UNIDADE);
    if (v.length >= 2) {
      const [x, y] = v.slice(-2);
      if (c === 'L' && Math.abs(x - ax) < 1e-6 && Math.abs(y - ay) < 1e-6) continue;
      ax = x; ay = y;
    }
    if (c === 'M') sp.moveTo(v[0], v[1]);
    else if (c === 'L') sp.lineTo(v[0], v[1]);
    else if (c === 'Q') sp.quadraticCurveTo(v[0], v[1], v[2], v[3]);
    else if (c === 'C') sp.bezierCurveTo(v[0], v[1], v[2], v[3], v[4], v[5]);
    // Z: fecha sozinho
  }
  return sp.toShapes(false);
}

function matMetal(cor: string, m: EstiloTexto3D['metal']): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cor),
    metalness: m.metalness,
    roughness: m.roughness,
    clearcoat: m.clearcoat,
    clearcoatRoughness: m.clearcoatRoughness,
    envMapIntensity: m.envMapIntensity,
  });
  if (m.reflectivity !== undefined) mat.reflectivity = m.reflectivity;
  return mat;
}

// concat só das posições (ExtrudeGeometry é não-indexada) + recomputa normais — igual ao protótipo
function mesclar(geoms: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let total = 0;
  for (const g of geoms) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  let o = 0;
  for (const g of geoms) {
    const p = g.attributes.position.array as Float32Array;
    pos.set(p, o);
    o += p.length;
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return bg;
}

/** Cor de cada letra: frase principal, frases menores ou, com tudo do mesmo tamanho, uma cor por linha. */
export function corDaLetraDeMetal(l: Pick<LetraMontada, 'papel' | 'linha'>, est: EstiloTexto3D, op?: OpcoesDeLetras | null): string {
  const c1 = op?.cor || est.cores[0], c2 = op?.cor2 || est.cores[1] || c1;
  return l.papel === 's' || (l.papel === 'n' && l.linha % 2) ? c2 : c1;
}

type Pedaco = { d: string; w: number; h: number; l: LetraMontada };

/** Letras da mesma cor viram uma malha só. `gordura` = quanto a borda sai da letra (0 = a própria letra). */
/** Ponto dentro do contorno (par-ímpar). */
function dentro(x: number, y: number, pts: THREE.Vector2[]): boolean {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) r = !r;
  }
  return r;
}

/**
 * O three.js triangula a face da frente já encolhida pelo bevelOffset; em algumas letras (É, Ë)
 * isso cria um triângulo que tampa o vão da letra. Confere se todo triângulo da frente cai dentro da letra.
 */
export function frenteCerta(geo: THREE.BufferGeometry, forma: THREE.Shape, curva: number): boolean {
  const { shape, holes } = forma.extractPoints(curva);
  const pos = geo.getAttribute('position');
  let zmax = -Infinity;
  for (let i = 0; i < pos.count; i++) zmax = Math.max(zmax, pos.getZ(i));
  for (let i = 0; i + 2 < pos.count; i += 3) {
    if ([0, 1, 2].some((q) => Math.abs(pos.getZ(i + q) - zmax) > 1e-6)) continue;
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    if (!dentro(cx, cy, shape) || holes.some((h) => dentro(cx, cy, h))) return false;
  }
  return true;
}

function malha(ps: Pedaco[], cor: string, est: EstiloTexto3D, relevo: number, largura: number, altura: number, gordura: number): THREE.Mesh {
  const o = est.geo, esc = EM_EM_MAIUSCULAS, geoms: THREE.BufferGeometry[] = [], tons: number[] = [];
  for (const { d, w, h, l } of ps) {
    for (const sh of shapesDoTraco(d)) {
      // a borda fecha só os buracos pequenos (a, e); buraco grande (O, D) continua vazado, sem disco da cor da borda
      const forma = gordura ? new THREE.Shape(sh.getPoints(o.curva)) : sh;
      if (gordura) {
        const folga = (o.bevS * relevo * esc + gordura) * 2 + 0.06; // sobra abertura depois da borda engordar dos dois lados
        for (const h of sh.holes) {
          const bx = new THREE.Box2().setFromPoints(h.getPoints(o.curva));
          if (Math.min(bx.max.x - bx.min.x, bx.max.y - bx.min.y) > folga) forma.holes.push(new THREE.Path(h.getPoints(o.curva)));
        }
      }
      const opc = {
        depth: o.prof * esc,
        bevelEnabled: true,
        bevelThickness: (gordura ? 0.05 : o.bevT * relevo) * esc,
        bevelSize: o.bevS * relevo * esc + gordura,
        bevelSegments: gordura ? 5 : o.bevSeg,
        bevelOffset: o.bevO * esc,
        curveSegments: o.curva,
      };
      let geo = new THREE.ExtrudeGeometry(forma, opc);
      if (opc.bevelOffset && !frenteCerta(geo, forma, o.curva)) {
        // face errada: refaz sem encolher (a base fica do mesmo tamanho)
        geo.dispose();
        geo = new THREE.ExtrudeGeometry(forma, { ...opc, bevelOffset: 0, bevelSize: opc.bevelSize + opc.bevelOffset });
      }
      geo.scale(l.w / w, l.h / h, 1);
      geo.translate((l.x - largura / 2) / POR_UNIDADE, -(l.y - altura / 2) / POR_UNIDADE, gordura ? -0.16 : 0);
      geoms.push(geo);
      if (est.vivo && !gordura) tons.push(...degrade(geo, cor, l, altura));
    }
  }
  const junta = mesclar(geoms);
  geoms.forEach((g) => g.dispose());
  junta.computeVertexNormals();
  if (est.vivo) {
    if (gordura) return new THREE.Mesh(junta, new THREE.MeshBasicMaterial({ color: new THREE.Color(cor), toneMapped: false }));
    junta.setAttribute('color', new THREE.Float32BufferAttribute(tons, 3));
    return new THREE.Mesh(junta, new THREE.MeshPhongMaterial({ vertexColors: true, toneMapped: false, specular: 0x333333, shininess: 40 }));
  }
  return new THREE.Mesh(junta, matMetal(cor, gordura ? { ...est.metal, metalness: 0.55, roughness: 0.34, envMapIntensity: 0.9 } : est.metal));
}

/** Letra cheia: mais clara em cima e mais escura embaixo, linha por linha. */
function degrade(geo: THREE.BufferGeometry, cor: string, l: LetraMontada, altura: number): number[] {
  const base = new THREE.Color(cor), claro = base.clone().lerp(new THREE.Color('#ffffff'), 0.28), escuro = base.clone().multiplyScalar(0.62);
  const p = geo.attributes.position, topo = -(l.y - altura / 2) / POR_UNIDADE, alto = l.h / POR_UNIDADE, r: number[] = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, (topo - p.getY(i)) / alto));
    if (t < 0.5) c.copy(claro).lerp(base, t * 2); else c.copy(base).lerp(escuro, (t - 0.5) * 2);
    r.push(c.r, c.g, c.b);
  }
  return r;
}

// ---------- renderer singleton ----------
let REN: THREE.WebGLRenderer | null = null;
let ENV: THREE.Texture | null = null;

function obterRenderer(): THREE.WebGLRenderer {
  if (REN) return REN;
  REN = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  REN.toneMapping = THREE.ACESFilmicToneMapping;
  const pmrem = new THREE.PMREMGenerator(REN);
  ENV = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  return REN;
}

const SS = 2; // supersample

/** Render 3D de 1..N linhas num canvas 2D novo (a tela WebGL é reaproveitada). */
function renderizar(linhas: string[], est: EstiloTexto3D, w: number, h: number, op?: OpcoesDeLetras | null): HTMLCanvasElement | null {
  if (!temNavegador() || w <= 0 || h <= 0) return null;
  const m = medidaDe(est.id, op), b = montarBloco(linhas.map((l) => l.toUpperCase()), m, op);
  if (!b.letras.length) return null;
  const ren = obterRenderer();
  ren.setPixelRatio(SS);
  ren.setSize(w, h, false);
  ren.toneMappingExposure = est.exposure;

  const cena = new THREE.Scene();
  cena.environment = ENV;

  const lz = est.luz;
  cena.add(new THREE.AmbientLight(0xffffff, lz.amb));
  const key = new THREE.DirectionalLight(0xffffff, lz.key);
  key.position.set(-4, 7, 9);
  cena.add(key);
  const fill = new THREE.DirectionalLight(lz.fillCor ?? 0xffffff, lz.fill);
  fill.position.set(6, -2, 6);
  cena.add(fill);
  const top = new THREE.DirectionalLight(0xffffff, lz.top);
  top.position.set(0, 10, 4);
  cena.add(top);

  const bloco = new THREE.Group();
  const riscada = m.letras === MEDIDAS['letras-quadradas'].letras; // F-446: letra quadrada de metal riscado
  const relevo = m.letras === MEDIDAS[est.id].letras ? 1 : riscada ? 0.1 : 0.42; // F-448: a quadrada quase sem chanfro (o chanfro engordava e fechava o vão do É e do S); fonte grossa escolhida: menos relevo, para não entupir a letra
  const grupos = (corDe: (l: LetraMontada) => string) => {
    const r = new Map<string, Pedaco[]>();
    for (const l of b.letras) {
      const g = m.letras[l.ch];
      if (g?.d) r.set(corDe(l), [...(r.get(corDe(l)) ?? []), { d: g.d, w: g.w, h: g.h, l }]);
    }
    return r;
  };
  for (const [cor, ps] of grupos((l) => corDaLetraDeMetal(l, est, op))) bloco.add(malha(ps, cor, est, relevo, b.largura, b.altura, 0));
  // borda de outra cor (só quando o user escolhe: o modelo original não tem)
  const contorno = op?.contorno ?? est.contorno;
  if (contorno) for (const [cor, ps] of grupos((l) => (l.papel === 's' || (l.papel === 'n' && l.linha % 2) ? op?.contorno2 || contorno : contorno))) bloco.add(malha(ps, cor, est, relevo, b.largura, b.altura, est.vivo ? 0.15 : 0.085));
  bloco.rotation.x = est.rotX;
  bloco.rotation.y = est.rotY;
  bloco.rotation.z = est.rotZ;
  cena.add(bloco);

  // enquadra pelo tamanho montado (não pela malha): o texto tem o mesmo tamanho no campo, na prévia e no vídeo
  const k = Math.min(w / b.largura, h / b.altura) * POR_UNIDADE;
  const cam = new THREE.OrthographicCamera(-w / 2 / k, w / 2 / k, h / 2 / k, -h / 2 / k, -100, 100);
  cam.position.set(0, 0, 50);
  cam.lookAt(0, 0, 0);

  ren.render(cena, cam);

  // copia a tela WebGL (reaproveitada) pra um canvas 2D próprio
  const out = document.createElement('canvas');
  out.width = Math.round(w * SS);
  out.height = Math.round(h * SS);
  const g2 = out.getContext('2d')!;
  g2.drawImage(ren.domElement, 0, 0, out.width, out.height);
  const pronto = riscada ? metalRiscado(out) : out;

  // libera geometrias/materiais da cena
  bloco.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
  });

  return pronto;
}

/** F-446: acabamento da frase do vídeo de referência (Explosão de fogo): metal claro gasto, com riscos escuros na
 *  diagonal, contorno preto grosso e sombra escura embaixo. Os riscos são sempre os mesmos (sorteio com semente). */
function metalRiscado(src: HTMLCanvasElement): HTMLCanvasElement {
  const W = src.width, H = src.height, r = Math.max(2, Math.round(Math.min(W / 170, H / 52))); // F-448: contorno mais fino, a letra fica legível
  const tela = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const sil = tela(), sx = sil.getContext('2d')!;
  sx.drawImage(src, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, W, H);
  // letra: clareia o prata e passa os riscos só por cima dela
  const let_ = tela(), lx = let_.getContext('2d')!;
  // F-447 (v24): concreto claro gasto — manchas cinza irregulares, rachaduras escuras finas e lascas claras (sem riscos na diagonal)
  lx.filter = 'grayscale(1) brightness(1.6) contrast(0.95)'; lx.drawImage(src, 0, 0); lx.filter = 'none';
  lx.globalCompositeOperation = 'source-atop';
  let sem = 7;
  const sorte = () => ((sem = (sem * 16807) % 2147483647) - 1) / 2147483646;
  const mancha = (cx: number, cy: number, raio: number) => { // borrão de contorno irregular
    lx.beginPath();
    for (let k = 0; k < 9; k++) { const t = (k / 9) * Math.PI * 2, rr = raio * (0.5 + sorte() * 0.7); lx[k ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 0.8); }
    lx.closePath(); lx.fill();
  };
  const area = (W * H) / 1000;
  for (let i = 0; i < area * 0.5; i++) { lx.fillStyle = `rgba(105,105,110,${0.25 + sorte() * 0.35})`; mancha(sorte() * W, sorte() * H, r * (1.2 + sorte() * 3.2)); }
  for (let i = 0; i < area * 0.25; i++) { lx.fillStyle = `rgba(70,70,74,${0.3 + sorte() * 0.35})`; mancha(sorte() * W, sorte() * H, r * (0.15 + sorte() * 0.45)); } // buracos
  for (let i = 0; i < area * 0.035; i++) { // rachaduras (F-448: poucas, para não virar ruído dentro da letra): linha quebrada curta
    let x = sorte() * W, y = sorte() * H, ang = sorte() * Math.PI * 2;
    lx.strokeStyle = `rgba(40,40,44,${0.45 + sorte() * 0.4})`; lx.lineWidth = Math.max(1, r * (0.12 + sorte() * 0.2));
    lx.beginPath(); lx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { ang += (sorte() - 0.5) * 1.6; const c = r * (0.6 + sorte() * 1.4); x += Math.cos(ang) * c; y += Math.sin(ang) * c; lx.lineTo(x, y); }
    lx.stroke();
  }
  for (let i = 0; i < area * 0.25; i++) { lx.fillStyle = `rgba(255,255,255,${0.35 + sorte() * 0.4})`; mancha(sorte() * W, sorte() * H, r * (0.2 + sorte() * 0.6)); } // lascas claras
  const out = tela(), g = out.getContext('2d')!;
  g.save(); g.globalAlpha = 0.85; g.filter = `blur(${r * 1.2}px)`; g.drawImage(sil, r * 0.8, r * 2); g.restore(); // sombra
  for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; g.drawImage(sil, Math.cos(t) * r, Math.sin(t) * r); } // contorno
  g.drawImage(let_, 0, 0);
  return out;
}

// ---------- cache (imagem pronta por frase+estilo+tamanho) ----------
const CACHE = new Map<string, HTMLCanvasElement>();
const EM_VOO = new Map<string, Promise<HTMLCanvasElement | null>>();

export function chaveTexto3D(linhas: string[], estiloId: string, w: number, h: number, op?: OpcoesDeLetras | null): string {
  return `${estiloId}|${linhas.join('\u0001')}|${Math.round(w)}x${Math.round(h)}${op ? `|${JSON.stringify(op)}` : ''}`;
}

/** Pré-renderiza e guarda no cache (chamar no prepararDocumento, que é async). */
export async function prepararTexto3D(linhas: string[], estiloId: string, w: number, h: number, op?: OpcoesDeLetras | null): Promise<void> {
  const est = estiloTexto3D(estiloId);
  if (!est || w <= 0 || h <= 0) return;
  if (est.letras ? typeof document === 'undefined' : !temNavegador()) return;
  const chave = chaveTexto3D(linhas, est.id, w, h, op);
  if (CACHE.has(chave) || EM_VOO.has(chave)) {
    await EM_VOO.get(chave);
    return;
  }
  const p = (est.letras ? desenharComLetras(linhas, est.letras, w, h, SS, op) : Promise.resolve().then(() => renderizar(linhas, est, w, h, op))).catch(() => null);
  EM_VOO.set(chave, p);
  const canvas = await p;
  EM_VOO.delete(chave);
  if (canvas) CACHE.set(chave, canvas);
}

/** Pega do cache (síncrono, pra usar no desenhar). Retorna null se ainda não pronto. */
export function texto3DPronto(linhas: string[], estiloId: string, w: number, h: number, op?: OpcoesDeLetras | null): HTMLCanvasElement | null {
  return CACHE.get(chaveTexto3D(linhas, modeloDeTextoAtual(estiloId) ?? estiloId, w, h, op)) ?? null;
}

/** Desenho na hora (sem esperar): para as telas que pintam a frase de uma vez. Só os modelos de metal; null sem WebGL. */
export function textoDeMetalNaHora(linhas: string[], estiloId: string, w: number, h: number, op?: OpcoesDeLetras | null): HTMLCanvasElement | null {
  const est = estiloTexto3D(estiloId);
  if (!est || est.letras) return null;
  const chave = chaveTexto3D(linhas, est.id, w, h, op), pronto = CACHE.get(chave);
  if (pronto) return pronto;
  try {
    const cv = renderizar(linhas, est, w, h, op);
    if (cv) CACHE.set(chave, cv);
    return cv;
  } catch { return null; }
}
