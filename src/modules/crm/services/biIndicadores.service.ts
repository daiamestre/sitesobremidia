import { supabase } from '@/integrations/supabase/client';
import { fetchPlaybackTotals } from '@/lib/playbackStats';

/**
 * Indicadores das páginas de BI (Operacional, Ocupação, Comercial) lidos SÓ de tabelas reais.
 * Regra: valor null = sem dado / sem fonte → a tela mostra "—" com o motivo. Nunca número de enfeite.
 */
export interface IndicadorBI {
  rotulo: string;
  /** texto pronto para a tela; null = sem dado */
  valor: string | null;
  /** explica de onde vem o número ou por que não há */
  nota: string;
}

const DIA_MS = 24 * 60 * 60 * 1000;
const num = (n: number) => n.toLocaleString('pt-BR');
const pct = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Status de contrato com campanha em produção / no ar (contratos.status_workflow). */
export const STATUS_CONTRATO_ATIVO = ['EM_PRODUCAO', 'AGUARDANDO_APROVACAO', 'CAMPANHA_APROVADA', 'CAMPANHA_ATIVA'];
/** Faturas que não entram no ticket médio. */
const FATURA_FORA = '(CANCELADO,CANCELADA)';

/** Falha de exibição: Player web grava status 'failed'; registros antigos usam resultado 'ERROR'. */
export const FILTRO_FALHA_EXIBICAO = 'resultado.eq.ERROR,status.in.(failed,error)';

export async function indicadoresOperacionais(empresa?: string | null, agora: Date = new Date()): Promise<IndicadorBI[]> {
  const desde = new Date(agora.getTime() - 30 * DIA_MS).toISOString();
  // playback_logs não tem empresa: o recorte por empresa vem da RLS do banco.
  let qPlayers = supabase.from('players').select('status_online');
  if (empresa) qPlayers = qPlayers.eq('empresa_operadora_id', empresa);
  const [tot, fal, pl] = await Promise.all([
    supabase.from('playback_logs').select('id', { count: 'exact', head: true }).gte('started_at', desde),
    supabase.from('playback_logs').select('id', { count: 'exact', head: true }).gte('started_at', desde).or(FILTRO_FALHA_EXIBICAO),
    qPlayers,
  ]);
  const okExib = !tot.error && !fal.error;
  const total = tot.count ?? 0;
  const falhas = fal.count ?? 0;
  const players = (pl.data as Array<{ status_online: boolean }> | null) ?? [];
  const online = players.filter((p) => p.status_online).length;

  return [
    {
      rotulo: 'Exibições registradas (30 dias)',
      valor: okExib ? num(total) : null,
      nota: okExib ? 'Proof-of-play gravado pelos players (playback_logs).' : 'Não foi possível ler as exibições agora.',
    },
    {
      rotulo: 'Exibições sem falha (30 dias)',
      valor: okExib && total > 0 ? pct(((total - falhas) / total) * 100) : null,
      nota: !okExib
        ? 'Não foi possível ler as exibições agora.'
        : total > 0
          ? `${num(falhas)} falha(s) registrada(s) no período.`
          : 'Sem exibições no período para medir.',
    },
    {
      rotulo: 'Players online agora',
      valor: !pl.error && players.length > 0 ? `${num(online)} / ${num(players.length)}` : null,
      nota: pl.error ? 'Não foi possível ler os players agora.' : players.length > 0 ? 'Status atual dos players cadastrados.' : 'Nenhum player cadastrado.',
    },
  ];
}

