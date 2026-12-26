import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, RefreshCw, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { FormatoDoc } from '@/lib/studio/documento';
import { LOGOS_DE_PROMOCAO } from '@/lib/studio/logosDePromocao';
import { amostraDoModelo, estiloDoModelo } from '@/lib/studio/video/modelosDeVideo';
import { assinaturaDaReceita, gruposDeEstilos, modeloBaseDaTroca, modelosDoEstilo, receitaValida, type ReceitaDeVideo } from '@/lib/studio/video/criacao';

/** F-467 (pedido do dono): "Modelos de vídeos" é uma lista de estilos (segmento, datas, mês). Ao tocar num nome,
 *  os modelos dele aparecem no mesmo lugar. O vídeo SALVO conta como aprovado e serve de exemplo para os próximos. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as unknown as { from: (t: string) => { select: (c: string) => any } };
const quando = (dias: number | null) => (dias === null ? '' : dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`);
/** os modelos prontos ficam dentro do nome deles */
const PRONTOS: Record<string, string[]> = {
  'queima-de-estoque': ['video-explosao-de-fogo'], blackfriday: ['video-vidro-quebrando'], natal: ['video-natal-vermelho'],
  saldao: ['video-encarte-explosivo'], 'mega-oferta': ['video-explosao-de-cinema'], 'show-de-ofertas': ['video-festa-de-ofertas'], 'super-ofertas': ['video-onda-de-choque'],
};

function CartaoDeModelo({ nome, modelo, formato, marcado, aprovado, logo, aoTocar }: { nome: string; modelo: string; formato: FormatoDoc; marcado: boolean; aprovado?: boolean; logo?: ReactNode; aoTocar: () => void }) {
  const amostra = amostraDoModelo(modelo, formato);
  return (
    <button type="button" onClick={aoTocar} aria-pressed={marcado} data-testid="modelo-do-estilo"
      className={`overflow-hidden rounded-xl border-2 bg-black/30 text-left ${marcado ? 'border-[#5D1BFF]' : 'border-white/10 hover:border-white/30'}`}>
      <span className={`relative block ${formato === '16:9' ? 'aspect-[16/9]' : 'aspect-[9/16]'}`}>
        <video src={amostra.video} poster={amostra.poster} muted loop autoPlay playsInline preload="none" className="h-full w-full object-cover" />
        {logo}
        {aprovado && <span className="absolute bottom-1 left-1 flex items-center gap-1 rounded-md bg-[#FFD400] px-1.5 py-0.5 text-[11px] font-semibold text-black"><Star className="h-3 w-3" />Aprovado</span>}
        {marcado && <span className="absolute bottom-1 right-1 rounded-md bg-[#5D1BFF] px-1.5 py-0.5 text-[11px] font-semibold text-white">Selecionado</span>}
      </span>
      <span className="block p-2 text-xs font-semibold leading-tight text-white">{nome}</span>
    </button>
  );
}

