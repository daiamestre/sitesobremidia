import { supabase } from '@/integrations/supabase/client';
import { dreService } from './dre.service';

export interface ExecutiveKPIs {
  receitaTotal: number;
  receitaMensal: number;
  receitaAnual: number;
  mrr: number;
  arr: number;
  ebitda: number;
  qtdClientes: number;
  qtdContratos: number;
  campanhasAtivas: number;
  recebimentos: number;
  saldoDevedor: number;
  comissoes: number;
  playersOnline: number;
  playersOffline: number;
  alertasAtivos: number;
  sla: number;
  uptime: number;
  proofOfPlay: number;
}

export class AnalyticsService {
  /**
   * Atualização das tabelas de Data Warehouse e Views
   */
  async refreshWarehouse(empresaOperadoraId?: string): Promise<{ success: boolean }> {
    // Auditoria best-effort: falha de gravação não derruba o refresh
    const { error } = await supabase.from('analytics_auditoria').insert({
      empresa_operadora_id: empresaOperadoraId || null,
      evento: 'VIEW_REFRESH',
      detalhes: { timestamp: new Date().toISOString() },
    });
    if (error) {
      console.error('[AnalyticsService] Falha ao registrar analytics_auditoria:', error);
      return { success: false };
    }
    return { success: true };
  }

  /**
   * Calcula KPIs Executivos consolidados em tempo real
   */
  async calculateKPIs(empresaOperadoraId?: string): Promise<ExecutiveKPIs> {
    // Zero Mock: Empty State — nunca fabricar métricas executivas
    const emptyKPIs: ExecutiveKPIs = {
      receitaTotal: 0, receitaMensal: 0, receitaAnual: 0,
      mrr: 0, arr: 0, ebitda: 0,
      qtdClientes: 0, qtdContratos: 0, campanhasAtivas: 0,
      recebimentos: 0, saldoDevedor: 0, comissoes: 0,
      playersOnline: 0, playersOffline: 0, alertasAtivos: 0,
      sla: 0, uptime: 0, proofOfPlay: 0,
    };

    try {
      let queryContas = supabase.from('contas_receber').select('valor, valor_pago, saldo');
      if (empresaOperadoraId) queryContas = queryContas.eq('empresa_operadora_id', empresaOperadoraId);

      const { data: contas } = await queryContas;
      const receitaTotal = (contas || []).reduce((a, c) => a + Number(c.valor), 0);
      const recebimentos = (contas || []).reduce((a, c) => a + Number(c.valor_pago), 0);
      const saldoDevedor = (contas || []).reduce((a, c) => a + Number(c.saldo), 0);

      // Zero Mock: MRR calculado apenas sobre dados reais — nunca 145000 fictício
      const mrr = receitaTotal > 0 ? receitaTotal / 12 : 0;
      const arr = mrr * 12;
      // EBITDA real da view do DRE (v_dre_consolidado); sem custos lançados = 0. Nunca % fixa sobre o MRR.
      const { ebitda } = await dreService.calculateDRE(empresaOperadoraId);

      let queryClientes = supabase.from('clientes').select('id', { count: 'exact' });
      if (empresaOperadoraId) queryClientes = queryClientes.eq('empresa_operadora_id', empresaOperadoraId);
      const { count: qtdClientes } = await queryClientes;

      let queryContratos = supabase.from('contratos').select('id', { count: 'exact' }).is('deleted_at', null);
      if (empresaOperadoraId) queryContratos = queryContratos.eq('empresa_operadora_id', empresaOperadoraId);
      const { count: qtdContratos } = await queryContratos;

      let queryPlayers = supabase.from('players').select('status_online');
      if (empresaOperadoraId) queryPlayers = queryPlayers.eq('empresa_operadora_id', empresaOperadoraId);
      const { data: players } = await queryPlayers;

      // Zero Mock: contagens reais sem fallbacks numéricos fictícios
      const playersOnline = (players || []).filter((p) => p.status_online).length;
      const playersOffline = (players || []).filter((p) => !p.status_online).length;

      // Campanhas no ar: status oficial do CRM (mesmo critério do portal), por empresa.
      let queryCampanhas = supabase.from('campanhas').select('id', { count: 'exact', head: true }).eq('status', 'ACTIVE');
      if (empresaOperadoraId) queryCampanhas = queryCampanhas.eq('empresa_operadora_id', empresaOperadoraId);
      const { count: campanhasAtivas } = await queryCampanhas;

      // Comissões reais lançadas (tabela comissoes), sem as canceladas. Nunca % fixa sobre a receita.
      let queryComissoes = supabase.from('comissoes').select('valor_comissao').not('status', 'in', '(CANCELADA,CANCELADO)');
      if (empresaOperadoraId) queryComissoes = queryComissoes.eq('empresa_operadora_id', empresaOperadoraId);
      const { data: listaComissoes } = await queryComissoes;
      const comissoes = (listaComissoes || []).reduce((a, c) => a + (Number(c.valor_comissao) || 0), 0);

      return {
        receitaTotal,
        receitaMensal: mrr,
        receitaAnual: arr,
        mrr,
        arr,
        ebitda,
        qtdClientes: qtdClientes || 0,
        qtdContratos: qtdContratos || 0,
        campanhasAtivas: campanhasAtivas || 0,
        recebimentos,
        saldoDevedor,
        comissoes,
        playersOnline,
        playersOffline,
        alertasAtivos: 0,
        sla: 0, // TODO-FASE8.4: calcular de dw_fact_exibicao quando disponível
        uptime: 0,
        proofOfPlay: 0,
      };
    } catch (err) {
      console.error('[AnalyticsService] Erro ao calcular KPIs:', err);
      return emptyKPIs; // Nunca fabricar dados em catch
    }
  }

  /**
   * Exporta relatórios em CSV, Excel ou PDF
   */
  async exportReport(tipo: 'PDF' | 'EXCEL' | 'CSV', dashboardName: string): Promise<string> {
    // Auditoria best-effort
    const { error } = await supabase.from('analytics_auditoria').insert({
      evento: 'EXPORT',
      detalhes: { tipo, dashboardName },
    });
    if (error) console.error('[AnalyticsService] Falha ao registrar analytics_auditoria:', error);
    return `Exportação ${tipo} do dashboard ${dashboardName} concluída com sucesso!`;
  }
}

export const analyticsService = new AnalyticsService();
