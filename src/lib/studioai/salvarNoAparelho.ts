// F-490 — salvar a mídia pronta no aparelho (Instagram, Facebook, WhatsApp), sem passar por telas.
const EXTENSAO: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/** Nome de arquivo simples: sem acento, sem barra e com a extensão do tipo real. */
export function nomeDoArquivo(nome: string, tipo: string, video: boolean): string {
  const base = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60) || 'sobre-midia';
  return `${base}.${EXTENSAO[tipo.split(';')[0]] ?? (video ? 'mp4' : 'png')}`;
}

async function arquivo(url: string, nome: string, video: boolean): Promise<File> {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Não foi possível buscar a mídia. Tente de novo.');
  const b = await r.blob();
  return new File([b], nomeDoArquivo(nome, b.type, video), { type: b.type || (video ? 'video/mp4' : 'image/png') });
}

export async function baixarNoAparelho(url: string, nome: string, video: boolean): Promise<void> {
  const f = await arquivo(url, nome, video);
  const local = URL.createObjectURL(f);
  const a = document.createElement('a');
  a.href = local; a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(local), 60_000);
}

/** Abre a folha de compartilhar do celular; onde o aparelho não aceita arquivo, baixa. */
export async function compartilharDoAparelho(url: string, nome: string, video: boolean): Promise<void> {
  const f = await arquivo(url, nome, video);
  if (!navigator.canShare?.({ files: [f] })) { await baixarNoAparelho(url, nome, video); return; }
  try { await navigator.share({ files: [f], title: nome }); } catch (e) { if ((e as Error).name !== 'AbortError') throw e; }
}