export function ListaDeEstilos({ segmento, formato, ativo, aoEscolher, aoEscolherModelo }: {
  segmento: string; formato: FormatoDoc; ativo: string | null; aoEscolher: (r: ReceitaDeVideo) => void; aoEscolherModelo: (id: string | null) => void;
}) {
  const grupos = useMemo(() => gruposDeEstilos(segmento, new Date()), [segmento]);
  const [aberta, setAberta] = useState(false);
  const [tema, setTema] = useState<string | null>(null);
  const [semente, setSemente] = useState(() => Date.now() % 1_000_000_000);
  const jaSairam = useRef<string[]>([]);
  const { data: aprovados = [] } = useQuery({
    queryKey: ['studio-videos-aprovados'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const [salvos, guardados] = await Promise.all([
        db.from('studio_projetos').select('receita:dados->receita').not('dados->receita', 'is', null).order('atualizado_em', { ascending: false }).limit(60),
        db.from('studio_conhecimento').select('chave, conteudo').eq('tipo', 'referencia').eq('ativo', true).like('chave', 'video-%'),
      ]);
      if (salvos.error && guardados.error) throw guardados.error; // um erro não esconde o outro
      const todos: unknown[] = [...(guardados.data ?? []).map((l: { conteudo: unknown }) => l.conteudo), ...(salvos.data ?? []).map((l: { receita: unknown }) => l.receita)];
      const unicos = new Map<string, ReceitaDeVideo>();
      for (const r of todos) if (receitaValida(r) && !unicos.has(r.id)) unicos.set(r.id, r);
      return [...unicos.values()];
    },
  });
  const modelos = useMemo(() => (tema ? modelosDoEstilo({ segmento, tema, semente, aprovados, evitar: jaSairam.current }) : []), [segmento, tema, semente, aprovados]);
  const nomeDoTema = grupos.flatMap((g) => g.estilos).find((e) => e.id === tema)?.nome;
  const ehAprovado = (r: ReceitaDeVideo) => aprovados.some((a) => a.id === r.id);
  const abrir = (id: string) => { jaSairam.current = []; setTema(id); setAberta(false); };
  const outros = () => { jaSairam.current = [...jaSairam.current, ...modelos.map(assinaturaDaReceita)]; setSemente((s) => s + 1); };
  const prontos = (tema ? PRONTOS[tema] ?? [] : []).map(estiloDoModelo).filter((e) => !!e);

  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} data-testid="abrir-lista-de-estilos"
        className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/5 px-3 text-left text-sm font-semibold text-white">
        <span className="truncate">{nomeDoTema ?? (ativo ? estiloDoModelo(ativo)?.nome : null) ?? 'Escolha o estilo do vídeo'}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${aberta ? 'rotate-180' : ''}`} />
      </button>
      {aberta && (
        <div className="max-h-80 space-y-3 overflow-y-auto rounded-xl border border-white/10 bg-black/30 p-2" data-testid="lista-de-estilos">
          <button type="button" onClick={() => { setTema(null); setAberta(false); aoEscolherModelo(null); }} data-testid="estilo-impacto"
            className={`flex min-h-11 w-full flex-col justify-center rounded-lg px-3 py-1.5 text-left text-sm text-white ${!tema && !ativo ? 'bg-[#5D1BFF]' : 'bg-white/5 hover:bg-white/10'}`}>
            <span className="font-semibold">Impacto Animado</span><span className="text-xs text-white/70">O nosso: a logo cai e quebra o vidro</span>
          </button>
          {grupos.map((g) => (
            <div key={g.nome}>
              <p className="px-1 pb-1 text-xs font-semibold text-white/60">{g.nome}</p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {g.estilos.map((e) => (
                  <button key={e.id} type="button" onClick={() => abrir(e.id)} data-testid="estilo-de-video"
                    className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-left text-sm text-white ${tema === e.id ? 'bg-[#5D1BFF]' : 'bg-white/5 hover:bg-white/10'}`}>
                    <span>{e.nome}</span>{quando(e.dias) && <span className="shrink-0 text-xs text-white/60">{quando(e.dias)}</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {tema && !aberta && (
        <div className="space-y-2">
          <div className={formato === '16:9' ? 'grid grid-cols-1 gap-2 sm:grid-cols-2' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'}>
            {prontos.map((e) => <CartaoDeModelo key={e.id} nome={e.nome} modelo={e.id} formato={formato} marcado={ativo === e.id} aoTocar={() => aoEscolherModelo(e.id)} />)}
            {modelos.map((r) => {
              const logo = LOGOS_DE_PROMOCAO.find((l) => l.id === r.logo);
              return (
                <CartaoDeModelo key={r.id} nome={r.nome} modelo={modeloBaseDaTroca(r.troca)} formato={formato} marcado={ativo === r.id} aprovado={ehAprovado(r)} aoTocar={() => aoEscolher(r)}
                  logo={logo && <span className="absolute inset-x-0 top-0 flex h-1/3 items-center justify-center bg-gradient-to-b from-black/80 to-transparent p-2"><img src={logo.url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" /></span>} />
              );
            })}
          </div>
          <button type="button" onClick={outros} data-testid="outros-modelos" className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-white/10 text-sm font-semibold text-white hover:bg-white/20"><RefreshCw className="h-4 w-4" />Ver outros modelos</button>
          <p className="text-xs text-white/60">O fundo, a logo, o balão, os textos e os produtos que você escolheu não mudam.</p>
        </div>
      )}
    </div>
  );
}
