// F-530: acha o código do produto (GTIN) no que a câmera leu: barras comuns, QR/DataMatrix GS1 e link GS1 Digital Link.
import { codigoValido } from '../../../supabase/functions/produto-imagem/regras.ts';

/** GTIN-14 com zero à esquerda é o mesmo EAN-13 da embalagem */
const enxuto = (c: string) => (c.length === 14 && c[0] === '0' ? c.slice(1) : c);

export function codigoNoTexto(bruto: string): string | null {
  const t = bruto.trim();
  const gs1 = t.match(/\/(?:01|gtin)\/(\d{8,14})(?!\d)/i) ?? t.match(/\(01\)\s*(\d{14})/) ?? t.match(/^(?:\]\w\d)?\x1d?01(\d{14})/);
  if (gs1 && codigoValido(enxuto(gs1[1]))) return enxuto(gs1[1]);
  // só barras: os dígitos inteiros (o leitor pode devolver com espaço ou traço)
  if (/^[\d\s-]+$/.test(t)) { const c = enxuto(t.replace(/\D/g, '')); return codigoValido(c) ? c : null; }
  // QR com link da loja: serve um código isolado de 13 ou 14 dígitos (menos que isso pode ser qualquer número)
  for (const x of t.match(/\d+/g) ?? []) if ((x.length === 13 || x.length === 14) && codigoValido(enxuto(x))) return enxuto(x);
  return null;
}
