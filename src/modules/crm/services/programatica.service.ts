import { supabase } from '@/integrations/supabase/client';

/** Programática DOOH (2.14): inventário disponível por ponto e deals diretos. Tudo por RPC (nada em api/). */
export interface InventarioPonto {
  ponto_id: string;
  nome: string;
  categoria: string | null;
  cidade: string | null;
  estado: string | null;
  telas: number;
  telas_online: number;
  valor_anuncio: number | null;
  publico_estimado_dia: number | null;
  campanhas: number;
  deals_aceitos: number;
  cotas_total: number;
  cotas_ocupadas: number;
  cotas_livres: number;
  ocupacao_pct: number;
  publico_periodo: number;
}

export type StatusDeal = 'PROPOSTO' | 'ACEITO' | 'RECUSADO' | 'CANCELADO';

export interface DealProgramatico {
  id: string;
  ponto_id: string;
  comprador: string;
  contato: string | null;
  data_inicio: string;
  data_fim: string;
  cotas: number;
  valor: number;
  status: StatusDeal;
  observacao: string | null;
  created_at: string;
  pontos?: { nome: string | null } | null;
}

export interface NovoDeal {
  pontoId: string;
  comprador: string;
  inicio: string;
  fim: string;
  cotas: number;
  valor: number;
  contato?: string;
  observacao?: string;
}

// As RPCs são novas e ainda não estão nos tipos gerados do Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = (nome: string, args: Record<string, unknown>) => (supabase as any).rpc(nome, args);

const falha = (error: { message?: string } | null) => {
  if (error) throw new Error(error.message || 'erro no banco');
};

export const programaticaService = {
  async inventario(inicio: string, fim: string, cotas = 8): Promise<InventarioPonto[]> {
    const { data, error } = await rpc('fn_programatica_inventario', { p_inicio: inicio, p_fim: fim, p_cotas: cotas });
    falha(error);
    return ((data ?? []) as InventarioPonto[]).map((l) => ({
      ...l,
      ocupacao_pct: Number(l.ocupacao_pct ?? 0),
      publico_periodo: Number(l.publico_periodo ?? 0),
    }));
  },

  async proporDeal(d: NovoDeal): Promise<string> {
    const { data, error } = await rpc('fn_programatica_propor_deal', {
      p_ponto_id: d.pontoId,
      p_comprador: d.comprador,
      p_inicio: d.inicio,
      p_fim: d.fim,
      p_cotas: d.cotas,
      p_valor: d.valor,
      p_contato: d.contato || null,
      p_observacao: d.observacao || null,
    });
    falha(error);
    return data as string;
  },

  async mudarStatus(id: string, status: Exclude<StatusDeal, 'PROPOSTO'>): Promise<string> {
    const { data, error } = await rpc('fn_programatica_status_deal', { p_deal_id: id, p_status: status });
    falha(error);
    return data as string;
  },

  async listarDeals(): Promise<DealProgramatico[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('programatica_deals')
      .select('id, ponto_id, comprador, contato, data_inicio, data_fim, cotas, valor, status, observacao, created_at, pontos(nome)')
      .order('created_at', { ascending: false })
      .limit(100);
    falha(error);
    return (data ?? []) as DealProgramatico[];
  },
};
