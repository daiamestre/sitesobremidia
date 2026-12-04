import { supabase } from '@/integrations/supabase/client';
import { fetchPlaybackTotals } from '@/lib/playbackStats';
import { 
  PontoComLimite, 
  PontosResumo, 
  InsercaoPorDia, 
  InsercoesDoAnunciante, 
  CampanhaComInsercoes, 
  OcupacaoRede, 
  ContratoDetalhePortal 
} from '../types/portal.types';

export interface PontoDetalhado extends PontoComLimite {
  tela_status?: 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
  tela_ultimo_ping?: string;
  tela_ultima_exibicao?: string;
  playback_count?: number;
  situacao: 'ATIVO' | 'INATIVO' | 'SEM_SINAL' | 'MANUTENCAO';
}

export interface PontosDetalhadosResponse {
  pontos: PontoDetalhado[];
  resumo: PontosResumo;
  por_cidade: Array<{
    cidade: string;
    estado: string;
    pontos: number;
    telas: number;
    ativos: number;
    inativos: number;
  }>;
}

export class CustomerPortalDataService {
  /**
   * Busca o contrato vigente do cliente com detalhes completos
   */
  async getContratoVigente(clienteId: string): Promise<ContratoDetalhePortal | null> {
    try {
      const { data: contratos, error } = await supabase
        .from('contratos')
        .select(`
          id,
          numero_contrato,
          data_inicio,
          data_fim,
          valor_mensal,
          forma_pagamento,
          status_documento,
          status_workflow,
          pdf_object_key,
          pdf_assinado_key,
          assinatura_envelope_id,
          documento_enviado_em,
          documento_assinado_em,
          itens:itens_contrato(
            id,
            servico_id,
            quantidade,
            valor_unitario,
            desconto,
            valor_total,
            servico:catalogo_servicos(
              id,
              codigo_servico,
              nome,
              descricao,
              valor_tabela
            )
          )
        `)
        .eq('cliente_id', clienteId)
        .is('deleted_at', null)
        .in('status_documento', ['ASSINADO', 'ENVIADO', 'GERADO'])
        .order('data_inicio', { ascending: false })
        .limit(1);

      if (error || !contratos || contratos.length === 0) return null;

      const contrato = contratos[0];
      const hoje = new Date();
      const fim = new Date(contrato.data_fim);
      const inicio = new Date(contrato.data_inicio);
      const vigente = hoje >= inicio && hoje <= fim;
      const diasRestantes = Math.max(0, Math.ceil((fim.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24)));

      const maxPontosItem = contrato.itens?.find(i => i.servico?.codigo_servico?.includes('PONTO') || i.servico?.nome?.toLowerCase().includes('ponto'));
      const maxTelasItem = contrato.itens?.find(i => i.servico?.codigo_servico?.includes('TELA') || i.servico?.nome?.toLowerCase().includes('tela'));

      return {
        id: contrato.id,
        numero_contrato: contrato.numero_contrato,
        data_inicio: contrato.data_inicio,
        data_fim: contrato.data_fim,
        valor_mensal: contrato.valor_mensal,
        forma_pagamento: contrato.forma_pagamento,
        status_documento: contrato.status_documento,
        status_workflow: contrato.status_workflow,
        pdf_object_key: contrato.pdf_object_key,
        pdf_assinado_key: contrato.pdf_assinado_key,
        assinatura_envelope_id: contrato.assinatura_envelope_id,
        documento_enviado_em: contrato.documento_enviado_em,
        documento_assinado_em: contrato.documento_assinado_em,
        itens: (contrato.itens || []).map(item => ({
          servico_nome: item.servico?.nome || item.servico?.codigo_servico || 'Serviço',
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
          valor_total: item.valor_total,
        })),
        max_pontos: maxPontosItem?.quantidade || null,
        max_telas: maxTelasItem?.quantidade || null,
        vigente,
        dias_restantes: diasRestantes,
      };
    } catch (err) {
      console.error('[CustomerPortalDataService.getContratoVigente] Erro:', err);
      return null;
    }
  }

