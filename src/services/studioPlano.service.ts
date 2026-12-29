import { supabase } from '@/integrations/supabase/client';

/**
 * F-490/F-492 — Os DOIS PRODUTOS: Studio (mensalidade) e Telas (valor por tela, somado na mesma cobrança).
 * Toda regra de preço, vencimento, bloqueio e quantidade fica no banco; aqui só se chama.
 */
export interface FaturaAberta { conta_id: string; tipo: 'MENSALIDADE' | 'TELAS'; telas: number; valor: number; vencimento: string }
export interface AcessoStudio {
  assinante: boolean; pode_criar: boolean; painel_telas: boolean; status?: string;
  telas_contratadas?: number; telas_criadas?: number; telas_livres?: number;
  valor_studio?: number; valor_tela?: number; valor_mensal?: number;
  proximo_vencimento?: string | null; cancelada_em?: string | null; dias_tolerancia?: number; faturas?: FaturaAberta[];
}
export interface MidiaDaTela { id: string; nome: string; url: string; tipo: string; segundos: number }
export interface MinhaTela { id: string; nome: string; local: string | null; codigo: string | null; em_pe: boolean; ligada: boolean; ja_conectou: boolean; bloqueada: boolean; midias: MidiaDaTela[] }
export interface AssinanteStudio { id: string; cliente: string; email: string | null; whatsapp: string | null; status: string; telas: number; valor_mensal: number; proximo_vencimento: string | null; desde: string; total_pago: number }

const db = supabase as unknown as { rpc: (f: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }> };
async function rpc<T>(f: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(f, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const reais = (v: number | undefined | null) => (v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
/** Data pura (AAAA-MM-DD) sem fuso: não pode virar o dia anterior. */
export const dataBr = (d: string | null | undefined) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '');

export const studioPlano = {
  precos: () => rpc<{ studio: number; tela: number; aberto: boolean; dias?: number }>('studio_precos'),
  meuAcesso: () => rpc<AcessoStudio>('studio_meu_acesso'),
  /** Sem conta (null): a assinatura cancelada voltou a valer e nada está vencido. */
  mensalidadeAPagar: () => rpc<string | null>('studio_mensalidade_a_pagar'),
  ativarPainelTelas: () => rpc<AcessoStudio>('studio_ativar_painel_telas'),
  contratarTelas: (quantidade: number) => rpc<string>('studio_contratar_telas', { p_quantidade: quantidade }),
  criarTela: (nome: string, local: string, emPe: boolean) => rpc<string>('studio_criar_tela', { p_nome: nome, p_local: local, p_em_pe: emPe }),
  reduzirTelas: (total: number) => rpc<AcessoStudio>('studio_reduzir_telas', { p_total: total }),
  cancelar: () => rpc<AcessoStudio>('studio_cancelar_assinatura'),
  minhasTelas: () => rpc<MinhaTela[] | null>('studio_minhas_telas').then((l) => l ?? []),
  tirarDaTela: (telaId: string, itemId: string) => rpc<unknown>('studio_tirar_da_tela', { p_screen_id: telaId, p_item_id: itemId }),
  excluirTela: (telaId: string) => rpc<unknown>('studio_excluir_tela', { p_screen_id: telaId }),
  parearTela: async (codigo: string, telaId: string) => {
    const r = await rpc<{ ok: boolean; error?: string }>('fn_link_device_to_screen', { p_pairing_code: codigo, p_screen_id: telaId });
    if (!r?.ok) throw new Error(r?.error === 'invalid_or_expired_code' ? 'Código inválido ou vencido. Confira o código que está na TV.' : 'Não foi possível conectar esta TV.');
  },
  assinantes: () => rpc<AssinanteStudio[] | null>('studio_assinantes').then((l) => l ?? []),
  salvarPrecos: (studio: number, tela: number, dias: number) => rpc<unknown>('studio_salvar_precos', { p_studio: studio, p_tela: tela, p_dias: dias }),
};
