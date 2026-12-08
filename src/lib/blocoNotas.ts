// Bloco de notas salvo no SOBRE MÍDIA — regras puras (limpeza do HTML da nota).
// A nota guarda o HTML do editor (cores, tamanhos, negrito, tópicos). Antes de mostrar ou salvar,
// fica só o que é seguro: nada de script, link, evento ou imagem. A ESTRUTURA fica igual (títulos, parágrafos,
// tópicos, citações, linhas, tabelas, recuos e quebras), para a nota abrir do jeito que estava no navegador.

const TAGS_OK = new Set([
  'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SUB', 'SUP', 'MARK', 'CODE', 'BR', 'DIV', 'P', 'OL', 'UL', 'LI', 'FONT',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'HR', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH',
]);
// Blocos que o editor não usa, mas que separam o texto (colado de outro lugar): viram <div> para não grudar as linhas.
const TAGS_BLOCO = new Set([
  'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'MAIN', 'ASIDE', 'NAV', 'FIGURE', 'FIGCAPTION', 'ADDRESS', 'CENTER',
  'DL', 'DT', 'DD', 'DETAILS', 'SUMMARY', 'CAPTION', 'BODY', 'HTML', 'LISTING', 'XMP',
]);
const TAGS_FORA = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'SVG', 'MATH', 'TEMPLATE', 'NOSCRIPT', 'FORM', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'IMG', 'VIDEO', 'AUDIO', 'TITLE', 'HEAD']);
const ESTILOS_OK = [
  'color', 'background-color', 'font-size', 'font-weight', 'font-style', 'text-decoration', 'text-align',
  'line-height', 'text-indent', 'margin-left', 'padding-left', 'white-space',
];
export const TAMANHO_MAX_NOTA = 2_000_000;

