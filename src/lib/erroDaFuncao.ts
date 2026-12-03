/**
 * Lê o erro de uma Edge Function (supabase.functions.invoke) e devolve uma frase clara em português.
 * Ordem: a mensagem que o servidor mandou no corpo ({ error }) → sem internet → sessão → limite → serviço fora → texto padrão.
 * Nunca mostra o texto cru em inglês do SDK ("Edge Function returned a non-2xx status code").
 */
export interface ErroDaFuncao { mensagem: string; status: number | null; corpo: Record<string, unknown> | null }

export const SEM_CONEXAO = 'Sem conexão com o servidor. Confira a internet e tente de novo.';
export const SESSAO_EXPIRADA = 'Sua sessão expirou. Entre de novo na sua conta.';
export const SEM_ACESSO = 'Seu perfil não tem acesso a este recurso.';
export const MUITOS_PEDIDOS = 'Muitos pedidos agora. Aguarde alguns minutos e tente de novo.';
export const SERVICO_FORA = 'O serviço não respondeu agora. Tente de novo em alguns minutos.';

const objeto = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

export async function lerErroDaFuncao(error: unknown, data: unknown, padrao: string): Promise<ErroDaFuncao> {
  let corpo = objeto(data);
  let status: number | null = null;
  const e = objeto(error);
  const ctx = e?.context as { status?: unknown; bodyUsed?: boolean; text?: () => Promise<string> } | undefined;
  if (ctx && typeof ctx === 'object') {
    if (typeof ctx.status === 'number') status = ctx.status;
    if (!ctx.bodyUsed && typeof ctx.text === 'function') {
      try { corpo = objeto(JSON.parse(await ctx.text())) ?? corpo; } catch { /* corpo não é JSON (ex.: página de erro do servidor) */ }
    }
  }
  const doServidor = typeof corpo?.error === 'string' ? corpo.error.trim().slice(0, 400) : '';
  const nome = String(e?.name ?? '');
  const texto = String(e?.message ?? '');
  let mensagem = padrao;
  if (doServidor) mensagem = doServidor;
  else if (nome === 'FunctionsFetchError' || /failed to (send|fetch)|networkerror|load failed|network request failed/i.test(texto)) mensagem = SEM_CONEXAO;
  else if (status === 401) mensagem = SESSAO_EXPIRADA;
  else if (status === 403) mensagem = SEM_ACESSO;
  else if (status === 429) mensagem = MUITOS_PEDIDOS;
  else if ((status !== null && status >= 500) || nome === 'FunctionsRelayError') mensagem = SERVICO_FORA;
  return { mensagem, status, corpo };
}

export const mensagemDoErroDaFuncao = async (error: unknown, data: unknown, padrao: string) => (await lerErroDaFuncao(error, data, padrao)).mensagem;
