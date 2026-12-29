import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PixDaCobranca } from '@/components/pagamento/PixDaCobranca';
import { CHAVE_ACESSO } from '@/hooks/useAcessoStudio';
import { playlistClienteService } from '@/modules/crm/services/playlistCliente.service';
import { reais, studioPlano } from '@/services/studioPlano.service';

/** F-490: PIX da mensalidade ou das telas. Confere sozinho a cada 5 s e libera na hora em que o banco confirma. */
export function PagamentoMensalidade({ contaId, valor, titulo, aoPagar }: { contaId?: string; valor: number; titulo: string; aoPagar?: () => void }) {
  const cache = useQueryClient();
  const [conta, setConta] = useState<string | null>(contaId ?? null);
  const [erro, setErro] = useState<string | null>(null);
  const [pago, setPago] = useState(false);
  const [conferindo, setConferindo] = useState(false);
  const iniciado = useRef(false);
  const ocupado = useRef(false);
  const avisar = useRef(aoPagar);
  avisar.current = aoPagar;

  const gerar = useCallback(() => {
    setErro(null);
    studioPlano.mensalidadeAPagar().then((id) => { if (id) setConta(id); else void cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] }); }).catch((e: Error) => { setErro(e.message); void cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] }); });
  }, [cache]);

  useEffect(() => {
    if (contaId) { setConta(contaId); return; }
    if (iniciado.current) return;
    iniciado.current = true;
    gerar();
  }, [contaId, gerar]);

  const conferir = useCallback(async (manual: boolean) => {
    if (!conta || ocupado.current) return;
    ocupado.current = true;
    if (manual) setConferindo(true);
    try {
      await playlistClienteService.conferirPix(conta).catch(() => undefined);
      if ((await playlistClienteService.statusCobranca(conta)) === 'PAGAMENTO CONFIRMADO') {
        setPago(true);
        await cache.invalidateQueries({ queryKey: [CHAVE_ACESSO] });
        await cache.invalidateQueries({ queryKey: ['studio-ai-saldo'] });
        avisar.current?.();
      } else if (manual) toast.info('O pagamento ainda não apareceu no banco. A tela continua conferindo sozinha.');
    } catch (e) {
      if (manual) toast.error((e as Error).message || 'Não foi possível conferir agora.');
    } finally { ocupado.current = false; setConferindo(false); }
  }, [conta, cache]);

  useEffect(() => {
    if (!conta || pago) return;
    const t = window.setInterval(() => void conferir(false), 5000);
    return () => window.clearInterval(t);
  }, [conta, pago, conferir]);

  if (pago) return <p className="flex items-center gap-2 rounded-lg bg-[#25D366]/15 p-3 text-sm font-semibold text-[#7dffb0]"><CheckCircle2 className="h-5 w-5" />Pagamento confirmado. Tudo liberado!</p>;
  if (erro) return (
    <div className="space-y-2 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-200"><p>{erro}</p>
      <button type="button" onClick={gerar} className="font-semibold text-[#FFD400] hover:underline">Tentar de novo</button></div>
  );
  if (!conta) return <p className="flex items-center gap-2 text-sm text-slate-300"><Loader2 className="h-4 w-4 animate-spin" />Gerando o PIX…</p>;
  return (
    <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-center" data-testid="pagamento-mensalidade">
      <PixDaCobranca cobrancaId={conta} valorTexto={reais(valor)} />
      <div className="space-y-3 text-sm text-slate-200">
        <p className="text-base font-bold text-white">{titulo}: {reais(valor)}</p>
        <p>Abra o aplicativo do seu banco, escolha PIX e leia o código. A liberação é na hora.</p>
        <p className="flex items-center gap-2 text-slate-300"><Loader2 className="h-4 w-4 animate-spin" />Aguardando o pagamento…</p>
        <button type="button" disabled={conferindo} onClick={() => void conferir(true)} className="w-full rounded-xl bg-[#FFD400] py-2.5 font-bold text-[#22004A] disabled:opacity-60">{conferindo ? 'Conferindo…' : 'Já paguei'}</button>
      </div>
    </div>
  );
}