  /**
   * Busca pontos de exibição do cliente com limites do contrato
   */
  async getPontosComLimite(clienteId: string): Promise<{ pontos: PontoComLimite[]; resumo: PontosResumo }> {
    try {
      // 1. Buscar contrato vigente para obter limites
      const contrato = await this.getContratoVigente(clienteId);
      const limitePontos = contrato?.max_pontos || null;
      const limiteTelas = contrato?.max_telas || null;

      // 2. Buscar PIs ativos do cliente
      const { data: pis } = contrato?.id
        ? await supabase
          .from('pedidos_insercao')
          .select('id')
          .eq('contrato_id', contrato.id)
          .in('status', ['EM_EXIBICAO', 'APROVADO', 'EM_VEICULACAO'])
        : { data: [] as { id: string }[] };

      const piIds = pis?.map(p => p.id) || [];

// 3. Buscar locais (pontos) vinculados a estes PIs
        let pontos: PontoComLimite[] = [];
        if (piIds.length > 0) {
          const { data: locais } = await supabase
            .from('pi_locais')
            // pi_locais só tem FK para screens (via tela_id); não há relação com unidades/telas
            .select(`
              id,
              tela_id,
              unidade_id,
              pi_id,
              tela:screens(id, name, resolution, location, capa_url, orientation, is_active, cidade, estado, endereco_instalacao)
            `)
            .in('pi_id', piIds);

          pontos = (locais || []).map(local => ({
            id: local.id,
            nome: local.tela?.name || `Ponto ${local.id.slice(0, 8)}`,
            tipo: local.tela ? 'display_digital' : 'tv_corporativa',
            cidade: local.tela?.cidade || 'N/I',
            estado: local.tela?.estado || 'N/I',
            endereco: local.tela?.endereco_instalacao || local.tela?.location || 'N/I',
            resolucao: local.tela?.resolution || 'N/I',
            ativo: true,
            tela_id: local.tela_id ?? undefined,
            tela_nome: local.tela?.name,
            tela_capa_url: local.tela?.capa_url ?? undefined,
            tela_resolucao: local.tela?.resolution ?? undefined,
            tela_orientacao: (local.tela?.orientation ?? undefined) as 'horizontal' | 'vertical' | undefined,
            unidade_id: local.unidade_id ?? undefined,
            pi_id: local.pi_id,
            pi_status: 'EM_EXIBICAO',
            quantidade_telas: local.tela_id ? 1 : 0,
          }));
        }

      const totalPontos = pontos.length;
      const totalTelas = pontos.reduce((sum, p) => sum + p.quantidade_telas, 0);
      const pontosAtivos = pontos.filter(p => p.ativo).length;
      const telasAtivas = pontos.filter(p => p.ativo).reduce((sum, p) => sum + p.quantidade_telas, 0);

      const resumo: PontosResumo = {
        total_pontos: totalPontos,
        total_telas: totalTelas,
        pontos_ativos: pontosAtivos,
        telas_ativas: telasAtivas,
        limite_pontos_contrato: limitePontos,
        limite_telas_contrato: limiteTelas,
        pontos_disponiveis: limitePontos !== null ? Math.max(0, limitePontos - totalPontos) : null,
        telas_disponiveis: limiteTelas !== null ? Math.max(0, limiteTelas - totalTelas) : null,
        percentual_uso_pontos: limitePontos !== null && limitePontos > 0 ? Math.round((totalPontos / limitePontos) * 100) : null,
        percentual_uso_telas: limiteTelas !== null && limiteTelas > 0 ? Math.round((totalTelas / limiteTelas) * 100) : null,
      };

      return { pontos, resumo };
    } catch (err) {
      console.error('[CustomerPortalDataService.getPontosComLimite] Erro:', err);
      return { pontos: [], resumo: this.emptyResumo() };
    }
  }

