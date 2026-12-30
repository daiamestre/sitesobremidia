// F-516 (pedido do dono): a edição começada e não finalizada fica guardada como rascunho (um só, o último)
import { gravarLogoDoEncarte, type LogoDaPasta } from './logos';
import type { CoresDoFundo } from './video/ofertaRelampago';

export const CHAVE_RASCUNHO = 'studio-rascunho-video';
export const CHAVE_TEXTOS = 'studio-textos-do-video';

export interface RascunhoDoVideo {
  tipo: 'video' | 'encarte'; segmento: string; nome: string; endereco: string;
  chaveOpcoes?: string; opcoes?: string; textos?: string; fundoId?: string; logo?: LogoDaPasta | null;
  cores?: CoresDoFundo | null; modeloDeVideo?: string | null; chaveProdutos: string; produtos: string; quando: number;
}

export function lerRascunho(): RascunhoDoVideo | null {
  try { const r = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) ?? 'null'); return r?.endereco && r?.tipo ? r : null; } catch { return null; }
}

export function gravarRascunho(r: RascunhoDoVideo): boolean {
  try { localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(r)); return true; } catch { /* cota cheia: tenta sem a logo */ }
  try { localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ ...r, logo: undefined })); return true; } catch { return false; }
}

export function apagarRascunho() { try { localStorage.removeItem(CHAVE_RASCUNHO); } catch { /* sem armazenamento */ } }

export function aplicarRascunho(r: RascunhoDoVideo) {
  try {
    if (r.chaveOpcoes && r.opcoes) localStorage.setItem(r.chaveOpcoes, r.opcoes);
    if (r.tipo === 'video') { if (r.textos) localStorage.setItem(CHAVE_TEXTOS, r.textos); else localStorage.removeItem(CHAVE_TEXTOS); }
    if (r.produtos) sessionStorage.setItem(r.chaveProdutos, r.produtos);
  } catch { /* sem armazenamento */ }
  if (r.tipo === 'video' && r.fundoId != null && r.logo !== undefined) gravarLogoDoEncarte(`palco-${r.fundoId}`, r.logo);
}

/** vídeo novo começa limpo; os produtos e os dados da loja ficam */
export function limparEdicao(chaveOpcoes: string, idsDosFundos: string[]) {
  try {
    const f = JSON.parse(localStorage.getItem(chaveOpcoes) ?? '{}')?.formato;
    localStorage.setItem(chaveOpcoes, JSON.stringify(f ? { formato: f } : {}));
    localStorage.removeItem(CHAVE_TEXTOS);
  } catch { /* sem armazenamento */ }
  for (const id of new Set(idsDosFundos)) gravarLogoDoEncarte(`palco-${id}`, null);
}
