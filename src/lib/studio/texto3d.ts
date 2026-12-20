// SOBRE MÍDIA STUDIO — MOTOR 3D REAL (Three.js). O dono aprovou este visual no protótipo:
// letras infladas, bisel redondo e grosso, metal de alta definição, idênticas às fotos de referência.
//
// A IDEIA (pedido do dono): o estilo 3D é SALVO como MODELO. O usuário escolhe um modelo
// ('super-ofertas', 'ouro', 'prata'...), escreve QUALQUER frase, e as letras saem iguais às da imagem —
// sem ter de reabrir o motor de criação toda vez. Aqui mora o motor + os modelos + o cache.
//
// Como encaixa no resto: desenhar.ts é SÍNCRONO, mas o render 3D e a fonte são ASSÍNCRONOS.
// Por isso pré-renderizamos em prepararDocumento (async) e guardamos a imagem no cache; na hora de
// desenhar (síncrono) é só um drawImage. Em Node (testes) não há WebGL → devolve null sem quebrar.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as opentypeNS from 'opentype.js';
import { desenharComLetras, type OpcoesDeLetras } from './letrasDeImagem';

const opentype = ((opentypeNS as unknown as { default?: unknown }).default ?? opentypeNS) as {
  parse(buf: ArrayBuffer): FonteOT;
};

type FonteOT = {
  unitsPerEm: number;
  charToGlyph(ch: string): {
    advanceWidth: number;
    getPath(x: number, y: number, size: number): { commands: ComandoPath[] };
  };
};
type ComandoPath = { type: string; x: number; y: number; x1?: number; y1?: number; x2?: number; y2?: number };

// ---------- geometria/material de um modelo ----------
export type OpcaoGeo = {
  prof: number; // profundidade da extrusão
  bevT: number; // espessura do bisel
  bevS: number; // tamanho do bisel
  bevSeg: number; // segmentos do bisel (quanto mais, mais redondo)
  bevO: number; // deslocamento do bisel
  curva: number; // segmentos de curva da letra
  kern: number; // espaço extra entre letras (em "em")
  espaco: number; // largura do espaço " " (em "em")
};

export type LuzModelo = { amb: number; key: number; top: number; fill: number; fillCor?: number };

export type EstiloTexto3D = {
  id: string;
  nome: string;
  cores: string[]; // cor por LINHA, cicla (linha 0 = cores[0], linha 1 = cores[1], ...)
  geo: OpcaoGeo;
  metal: { metalness: number; roughness: number; clearcoat: number; clearcoatRoughness: number; envMapIntensity: number; reflectivity?: number };
  luz: LuzModelo; // luzes do modelo (pouca luz = cor forte; muita luz = metal brilhoso)
  ital: number; // itálico (shear): 0 = reto, 0.2 = inclinado como as fotos de oferta
  rotX: number;
  rotY: number;
  rotZ: number;
  exposure: number;
  margem: number; // margem do enquadramento (1 = colado, 1.14 = folga)
  letras?: string; // F-372: modelo com o alfabeto do dono (letras recortadas da imagem); com ela, não usa o motor 3D
};

// --- modelo PLÁSTICO (aprovado pelo dono: SUPER azul + OFERTA laranja, letras infladas, itálicas, brilho de plástico) ---
const GEO_PLASTICO: OpcaoGeo = { prof: 0.5, bevT: 0.09, bevS: 0.085, bevSeg: 11, bevO: 0, curva: 12, kern: 0.012, espaco: 0.33 };
const PLASTICO = { metalness: 0.0, roughness: 0.52, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 0.4, reflectivity: 0.4 };
const LUZ_PLASTICO: LuzModelo = { amb: 0.14, key: 1.05, top: 0.5, fill: 0.22, fillCor: 0xdfe7ff };

