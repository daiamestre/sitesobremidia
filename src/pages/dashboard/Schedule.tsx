import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, ExternalLink, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { agendamentoService, type AgendamentoCompleto } from '@/modules/crm/services/agendamento.service';

/** Destino real do módulo de agendamento (lista, calendário, criação e detalhes). */
export const AGENDAMENTO_REAL = '/representantes/agendamento';

const COR_STATUS: Record<string, string> = {
  ATIVO: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  SINCRONIZADO: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  PROGRAMADO: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
  VALIDADO: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
  RASCUNHO: 'bg-purple-500/15 text-purple-500 border-purple-500/30',
  SUSPENSO: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
};

const data = (d?: string) => (d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

/**
 * Agendamento (painel): lista os agendamentos REAIS (tabela `agendamentos`, via agendamentoService)
 * e leva ao módulo completo em /representantes/agendamento. Sem tela vazia de enfeite.
 */
export default function Schedule() {
  const { empresaOperadoraId } = useAuth();
  const [itens, setItens] = useState<AgendamentoCompleto[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let vivo = true;
    setCarregando(true);
    agendamentoService
      .listSchedules(empresaOperadoraId || undefined)
      .then((d) => { if (vivo) setItens(d); })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, [empresaOperadoraId]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Agendamento</h1>
          <p className="text-muted-foreground">Programação real das campanhas na rede de telas</p>
        </div>
        <Button asChild className="gradient-primary">
          <Link to={AGENDAMENTO_REAL} data-testid="abrir-agendamento-real">
            <ExternalLink className="h-4 w-4 mr-2" />
            Abrir módulo de agendamento
          </Link>
        </Button>
      </div>

      {carregando ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : itens.length === 0 ? (
        <Card className="glass">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="p-6 rounded-full bg-muted/50 mb-4">
              <Calendar className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Nenhum agendamento</h3>
            <p className="text-muted-foreground text-center max-w-md mb-4">
              Os agendamentos nascem de um pedido de inserção aprovado e são programados no módulo de agendamento.
            </p>
            <Button asChild variant="outline">
              <Link to={AGENDAMENTO_REAL}>Ir para o agendamento</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass">
          <CardContent className="p-0 divide-y divide-border" data-testid="lista-agendamentos">
            {itens.map((a) => (
              <Link
                key={a.id}
                to={`${AGENDAMENTO_REAL}/${a.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 hover:bg-muted/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{a.titulo}</p>
                  <p className="text-xs text-muted-foreground">
                    {data(a.inicio)} → {data(a.fim)}
                    {a.pedido_insercao?.numero_pi ? ` · PI ${a.pedido_insercao.numero_pi}` : ''}
                    {Array.isArray(a.grade) ? ` · ${a.grade.length} tela(s) na grade` : ''}
                  </p>
                </div>
                <Badge variant="outline" className={COR_STATUS[a.status] ?? 'text-muted-foreground'}>{a.status}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