export async function indicadoresOcupacao(empresa?: string | null, agora: Date = new Date()): Promise<IndicadorBI[]> {
  const hoje = agora.toISOString().slice(0, 10);
  let qTelas = supabase.from('screens').select('id, custom_id');
  if (empresa) qTelas = qTelas.eq('empresa_operadora_id', empresa);
  let qCampanhas = supabase.from('campanhas').select('id', { count: 'exact', head: true }).in('status', ['ACTIVE', 'APPROVED']).gte('data_fim', hoje);
  if (empresa) qCampanhas = qCampanhas.eq('empresa_operadora_id', empresa);
  const [tel, cam] = await Promise.all([qTelas, qCampanhas]);
  const telas = (tel.data as Array<{ id: string; custom_id: string | null }> | null) ?? [];

  // Telas que exibiram algo nos últimos 7 dias (playback_logs.screen_id pode ser o uuid ou o custom_id).
  let ativas: number | null = null;
  if (!tel.error && telas.length > 0) {
    try {
      const ids = telas.flatMap((t) => [t.id, t.custom_id].filter(Boolean) as string[]);
      const totais = await fetchPlaybackTotals(ids);
      const corte = agora.getTime() - 7 * DIA_MS;
      const recente = (id?: string | null) => {
        const ult = id ? totais[id]?.last_playback : null;
        return !!ult && new Date(ult).getTime() >= corte;
      };
      ativas = telas.filter((t) => recente(t.id) || recente(t.custom_id)).length;
    } catch (err) {
      console.warn('[BI] fn_playback_totals indisponível:', err);
    }
  }

  return [
    {
      rotulo: 'Telas cadastradas',
      valor: !tel.error && telas.length > 0 ? num(telas.length) : null,
      nota: tel.error ? 'Não foi possível ler as telas agora.' : telas.length > 0 ? 'Telas da rede (screens).' : 'Nenhuma tela cadastrada.',
    },
    {
      rotulo: 'Telas exibindo (últimos 7 dias)',
      valor: ativas !== null ? `${num(ativas)} / ${num(telas.length)}` : null,
      nota: ativas !== null ? 'Telas com ao menos uma exibição registrada.' : 'Sem telas ou sem leitura das exibições.',
    },
    {
      rotulo: 'Campanhas aprovadas em vigor',
      valor: cam.error ? null : num(cam.count ?? 0),
      nota: cam.error ? 'Não foi possível ler as campanhas agora.' : 'Campanhas aprovadas/ativas com fim a partir de hoje.',
    },
    {
      rotulo: 'Ocupação do horário nobre',
      valor: null,
      nota: 'Sem fonte de dados: a rede não registra capacidade de slots por horário.',
    },
  ];
}

export async function indicadoresComerciais(empresa?: string | null): Promise<IndicadorBI[]> {
  let qClientes = supabase.from('clientes').select('id', { count: 'exact', head: true });
  if (empresa) qClientes = qClientes.eq('empresa_operadora_id', empresa);
  let qContratos = supabase.from('contratos').select('id', { count: 'exact', head: true }).is('deleted_at', null).in('status_workflow', STATUS_CONTRATO_ATIVO);
  if (empresa) qContratos = qContratos.eq('empresa_operadora_id', empresa);
  let qFaturas = supabase.from('contas_receber').select('valor').not('status', 'in', FATURA_FORA);
  if (empresa) qFaturas = qFaturas.eq('empresa_operadora_id', empresa);
  const [cli, con, fat] = await Promise.all([qClientes, qContratos, qFaturas]);
  const faturas = (fat.data as Array<{ valor: number | string | null }> | null) ?? [];
  const soma = faturas.reduce((a, f) => a + (Number(f.valor) || 0), 0);

  return [
    {
      rotulo: 'Clientes cadastrados',
      valor: cli.error ? null : num(cli.count ?? 0),
      nota: cli.error ? 'Não foi possível ler os clientes agora.' : 'Clientes do CRM.',
    },
    {
      rotulo: 'Contratos ativos',
      valor: con.error ? null : num(con.count ?? 0),
      nota: con.error ? 'Não foi possível ler os contratos agora.' : 'Em produção, em aprovação, aprovados ou com campanha no ar.',
    },
    {
      rotulo: 'Ticket médio por fatura',
      valor: !fat.error && faturas.length > 0 ? brl(soma / faturas.length) : null,
      nota: fat.error ? 'Não foi possível ler as faturas agora.' : faturas.length > 0 ? `Média de ${num(faturas.length)} fatura(s) não canceladas (contas_receber).` : 'Nenhuma fatura emitida.',
    },
    {
      rotulo: 'CAC / LTV / retenção',
      valor: null,
      nota: 'Sem fonte de dados: o sistema não registra custo de aquisição nem cancelamentos por período.',
    },
  ];
}