  /**
   * Busca pontos detalhados do cliente com status de tela, última exibição, etc.
   */
  async getPontosDetalhados(clienteId: string): Promise<PontosDetalhadosResponse> {
    try {
      // 1. Buscar contrato vigente para obter limites
      const contrato = await this.getContratoVigente(clienteId);
      const limitePontos = contrato?.max_pontos || null;
      const limiteTelas = contrato?.max_telas || null;

      // 2. Buscar PIs ativos do cliente
      const { data: pis } = contrato?.id
        ? await supabase
          .from('pedidos_insercao')
          .select('id')
          .eq('contrato_id', contrato.id)
          .in('status', ['EM_EXIBICAO', 'APROVADO', 'EM_VEICULACAO'])
        : { data: [] as { id: string }[] };

      const piIds = pis?.map(p => p.id) || [];

// 3. Buscar locais (pontos) vinculados a estes PIs com detalhes de tela e unidade
        let pontos: PontoDetalhado[] = [];
        if (piIds.length > 0) {
          const { data: locais } = await supabase
            .from('pi_locais')
            // pi_locais só tem FK para screens (via tela_id); não há relação com unidades/telas
            .select(`
              id,
              tela_id,
              unidade_id,
              pi_id,
              tela:screens(id, name, resolution, location, is_active, last_ping_at, status_note, capa_url, orientation, cidade, estado, endereco_instalacao)
            `)
            .in('pi_id', piIds);

        // 4. Buscar último playback para cada tela
        const telaIds = (locais || []).map(l => l.tela_id).filter(Boolean) as string[];
        const playbackMap: Record<string, { count: number; last_playback: string }> = {};
        if (telaIds.length > 0) {
          // Agregado no banco: a consulta linha a linha era cortada em 1000 registros pelo PostgREST.
          const totals = await fetchPlaybackTotals(telaIds);
          for (const [screenId, t] of Object.entries(totals)) {
            playbackMap[screenId] = { count: t.count, last_playback: t.last_playback || '' };
          }
        }

pontos = (locais || []).map(local => {
            const tela = local.tela;
            const telaId = local.tela_id;
            const playback = telaId ? playbackMap[telaId] : null;
            
            // Determinar situação da tela
            let situacao: 'ATIVO' | 'INATIVO' | 'SEM_SINAL' | 'MANUTENCAO' = 'INATIVO';
            let telaStatus: 'ONLINE' | 'OFFLINE' | 'UNKNOWN' = 'UNKNOWN';
            
            if (tela?.is_active) {
              if (tela.last_ping_at) {
                const lastPing = new Date(tela.last_ping_at);
                const agora = new Date();
                const diffMin = (agora.getTime() - lastPing.getTime()) / (1000 * 60);
                if (diffMin <= 10) {
                  telaStatus = 'ONLINE';
                  situacao = 'ATIVO';
                } else if (diffMin <= 60) {
                  telaStatus = 'OFFLINE';
                  situacao = 'SEM_SINAL';
                } else {
                  telaStatus = 'OFFLINE';
                  situacao = 'SEM_SINAL';
                }
              } else {
                situacao = 'SEM_SINAL';
              }
            } else {
              situacao = 'MANUTENCAO';
            }

            return {
              id: local.id,
              nome: tela?.name || `Ponto ${local.id.slice(0, 8)}`,
              tipo: tela ? 'display_digital' : 'tv_corporativa',
              cidade: tela?.cidade || 'N/I',
              estado: tela?.estado || 'N/I',
              endereco: tela?.endereco_instalacao || tela?.location || 'N/I',
              resolucao: tela?.resolution || 'N/I',
              ativo: tela?.is_active || false,
              tela_id: local.tela_id ?? undefined,
              tela_nome: tela?.name,
              tela_capa_url: tela?.capa_url ?? undefined,
              tela_resolucao: tela?.resolution ?? undefined,
              tela_orientacao: (tela?.orientation ?? undefined) as 'horizontal' | 'vertical' | undefined,
              unidade_id: local.unidade_id ?? undefined,
              pi_id: local.pi_id,
              pi_status: 'EM_EXIBICAO',
              quantidade_telas: telaId ? 1 : 0,
              tela_status: telaStatus,
              tela_ultimo_ping: tela?.last_ping_at || null,
              tela_ultima_exibicao: playback?.last_playback || null,
              playback_count: playback?.count || 0,
              situacao,
            };
          });
      }

      const totalPontos = pontos.length;
      const totalTelas = pontos.reduce((sum, p) => sum + p.quantidade_telas, 0);
      const pontosAtivos = pontos.filter(p => p.situacao === 'ATIVO').length;
      const telasAtivas = pontos.filter(p => p.situacao === 'ATIVO').reduce((sum, p) => sum + p.quantidade_telas, 0);

      const resumo: PontosResumo = {
        total_pontos: totalPontos,
        total_telas: totalTelas,
        pontos_ativos: pontosAtivos,
        telas_ativas: telasAtivas,
        limite_pontos_contrato: limitePontos,
        limite_telas_contrato: limiteTelas,
        pontos_disponiveis: limitePontos !== null ? Math.max(0, limitePontos - totalPontos) : null,
        telas_disponiveis: limiteTelas !== null ? Math.max(0, limiteTelas - totalTelas) : null,
        percentual_uso_pontos: limitePontos !== null && limitePontos > 0 ? Math.round((totalPontos / limitePontos) * 100) : null,
        percentual_uso_telas: limiteTelas !== null && limiteTelas > 0 ? Math.round((totalTelas / limiteTelas) * 100) : null,
      };

      // Agrupar por cidade
      const porCidadeMap: Record<string, { cidade: string; estado: string; pontos: number; telas: number; ativos: number; inativos: number }> = {};
      pontos.forEach(p => {
        const key = `${p.cidade}/${p.estado}`;
        if (!porCidadeMap[key]) {
          porCidadeMap[key] = { cidade: p.cidade, estado: p.estado, pontos: 0, telas: 0, ativos: 0, inativos: 0 };
        }
        porCidadeMap[key].pontos++;
        porCidadeMap[key].telas += p.quantidade_telas;
        if (p.situacao === 'ATIVO') {
          porCidadeMap[key].ativos++;
        } else {
          porCidadeMap[key].inativos++;
        }
      });

      return { 
        pontos, 
        resumo, 
        por_cidade: Object.values(porCidadeMap) 
      };
    } catch (err) {
      console.error('[CustomerPortalDataService.getPontosDetalhados] Erro:', err);
      return { pontos: [], resumo: this.emptyResumo(), por_cidade: [] };
    }
  }

