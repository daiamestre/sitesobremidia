import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

// F-402: conversa com a edge function turnstile-auth (o token do captcha
// é conferido no servidor com a chave secreta; o site nunca a vê).

const AVISO_SEM_TOKEN = 'Aguarde a verificação de segurança terminar e tente de novo.';

async function chamar(body: Record<string, unknown>): Promise<{ ok?: boolean; error?: string; user?: { id: string; email?: string } | null }> {
  const { data, error } = await supabase.functions.invoke('turnstile-auth', { body });
  if (data) return data;
  // Resposta 4xx: a mensagem vem no corpo da resposta
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === 'function') {
    try { return await ctx.json(); } catch { /* segue */ }
  }
  return { ok: false, error: 'Não foi possível confirmar a verificação de segurança. Tente de novo.' };
}

/** Devolve a mensagem de erro ou null se o captcha do login passou. */
export async function conferirCaptchaLogin(token: string | null | undefined): Promise<string | null> {
  if (!token) return AVISO_SEM_TOKEN;
  const r = await chamar({ acao: 'verificar', token });
  return r.ok ? null : r.error || 'Verificação de segurança falhou.';
}

export async function cadastrarComCaptcha(params: {
  token: string | null | undefined;
  email: string;
  password: string;
  fullName: string;
  companyName: string;
  redirectTo: string;
  /** F-491: 'STUDIO' abre a assinatura mensal do Studio junto com o login */
  produto?: 'STUDIO';
  telefone?: string;
}): Promise<{ error: Error | null; data: { user: User | null } | null }> {
  if (!params.token) return { error: new Error(AVISO_SEM_TOKEN), data: null };
  const r = await chamar({ acao: 'cadastrar', ...params });
  if (!r.ok) return { error: new Error(r.error || 'Não foi possível criar a conta.'), data: null };
  return { error: null, data: { user: (r.user ?? null) as User | null } };
}
