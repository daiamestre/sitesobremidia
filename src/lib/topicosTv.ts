// Tópicos para TV — dados e regras puras (sem React) da página /workspace/topicos.
// Tudo fica no navegador (localStorage); não há tabela nem migração.

export type Alinhamento = 'esquerda' | 'centro' | 'direita';
export type ModoExibicao = 'um' | 'acumulado';

export interface Topico {
  id: string;
  texto: string;
  subtitulo: string;
  notas: string;
  cor: string;
  fundo: string;
  tamanho: number; // % da largura da tela (4 a 14)
  alinhamento: Alinhamento;
  negrito: boolean;
}

export interface Apresentacao {
  id: string;
  nome: string;
  topicos: Topico[];
  modo: ModoExibicao;
  mostrarNumero: boolean;
  atualizadoEm: number;
}

export interface EstadoTopicos {
  apresentacoes: Apresentacao[];
  atualId: string;
}

export const CHAVE_TOPICOS = 'sobremidia.topicosTv.v1';
export const CANAL_TOPICOS = 'sobremidia-topicos';
export const TAMANHO_MIN = 4;
export const TAMANHO_MAX = 14;

export const PALETA: { nome: string; cor: string; fundo: string }[] = [
  { nome: 'Branco', cor: '#ffffff', fundo: '#0b0b10' },
  { nome: 'Amarelo', cor: '#facc15', fundo: '#0b0b10' },
  { nome: 'Ciano', cor: '#22d3ee', fundo: '#06131f' },
  { nome: 'Verde', cor: '#4ade80', fundo: '#04200f' },
  { nome: 'Laranja', cor: '#fb923c', fundo: '#1c0e04' },
  { nome: 'Rosa', cor: '#f472b6', fundo: '#200a18' },
  { nome: 'Vermelho', cor: '#f87171', fundo: '#200707' },
  { nome: 'Roxo', cor: '#c084fc', fundo: '#140a26' },
  { nome: 'Azul', cor: '#60a5fa', fundo: '#07122b' },
  { nome: 'Preto no branco', cor: '#0b0b10', fundo: '#ffffff' },
  { nome: 'Preto no amarelo', cor: '#111111', fundo: '#facc15' },
  { nome: 'Branco no azul', cor: '#ffffff', fundo: '#1d4ed8' },
];

export function novoId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch { /* segue */ }
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Cada tópico novo ganha a próxima cor da paleta, para cada texto ter a sua cor. */
export function novoTopico(posicao: number, texto = ''): Topico {
  const p = PALETA[((posicao % PALETA.length) + PALETA.length) % PALETA.length];
  return { id: novoId(), texto, subtitulo: '', notas: '', cor: p.cor, fundo: p.fundo, tamanho: 9, alinhamento: 'centro', negrito: true };
}

export function novaApresentacao(nome = 'Nova apresentação', topicos: Topico[] = [novoTopico(0)]): Apresentacao {
  return { id: novoId(), nome, topicos, modo: 'um', mostrarNumero: true, atualizadoEm: Date.now() };
}

export function exemplo(): EstadoTopicos {
  const textos: [string, string, string][] = [
    ['Quem somos', 'Sobre Mídia: telas que vendem', 'Contar a história da empresa em 1 minuto.'],
    ['Como funciona', 'Sua marca na TV do comércio, o dia todo', 'Mostrar o painel e uma tela ao vivo.'],
    ['Resultados', 'Mais gente vendo, mais gente comprando', 'Citar um cliente real e o antes e depois.'],
    ['Vamos começar?', 'Fale com a gente hoje', 'Abrir para perguntas.'],
  ];
  const a = novaApresentacao(
    'Exemplo de palestra',
    textos.map(([t, s, n], i) => ({ ...novoTopico(i, t), subtitulo: s, notas: n })),
  );
  return { apresentacoes: [a], atualId: a.id };
}

const COR_OK = /^#[0-9a-fA-F]{6}$/;