  /**
   * Inserções do anunciante (F-165): exibições REAIS gravadas pelo Player, atribuídas ao anunciante pela mídia.
   * Mesma fonte do KPI do início, do card "Onde seu anúncio passa" e das campanhas.
   */
  async getInsercoesDoAnunciante(dias = 30): Promise<InsercoesDoAnunciante> {
    return this.lerInsercoes('fn_portal_anunciante_insercoes', { p_dias: dias }, dias, 'getInsercoesDoAnunciante');
  }

  /** 7.4 — o mesmo relatório visto pela equipe interna (mesma empresa operadora ou OWNER; checado no banco). */
  async getInsercoesDoAnuncianteEquipe(clienteId: string, dias = 30): Promise<InsercoesDoAnunciante> {
    return this.lerInsercoes('fn_equipe_anunciante_insercoes', { p_cliente: clienteId, p_dias: dias }, dias, 'getInsercoesDoAnuncianteEquipe');
  }

  private async lerInsercoes(rpc: string, args: Record<string, unknown>, dias: number, origem: string): Promise<InsercoesDoAnunciante> {
    const vazio: InsercoesDoAnunciante = {
      periodo_dias: dias, total: 0, hoje: 0, ultimos_7_dias: 0, ultima_exibicao: null, segundos: 0, telas: 0, locais: 0,
      por_dia: [], por_anuncio: [], por_local: [], por_campanha: [],
    };
    try {
      const { data, error } = await supabase.rpc(rpc as never, args as never);
      if (error) {
        console.error(`[CustomerPortalDataService.${origem}] Erro:`, error);
        return vazio;
      }
      const r = data as unknown as (Partial<InsercoesDoAnunciante> & { status?: string }) | null;
      if (!r || r.status !== 'OK') return vazio;
      return {
        periodo_dias: Number(r.periodo_dias ?? dias),
        total: Number(r.total ?? 0),
        hoje: Number(r.hoje ?? 0),
        ultimos_7_dias: Number(r.ultimos_7_dias ?? 0),
        ultima_exibicao: r.ultima_exibicao ?? null,
        segundos: Number(r.segundos ?? 0),
        telas: Number(r.telas ?? 0),
        locais: Number(r.locais ?? 0),
        por_dia: r.por_dia ?? [],
        por_anuncio: r.por_anuncio ?? [],
        por_local: r.por_local ?? [],
        por_campanha: r.por_campanha ?? [],
      };
    } catch (err) {
      console.error(`[CustomerPortalDataService.${origem}] Erro:`, err);
      return vazio;
    }
  }

