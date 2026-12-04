export interface PontoComLimite {
  id: string;
  nome: string;
  tipo: 'tv_corporativa' | 'painel_led' | 'display_digital' | 'totem';
  cidade: string;
  estado: string;
  endereco: string;
  resolucao: string;
  ativo: boolean;
  tela_id?: string;
  tela_nome?: string;
  tela_capa_url?: string;
  tela_resolucao?: string;
  tela_orientacao?: 'horizontal' | 'vertical';
  unidade_id?: string;
  unidade_nome?: string;
  pi_id?: string;
  pi_status?: string;
  quantidade_telas: number;
}

export interface PontosResumo {
  total_pontos: number;
  total_telas: number;
  pontos_ativos: number;
  telas_ativas: number;
  limite_pontos_contrato: number | null;
  limite_telas_contrato: number | null;
  pontos_disponiveis: number | null;
  telas_disponiveis: number | null;
  percentual_uso_pontos: number | null;
  percentual_uso_telas: number | null;
}

export interface InsercaoPorDia {
  data: string;
  quantidade: number;
  campanhas: Array<{
    id: string;
    titulo: string;
    duracao_segundos: number;
    status: string;
    ponto_nome?: string;
    tela_nome?: string;
    cidade?: string;
    estado?: string;
  }>;
}

/** F-165 — onde o anúncio passou: ponto parceiro, tela própria do anunciante ou tela da rede (sem ponto). */
export type TipoDeLocalDeExibicao = 'PARCEIRO' | 'PROPRIA' | 'REDE';

export interface InsercaoDoDiaDetalhada {
  data: string;
  quantidade: number;
  /** 7.4 — tempo no ar somado no dia (segundos) */
  segundos?: number;
  midias: Array<{ media_id: string; nome: string; quantidade: number }>;
  locais: Array<{ chave: string; nome: string; tipo: TipoDeLocalDeExibicao; cidade?: string | null; quantidade: number }>;
}

export interface InsercaoDoAnuncio {
  media_id: string;
  nome: string;
  total: number;
  hoje: number;
  ultimos_7_dias: number;
  ultima: string | null;
  /** 7.4 — tempo no ar (segundos) e telas distintas */
  segundos?: number;
  telas?: number;
  locais: Array<{ chave: string; nome: string; tipo: TipoDeLocalDeExibicao; quantidade: number }>;
}

export interface InsercaoDoLocal {
  chave: string;
  tipo: TipoDeLocalDeExibicao;
  nome: string;
  cidade?: string | null;
  total: number;
  hoje: number;
  ultimos_7_dias: number;
  ultima: string | null;
  /** 7.4 — tempo no ar (segundos) e telas distintas */
  segundos?: number;
  telas?: number;
}

export interface InsercoesDoAnunciante {
  periodo_dias: number;
  total: number;
  hoje: number;
  ultimos_7_dias: number;
  ultima_exibicao: string | null;
  /** 7.4 — tempo total no ar (segundos), telas e locais distintos no período */
  segundos: number;
  telas: number;
  locais: number;
  por_dia: InsercaoDoDiaDetalhada[];
  por_anuncio: InsercaoDoAnuncio[];
  por_local: InsercaoDoLocal[];
  por_campanha: Array<{ id: string; titulo: string; status: string; total: number; por_dia: Array<{ data: string; quantidade: number }> }>;
}

export interface CampanhaComInsercoes {
  id: string;
  titulo: string;
  objetivo?: string;
  inicio: string;
  fim: string;
  duracao_segundos: number;
  status: string;
  pontos_exibicao_ids?: string[];
  insercoes: InsercaoPorDia[];
  total_insercoes: number;
  created_at: string;
  updated_at: string;
  /** contratos.status_workflow do contrato da campanha (ex.: AGUARDANDO_PAGAMENTO, SUSPENSO_FINANCEIRO) */
  contrato_status?: string | null;
  /** fatura em aberto mais antiga do contrato (contas_receber), para o link real de pagamento */
  fatura_aberta?: { codigo: string | null; identificador: string | null; status: string; vencimento: string | null } | null;
  /** F-386: motivo da recusa do operador (campanha volta a rascunho com ele) */
  motivo_revisao?: string | null;
  revisado_em?: string | null;
}

export interface OcupacaoRede {
  total_pontos_rede: number;
  total_telas_rede: number;
  pontos_ocupados: number;
  telas_ocupadas: number;
  pontos_livres: number;
  telas_livres: number;
  taxa_ocupacao_pontos: number;
  taxa_ocupacao_telas: number;
  por_cidade: Array<{
    cidade: string;
    estado: string;
    pontos: number;
    telas: number;
    ocupados: number;
    livres: number;
  }>;
  por_tipo: Array<{
    tipo: string;
    pontos: number;
    telas: number;
  }>;
}

export interface ContratoDetalhePortal {
  id: string;
  numero_contrato: string;
  tipo_contrato?: string | null;
  data_inicio: string;
  data_fim: string;
  valor_mensal: number;
  forma_pagamento: string;
  status_documento: string;
  status_workflow?: string;
  pdf_object_key?: string | null;
  pdf_assinado_key?: string | null;
  assinatura_envelope_id?: string | null;
  documento_enviado_em?: string | null;
  documento_assinado_em?: string | null;
  itens: Array<{
    servico_nome: string;
    quantidade: number;
    valor_unitario: number;
    valor_total: number;
  }>;
  max_pontos: number | null;
  max_telas: number | null;
  vigente: boolean;
  dias_restantes: number;
}

export interface DashboardKPIsCliente {
  campanhas_ativas: number;
  artes_aprovadas_pct: number;
  contratos_vigentes: number;
  chamados_abertos: number;
  total_pontos: number;
  total_telas: number;
  pontos_disponiveis: number | null;
  telas_disponiveis: number | null;
}