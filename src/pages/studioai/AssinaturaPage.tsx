import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PagamentoMensalidade } from '@/components/studioai/PagamentoMensalidade';
import { CHAVE_ACESSO, useAcessoStudio } from '@/hooks/useAcessoStudio';
import { dataBr, reais, studioPlano } from '@/services/studioPlano.service';

/** F-490: a assinatura do cliente: valor somado, vencimento, faturas abertas, telas e cancelamento. */
export default function AssinaturaPage() {
  const { data: a, isLoading } = useAcessoStudio();
  const cache = useQueryClient();
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (isLoading) return <Loader2 className="m-10 h-6 w-6 animate-spin text-[#B04DFF]" />;
  if (!a?.assinante) return <Navigate to="/studio" replace />;
  const telas = a.telas_contratadas ?? 0;

  const fazer = async (f: () => Promise<unknown>, ok: string) => {
    setOcupado(true);
    try { await f(); toast.success(ok); await cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] }); setConfirmar(false); }
    catch (e) { toast.error((e as Error).message); } finally { setOcupado(false); }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5" data-testid="minha-assinatura">
      <h1 className="text-2xl font-extrabold text-white">Minha assinatura</h1>
      <section className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
        <dl className="space-y-2">
          <div className="flex justify-between gap-3"><dt>Studio</dt><dd>{reais(a.valor_studio)}</dd></div>
          {telas > 0 && <div className="flex justify-between gap-3"><dt>{telas} {telas === 1 ? 'tela' : 'telas'} × {reais(a.valor_tela)}</dt><dd>{reais(telas * (a.valor_tela ?? 0))}</dd></div>}
          <div className="flex justify-between gap-3 border-t border-white/15 pt-2 text-lg font-extrabold text-white"><dt>Total por mês</dt><dd>{reais(a.valor_mensal)}</dd></div>
        </dl>
        {a.proximo_vencimento && <p className="mt-3">{a.cancelada_em ? 'Cancelada. Você usa até' : 'Próximo vencimento'}: <b>{dataBr(a.proximo_vencimento)}</b></p>}
        <p className="mt-1 text-slate-400">Depois de {a.dias_tolerancia ?? 2} dias de atraso, o Studio e as telas param até o pagamento. Nada é apagado.</p>
      </section>

      {a.faturas?.map((f) => (
        <section key={f.conta_id} className="rounded-2xl border border-[#FFD400]/40 bg-[#FFD400]/5 p-5">
          <PagamentoMensalidade contaId={f.conta_id} valor={f.valor} titulo={`${f.tipo === 'TELAS' ? `${f.telas} ${f.telas === 1 ? 'tela nova' : 'telas novas'}` : 'Mensalidade'} · vence ${dataBr(f.vencimento)}`} />
        </section>
      ))}

      <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>{telas ? `Você usa ${a.telas_criadas ?? 0} de ${telas} telas contratadas.` : 'Você ainda não tem telas.'}</p>
          <span className="flex flex-wrap gap-2">
            {(a.telas_livres ?? 0) > 0 && <button type="button" disabled={ocupado} onClick={() => void fazer(() => studioPlano.reduzirTelas(telas - 1), 'Uma tela a menos na próxima mensalidade.')} className="rounded-lg border border-white/20 px-3 py-2 font-semibold hover:bg-white/10">Tirar 1 tela sem uso</button>}
            <Link to="/studio/telas" className="rounded-lg bg-[#FFD400] px-3 py-2 font-bold text-[#22004A]">{telas ? 'Minhas telas' : 'Conhecer as telas'}</Link>
          </span>
        </div>
        {!a.cancelada_em && (confirmar ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-3">
            <p>Cancelar a assinatura? Você usa até o fim do período pago.</p>
            <button type="button" disabled={ocupado} onClick={() => void fazer(studioPlano.cancelar, 'Assinatura cancelada.')} className="rounded-lg bg-rose-600 px-3 py-2 font-bold text-white">Sim, cancelar</button>
            <button type="button" onClick={() => setConfirmar(false)} className="rounded-lg border border-white/20 px-3 py-2">Manter</button>
          </div>
        ) : <button type="button" onClick={() => setConfirmar(true)} className="text-slate-300 underline underline-offset-4 hover:text-white">Cancelar assinatura</button>)}
        {a.cancelada_em && <button type="button" disabled={ocupado} onClick={() => void studioPlano.mensalidadeAPagar().then(() => toast.success('Sua assinatura voltou a valer.')).catch((e: Error) => toast.error(e.message)).finally(() => void cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] }))} className="rounded-lg bg-[#25D366] px-3 py-2 font-bold text-[#0b2a17]">Voltar a assinar</button>}
      </section>
    </div>
  );
}
