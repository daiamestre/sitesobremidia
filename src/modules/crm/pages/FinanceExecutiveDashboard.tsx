import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { financeiroService } from '../services/financeiro.service';
import { ResumoFinanceiro } from '../components/financeiro/ResumoFinanceiro';
import { WebhookInterBotao } from '../components/financeiro/WebhookInterBotao';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DollarSign, TrendingUp, AlertTriangle, ArrowLeft, BarChart3, PieChart, Landmark, FileText, Loader2 } from 'lucide-react';

export default function FinanceExecutiveDashboard() {
  const navigate = useNavigate();
  // F-171: números reais (cobranças, pagamentos recebidos, comissões) — antes eram zeros fixos
  const { data: r, isLoading: loading } = useQuery({
    queryKey: ['financeiro-resumo', 'executivo'],
    queryFn: () => financeiroService.getResumoFinanceiro(),
    staleTime: 30_000,
  });
  const metrics = {
    mrr: r?.mrr ?? 0,
    arr: (r?.mrr ?? 0) * 12,
    ticketMedio: r?.ticket_medio ?? 0,
    inadimplencia: r?.inadimplencia_pct ?? 0,
  };

  const getBasePath = () => window.location.pathname.startsWith('/workspace') ? '/workspace' : '/representantes';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fade-in pb-12">
      <div className="p-6 rounded-2xl border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-emerald-400" />
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white">Dashboard Financeiro Executivo</h2>
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 ml-2">FASE 9.1-B</Badge>
          </div>
          <p className="text-slate-300 text-xs">Visão Consolidada de MRR, ARR, Inadimplência, Margens e Fluxo Executivo</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <WebhookInterBotao />
          <Button onClick={() => navigate(`${getBasePath()}/financeiro/cobrancas`)} variant="outline" className="border-rose-500/30 text-rose-400 rounded-xl text-xs gap-1.5" data-testid="ir-cobrancas">
            <AlertTriangle className="h-4 w-4" /> Central de Cobranças
          </Button>
          <Button onClick={() => navigate(`${getBasePath()}/financeiro/fluxo-caixa`)} variant="outline" className="border-emerald-500/30 text-emerald-400 rounded-xl text-xs gap-1.5" data-testid="ir-fluxo-caixa">
            <Landmark className="h-4 w-4" /> Fluxo de Caixa
          </Button>
          <Button onClick={() => navigate(`${getBasePath()}/financeiro/recebiveis`)} variant="outline" className="border-sky-500/30 text-sky-400 rounded-xl text-xs gap-1.5" data-testid="ir-recebiveis">
            <DollarSign className="h-4 w-4" /> Contas a Receber
          </Button>
          <Button onClick={() => navigate(`${getBasePath()}/financeiro/dre`)} variant="outline" className="border-blue-500/30 text-blue-400 rounded-xl text-xs gap-1.5">
            <FileText className="h-4 w-4" /> DRE
          </Button>
          <Button onClick={() => navigate(`${getBasePath()}/financeiro/regras-comissao`)} variant="outline" className="border-purple-500/30 text-purple-400 rounded-xl text-xs gap-1.5">
            <PieChart className="h-4 w-4" /> Regras Comissão
          </Button>
          <Button onClick={() => navigate(`${getBasePath()}/`)} variant="outline" className="border-slate-700 text-slate-300 rounded-xl gap-2 text-xs">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-xl rounded-2xl">
          <CardContent className="p-3 xl:p-4 flex items-center gap-2 xl:gap-3">
            <div className="p-2 xl:p-3 shrink-0 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <span className="text-slate-400 text-xs block font-semibold">MRR (cobranças mensais do mês)</span>
              <strong className="text-lg font-bold text-emerald-400">
                {metrics.mrr > 0 ? `R$ ${metrics.mrr.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'R$ 0,00'}
              </strong>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-xl rounded-2xl">
          <CardContent className="p-3 xl:p-4 flex items-center gap-2 xl:gap-3">
            <div className="p-2 xl:p-3 shrink-0 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <span className="text-slate-400 text-xs block font-semibold">ARR (MRR × 12)</span>
              <strong className="text-lg font-bold text-blue-400">
                {metrics.arr > 0 ? `R$ ${metrics.arr.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'R$ 0,00'}
              </strong>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-xl rounded-2xl">
          <CardContent className="p-3 xl:p-4 flex items-center gap-2 xl:gap-3">
            <div className="p-2 xl:p-3 shrink-0 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Landmark className="h-6 w-6" />
            </div>
            <div>
              <span className="text-slate-400 text-xs block font-semibold">Ticket Médio</span>
              <strong className="text-lg font-bold text-amber-400">
                {metrics.ticketMedio > 0 ? `R$ ${metrics.ticketMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A'}
              </strong>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-xl rounded-2xl">
          <CardContent className="p-3 xl:p-4 flex items-center gap-2 xl:gap-3">
            <div className="p-2 xl:p-3 shrink-0 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <span className="text-slate-400 text-xs block font-semibold">Inadimplência</span>
              <strong className="text-lg font-bold text-rose-400">
                {metrics.inadimplencia > 0 ? `${metrics.inadimplencia.toLocaleString('pt-BR')}%` : '0,0%'}
              </strong>
            </div>
          </CardContent>
        </Card>
      </div>

      <ResumoFinanceiro />
    </div>
  );
}