  /**
   * Busca campanhas com inserções do cliente (exibições reais por dia)
   */
  async getCampanhasComInsercoes(clienteId: string): Promise<CampanhaComInsercoes[]> {
    try {
      const { data: campanhas } = await supabase
        .from('campanhas')
        .select(`
          id,
          titulo,
          objetivo,
          data_inicio,
          data_fim,
          duracao_segundos,
          status,
          created_at,
          updated_at,
          motivo_revisao,
          revisado_em,
          contrato:contratos(id, numero_contrato, data_inicio, data_fim, status_workflow),
          artes:artes(id, titulo, tipo_midia, url_arquivo, duracao_segundos)
        `)
        .eq('cliente_id', clienteId)
        .order('created_at', { ascending: false });

      if (!campanhas || campanhas.length === 0) return [];

      const reais = await this.getInsercoesDoAnunciante(365);
      const porCampanha = new Map(reais.por_campanha.map(c => [c.id, c]));
      const contratoDe = (c: any) => (Array.isArray(c.contrato) ? c.contrato[0] : c.contrato) ?? null;
      const faturas = await this.getFaturasAbertasPorContrato(
        campanhas.map((c: any) => contratoDe(c)?.id).filter(Boolean) as string[],
      );

      return campanhas.map((c: any) => {
        const real = porCampanha.get(c.id);
        const insercoes: InsercaoPorDia[] = (real?.por_dia ?? []).map(d => ({ data: d.data, quantidade: Number(d.quantidade), campanhas: [] }));
        return {
          id: c.id,
          titulo: c.titulo,
          objetivo: c.objetivo,
          inicio: c.data_inicio,
          fim: c.data_fim,
          duracao_segundos: c.duracao_segundos,
          status: c.status,
          insercoes,
          total_insercoes: Number(real?.total ?? 0),
          created_at: c.created_at,
          updated_at: c.updated_at,
          motivo_revisao: c.motivo_revisao ?? null,
          revisado_em: c.revisado_em ?? null,
          contrato_status: contratoDe(c)?.status_workflow ?? null,
          fatura_aberta: faturas.get(contratoDe(c)?.id) ?? null,
        };
      });
    } catch (err) {
      console.error('[CustomerPortalDataService.getCampanhasComInsercoes] Erro:', err);
      return [];
    }
  }

  /**
   * Fatura em aberto mais antiga de cada contrato (contas_receber, a fonte canônica de cobrança).
   * Falha aqui nunca derruba a lista de campanhas: devolve mapa vazio.
   */
  async getFaturasAbertasPorContrato(contratoIds: string[]): Promise<Map<string, { codigo: string | null; identificador: string | null; status: string; vencimento: string | null }>> {
    const mapa = new Map<string, { codigo: string | null; identificador: string | null; status: string; vencimento: string | null }>();
    const ids = [...new Set(contratoIds)];
    if (ids.length === 0) return mapa;
    try {
      const { data, error } = await (supabase.from('contas_receber') as any)
        .select('contrato_id, codigo_operacional, public_identifier, status, data_vencimento')
        .in('contrato_id', ids)
        .not('status', 'in', '(PAGO,PAGA,CONCILIADA,CANCELADO,CANCELADA)')
        .order('data_vencimento', { ascending: true });
      if (error) throw error;
      for (const f of (data ?? []) as any[]) {
        if (!f.contrato_id || mapa.has(f.contrato_id)) continue;
        mapa.set(f.contrato_id, {
          codigo: f.codigo_operacional ?? null,
          identificador: f.public_identifier ?? null,
          status: f.status,
          vencimento: f.data_vencimento ?? null,
        });
      }
    } catch (err) {
      console.warn('[CustomerPortalDataService.getFaturasAbertasPorContrato] sem faturas:', err);
    }
    return mapa;
  }

  /**
   * Fatura em aberto mais antiga do cliente (qualquer contrato), para o passo de pagamento da Nova Campanha.
   */
  async getFaturaEmAberto(clienteId: string): Promise<{ codigo: string | null; identificador: string | null; status: string; vencimento: string | null; valor: number | null } | null> {
    if (!clienteId) return null;
    try {
      const { data, error } = await (supabase.from('contas_receber') as any)
        .select('codigo_operacional, public_identifier, status, data_vencimento, valor')
        .eq('cliente_id', clienteId)
        .not('status', 'in', '(PAGO,PAGA,CONCILIADA,CANCELADO,CANCELADA)')
        .order('data_vencimento', { ascending: true })
        .limit(1);
      if (error) throw error;
      const f = (data ?? [])[0];
      if (!f) return null;
      return {
        codigo: f.codigo_operacional ?? null,
        identificador: f.public_identifier ?? null,
        status: f.status,
        vencimento: f.data_vencimento ?? null,
        valor: f.valor != null ? Number(f.valor) : null,
      };
    } catch (err) {
      console.warn('[CustomerPortalDataService.getFaturaEmAberto] sem fatura:', err);
      return null;
    }
  }

