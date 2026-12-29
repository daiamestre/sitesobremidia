import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, LockKeyhole } from 'lucide-react';
import { useAcessoStudio } from '@/hooks/useAcessoStudio';
import type { AcessoStudio } from '@/services/studioPlano.service';
import { PagamentoMensalidade } from './PagamentoMensalidade';

const ABRIU_O_STUDIO = 'sm-studio-aberto';

/** No lugar do Studio quando a mensalidade não está paga. Nada é apagado: volta ao pagar. */
export function PagueParaCriar({ acesso }: { acesso: AcessoStudio }) {
  const fatura = acesso.faturas?.find((f) => f.tipo === 'MENSALIDADE');
  const primeira = acesso.status === 'AGUARDANDO_PAGAMENTO';
  const valor = fatura?.valor ?? acesso.valor_mensal ?? acesso.valor_studio ?? 0;
  return (
    <section className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-[#8A2EFF]/40 bg-[#14062f] p-5 md:p-8" data-testid="pague-para-criar">
      <div className="flex items-start gap-3">
        <LockKeyhole className="mt-1 h-6 w-6 shrink-0 text-[#FFD400]" />
        <div>
          <h1 className="text-xl font-extrabold text-white md:text-2xl">{primeira ? 'Falta só o PIX para começar a criar' : 'Seu acesso está pausado'}</h1>
          <p className="mt-1 text-sm text-slate-300">{primeira
            ? 'Assim que o pagamento é confirmado, o Studio abre nesta mesma tela.'
            : 'A mensalidade venceu. Seus vídeos, artes e telas estão guardados e voltam assim que o PIX é confirmado.'}</p>
        </div>
      </div>
      <PagamentoMensalidade key={fatura?.conta_id ?? 'nova'} contaId={fatura?.conta_id} valor={valor} titulo="Mensalidade" />
    </section>
  );
}

/** Portal do cliente para o assinante: só com o painel de telas ativo e a mensalidade em dia; a primeira tela é o Studio. */
export function PortalDoAssinante({ children }: { children: ReactNode }) {
  const { data, isLoading } = useAcessoStudio();
  const { pathname } = useLocation();
  if (isLoading) return <div className="flex min-h-dvh items-center justify-center bg-[#0b0320]"><Loader2 className="h-7 w-7 animate-spin text-[#B04DFF]" /></div>;
  if (data?.assinante) {
    if (!data.painel_telas || !data.pode_criar) return <Navigate to="/studio" replace />;
    if (/^\/portal\/?$/.test(pathname) && !sessionStorage.getItem(ABRIU_O_STUDIO)) return <Navigate to="/studio" replace />;
  }
  return <>{children}</>;
}
export const marcarStudioAberto = () => sessionStorage.setItem(ABRIU_O_STUDIO, '1');
