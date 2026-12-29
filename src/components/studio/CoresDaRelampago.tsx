import type { CoresDoFundo } from '@/lib/studio/video/ofertaRelampago';

/** F-483 (pedido do dono): as 2 cores do fundo e o local da loja no modelo Oferta Relâmpago. */
export default function CoresDaRelampago({ cores, padrao, aoMudar, local, aoMudarLocal }: {
  cores: CoresDoFundo | null;
  padrao: CoresDoFundo;
  aoMudar: (c: CoresDoFundo | null) => void;
  local: string;
  aoMudarLocal: (v: string) => void;
}) {
  const atual = cores ?? padrao;
  const campo = (rotulo: string, chave: 'cor1' | 'cor2') => (
    <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-2 text-sm text-slate-200">
      <input type="color" value={atual[chave]} onChange={(e) => aoMudar({ ...atual, [chave]: e.target.value })} aria-label={rotulo}
        data-testid={`relampago-${chave}`} className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0" />
      <span>{rotulo}</span>
    </label>
  );
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-2.5" data-testid="relampago-cores">
      <p className="text-sm font-semibold text-white">Cores do fundo</p>
      <div className="flex flex-wrap gap-2">
        {campo('Cor de cima', 'cor1')}
        {campo('Cor de baixo', 'cor2')}
      </div>
      {cores && (
        <button type="button" onClick={() => aoMudar(null)} data-testid="relampago-voltar"
          className="min-h-10 rounded-lg px-2 text-sm font-semibold text-[#C9A6FF] underline">
          Voltar às cores do segmento
        </button>
      )}
      <label className="block text-sm text-slate-200">Endereço ou bairro (opcional)
        <input value={local} onChange={(e) => aoMudarLocal(e.target.value.slice(0, 90))} placeholder="Ex.: Rua do Comércio, 120" data-testid="relampago-local"
          className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-base text-white focus:border-[#B04DFF] focus:outline-none" />
      </label>
    </div>
  );
}