function limparEstilo(el: HTMLElement): string {
  const partes: string[] = [];
  for (const p of ESTILOS_OK) {
    const v = el.style.getPropertyValue(p).trim();
    if (v && !/url\(|expression|javascript:|[;{}<>]/i.test(v)) partes.push(`${p}: ${v}`);
  }
  return partes.join('; ');
}

function limparNo(no: Node, doc: Document): Node | null {
  if (no.nodeType === 3) return doc.createTextNode(no.textContent ?? '');
  if (no.nodeType !== 1) return null;
  const el = no as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (TAGS_FORA.has(tag)) return null;
  const filhos = Array.from(el.childNodes).map((f) => limparNo(f, doc)).filter((f): f is Node => !!f);
  if (TAGS_BLOCO.has(tag)) {
    const div = doc.createElement('div');
    filhos.forEach((f) => div.appendChild(f));
    return div;
  }
  if (!TAGS_OK.has(tag)) {
    const frag = doc.createDocumentFragment();
    filhos.forEach((f) => frag.appendChild(f));
    return frag;
  }
  const novo = doc.createElement(tag === 'FONT' ? 'span' : tag.toLowerCase());
  for (const at of ['colspan', 'rowspan']) {
    const v = el.getAttribute(at);
    if (v && /^[0-9]{1,3}$/.test(v)) novo.setAttribute(at, v);
  }
  const estilo = limparEstilo(el);
  const cor = tag === 'FONT' ? el.getAttribute('color') : null;
  if (cor && /^#?[0-9a-z]{3,20}$/i.test(cor)) novo.style.color = cor;
  if (estilo) novo.setAttribute('style', (novo.getAttribute('style') ? novo.getAttribute('style') + '; ' : '') + estilo);
  filhos.forEach((f) => novo.appendChild(f));
  return novo;
}

/** Devolve só o HTML seguro que o editor de notas sabe produzir. */
export function limparHtmlNota(html: string): string {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const saida = doc.createElement('div');
  Array.from(doc.body.childNodes).forEach((f) => {
    const l = limparNo(f, doc);
    if (l) saida.appendChild(l);
  });
  return saida.innerHTML;
}

/** Nome mostrado na lista: aparado, até 120 letras, nunca vazio. */
export function nomeDaNota(nome: string): string {
  const n = (nome ?? '').trim().slice(0, 120);
  return n || 'Nota sem nome';
}

/** Primeira linha do texto da nota, para sugerir o nome. */
export function sugerirNome(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${(html ?? '').replace(/<(br|hr|\/div|\/p|\/li|\/h[1-6]|\/blockquote|\/pre|\/tr|\/td|\/th)\b[^>]*>/gi, '\n$&')}</body>`, 'text/html');
  const linha = (doc.body.textContent ?? '').split('\n').map((l) => l.replace(/\u200b/g, '').trim()).find(Boolean) ?? '';
  return linha.slice(0, 60);
}

// ── Tela inicial do bloco: pastas, segmentos de data, busca e ordem ──

export type NotaResumo = {
  id: string; nome: string; pasta_id: string | null; fixada: boolean;
  criado_em: string; atualizado_em: string; aberto_em: string | null; tamanho: number; resumo: string;
};
export type SegmentoData = 'todas' | 'hoje' | '7d' | '30d' | 'antigas';
export type OrdemNotas = 'recentes' | 'nome' | 'criacao';
export type FiltroPasta = 'todas' | 'fixadas' | 'sem' | string;

const DIA = 86_400_000;
const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Em que faixa de data a nota cai (pela última edição). */
export function segmentoDaData(iso: string, agora = new Date()): Exclude<SegmentoData, 'todas'> {
  const t = new Date(iso).getTime();
  const hoje = inicioDoDia(agora);
  if (t >= hoje) return 'hoje';
  if (t >= hoje - 6 * DIA) return '7d';
  if (t >= hoje - 29 * DIA) return '30d';
  return 'antigas';
}

/** A nota entra no segmento escolhido? "7 dias" inclui hoje; "30 dias" inclui os 7. */
export function dentroDoSegmento(iso: string, seg: SegmentoData, agora = new Date()): boolean {
  if (seg === 'todas') return true;
  const s = segmentoDaData(iso, agora);
  if (seg === 'hoje') return s === 'hoje';
  if (seg === '7d') return s === 'hoje' || s === '7d';
  if (seg === '30d') return s !== 'antigas';
  return s === 'antigas';
}

const semAcento = (t: string) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Filtra por pasta, segmento de data e busca (nome e texto, sem ligar para acento). */
export function filtrarNotas(notas: NotaResumo[], f: { pasta: FiltroPasta; segmento: SegmentoData; busca: string }, agora = new Date()): NotaResumo[] {
  const termos = semAcento(f.busca).split(/\s+/).filter(Boolean);
  return notas.filter((n) => {
    if (f.pasta === 'fixadas' && !n.fixada) return false;
    if (f.pasta === 'sem' && n.pasta_id) return false;
    if (f.pasta !== 'todas' && f.pasta !== 'fixadas' && f.pasta !== 'sem' && n.pasta_id !== f.pasta) return false;
    if (!dentroDoSegmento(n.atualizado_em, f.segmento, agora)) return false;
    if (!termos.length) return true;
    const alvo = semAcento(`${n.nome} ${n.resumo}`);
    return termos.every((t) => alvo.includes(t));
  });
}

/** Fixadas primeiro; depois pela ordem escolhida. */
export function ordenarNotas(notas: NotaResumo[], ordem: OrdemNotas): NotaResumo[] {
  const t = (s: string) => new Date(s).getTime();
  return [...notas].sort((a, b) => {
    if (a.fixada !== b.fixada) return a.fixada ? -1 : 1;
    if (ordem === 'nome') return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
    if (ordem === 'criacao') return t(b.criado_em) - t(a.criado_em);
    return t(b.atualizado_em) - t(a.atualizado_em);
  });
}

/** As últimas notas abertas (mais recente primeiro). */
export function abertasRecentes(notas: NotaResumo[], qtd = 5): NotaResumo[] {
  return notas.filter((n) => n.aberto_em).sort((a, b) => new Date(b.aberto_em!).getTime() - new Date(a.aberto_em!).getTime()).slice(0, qtd);
}

/** "agora", "há 5 min", "hoje 14:30", "ontem 09:10", "12/03/26". */
export function quandoCurto(iso: string, agora = new Date()): string {
  const d = new Date(iso);
  const min = Math.floor((agora.getTime() - d.getTime()) / 60_000);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const dias = Math.round((inicioDoDia(agora) - inicioDoDia(d)) / DIA);
  if (dias === 0) return `hoje ${hora}`;
  if (dias === 1) return `ontem ${hora}`;
  if (dias < 7) return `há ${dias} dias`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

// ── Nota do /bloco.html (guardada só no navegador) levada para o sistema ──

export const CHAVE_BLOCO_LOCAL = 'sobremidia.blocoTv.v1';
export const CHAVE_BLOCO_IMPORTADO = 'sobremidia.blocoTv.importado';

/** Impressão digital curta do texto, para saber se a nota local mudou desde a última ida ao sistema. */
export function hashTexto(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + ':' + s.length;
}

/** A nota local do bloco precisa ir (ou voltar) para o sistema? Devolve o conteúdo limpo e a nota já criada antes, se houver. */
export function notaLocalPendente(local: string | null, marca: string | null): { conteudo: string; hash: string; idAnterior: string | null } | null {
  const conteudo = limparHtmlNota(local ?? '');
  if (!sugerirNome(conteudo)) return null;
  const hash = hashTexto(conteudo);
  let anterior: { id?: unknown; hash?: unknown } = {};
  try { anterior = JSON.parse(marca ?? '{}') ?? {}; } catch { anterior = {}; }
  if (anterior.hash === hash) return null;
  return { conteudo, hash, idAnterior: typeof anterior.id === 'string' ? anterior.id : null };
}

// ── Voz: achar na nota a frase (ou tópico) que a pessoa falou ──

const PALAVRAS_VAZIAS = new Set([
  'a', 'o', 'e', 'as', 'os', 'um', 'uma', 'uns', 'umas', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'para', 'pra', 'por', 'com', 'que', 'se', 'ao', 'aos', 'ou', 'mas', 'e', 'eh', 'ja', 'la', 'ai', 'ne', 'tipo', 'entao',
  'topico', 'topicos', 'vai', 'ir', 'ate', 'mostra', 'mostrar',
]);

/** Texto sem acento, minúsculo, só letras e números separados por um espaço. */
export function normalizarFala(t: string): string {
  return semAcento(t).replace(/[^a-z0-9]+/g, ' ').trim();
}

const raiz = (p: string) => (p.length > 4 ? p.replace(/(es|s)$/, '') : p);

/**
 * Qual linha da nota bate com o que foi falado? Devolve o índice e a nota (0 a 2), ou -1.
 * A frase inteira dentro da linha vale mais; senão conta quantas palavras importantes da fala estão na linha.
 */
export function melhorTrecho(linhas: string[], falado: string): { indice: number; nota: number } {
  const f = normalizarFala(falado);
  const todas = f.split(' ').filter(Boolean);
  const chave = todas.filter((p) => !PALAVRAS_VAZIAS.has(p) && p.length > 1).map(raiz);
  let melhor = { indice: -1, nota: 0, tam: Infinity };
  if (!f || !chave.length) return { indice: -1, nota: 0 };
  linhas.forEach((linha, i) => {
    const l = normalizarFala(linha);
    if (!l) return;
    const palavras = new Set(l.split(' ').map(raiz));
    let nota: number;
    if (todas.length >= 2 && ` ${l} `.includes(` ${f} `)) nota = 2;
    else {
      const achou = chave.filter((p) => palavras.has(p)).length;
      nota = achou / chave.length;
      if (chave.length <= 2 ? achou < chave.length : nota < 0.6) return;
    }
    if (nota > melhor.nota || (nota === melhor.nota && l.length < melhor.tam)) melhor = { indice: i, nota, tam: l.length };
  });
  return { indice: melhor.indice, nota: melhor.nota };
}
