import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Loader2, RadioTower, RefreshCw, Handshake, Check, X, Ban } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  programaticaService,
  type DealProgramatico,
  type InventarioPonto,
  type StatusDeal,
} from '../services/programatica.service';

const hoje = () => new Date().toISOString().slice(0, 10);
const somarDias = (iso: string, d: number) => {
  const x = new Date(iso + 'T12:00:00');
  x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};
const num = (n: number | null | undefined) => Number(n ?? 0).toLocaleString('pt-BR');
const reais = (n: number | null | undefined) =>
  Number(n ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const data = (iso: string) => iso.split('-').reverse().join('/');

const COR_STATUS: Record<StatusDeal, string> = {
  PROPOSTO: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  ACEITO: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  RECUSADO: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  CANCELADO: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
};

const corOcupacao = (pct: number) => (pct >= 90 ? 'bg-rose-500' : pct >= 60 ? 'bg-amber-500' : 'bg-emerald-500');

/**
 * Programática DOOH (2.14): inventário disponível por ponto (cotas livres, público agregado) e venda
 * direta de espaço (deals). Sem SSP/OpenRTB: isso depende de parceiro.
 */
export default function ProgramaticaPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [inicio, setInicio] = useState(hoje());
  const [fim, setFim] = useState(somarDias(hoje(), 30));
  const [inv, setInv] = useState<InventarioPonto[]>([]);
  const [deals, setDeals] = useState<DealProgramatico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({ pontoId: '', comprador: '', contato: '', cotas: '1', valor: '', observacao: '' });

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [i, d] = await Promise.all([programaticaService.inventario(inicio, fim), programaticaService.listarDeals()]);
      setInv(i);
      setDeals(d);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao carregar');
    } finally {
      setCarregando(false);
    }
  }, [inicio, fim]);

  useEffect(() => {
    if (inicio && fim && fim >= inicio) carregar();
  }, [carregar, inicio, fim]);

  const resumo = useMemo(
    () => ({
      pontos: inv.length,
      livres: inv.reduce((s, l) => s + l.cotas_livres, 0),
      total: inv.reduce((s, l) => s + l.cotas_total, 0),
      publico: inv.reduce((s, l) => s + l.publico_periodo, 0),
      online: inv.reduce((s, l) => s + l.telas_online, 0),
      telas: inv.reduce((s, l) => s + l.telas, 0),
    }),
    [inv],
  );

  const pontoEscolhido = inv.find((l) => l.ponto_id === form.pontoId);

  const propor = async () => {
    const cotas = Math.max(1, parseInt(form.cotas, 10) || 1);
    const valor = Math.max(0, Number(form.valor.replace(/\./g, '').replace(',', '.')) || 0);
    if (!form.pontoId || !form.comprador.trim()) {
      toast({ title: 'Escolha o ponto e informe o comprador', variant: 'destructive' });
      return;
    }
    setSalvando(true);
    try {
      await programaticaService.proporDeal({
        pontoId: form.pontoId,
        comprador: form.comprador,
        contato: form.contato,
        inicio,
        fim,
        cotas,
        valor,
        observacao: form.observacao,
      });
      toast({ title: 'Deal proposto', description: `${cotas} cota(s) de ${data(inicio)} a ${data(fim)}` });
      setForm({ pontoId: '', comprador: '', contato: '', cotas: '1', valor: '', observacao: '' });
      await carregar();
    } catch (e) {
      toast({ title: 'Não foi possível propor', description: e instanceof Error ? e.message : '', variant: 'destructive' });
    } finally {
      setSalvando(false);
    }
  };

  const mudar = async (id: string, status: 'ACEITO' | 'RECUSADO' | 'CANCELADO') => {
    try {
      await programaticaService.mudarStatus(id, status);
      toast({ title: `Deal ${status.toLowerCase()}` });
      await carregar();
    } catch (e) {
      toast({ title: 'Não foi possível mudar', description: e instanceof Error ? e.message : '', variant: 'destructive' });
    }
  };

  const campo = 'bg-slate-950 border-slate-700 text-white h-9 text-sm';

  return (
    <div className="space-y-6 p-4 md:p-6 text-white" data-testid="programatica">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/representantes/analytics')} aria-label="Voltar">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <RadioTower className="h-6 w-6 text-fuchsia-400" /> Programática DOOH
            </h1>
            <p className="text-sm text-slate-400">Inventário livre por ponto e venda direta de espaço (deals).</p>
          </div>
        </div>
        <div className="flex items-end gap-2">
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Início</span>
            <Input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={campo} aria-label="Início" />
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Fim</span>
            <Input type="date" value={fim} min={inicio} onChange={(e) => setFim(e.target.value)} className={campo} aria-label="Fim" />
          </label>
          <Button variant="outline" size="icon" onClick={carregar} className="border-white/10 bg-slate-900/80" aria-label="Atualizar">
            <RefreshCw className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {fim < inicio && <p className="text-sm text-rose-400">O fim precisa ser depois do início.</p>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="programatica-resumo">
        {[
          ['Pontos', num(resumo.pontos)],
          ['Cotas livres', `${num(resumo.livres)} de ${num(resumo.total)}`],
          ['Telas no ar', `${num(resumo.online)} de ${num(resumo.telas)}`],
          ['Público no período', num(resumo.publico)],
        ].map(([t, v]) => (
          <div key={t} className="p-4 rounded-2xl bg-slate-900/80 border border-white/10">
            <div className="text-xs text-slate-400">{t}</div>
            <div className="text-xl font-bold">{v}</div>
          </div>
        ))}
      </div>

      <Card className="border border-white/10 bg-slate-900/80 rounded-2xl">
        <CardHeader className="pb-3 border-b border-white/10">
          <CardTitle className="text-base text-white">Inventário disponível</CardTitle>
          <CardDescription className="text-slate-400 text-xs">
            8 cotas por ponto. Cada campanha aprovada ou ativa no período ocupa 1 cota; cada deal aceito ocupa as cotas dele.
            Público é estimativa agregada do ponto (sem dado pessoal).
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 overflow-x-auto">
          {carregando ? (
            <div className="flex items-center gap-2 py-6 text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando inventário...
            </div>
          ) : erro ? (
            <p className="py-6 text-rose-400 text-sm">{erro}</p>
          ) : inv.length === 0 ? (
            <p className="py-6 text-slate-400 text-sm">Nenhum ponto ativo.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400">
                  <th className="py-2 pr-3">Ponto</th>
                  <th className="py-2 pr-3">Telas</th>
                  <th className="py-2 pr-3 w-48">Ocupação</th>
                  <th className="py-2 pr-3">Livres</th>
                  <th className="py-2 pr-3">Público/dia</th>
                  <th className="py-2 pr-3">Preço tabela</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {inv.map((l) => (
                  <tr key={l.ponto_id} className="border-t border-white/5" data-testid="programatica-linha">
                    <td className="py-2 pr-3">
                      <div className="font-semibold">{l.nome}</div>
                      <div className="text-[11px] text-slate-500">
                        {[l.categoria, [l.cidade, l.estado].filter(Boolean).join(' - ')].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td className="py-2 pr-3">
                      {l.telas_online}/{l.telas}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${corOcupacao(l.ocupacao_pct)}`} style={{ width: `${l.ocupacao_pct}%` }} />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">{l.ocupacao_pct.toLocaleString('pt-BR')}%</div>
                    </td>
                    <td className="py-2 pr-3 font-bold">{l.cotas_livres}</td>
                    <td className="py-2 pr-3">{num(l.publico_estimado_dia)}</td>
                    <td className="py-2 pr-3">{l.valor_anuncio ? reais(l.valor_anuncio) : '—'}</td>
                    <td className="py-2 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={l.cotas_livres === 0}
                        onClick={() => setForm((f) => ({ ...f, pontoId: l.ponto_id }))}
                        className="border-white/10 bg-slate-950 h-8"
                      >
                        Vender
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card className="border border-white/10 bg-slate-900/80 rounded-2xl">
        <CardHeader className="pb-3 border-b border-white/10">
          <CardTitle className="text-base text-white flex items-center gap-2">
            <Handshake className="h-4 w-4 text-fuchsia-400" /> Propor deal direto
          </CardTitle>
          <CardDescription className="text-slate-400 text-xs">
            Período: {data(inicio)} a {data(fim)}. O sistema confere se há cotas livres ao propor e de novo ao aceitar.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Ponto</span>
            <select
              aria-label="Ponto"
              value={form.pontoId}
              onChange={(e) => setForm((f) => ({ ...f, pontoId: e.target.value }))}
              className={`w-full rounded-md border px-2 ${campo}`}
            >
              <option value="">Escolha...</option>
              {inv.map((l) => (
                <option key={l.ponto_id} value={l.ponto_id} disabled={l.cotas_livres === 0}>
                  {l.nome} ({l.cotas_livres} livres)
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Comprador</span>
            <Input aria-label="Comprador" value={form.comprador} onChange={(e) => setForm((f) => ({ ...f, comprador: e.target.value }))} className={campo} placeholder="Agência ou marca" />
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Contato</span>
            <Input aria-label="Contato" value={form.contato} onChange={(e) => setForm((f) => ({ ...f, contato: e.target.value }))} className={campo} placeholder="E-mail ou telefone" />
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Cotas {pontoEscolhido ? `(máx. ${pontoEscolhido.cotas_livres})` : ''}</span>
            <Input
              aria-label="Cotas"
              type="number"
              min={1}
              max={pontoEscolhido?.cotas_livres ?? 30}
              value={form.cotas}
              onChange={(e) => setForm((f) => ({ ...f, cotas: e.target.value }))}
              className={campo}
            />
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Valor (R$)</span>
            <Input aria-label="Valor" inputMode="decimal" value={form.valor} onChange={(e) => setForm((f) => ({ ...f, valor: e.target.value }))} className={campo} placeholder="0,00" />
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span className="block">Observação</span>
            <Input aria-label="Observação" value={form.observacao} onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))} className={campo} />
          </label>
          <div className="md:col-span-3 flex justify-end">
            <Button onClick={propor} disabled={salvando || fim < inicio} className="bg-fuchsia-600 hover:bg-fuchsia-500">
              {salvando && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Propor deal
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-white/10 bg-slate-900/80 rounded-2xl">
        <CardHeader className="pb-3 border-b border-white/10">
          <CardTitle className="text-base text-white">Deals</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-2 text-sm">
          {deals.length === 0 ? (
            <p className="text-slate-400">Nenhum deal ainda.</p>
          ) : (
            deals.map((d) => (
              <div key={d.id} className="p-3 rounded-xl bg-slate-950/60 border border-white/5 flex flex-wrap items-center justify-between gap-3" data-testid="programatica-deal">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong>{d.comprador}</strong>
                    <Badge className={COR_STATUS[d.status]}>{d.status}</Badge>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {d.pontos?.nome || 'Ponto'} · {d.cotas} cota(s) · {data(d.data_inicio)} a {data(d.data_fim)} · {reais(d.valor)}
                    {d.contato ? ` · ${d.contato}` : ''}
                  </div>
                </div>
                <div className="flex gap-2">
                  {d.status === 'PROPOSTO' && (
                    <>
                      <Button size="sm" onClick={() => mudar(d.id, 'ACEITO')} className="h-8 bg-emerald-600 hover:bg-emerald-500">
                        <Check className="h-3 w-3 mr-1" /> Aceitar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => mudar(d.id, 'RECUSADO')} className="h-8 border-white/10 bg-slate-950">
                        <X className="h-3 w-3 mr-1" /> Recusar
                      </Button>
                    </>
                  )}
                  {(d.status === 'PROPOSTO' || d.status === 'ACEITO') && (
                    <Button size="sm" variant="outline" onClick={() => mudar(d.id, 'CANCELADO')} className="h-8 border-white/10 bg-slate-950">
                      <Ban className="h-3 w-3 mr-1" /> Cancelar
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