function limparTopico(x: unknown, i: number): Topico | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const base = novoTopico(i);
  const tam = Number(o.tamanho);
  return {
    id: typeof o.id === 'string' && o.id ? o.id : base.id,
    texto: typeof o.texto === 'string' ? o.texto.slice(0, 2000) : '',
    subtitulo: typeof o.subtitulo === 'string' ? o.subtitulo.slice(0, 2000) : '',
    notas: typeof o.notas === 'string' ? o.notas.slice(0, 5000) : '',
    cor: typeof o.cor === 'string' && COR_OK.test(o.cor) ? o.cor : base.cor,
    fundo: typeof o.fundo === 'string' && COR_OK.test(o.fundo) ? o.fundo : base.fundo,
    tamanho: Number.isFinite(tam) ? Math.min(TAMANHO_MAX, Math.max(TAMANHO_MIN, tam)) : base.tamanho,
    alinhamento: o.alinhamento === 'esquerda' || o.alinhamento === 'direita' ? o.alinhamento : 'centro',
    negrito: o.negrito !== false,
  };
}

export function limparApresentacao(x: unknown): Apresentacao | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const topicos = Array.isArray(o.topicos)
    ? o.topicos.slice(0, 500).map(limparTopico).filter((t): t is Topico => !!t)
    : [];
  return {
    id: typeof o.id === 'string' && o.id ? o.id : novoId(),
    nome: typeof o.nome === 'string' && o.nome.trim() ? o.nome.slice(0, 120) : 'Apresentação',
    topicos,
    modo: o.modo === 'acumulado' ? 'acumulado' : 'um',
    mostrarNumero: o.mostrarNumero !== false,
    atualizadoEm: Number(o.atualizadoEm) || Date.now(),
  };
}

export function limparEstado(x: unknown): EstadoTopicos | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.apresentacoes)) return null;
  const apresentacoes = o.apresentacoes.map(limparApresentacao).filter((a): a is Apresentacao => !!a);
  if (!apresentacoes.length) return null;
  const atualId = apresentacoes.some((a) => a.id === o.atualId) ? String(o.atualId) : apresentacoes[0].id;
  return { apresentacoes, atualId };
}

export function carregar(): EstadoTopicos {
  try {
    const bruto = localStorage.getItem(CHAVE_TOPICOS);
    if (bruto) {
      const e = limparEstado(JSON.parse(bruto));
      if (e) return e;
    }
  } catch { /* sem armazenamento: usa o exemplo */ }
  return exemplo();
}

export function salvar(e: EstadoTopicos): boolean {
  try {
    localStorage.setItem(CHAVE_TOPICOS, JSON.stringify(e));
    return true;
  } catch {
    return false;
  }
}

/** Move o item de `de` para `para` (índices), devolvendo uma lista nova. */
export function mover<T>(lista: T[], de: number, para: number): T[] {
  if (de === para || de < 0 || para < 0 || de >= lista.length || para >= lista.length) return lista;
  const nova = [...lista];
  const [item] = nova.splice(de, 1);
  nova.splice(para, 0, item);
  return nova;
}

export function duplicarTopico(t: Topico): Topico {
  return { ...t, id: novoId() };
}

export function duplicarApresentacao(a: Apresentacao): Apresentacao {
  return { ...a, id: novoId(), nome: `${a.nome} (cópia)`, topicos: a.topicos.map(duplicarTopico), atualizadoEm: Date.now() };
}

/** Uma linha por tópico vira um tópico; linhas vazias são puladas; "1." / "-" no começo saem. */
export function topicosDeTexto(texto: string, inicio: number): Topico[] {
  return texto
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:\d+\s*[.)\-:]|[-•*])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 200)
    .map((l, i) => novoTopico(inicio + i, l));
}

export function textoDoTopico(t: Topico, n: number): string {
  return [`${n}. ${t.texto.trim()}`, t.subtitulo.trim()].filter((l) => l && l !== `${n}.`).join('\n');
}

export function textoDaSequencia(a: Apresentacao): string {
  return a.topicos.map((t, i) => textoDoTopico(t, i + 1)).join('\n\n');
}

export function formatarTempo(seg: number): string {
  const s = Math.max(0, Math.floor(seg));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const dois = (v: number) => String(v).padStart(2, '0');
  return h ? `${h}:${dois(m)}:${dois(r)}` : `${dois(m)}:${dois(r)}`;
}

/** Contraste simples para o número do tópico ficar legível sobre a cor do texto. */
export function corLegivelSobre(hex: string): string {
  const v = COR_OK.test(hex) ? hex : '#000000';
  const r = parseInt(v.slice(1, 3), 16);
  const g = parseInt(v.slice(3, 5), 16);
  const b = parseInt(v.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? '#0b0b10' : '#ffffff';
}
