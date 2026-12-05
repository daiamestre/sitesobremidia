import { supabase } from '@/integrations/supabase/client';

// P-34 Verificação em duas etapas (TOTP do Supabase Auth). Usado pelo cartão em Configurações e pelo portão do login.

/** true quando a conta tem 2FA ligado e esta sessão ainda não digitou o código (aal1 -> precisa aal2). */
export async function precisaCodigoDoisFatores(): Promise<boolean> {
  try {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !data) return false; // leitura local do token: erro aqui não pode trancar quem não tem 2FA
    return data.nextLevel === 'aal2' && data.currentLevel !== 'aal2';
  } catch {
    return false;
  }
}

/** Fator TOTP já confirmado da conta logada (ou null). */
export async function fatorTotpConfirmado(): Promise<{ id: string } | null> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  const f = (data?.totp ?? []).find((x) => x.status === 'verified');
  return f ? { id: f.id } : null;
}

/** Só aceita 6 dígitos. */
export const codigoValido = (c: string) => /^[0-9]{6}$/.test(c.trim());

/** Confere o código do app autenticador para o fator informado. */
export async function conferirCodigo(factorId: string, code: string) {
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
  if (error) throw new Error('Código incorreto ou vencido. Confira o app e digite o código atual.');
}
