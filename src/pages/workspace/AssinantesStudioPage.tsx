import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Loader2, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dataBr, reais, studioPlano } from '@/services/studioPlano.service';
import { cn } from '@/lib/utils';

/** Assinantes do Studio (F-494): quem paga a mensalidade, quantas telas tem, e os preços dos dois produtos. */
const LINK_DE_VENDA = 'https://sobremidias.com.br/criar-conta-studio';
const SITUACAO: Record<string, { nome: string; cor: string }> = {
  ATIVA: { nome: 'Em dia', cor: 'bg-emerald-100 text-emerald-900' },
  AGUARDANDO_PAGAMENTO: { nome: 'Falta o 1º pagamento', cor: 'bg-amber-100 text-amber-900' },
  BLOQUEADA: { nome: 'Bloqueado por atraso', cor: 'bg-red-100 text-red-900' },
  CANCELADA: { nome: 'Cancelado', cor: 'bg-slate-200 text-slate-800' },
};
const numero = (t: string) => Number(t.trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
const texto = (v: number) => v.toFixed(2).replace('.', ',');

export default function AssinantesStudioPage() {
  const { isOwner, loading } = useAuth();
  const dono = !!isOwner;
  const cache = useQueryClient();
  const lista = useQuery({ queryKey: ['studio-assinantes'], queryFn: studioPlano.assinantes, enabled: dono });
  const precos = useQuery({ queryKey: ['studio-precos-dono'], queryFn: studioPlano.precos, enabled: dono });
  const [studio, setStudio] = useState('');
  const [tela, setTela] = useState('');
  const [dias, setDias] = useState('');

  useEffect(() => {
    if (!precos.data) return;
    setStudio(texto(Number(precos.data.studio)));
    setTela(texto(Number(precos.data.tela)));
    setDias(String(precos.data.dias ?? 2));
  }, [precos.data]);

  const salvar = useMutation({
    mutationFn: () => {
      const [s, t, d] = [numero(studio), numero(tela), Number(dias)];
      if (!(s >= 1) || !(t >= 1) || dias.trim() === '' || !Number.isInteger(d) || d < 0 || d > 30) {
        throw new Error('Confira os valores: preços a partir de R$ 1,00 e de 0 a 30 dias.');
      }
      return studioPlano.salvarPrecos(s, t, d);
    },
    onSuccess: () => {
      toast.success('Preços salvos. Valem para as próximas cobranças.');
      cache.invalidateQueries({ queryKey: ['studio-precos-dono'] });
      cache.invalidateQueries({ queryKey: ['studio-assinantes'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading) return null;
  if (!dono) return <Navigate to="/workspace" replace />;

  const todos = lista.data ?? [];
  const emDia = todos.filter((a) => a.status === 'ATIVA');
  const resumo = [
    { nome: 'Em dia', valor: String(emDia.length) },
    { nome: 'Bloqueados', valor: String(todos.filter((a) => a.status === 'BLOQUEADA').length) },
    { nome: 'Telas contratadas', valor: String(emDia.reduce((s, a) => s + a.telas, 0)) },
    { nome: 'Receita por mês', valor: reais(emDia.reduce((s, a) => s + Number(a.valor_mensal), 0)) },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Assinantes do Studio</h1>
          <p className="text-sm text-muted-foreground">Quem paga a mensalidade do Studio e as telas de cada um.</p>
        </div>
        <Button variant="outline" onClick={() => navigator.clipboard.writeText(LINK_DE_VENDA)
          .then(() => toast.success('Link de cadastro copiado.'), () => toast.error(`Copie à mão: ${LINK_DE_VENDA}`))}>
          <Copy className="mr-2 h-4 w-4" aria-hidden /> Copiar link de cadastro
        </Button>
      </header>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y py-4 sm:grid-cols-4">
        {resumo.map((r) => (
          <div key={r.nome}>
            <dt className="text-sm text-muted-foreground">{r.nome}</dt>
            <dd className="text-xl font-semibold tabular-nums">{lista.data ? r.valor : '–'}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="titulo-precos" className="space-y-3">
        <h2 id="titulo-precos" className="text-lg font-semibold">Preços</h2>
        <form className="flex flex-wrap items-end gap-4" onSubmit={(e) => { e.preventDefault(); salvar.mutate(); }}>
          <div className="space-y-1"><Label htmlFor="p-studio">Studio por mês (R$)</Label>
            <Input id="p-studio" inputMode="decimal" className="w-36" value={studio} onChange={(e) => setStudio(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="p-tela">Cada tela por mês (R$)</Label>
            <Input id="p-tela" inputMode="decimal" className="w-36" value={tela} onChange={(e) => setTela(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="p-dias">Bloquear após (dias)</Label>
            <Input id="p-dias" inputMode="numeric" className="w-36" value={dias} onChange={(e) => setDias(e.target.value)} /></div>
          <Button type="submit" disabled={salvar.isPending || !precos.data}>{salvar.isPending ? 'Salvando…' : 'Salvar preços'}</Button>
        </form>
        <p className="text-sm text-muted-foreground">O preço novo vale para todos nas próximas cobranças. As que já foram geradas não mudam.</p>
      </section>

      <section aria-labelledby="titulo-lista" className="space-y-3">
        <h2 id="titulo-lista" className="text-lg font-semibold">Clientes</h2>
        {lista.isLoading ? (
          <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Carregando…</p>
        ) : lista.error ? (
          <p role="alert" className="text-destructive">Não foi possível carregar os assinantes. Atualize a página.</p>
        ) : todos.length === 0 ? (
          <p className="text-muted-foreground">Nenhum assinante ainda. Copie o link de cadastro e divulgue: quem se cadastrar aparece aqui.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {todos.map((a) => {
              const s = SITUACAO[a.status] ?? { nome: a.status, cor: 'bg-slate-200 text-slate-800' };
              const fone = (a.whatsapp ?? '').replace(/\D/g, '');
              return (
                <li key={a.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.cliente || 'Sem nome'}</p>
                    <p className="truncate text-sm text-muted-foreground">{a.email}</p>
                    <span className={cn('mt-1 inline-block rounded px-2 py-0.5 text-xs font-medium', s.cor)}>{s.nome}</span>
                  </div>
                  <p className="text-sm"><b className="tabular-nums">{reais(Number(a.valor_mensal))}</b> por mês<br />
                    <span className="text-muted-foreground">{a.telas} {a.telas === 1 ? 'tela' : 'telas'}</span></p>
                  <p className="text-sm">{a.proximo_vencimento ? `Vence em ${dataBr(a.proximo_vencimento)}` : 'Sem vencimento'}<br />
                    <span className="text-muted-foreground">Já pagou {reais(Number(a.total_pago))}</span></p>
                  {fone && (
                    <Button asChild variant="outline" size="sm">
                      <a href={`https://wa.me/${fone.length <= 11 ? `55${fone}` : fone}`} target="_blank" rel="noreferrer">
                        <MessageCircle className="mr-2 h-4 w-4" aria-hidden /> WhatsApp
                      </a>
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
