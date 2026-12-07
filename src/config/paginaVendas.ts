/**
 * Página de vendas /conheca (onda 10.8) — o que muda sem mexer no código.
 * Número e vídeo vêm do ambiente (Vercel): VITE_WHATSAPP_VENDAS (só dígitos, com 55) e VITE_VSL_URL (mp4).
 * Sem eles a página funciona e mostra "em configuração".
 */
export const PAGINA_VENDAS = {
  whatsapp: String(import.meta.env.VITE_WHATSAPP_VENDAS ?? '').replace(/\D/g, ''),
  videoUrl: String(import.meta.env.VITE_VSL_URL ?? ''),
  /** Segundos de vídeo assistidos até o botão do WhatsApp aparecer (momento da oferta). */
  ctaAposSegundos: Number(import.meta.env.VITE_VSL_CTA_SEGUNDOS ?? 90) || 90,
};

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Código curto do lead (ex.: SM-7K2Q), guardado no aparelho para o mesmo visitante. */
export function codigoDoLead(): string {
  try {
    const salvo = localStorage.getItem('sm_lead_codigo');
    if (salvo && /^SM-[A-Z0-9]{4}$/.test(salvo)) return salvo;
  } catch { /* sem localStorage */ }
  const arr = new Uint32Array(4);
  crypto.getRandomValues(arr);
  const cod = 'SM-' + Array.from(arr, (n) => LETRAS[n % LETRAS.length]).join('');
  try { localStorage.setItem('sm_lead_codigo', cod); } catch { /* ok */ }
  return cod;
}

/** Origem do visitante a partir da URL (?utm_source=...&utm_campaign=...). */
export function origemDaUrl(search: string): { origem: string; utm: Record<string, string> } {
  const p = new URLSearchParams(search);
  const utm: Record<string, string> = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    const v = p.get(k);
    if (v) utm[k] = v.slice(0, 80);
  }
  return { origem: (utm.utm_source || 'direto').slice(0, 40), utm };
}

export function linkWhatsApp(numero: string, codigo: string, origem: string): string {
  const texto = `Olá! Vi a página da SOBRE MÍDIA e quero saber mais. Meu código: ${codigo} (${origem})`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
