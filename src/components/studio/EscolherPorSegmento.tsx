/**
 * F-487 (pedido do dono, 29/12/2026): fundo, balão de preço e modelo de vídeo se trocam como a logo da promoção — um card com
 * "Trocar" que abre OUTRA TELA, com as opções em pastas por segmento. Aqui moram as três telas.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, FolderOpen, Images, Loader2, RotateCcw, Trash2, Upload, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CapaQueGira } from '@/components/media/CapaQueGira';
import { useAuth } from '@/contexts/AuthContext';
import { meuSaldo } from '@/lib/studioai/api';
import { arquivarSelo, enviarParaBiblioteca, listarSelos } from '@/lib/tabloide/selos';
import { guardarNoAcervo } from '@/lib/studio/acervo';
import { pastaDeLogo } from '@/lib/studio/pastasDeLogos';
import type { EstiloDeBalao } from '@/lib/studio/palco';
import { cn } from '@/lib/utils';
import { EscolhaDoBalao } from './EscolhaDoBalao';
import { BALOES_POR_SEGMENTO } from './baloesPorSegmento';
import { fotoLeve } from './editor/PainelDoFundo';
import { ListaDeEstilos } from './ListaDeEstilos';

/** a categoria com que o fundo da pessoa fica guardado na biblioteca dela */
export const CATEGORIA_DO_FUNDO = 'Fundo do Studio';
const SEUS = 'seus-fundos';
const GERAL = 'todos';

