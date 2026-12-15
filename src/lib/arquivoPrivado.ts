/**
 * F-424: pastas privadas. Os links gravados no banco continuam no formato
 * /storage/v1/object/public/<pasta>/<arquivo>, mas as pastas abaixo não abrem
 * mais sem login. Na hora de mostrar, o link vira um link temporário assinado
 * (só para quem está logado e tem permissão na pasta).
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const PASTAS_PRIVADAS = ['avatars', 'redes_sociais', 'screenshots', 'proof_of_play'] as const;
const VALIDADE_S = 3600;
const cache = new Map<string, { url: string; ate: number }>();

/** Separa pasta e caminho de um link público de uma pasta privada; null se não for de pasta privada. */
export function caminhoPrivado(url: string | null | undefined): { pasta: string; caminho: string } | null {
  if (!url) return null;
  const m = /\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/([^?#]+)/.exec(url);
  if (!m || !(PASTAS_PRIVADAS as readonly string[]).includes(m[1])) return null;
  return { pasta: m[1], caminho: decodeURIComponent(m[2]) };
}

/** Devolve um link que abre (assinado se for de pasta privada). */
export async function urlAcessivel(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  const alvo = caminhoPrivado(url);
  if (!alvo) return url;
  const chave = `${alvo.pasta}/${alvo.caminho}`;
  const salvo = cache.get(chave);
  if (salvo && salvo.ate > Date.now()) return salvo.url;
  const { data } = await supabase.storage.from(alvo.pasta).createSignedUrl(alvo.caminho, VALIDADE_S);
  if (!data?.signedUrl) return null;
  cache.set(chave, { url: data.signedUrl, ate: Date.now() + (VALIDADE_S - 300) * 1000 });
  return data.signedUrl;
}

/** Hook: link pronto para <img>/<video>; links de outras pastas passam direto. */
export function useUrlAcessivel(url: string | null | undefined): string | undefined {
  const direto = url && !caminhoPrivado(url) ? url : undefined;
  const [assinado, setAssinado] = useState<string | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    if (!url || direto) { setAssinado(undefined); return; }
    urlAcessivel(url).then((u) => { if (vivo) setAssinado(u ?? undefined); }).catch(() => undefined);
    return () => { vivo = false; };
  }, [url, direto]);
  return direto ?? assinado;
}
