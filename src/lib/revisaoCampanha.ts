/**
 * F-386 — Revisão de campanhas enviadas pelo anunciante (operador aprova ou recusa com motivo).
 * A regra de verdade está no banco (revisar_campanha + gatilhos guarda_externo); aqui só o que a tela precisa.
 */
export const MOTIVO_MINIMO = 5;

export function motivoValido(motivo: string | null | undefined): boolean {
  return (motivo ?? '').trim().length >= MOTIVO_MINIMO;
}

export function nomeDoCliente(empresas: Array<{ nome_fantasia?: string | null; razao_social?: string | null }> | null | undefined): string {
  const e = (empresas ?? [])[0];
  return (e?.nome_fantasia || e?.razao_social || 'Cliente sem nome').trim();
}

export function tipoDaMidia(contentType: string | null | undefined, caminho = ''): 'imagem' | 'video' | 'outro' {
  const t = (contentType ?? '').toLowerCase();
  if (t.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(caminho)) return 'imagem';
  if (t.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(caminho)) return 'video';
  return 'outro';
}

/** Traduz o erro do banco para uma frase que o operador entende. */
export function erroDaRevisao(msg: string | undefined): string {
  const m = msg ?? '';
  if (/outra empresa/i.test(m)) return 'Esta campanha é de outra empresa.';
  if (/s[óo] campanhas em revis[ãa]o/i.test(m)) return 'Esta campanha já foi revisada por outra pessoa. Atualize a lista.';
  if (/motivo/i.test(m)) return 'Escreva o motivo da recusa para o anunciante saber o que corrigir.';
  if (/permiss|42501/i.test(m)) return 'Seu perfil não pode revisar campanhas.';
  return 'Não foi possível salvar a revisão. Tente de novo.';
}