function Tela({ titulo, testid, aoFechar, children }: { titulo: string; testid: string; aoFechar: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(o) => !o && aoFechar()}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto border-white/10 bg-[#0f0428] text-white" data-testid={testid}>
        <DialogHeader><DialogTitle>{titulo}</DialogTitle></DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

interface Pasta { id: string; nome: string; icone: LucideIcon; total: number; capa: ReactNode }

/** a grade de pastas: a do segmento da arte vem primeiro */
function Pastas({ pastas, aoAbrir }: { pastas: Pasta[]; aoAbrir: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {pastas.map(({ id, nome, icone: Icone, total, capa }) => (
        <button key={id} type="button" onClick={() => aoAbrir(id)} className="overflow-hidden rounded-xl border border-white/10 text-left hover:border-[#8A2EFF]" data-testid={`pasta-${id}`}>
          <div className="aspect-[3/2] overflow-hidden bg-black/30">{capa}</div>
          <div className="flex items-center gap-1.5 bg-gradient-to-r from-[#5D1BFF] to-[#B04DFF] px-2 py-1.5 text-xs font-semibold text-white">
            <Icone className="h-3.5 w-3.5 shrink-0" /><span className="min-w-0 flex-1 truncate">{nome}</span><span>{total}</span>
          </div>
        </button>
      ))}
    </div>
  );
}

const Voltar = ({ aoVoltar, nome }: { aoVoltar: () => void; nome: string }) => (
  <div className="flex items-center gap-2">
    <button type="button" onClick={aoVoltar} className="flex h-10 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-sm text-white hover:bg-white/5" data-testid="voltar-pastas"><ArrowLeft className="h-4 w-4" /> Pastas</button>
    <span className="text-sm font-semibold">{nome}</span>
  </div>
);

/** o segmento da arte primeiro; o resto na ordem em que veio */
const doSegmentoPrimeiro = (ids: string[], segmento?: string | null) => [...ids].sort((a, b) => Number(b === segmento) - Number(a === segmento));

export interface FundoParaEscolher { id: string; nome: string; /** a imagem do formato da arte */ src: string; /** segmento do fundo; null = serve para todos */ pasta: string | null }

export function EscolherFundo({ segmento, atual, semImagem, opcoes, deitado, aoTrocar, aoSoCor, aoRestaurar, aoFechar }: {
  segmento?: string | null; atual: string | null; semImagem?: boolean; opcoes: FundoParaEscolher[]; deitado: boolean;
  /** `id` do fundo do sistema, ou null quando é o fundo da pessoa */ aoTrocar: (o: { id: string | null; src: string }) => void;
  aoSoCor: () => void; aoRestaurar: () => void; aoFechar: () => void;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const arquivo = useRef<HTMLInputElement>(null);
  const [pasta, setPasta] = useState<string | null>(null);
  const saldo = useQuery({ queryKey: ['studio-ai-saldo'], queryFn: meuSaldo, staleTime: 30_000 });
  const selos = useQuery({ queryKey: ['studio-logos-pasta'], queryFn: listarSelos, staleTime: 60_000 });
  const seus = useMemo(() => (selos.data ?? []).filter((s) => !!user && s.dono_id === user.id && s.categoria === CATEGORIA_DO_FUNDO), [selos.data, user]);
  const escolher = (o: { id: string | null; src: string }) => { aoTrocar(o); aoFechar(); };

  const enviar = useMutation({
    mutationFn: async (f: File) => {
      if (!f.type.startsWith('image/')) throw new Error('Escolha uma imagem (JPG, PNG ou WebP).');
      if (!user) throw new Error('Entre na sua conta para enviar o seu fundo.');
      const nome = f.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Meu fundo';
      const selo = await enviarParaBiblioteca({ arquivo: await fotoLeve(f), nome, tipo: 'TEMA', categoria: CATEGORIA_DO_FUNDO, usuarioId: user.id, clienteId: saldo.data?.cliente ?? null, daEmpresa: false });
      void guardarNoAcervo({ tipo: 'fundo', segmento: segmento ?? null, nome, url: selo.imagem_url });
      return selo;
    },
    onSuccess: (selo) => { void qc.invalidateQueries({ queryKey: ['studio-logos-pasta'] }); toast.success('Fundo salvo em "Seus fundos" e aplicado.'); escolher({ id: null, src: selo.imagem_url }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Não foi possível enviar o fundo.'),
  });
  const tirar = useMutation({
    mutationFn: arquivarSelo,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['studio-logos-pasta'] }),
    onError: () => toast.error('Não foi possível tirar o fundo.'),
  });

  const daPasta = (id: string) => opcoes.filter((o) => (o.pasta ?? GERAL) === id);
  const capa = (l: { chave: string; imagem: string }[]) => <CapaQueGira slides={l.slice(0, 6)} ajuste="cover" className="h-full w-full" />;
  const ids = doSegmentoPrimeiro([...new Set(opcoes.map((o) => o.pasta ?? GERAL))], segmento);
  const pastas: Pasta[] = [
    ...(seus.length ? [{ id: SEUS, nome: 'Seus fundos', icone: FolderOpen, total: seus.length, capa: capa(seus.map((s) => ({ chave: s.id, imagem: s.miniatura_url ?? s.imagem_url }))) }] : []),
    ...ids.map((id) => {
      const p = pastaDeLogo(id); const l = daPasta(id);
      return { id, nome: id === GERAL ? 'Todos os segmentos' : p?.nome ?? id, icone: Images, total: l.length, capa: capa(l.map((o) => ({ chave: o.id, imagem: o.src }))) };
    }),
  ];
  const aberta = pastas.find((p) => p.id === pasta);
  const itens = pasta === SEUS ? seus.map((s) => ({ chave: s.id, id: null as string | null, nome: s.nome, src: s.imagem_url })) : pasta ? daPasta(pasta).map((o) => ({ chave: o.id, id: o.id as string | null, nome: o.nome, src: o.src })) : [];
  const botao = 'flex h-10 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-sm text-white hover:bg-white/5';

  return (
    <Tela titulo="Fundo do vídeo" testid="escolher-fundo" aoFechar={aoFechar}>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={enviar.isPending} onClick={() => arquivo.current?.click()} className="flex h-10 items-center gap-1.5 rounded-lg bg-[#5D1BFF] px-3 text-sm font-semibold text-white hover:bg-[#8A2EFF]" data-testid="fundo-enviar">
          {enviar.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Adicionar meu fundo
        </button>
        <button type="button" onClick={() => { aoSoCor(); aoFechar(); }} className={cn(botao, semImagem && 'border-[#FFD400]')} data-testid="fundo-so-cor">Só cor</button>
        <button type="button" onClick={() => { aoRestaurar(); aoFechar(); }} className={botao} data-testid="fundo-original"><RotateCcw className="h-4 w-4" /> Fundo do modelo</button>
        <input ref={arquivo} type="file" accept="image/*" hidden data-testid="fundo-arquivo" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) enviar.mutate(f); }} />
      </div>
      {!aberta ? <Pastas pastas={pastas} aoAbrir={setPasta} /> : (
        <div className="space-y-2">
          <Voltar aoVoltar={() => setPasta(null)} nome={aberta.nome} />
          <div className={cn('grid gap-2', deitado ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 sm:grid-cols-4')} data-testid="galeria-de-fundos">
            {itens.map((o) => (
              <div key={o.chave} className="relative">
                <button type="button" onClick={() => escolher({ id: o.id, src: o.src })} title={o.nome} data-testid="fundo-opcao"
                  className={cn('block w-full overflow-hidden rounded-lg border-2', !semImagem && atual === o.src ? 'border-[#FFD400]' : 'border-white/10 hover:border-[#8A2EFF]')}>
                  <img src={o.src} alt={o.nome} loading="lazy" className={cn('w-full object-cover', deitado ? 'aspect-video' : 'aspect-[9/16]')} />
                  <span className="block truncate bg-black/40 px-1.5 py-1 text-left text-[11px]">{o.nome}</span>
                </button>
                {pasta === SEUS && <button type="button" aria-label={`Tirar ${o.nome}`} disabled={tirar.isPending} onClick={() => tirar.mutate(o.chave)} className="absolute right-1 top-1 rounded-md bg-black/70 p-1.5 text-white hover:bg-red-600"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            ))}
          </div>
        </div>
      )}
    </Tela>
  );
}

export function EscolherBalao({ segmento, atual, aoEscolher, aoFechar }: { segmento?: string | null; atual: EstiloDeBalao | null; aoEscolher: (b: EstiloDeBalao | null) => void; aoFechar: () => void }) {
  const [todos, setTodos] = useState(false);
  const lista = (segmento && BALOES_POR_SEGMENTO[segmento]) || null;
  return (
    <Tela titulo="Balão de preço" testid="escolher-balao" aoFechar={aoFechar}>
      {lista && (
        <div className="flex gap-2">
          {[false, true].map((t) => <button key={String(t)} type="button" onClick={() => setTodos(t)} aria-pressed={todos === t} className={cn('h-10 rounded-lg px-3 text-sm font-semibold', todos === t ? 'bg-[#5D1BFF]' : 'border border-white/15')} data-testid={t ? 'baloes-todos' : 'baloes-do-segmento'}>{t ? 'Todos os segmentos' : pastaDeLogo(segmento!)?.nome ?? 'Do segmento'}</button>)}
        </div>
      )}
      <EscolhaDoBalao atual={atual} lista={lista && !todos ? lista : undefined} aoEscolher={(b) => { aoEscolher(b); aoFechar(); }} />
    </Tela>
  );
}

type PropsDaLista = Parameters<typeof ListaDeEstilos>[0];
export function EscolherModeloDeVideo({ aoFechar, aoEscolher, aoEscolherModelo, ...resto }: PropsDaLista & { aoFechar: () => void }) {
  return (
    <Tela titulo="Modelo de vídeo" testid="escolher-modelo" aoFechar={aoFechar}>
      <ListaDeEstilos {...resto} naTela aoEscolher={(r) => { aoEscolher(r); aoFechar(); }} aoEscolherModelo={(id) => { aoEscolherModelo(id); aoFechar(); }} />
    </Tela>
  );
}
