import { hojeSaoPaulo, linkDaFatura, situacaoCobranca } from '@/lib/situacaoCobranca';

/**
 * Status real da campanha no Portal do Anunciante, lido do banco:
 * `campanhas.status` + `contratos.status_workflow` (SUSPENSO_FINANCEIRO etc.) + período + fatura em aberto.
 * Nunca inventa estado: o que não se reconhece aparece com o texto cru do banco.
 */
export type EtapaCampanha =
  | 'RASCUNHO'
  | 'EM_ANALISE'
  | 'RECUSADA'
  | 'AGUARDANDO_CONTRATO'
  | 'AGUARDANDO_PAGAMENTO'
  | 'SUSPENSA'
  | 'AGENDADA'
  | 'APROVADA'
  | 'NO_AR'
  | 'PAUSADA'
  | 'ENCERRADA'
  | 'CANCELADA'
  | 'DESCONHECIDA';

export interface FaturaAbertaCampanha {
  codigo: string | null;
  identificador: string | null;
  status: string;
  vencimento: string | null;
}

export interface EntradaStatusCampanha {
  status: string | null | undefined;
  inicio?: string | null;
  fim?: string | null;
  contratoStatus?: string | null;
  fatura?: FaturaAbertaCampanha | null;
  /** F-386: motivo da recusa; rascunho com motivo = recusada, aguardando correção */
  motivoRevisao?: string | null;
  hoje?: string;
}

export interface StatusCampanhaPortal {
  etapa: EtapaCampanha;
  texto: string;
  /** classes Tailwind do selo */
  cor: string;
  /** vai para a aba "Histórico" */
  historico: boolean;
  /** link real da fatura (página pública de pagamento PIX/boleto) quando há cobrança em aberto */
  linkPagamento: string | null;
  /** detalhe curto para o cliente (ex.: "Em atraso há 6 dias") */
  detalhe: string | null;
}

const COR: Record<EtapaCampanha, string> = {
  RASCUNHO: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  EM_ANALISE: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  RECUSADA: 'bg-red-500/20 text-red-300 border-red-500/30',
  AGUARDANDO_CONTRATO: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  AGUARDANDO_PAGAMENTO: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  SUSPENSA: 'bg-red-500/20 text-red-300 border-red-500/30',
  AGENDADA: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  APROVADA: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  NO_AR: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  PAUSADA: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  ENCERRADA: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  CANCELADA: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  DESCONHECIDA: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
};

const TEXTO: Record<Exclude<EtapaCampanha, 'DESCONHECIDA'>, string> = {
  RASCUNHO: 'Rascunho',
  EM_ANALISE: 'Em análise',
  RECUSADA: 'Recusada',
  AGUARDANDO_CONTRATO: 'Aguardando contrato',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  SUSPENSA: 'Suspensa por atraso',
  AGENDADA: 'Aprovada — aguardando início',
  APROVADA: 'Aprovada',
  NO_AR: 'No ar',
  PAUSADA: 'Pausada',
  ENCERRADA: 'Encerrada',
  CANCELADA: 'Cancelada',
};

const dia = (d?: string | null) => (d ? String(d).slice(0, 10) : '');

export function statusCampanhaPortal(e: EntradaStatusCampanha): StatusCampanhaPortal {
  const hoje = e.hoje ?? hojeSaoPaulo();
  const s = String(e.status ?? '').trim().toUpperCase();
  const k = String(e.contratoStatus ?? '').trim().toUpperCase();
  const sit = e.fatura ? situacaoCobranca(e.fatura.status, e.fatura.vencimento, hoje) : null;
  const faturaPendente = sit && (sit.tipo === 'aberta' || sit.tipo === 'atraso') ? e.fatura! : null;
  const link = faturaPendente ? linkDaFatura(faturaPendente.codigo, faturaPendente.identificador) : null;

  const montar = (etapa: EtapaCampanha, extra: Partial<StatusCampanhaPortal> = {}): StatusCampanhaPortal => ({
    etapa,
    texto: etapa === 'DESCONHECIDA' ? (s || 'Sem status') : TEXTO[etapa],
    cor: COR[etapa],
    historico: etapa === 'ENCERRADA' || etapa === 'CANCELADA',
    linkPagamento: null,
    detalhe: null,
    ...extra,
  });

  if (['CANCELADA', 'CANCELADO', 'CANCELLED', 'CANCELED'].includes(s) || k === 'CANCELADO') return montar('CANCELADA');
  if (['DRAFT', 'RASCUNHO'].includes(s) && e.motivoRevisao?.trim()) {
    return montar('RECUSADA', { detalhe: `Motivo: ${e.motivoRevisao.trim()} — corrija e envie de novo.` });
  }
  if (['DRAFT', 'RASCUNHO'].includes(s)) return montar('RASCUNHO');
  if (['REVIEW', 'EM_ANALISE', 'PENDING_REVIEW', 'EM_REVISAO'].includes(s)) return montar('EM_ANALISE');
  if (['REJECTED', 'RECUSADA', 'REPROVADA'].includes(s)) return montar('RECUSADA');
  if (['FINISHED', 'CONCLUIDA', 'ENCERRADA', 'COMPLETED'].includes(s) || k === 'CAMPANHA_FINALIZADA') return montar('ENCERRADA');
  if (dia(e.fim) && dia(e.fim) < hoje) return montar('ENCERRADA');

  if (k === 'SUSPENSO_FINANCEIRO') {
    return montar('SUSPENSA', { linkPagamento: link, detalhe: sit && sit.tipo === 'atraso' ? sit.texto : null });
  }
  if (['PROSPECT', 'PROPOSTA_GERADA', 'AGUARDANDO_ASSINATURA'].includes(k)) return montar('AGUARDANDO_CONTRATO');
  if (k === 'AGUARDANDO_PAGAMENTO') {
    return montar('AGUARDANDO_PAGAMENTO', {
      linkPagamento: link,
      detalhe: link ? (sit?.texto ?? null) : 'A cobrança ainda não foi gerada pela equipe.',
    });
  }
  if (['PAUSED', 'PAUSADA', 'PAUSADO'].includes(s)) return montar('PAUSADA');

  const aprovada = ['APPROVED', 'APROVADA'].includes(s);
  const ativa = ['ACTIVE', 'VEICULANDO', 'ATIVA', 'ATIVO'].includes(s);
  if (aprovada || ativa) {
    if (dia(e.inicio) && dia(e.inicio) > hoje) return montar('AGENDADA');
    // atraso ainda sem suspensão do contrato: segue no ar, mas o cliente vê a fatura
    const aviso = sit && sit.tipo === 'atraso' ? { linkPagamento: link, detalhe: sit.texto } : {};
    return montar(ativa ? 'NO_AR' : 'APROVADA', aviso);
  }
  return montar('DESCONHECIDA');
}