  /**
   * Busca ocupação da rede (visão geral da rede da operadora)
   */
  async getOcupacaoRede(empresaOperadoraId: string): Promise<OcupacaoRede> {
    try {
      // Buscar todos os pontos/telas da rede da operadora
      // (telas não tem FK para unidades; o caminho real é telas -> locais -> unidades)
      const { data: telas, error: telasErr } = await supabase
        .from('telas')
        .select(`
          id,
          nome_tela,
          resolucao,
          orientacao,
          ativo,
          local:locais(id, nome, unidade:unidades(id, nome, cidade, estado, endereco))
        `)
        .eq('empresa_operadora_id', empresaOperadoraId);

      if (telasErr) {
        console.error('[CustomerPortalDataService.getOcupacaoRede] telas:', telasErr);
        return this.emptyOcupacaoRede();
      }
      if (!telas) {
        return this.emptyOcupacaoRede();
      }

      // Buscar pontos ocupados (via pi_locais ativos)
      const { data: pisAtivos } = await supabase
        .from('pedidos_insercao')
        .select(`
          id,
          contrato:contratos!inner(empresa_operadora_id)
        `)
        .eq('contrato.empresa_operadora_id', empresaOperadoraId)
        .in('status', ['EM_EXIBICAO', 'APROVADO', 'EM_VEICULACAO']);

      const piIdsAtivos = pisAtivos?.map(p => p.id) || [];

      let telasOcupadasIds: string[] = [];
      if (piIdsAtivos.length > 0) {
        const { data: locaisOcupados } = await supabase
          .from('pi_locais')
          .select('tela_id')
          .in('pi_id', piIdsAtivos);
        telasOcupadasIds = (locaisOcupados || []).map(l => l.tela_id).filter(Boolean) as string[];
      }

      const totalTelas = telas.length;
      const totalPontos = telas.length; // Assumindo 1 tela = 1 ponto para simplificar
      const telasOcupadas = telas.filter(t => telasOcupadasIds.includes(t.id)).length;
      const pontosOcupados = telasOcupadas; // Simplificação
      const telasLivres = totalTelas - telasOcupadas;
      const pontosLivres = totalPontos - pontosOcupados;

      // Agrupar por cidade
      const porCidadeMap: Record<string, { cidade: string; estado: string; pontos: number; telas: number; ocupados: number; livres: number }> = {};
      telas.forEach(tela => {
        const cidade = tela.local?.unidade?.cidade || 'Sem Cidade';
        const estado = tela.local?.unidade?.estado || 'N/I';
        const key = `${cidade}/${estado}`;
        
        if (!porCidadeMap[key]) {
          porCidadeMap[key] = { cidade, estado, pontos: 0, telas: 0, ocupados: 0, livres: 0 };
        }
        porCidadeMap[key].pontos++;
        porCidadeMap[key].telas++;
        if (telasOcupadasIds.includes(tela.id)) {
          porCidadeMap[key].ocupados++;
        } else {
          porCidadeMap[key].livres++;
        }
      });

      // Agrupar por tipo (simplificado - todos display_digital por enquanto)
      const porTipo = [{ tipo: 'display_digital', pontos: totalPontos, telas: totalTelas }];

      return {
        total_pontos_rede: totalPontos,
        total_telas_rede: totalTelas,
        pontos_ocupados: pontosOcupados,
        telas_ocupadas: telasOcupadas,
        pontos_livres: pontosLivres,
        telas_livres: telasLivres,
        taxa_ocupacao_pontos: totalPontos > 0 ? Math.round((pontosOcupados / totalPontos) * 100) : 0,
        taxa_ocupacao_telas: totalTelas > 0 ? Math.round((telasOcupadas / totalTelas) * 100) : 0,
        por_cidade: Object.values(porCidadeMap),
        por_tipo: porTipo,
      };
    } catch (err) {
      console.error('[CustomerPortalDataService.getOcupacaoRede] Erro:', err);
      return this.emptyOcupacaoRede();
    }
  }

  private emptyResumo(): PontosResumo {
    return {
      total_pontos: 0,
      total_telas: 0,
      pontos_ativos: 0,
      telas_ativas: 0,
      limite_pontos_contrato: null,
      limite_telas_contrato: null,
      pontos_disponiveis: null,
      telas_disponiveis: null,
      percentual_uso_pontos: null,
      percentual_uso_telas: null,
    };
  }

  private emptyOcupacaoRede(): OcupacaoRede {
    return {
      total_pontos_rede: 0,
      total_telas_rede: 0,
      pontos_ocupados: 0,
      telas_ocupadas: 0,
      pontos_livres: 0,
      telas_livres: 0,
      taxa_ocupacao_pontos: 0,
      taxa_ocupacao_telas: 0,
      por_cidade: [],
      por_tipo: [],
    };
  }
}

export const customerPortalDataService = new CustomerPortalDataService();