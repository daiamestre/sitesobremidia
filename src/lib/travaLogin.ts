// F-400 (8.12): trava de tentativas de entrada neste aparelho.
// Depois de 5 senhas erradas em 15 minutos para o mesmo e-mail, a tela de entrada espera o fim da janela.
// É uma camada a mais: o Supabase já limita /auth/v1/token por IP (150 a cada 5 min) no servidor.
export const MAX_FALHAS = 5;
export const JANELA_MS = 15 * 60_000;
const CHAVE = 'sm-trava-login';

type Mapa = Record<string, number[]>;

function ler(): Mapa {
  try { return JSON.parse(localStorage.getItem(CHAVE) || '{}') as Mapa; } catch { return {}; }
}
function gravar(m: Mapa) {
  try { localStorage.setItem(CHAVE, JSON.stringify(m)); } catch { /* sem armazenamento: segue sem trava local */ }
}
const chaveDe = (email: string) => email.trim().toLowerCase();

/** Minutos que ainda faltam de bloqueio (0 = pode tentar). */
export function minutosBloqueado(email: string, agora = Date.now()): number {
  const falhas = (ler()[chaveDe(email)] ?? []).filter((t) => agora - t < JANELA_MS);
  if (falhas.length < MAX_FALHAS) return 0;
  const libera = Math.min(...falhas) + JANELA_MS;
  return Math.max(1, Math.ceil((libera - agora) / 60_000));
}

export function registrarFalha(email: string, agora = Date.now()) {
  const m = ler();
  const k = chaveDe(email);
  m[k] = [...(m[k] ?? []).filter((t) => agora - t < JANELA_MS), agora].slice(-MAX_FALHAS);
  gravar(m);
}

export function limparFalhas(email: string) {
  const m = ler();
  delete m[chaveDe(email)];
  gravar(m);
}