// --- modelo METAL (ouro/prata de alta definição) ---
const GEO_PADRAO: OpcaoGeo = { prof: 0.4, bevT: 0.11, bevS: 0.17, bevSeg: 14, bevO: -0.015, curva: 14, kern: 0.01, espaco: 0.33 };
const METAL_PADRAO = { metalness: 1.0, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 1.7 };
const LUZ_METAL: LuzModelo = { amb: 0.4, key: 2.6, top: 1.2, fill: 1.6, fillCor: 0xfff0d0 };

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
    ital: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    exposure: 1,
    margem: 1,
  },
  {
    id: 'letras-arredondadas', // F-436: 2º modelo do dono (letras redondas 3D: uma cor na letra, outra na borda)
    nome: 'Letras arredondadas (cor e borda)',
    letras: 'letras-arredondadas',
    cores: ['#ffffff'],
    geo: GEO_PLASTICO,
    metal: PLASTICO,
    luz: LUZ_PLASTICO,
    ital: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    exposure: 1,
    margem: 1,
  },
  {
    id: 'super-ofertas',
    nome: 'Super Ofertas (azul + laranja)',
    cores: ['#1a2cc8', '#f26a0a'],
    geo: GEO_PLASTICO,
    metal: PLASTICO,
    luz: LUZ_PLASTICO,
    ital: 0.2,
    rotX: -0.08,
    rotY: 0.05,
    rotZ: 0.015,
    exposure: 0.82,
    margem: 1.12,
  },
  {
    id: 'ouro-3d',
    nome: 'Ouro 3D',
    cores: ['#ffbf2e'],
    geo: GEO_PADRAO,
    metal: METAL_PADRAO,
    luz: LUZ_METAL,
    ital: 0,
    rotX: -0.07,
    rotY: 0.035,
    rotZ: 0,
    exposure: 1.12,
    margem: 1.14,
  },
  {
    id: 'prata-3d',
    nome: 'Prata 3D',
    cores: ['#f3f4f6'],
    geo: GEO_PADRAO,
    metal: METAL_PADRAO,
    luz: LUZ_METAL,
    ital: 0,
    rotX: -0.07,
    rotY: 0.035,
    rotZ: 0,
    exposure: 1.1,
    margem: 1.14,
  },
  {
    id: 'ouro-vermelho-3d',
    nome: 'Ouro + Vermelho 3D',
    cores: ['#ffbf2e', '#ff3b30'],
    geo: GEO_PADRAO,
    metal: METAL_PADRAO,
    luz: LUZ_METAL,
    ital: 0,
    rotX: -0.07,
    rotY: 0.035,
    rotZ: 0,
    exposure: 1.1,
    margem: 1.14,
  },
];

export function estiloTexto3D(id: string | undefined): EstiloTexto3D | undefined {
  return id ? ESTILOS_TEXTO_3D.find((e) => e.id === id) : undefined;
}

// ---------- ambiente só-navegador ----------
function temNavegador(): boolean {
  return typeof document !== 'undefined' && typeof WebGLRenderingContext !== 'undefined';
}

// ---------- fonte (parse uma vez) ----------
let FONTE: FonteOT | null = null;
let fontePromessa: Promise<FonteOT> | null = null;

async function carregarFonte(): Promise<FonteOT> {
  if (FONTE) return FONTE;
  if (fontePromessa) return fontePromessa;
  fontePromessa = (async () => {
    const tentativas = ['/studio/fontes/Fredoka.ttf', '/public/studio/fontes/Fredoka.ttf'];
    let buf: ArrayBuffer | null = null;
    for (const url of tentativas) {
      try {
        const r = await fetch(url);
        if (r.ok) {
          buf = await r.arrayBuffer();
          break;
        }
      } catch {
        /* tenta a próxima */
      }
    }
    if (!buf) throw new Error('Fredoka.ttf não encontrada');
    FONTE = opentype.parse(buf);
    return FONTE;
  })();
  return fontePromessa;
}

