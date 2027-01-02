import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, Clapperboard, RefreshCw, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { FormatoDoc } from '@/lib/studio/documento';
import { capaDoPalco, type CapaEmVideo } from '@/lib/studio/capasEmVideo';
import { fundosDoSegmento, srcDoFundo } from '@/lib/studio/palco';
import { VideoDaCapa } from '@/components/studio/VideoDaCapa';
import { amostraDoModelo, estiloDoModelo, estilosDoSegmento, MODELO_ORIGINAL } from '@/lib/studio/video/modelosDeVideo';
import { assinaturaDaReceita, gruposDeEstilos, modeloBaseDaTroca, modelosDoEstilo, receitaValida, type ReceitaDeVideo } from '@/lib/studio/video/criacao';

/** F-467 (pedido do dono): "Modelos de vídeos" é uma lista de estilos (segmento, datas, mês). Ao tocar num nome,
 *  os modelos dele aparecem no mesmo lugar. O vídeo SALVO conta como aprovado e serve de exemplo para os próximos. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as unknown as { from: (t: string) => { select: (c: string) => any } };
const quando = (dias: number | null) => (dias === null ? '' : dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`);
/** os modelos prontos ficam dentro do nome deles */
const PRONTOS: Record<string, string[]> = {
  'promocao-do-dia': ['video-oferta-relampago'], 'queima-de-estoque': ['video-explosao-de-fogo'], blackfriday: ['video-vidro-quebrando'], natal: ['video-natal-vermelho'],
  saldao: ['video-encarte-explosivo'], 'mega-oferta': ['video-explosao-de-cinema'], 'show-de-ofertas': ['video-festa-de-ofertas'], 'super-ofertas': ['video-onda-de-choque'],
};

/** F-487 (pedido do dono): só o vídeo de amostra, inteiro e sem nada por cima; "Usar modelo" escolhe */
function CartaoDeModelo({ nome, modelo, capa, imagem, segmento, formato, marcado, aprovado, aoTocar }: { nome: string; modelo: string; capa?: CapaEmVideo; imagem?: string; segmento: string; formato: FormatoDoc; marcado: boolean; aprovado?: boolean; aoTocar: () => void }) {
  const amostra = capa ?? amostraDoModelo(modelo, formato, segmento);
  return (
    <div data-testid="modelo-do-estilo" className={`flex flex-col overflow-hidden rounded-xl border-2 bg-black/30 ${marcado ? 'border-[#5D1BFF]' : 'border-white/10'}`}>
      <div className={formato === '16:9' ? 'aspect-[16/9]' : 'aspect-[9/16]'}>{imagem ? <img src={imagem} alt="" className="h-full w-full object-cover" /> : amostra ? <VideoDaCapa capa={amostra} /> : <span className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center text-xs text-white/70"><Clapperboard className="h-6 w-6" />A prévia sai com os seus produtos</span>}</div>
      <div className="flex flex-1 flex-col gap-2 p-2">
        <p className="flex-1 text-xs font-semibold leading-tight text-white">{nome}</p>
        {aprovado && <p className="flex items-center gap-1 text-[11px] font-semibold text-[#FFD400]"><Star className="h-3 w-3" />Aprovado</p>}
        <button type="button" onClick={aoTocar} aria-pressed={marcado} aria-label={marcado ? `Usando o modelo ${nome}` : `Usar o modelo ${nome}`} data-testid="usar-modelo"
          className={`flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-white ${marcado ? 'bg-[#5D1BFF]' : 'bg-white/15 hover:bg-white/25'}`}>
          {marcado ? <><Check className="h-4 w-4 shrink-0" />Em uso</> : 'Usar modelo'}
        </button>
      </div>
    </div>
  );
}

export function ListaDeEstilos({ segmento, formato, ativo, aoEscolher, aoEscolherModelo, naTela }: {
  segmento: string; formato: FormatoDoc; ativo: string | null; aoEscolher: (r: ReceitaDeVideo) => void; aoEscolherModelo: (id: string | null) => void;
  /** F-487: aberta na tela própria (a lista já vem aberta e não rola dentro de uma caixinha) */ naTela?: boolean;
}) {
  const grupos = useMemo(() => gruposDeEstilos(segmento, new Date()), [segmento]);
  const [aberta, setAberta] = useState(!!naTela);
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

  // F-535 (dono, 02/01/2027): por enquanto a farmácia só tem 3 modelos; aparecem direto, sem a lista de temas
  if (segmento === 'farmacia') return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="modelos-da-farmacia">
      <CartaoDeModelo nome={MODELO_ORIGINAL.nome} modelo={MODELO_ORIGINAL.id} capa={capaDoPalco(fundosDoSegmento('farmacia')[0], 'farmacia') ?? undefined} imagem={formato === '16:9' ? srcDoFundo(fundosDoSegmento('farmacia')[0], formato) : undefined} segmento={segmento} formato={formato} marcado={!ativo} aoTocar={() => aoEscolherModelo(null)} />
      {estilosDoSegmento(segmento).map((e) => <CartaoDeModelo key={e.id} nome={e.nome} modelo={e.id} segmento={segmento} formato={formato} marcado={ativo === e.id} aoTocar={() => aoEscolherModelo(e.id)} />)}
    </div>
  );

  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} data-testid="abrir-lista-de-estilos"
        className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/5 px-3 text-left text-sm font-semibold text-white">
        <span className="truncate">{nomeDoTema ?? (ativo ? estiloDoModelo(ativo)?.nome : null) ?? 'Escolha o estilo do vídeo'}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${aberta ? 'rotate-180' : ''}`} />
      </button>
      {aberta && (
        <div className={`space-y-3 rounded-xl border border-white/10 bg-black/30 p-2${naTela ? '' : ' max-h-80 overflow-y-auto'}`} data-testid="lista-de-estilos">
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
            {prontos.map((e) => <CartaoDeModelo key={e.id} nome={e.nome} modelo={e.id} segmento={segmento} formato={formato} marcado={ativo === e.id} aoTocar={() => aoEscolherModelo(e.id)} />)}
            {modelos.map((r) => <CartaoDeModelo key={r.id} nome={r.nome} modelo={modeloBaseDaTroca(r.troca)} segmento={segmento} formato={formato} marcado={ativo === r.id} aprovado={ehAprovado(r)} aoTocar={() => aoEscolher(r)} />)}
          </div>
          <button type="button" onClick={outros} data-testid="outros-modelos" className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-white/10 text-sm font-semibold text-white hover:bg-white/20"><RefreshCw className="h-4 w-4" />Ver outros modelos</button>
          <p className="text-xs text-white/60">O fundo, a logo, o balão, os textos e os produtos que você escolheu não mudam.</p>
        </div>
      )}
    </div>
  );
}