// ---------- glifo -> shapes (em "em", Y pra cima) ----------
function glifoShapes(ch: string): { shapes: THREE.Shape[]; adv: number } {
  const font = FONTE!;
  const g = font.charToGlyph(ch);
  const path = g.getPath(0, 0, 1); // Y pra baixo
  const sp = new THREE.ShapePath();
  for (const c of path.commands) {
    if (c.type === 'M') sp.moveTo(c.x, -c.y);
    else if (c.type === 'L') sp.lineTo(c.x, -c.y);
    else if (c.type === 'C') sp.bezierCurveTo(c.x1!, -c.y1!, c.x2!, -c.y2!, c.x, -c.y);
    else if (c.type === 'Q') sp.quadraticCurveTo(c.x1!, -c.y1!, c.x, -c.y);
    // Z: fecha sozinho
  }
  return { shapes: sp.toShapes(false), adv: g.advanceWidth / font.unitsPerEm };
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

// uma linha de texto -> grupo 3D (com userData.largura)
function linha3D(texto: string, cor: string, est: EstiloTexto3D): THREE.Group {
  const grupo = new THREE.Group();
  const geoms: THREE.BufferGeometry[] = [];
  const o = est.geo;
  // shear (itálico): x' = x + k*y — inclina as letras como nas fotos de oferta
  const shear = est.ital ? new THREE.Matrix4().set(1, est.ital, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1) : null;
  let x = 0;
  for (const ch of texto) {
    if (ch === ' ') {
      x += o.espaco;
      continue;
    }
    const { shapes, adv } = glifoShapes(ch);
    for (const sh of shapes) {
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: o.prof,
        bevelEnabled: true,
        bevelThickness: o.bevT,
        bevelSize: o.bevS,
        bevelSegments: o.bevSeg,
        bevelOffset: o.bevO,
        curveSegments: o.curva,
      });
      if (shear) geo.applyMatrix4(shear);
      geo.translate(x, 0, 0);
      geoms.push(geo);
    }
    x += adv + o.kern;
  }
  const merged = mesclar(geoms);
  merged.computeVertexNormals();
  const mesh = new THREE.Mesh(merged, matMetal(cor, est.metal));
  grupo.add(mesh);
  grupo.userData.largura = x;
  return grupo;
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
async function renderizar(linhas: string[], est: EstiloTexto3D, w: number, h: number): Promise<HTMLCanvasElement | null> {
  if (!temNavegador()) return null;
  await carregarFonte();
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
  const n = linhas.length;
  // empilha as linhas: primeira em cima. Passo vertical ~1.14, centralizado em 0.
  const passo = 1.14;
  linhas.forEach((txt, i) => {
    const cor = est.cores[i % est.cores.length];
    const g = linha3D(txt.toUpperCase(), cor, est);
    g.position.x = -(g.userData.largura as number) / 2;
    g.position.y = (n - 1 - i) * passo - ((n - 1) * passo) / 2;
    bloco.add(g);
  });
  bloco.rotation.x = est.rotX;
  bloco.rotation.y = est.rotY;
  bloco.rotation.z = est.rotZ;
  cena.add(bloco);

  // enquadra TODO o bloco com margem, sem cortar
  const box = new THREE.Box3().setFromObject(bloco);
  const ctr = box.getCenter(new THREE.Vector3());
  const sz = box.getSize(new THREE.Vector3());
  const aspect = w / h;
  let hw = (sz.x / 2) * est.margem;
  let hh = (sz.y / 2) * est.margem;
  if (hw / hh < aspect) hw = hh * aspect;
  else hh = hw / aspect;
  const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, -100, 100);
  cam.position.set(ctr.x, ctr.y, 50);
  cam.lookAt(ctr.x, ctr.y, 0);

  ren.render(cena, cam);

  // copia a tela WebGL (reaproveitada) pra um canvas 2D próprio
  const out = document.createElement('canvas');
  out.width = Math.round(w * SS);
  out.height = Math.round(h * SS);
  const g2 = out.getContext('2d')!;
  g2.drawImage(ren.domElement, 0, 0, out.width, out.height);

  // libera geometrias/materiais da cena
  bloco.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
  });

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
  const chave = chaveTexto3D(linhas, estiloId, w, h, est.letras ? op : null);
  if (CACHE.has(chave) || EM_VOO.has(chave)) {
    await EM_VOO.get(chave);
    return;
  }
  const p = (est.letras ? desenharComLetras(linhas, est.letras, w, h, SS, op) : renderizar(linhas, est, w, h)).catch(() => null);
  EM_VOO.set(chave, p);
  const canvas = await p;
  EM_VOO.delete(chave);
  if (canvas) CACHE.set(chave, canvas);
}

/** Pega do cache (síncrono, pra usar no desenhar). Retorna null se ainda não pronto. */
export function texto3DPronto(linhas: string[], estiloId: string, w: number, h: number, op?: OpcoesDeLetras | null): HTMLCanvasElement | null {
  return CACHE.get(chaveTexto3D(linhas, estiloId, w, h, estiloTexto3D(estiloId)?.letras ? op : null)) ?? null;
}
