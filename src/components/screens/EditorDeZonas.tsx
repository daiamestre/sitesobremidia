import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as EventoDePonteiro } from 'react';
import { AlertTriangle, ArrowDownToLine, ArrowUpToLine, Copy, Eye, Film, Image as ImagemIcone, Images, LayoutGrid, ListVideo, Loader2, Plus, Redo2, Save, Search, Trash2, Undo2 } from 'lucide-react';
import { SeletorDeConteudo, adicionarMidiaNaPlaylist, criarPlaylistComMidias, type PlaylistCriada } from './SeletorDeConteudo';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  GIROS, TELAS_PRONTAS, arrastoVale, doBanco, estiloDaZona, limitarZona, marcarUnica, naCelula, naGrade, novaZona, paraSalvar, rotuloPercentual, tamanhoDaCelula, type Giro,
  percentual, redimensionarLayout, telaLogicaPadrao, validarLayout, zonaDoArrasto, zonasDaDivisao,
  assinaturaDoEditor, avisosDoLayout, desfazer, duplicarZona, enviarParaTras, erroDoTamanhoDaTela, excluirZona, fecharGrupo, iniciarHistorico, refazer, registrar,
  trazerParaFrente, type DivisaoPronta, type LayoutDaTela, type ModoEncaixe, type Retangulo, type Zona,
} from '@/lib/layoutZonas';

/**
 * F-147 — Divisão da tela em zonas. O usuário cria cada zona digitando os números ou clicando e arrastando sobre a
 * tela; as medidas aparecem ao lado enquanto arrasta. Cada zona recebe uma playlist (a principal usa a da tela).
 */
interface TelaResumo { id: string; name: string; resolution?: string | null; orientation?: string | null; user_id?: string | null }
interface PlaylistResumo { id: string; name: string }
interface MidiaResumo { id: string; name: string; file_type: string; thumbnail_url: string | null; file_url: string | null; duration_ms: number | null }
interface ItemDaZona { id: string; nome: string; tipo: string }

type Arrasto =
  | { modo: 'criar'; inicio: { x: number; y: number } }
  | { modo: 'mover'; chave: string; dx: number; dy: number; grupo: string }
  | { modo: 'tamanho'; chave: string; grupo: string };

const CORES = ['#6366F1', '#22C55E', '#F59E0B', '#EC4899', '#06B6D4', '#A855F7', '#EF4444', '#84CC16'];
const corDaZona = (numero: number) => CORES[(numero - 1) % CORES.length];
const DIVISOES: Array<{ tipo: DivisaoPronta; rotulo: string; fracao?: number }> = [
  { tipo: 'LATERAL_DIREITA', rotulo: '75% + 25% à direita', fracao: 0.25 },
  { tipo: 'LATERAL_ESQUERDA', rotulo: '25% à esquerda + 75%', fracao: 0.25 },
  { tipo: 'RODAPE', rotulo: 'Principal + rodapé (20%)', fracao: 0.2 },
  { tipo: 'DUAS_COLUNAS', rotulo: 'Duas metades' },
  { tipo: 'QUATRO', rotulo: 'Quatro partes' },
  { tipo: 'TELA_CHEIA', rotulo: 'Uma zona (tela inteira)' },
];

function CampoNumero({ rotulo, valor, onChange, onBlur, id }: { rotulo: string; valor: number; onChange: (n: number) => void; onBlur?: () => void; id: string }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-[11px] text-muted-foreground">{rotulo}</Label>
      <Input id={id} type="number" inputMode="numeric" value={Number.isFinite(valor) ? valor : 0} className="h-9 font-mono"
        onChange={(e) => onChange(Math.round(Number(e.target.value) || 0))} onBlur={onBlur} />
    </div>
  );
}

/**
 * Tamanho da tela: só aplica quando a pessoa termina de digitar (sai do campo ou aperta Enter). Aplicar a cada tecla
 * encolhia as zonas junto com a tela no meio da digitação ("1" → "19" → "1920") e estragava a divisão.
 */
function CampoDaTela({ rotulo, valor, onConfirmar, id }: { rotulo: string; valor: number; onConfirmar: (n: number) => boolean; id: string }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => { setTexto(String(valor)); }, [valor]);
  const confirmar = () => {
    const n = Math.round(Number(texto));
    if (n === valor) return;
    if (!onConfirmar(n)) setTexto(String(valor));
  };
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-[11px] text-muted-foreground">{rotulo}</Label>
      <Input id={id} type="number" inputMode="numeric" value={texto} className="h-9 font-mono" data-testid={id}
        onChange={(e) => setTexto(e.target.value)} onBlur={confirmar}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); confirmar(); } }} />
    </div>
  );
}

const campoDeTexto = (alvo: EventTarget | null) => {
  const el = alvo as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
};

export function EditorDeZonas({ tela, aberto, onFechar, onSalvo }: { tela: TelaResumo; aberto: boolean; onFechar: () => void; onSalvo?: () => void }) {
  const { user } = useAuth();
  const padrao = useMemo(() => telaLogicaPadrao(tela.resolution, tela.orientation), [tela.resolution, tela.orientation]);
  // desfazer/refazer: o layout vive dentro do histórico (um só estado; as mudanças de um mesmo arrasto viram um passo)
  const [hist, setHist] = useState(() => iniciarHistorico<LayoutDaTela>({ ...padrao, cor_fundo: '#000000', zonas: [] }));
  const layout = hist.presente;
  const setLayout = useCallback((v: LayoutDaTela | ((l: LayoutDaTela) => LayoutDaTela), grupo: string | null = null) =>
    setHist((h) => {
      const novo = typeof v === 'function' ? v(h.presente) : v;
      // clique sem mexer, seta na borda etc.: nada mudou, então não vira passo de desfazer
      return JSON.stringify(novo) === JSON.stringify(h.presente) ? h : registrar(h, novo, grupo);
    }), []);
  const encerrarGrupo = useCallback(() => setHist(fecharGrupo), []);
  const [salvo, setSalvo] = useState('');
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [previa, setPrevia] = useState(false);
  const [existe, setExiste] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<Retangulo | null>(null);
  // F-154: grade — "celulas" (colunas × linhas, como no modelo de referência), em pixels, ou livre
  const [grade, setGrade] = useState(-1);
  const [colunas, setColunas] = useState(24);
  const [linhas, setLinhas] = useState(24);
  const [filtroZona, setFiltroZona] = useState('');
  const [playlists, setPlaylists] = useState<PlaylistResumo[]>([]);
  const [busca, setBusca] = useState('');
  const [midias, setMidias] = useState<MidiaResumo[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [itens, setItens] = useState<ItemDaZona[]>([]);
  const [alvoDoArraste, setAlvoDoArraste] = useState<string | null>(null);
  // F-152: "Adicionar mídia" de uma zona (duas opções: Mídias da galeria ou Playlist) e a playlist da própria tela
  const [seletor, setSeletor] = useState<{ chave: string; passo: 'opcoes' | 'galeria' | 'playlist' } | null>(null);
  const [telaPlaylistId, setTelaPlaylistId] = useState<string | null>(null);
  const palco = useRef<HTMLDivElement>(null);
  const arrasto = useRef<Arrasto | null>(null);

  const zona = layout.zonas.find((z) => z.chave === selecionada) ?? null;
  const medida = rascunho ?? zona;

  // ------------------------------------------------------------------ carga
  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroCarga(null);
    try {
      const { data: l, error: e1 } = await supabase.from('screen_layouts' as never).select('id, largura_px, altura_px, cor_fundo').eq('screen_id', tela.id).maybeSingle();
      if (e1) throw new Error(e1.message);
      const linha = l as { id: string; largura_px: number; altura_px: number; cor_fundo: string } | null;
      let novo: LayoutDaTela;
      if (linha) {
        const { data: zs, error: e2 } = await supabase.from('layout_zones' as never).select('*').eq('layout_id', linha.id).order('numero');
        if (e2) throw new Error(e2.message);
        const zonas = ((zs as Record<string, unknown>[] | null) ?? []).map(doBanco);
        novo = { largura: linha.largura_px, altura: linha.altura_px, cor_fundo: linha.cor_fundo, zonas };
      } else novo = { ...padrao, cor_fundo: '#000000', zonas: [] };
      const { data: t, error: e3 } = await supabase.from('screens').select('playlist_id').eq('id', tela.id).maybeSingle();
      if (e3) throw new Error(e3.message);
      const { data: ps, error: e4 } = await supabase.from('playlists').select('id, name').order('name');
      if (e4) throw new Error(e4.message);
      setHist(iniciarHistorico(novo));
      setSalvo(assinaturaDoEditor(novo));
      setSelecionada(novo.zonas[0]?.chave ?? null);
      setExiste(!!linha);
      setTelaPlaylistId((t as { playlist_id: string | null } | null)?.playlist_id ?? null);
      setPlaylists((ps as PlaylistResumo[] | null) ?? []);
    } catch (e) {
      setErroCarga((e as Error).message || 'Falha de conexão.');
    } finally {
      setCarregando(false);
    }
  }, [tela.id, padrao]);

  useEffect(() => { if (aberto) carregar(); }, [aberto, carregar]);

  // busca de mídias por nome (com pequena espera para não consultar a cada tecla)
  useEffect(() => {
    if (!aberto) return;
    const t = setTimeout(async () => {
      setBuscando(true);
      let q = supabase.from('media').select('id, name, file_type, thumbnail_url, file_url, duration_ms').in('file_type', ['image', 'video']).order('created_at', { ascending: false }).limit(24);
      if (busca.trim()) q = q.ilike('name', `%${busca.trim()}%`);
      const { data, error } = await q;
      setErroBusca(error ? error.message : null);
      setMidias(error ? [] : ((data as unknown as MidiaResumo[] | null) ?? []));
      setBuscando(false);
    }, 300);
    return () => clearTimeout(t);
  }, [busca, aberto]);

  // itens da playlist da zona selecionada
  const carregarItens = useCallback(async (playlistId: string | null) => {
    if (!playlistId) { setItens([]); return; }
    const { data } = await supabase.from('playlist_items').select('id, position, media:media!playlist_items_media_id_fkey(name, file_type), widget:widgets!playlist_items_widget_id_fkey(name)').eq('playlist_id', playlistId).order('position');
    setItens(((data as unknown as Array<{ id: string; media: { name: string; file_type: string } | null; widget: { name: string } | null }> | null) ?? [])
      .map((i) => ({ id: i.id, nome: i.media?.name ?? i.widget?.name ?? 'Item', tipo: i.media?.file_type ?? 'widget' })));
  }, []);
  const playlistDaZona = zona ? (zona.principal ? telaPlaylistId : zona.playlist_id) : null;
  useEffect(() => { carregarItens(playlistDaZona); }, [zona?.chave, playlistDaZona, carregarItens]); // eslint-disable-line react-hooks/exhaustive-deps

  // ------------------------------------------------------------------ alterações
  const alterar = (chave: string, mudanca: Partial<Zona>, grupo: string | null = null) => setLayout((l) => ({
    ...l, zonas: l.zonas.map((z) => (z.chave === chave ? { ...z, ...limitarZona({ ...z, ...mudanca }, l.largura, l.altura), ...('nome' in mudanca ? { nome: mudanca.nome ?? '' } : {}) } : z)),
  }), grupo);

  const adicionarPorNumeros = () => {
    const z = novaZona({ x: 0, y: 0, largura: Math.round(layout.largura / 4), altura: Math.round(layout.altura / 4) }, layout.zonas, layout.largura, layout.altura);
    setLayout({ ...layout, zonas: [...layout.zonas, z] });
    setSelecionada(z.chave);
  };

  const duplicar = (z: Zona) => {
    const copia = duplicarZona(z, layout.zonas, layout.largura, layout.altura);
    setLayout({ ...layout, zonas: [...layout.zonas, copia] });
    setSelecionada(copia.chave);
  };

  const excluir = (chave: string) => {
    const zonas = excluirZona(layout.zonas, chave);
    setLayout({ ...layout, zonas });
    setSelecionada(zonas[0]?.chave ?? null);
  };

  const voltar = () => setHist(desfazer);
  const avancar = () => setHist(refazer);

  // atalhos: Ctrl+Z / Ctrl+Y (ou Ctrl+Shift+Z); Delete apaga a zona; setas movem 1 px (com Shift, 10 px)
  const aoTeclar = (e: React.KeyboardEvent) => {
    if (campoDeTexto(e.target) || previa) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (ctrl && k === 'z' && !e.shiftKey) { e.preventDefault(); voltar(); return; }
    if (ctrl && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); avancar(); return; }
    if (!zona || ctrl) return;
    if (e.key === 'Delete') { e.preventDefault(); excluir(zona.chave); return; }
    const passo = e.shiftKey ? 10 : 1;
    const setas: Record<string, [number, number]> = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] };
    const d = setas[e.key];
    if (d && !zona.travada) { e.preventDefault(); alterar(zona.chave, { x: zona.x + d[0], y: zona.y + d[1] }, `teclado-${zona.chave}`); }
  };

  const aplicarDivisao = (d: (typeof DIVISOES)[number]) => {
    if (layout.zonas.length > 0 && !window.confirm('Trocar as zonas atuais por esta divisão pronta?')) return;
    const zonas = zonasDaDivisao(d.tipo, layout.largura, layout.altura, d.fracao);
    setLayout((l) => ({ ...l, zonas }));
    setSelecionada(zonas[0]?.chave ?? null);
  };

  const mudarTela = (largura: number, altura: number): boolean => {
    const erro = erroDoTamanhoDaTela(largura, altura);
    if (erro) { toast.error(erro); return false; }
    setLayout((l) => redimensionarLayout(l, largura, altura));
    return true;
  };

  // ------------------------------------------------------------------ clicar e arrastar
  const ponto = (e: EventoDePonteiro) => {
    const r = palco.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * layout.largura, y: ((e.clientY - r.top) / r.height) * layout.altura };
  };

  const aoPressionar = (e: EventoDePonteiro, alvo?: { chave: string; modo: 'mover' | 'tamanho' }) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const p = ponto(e);
    if (alvo) {
      const z = layout.zonas.find((x) => x.chave === alvo.chave);
      if (!z) return;
      setSelecionada(z.chave);
      if (z.travada) return;
      const grupo = `arrasto-${Date.now()}-${z.chave}`;
      arrasto.current = alvo.modo === 'mover' ? { modo: 'mover', chave: z.chave, dx: p.x - z.x, dy: p.y - z.y, grupo } : { modo: 'tamanho', chave: z.chave, grupo };
    } else {
      arrasto.current = { modo: 'criar', inicio: p };
      setRascunho({ x: Math.round(p.x), y: Math.round(p.y), largura: 0, altura: 0 });
    }
    palco.current?.setPointerCapture?.(e.pointerId);
    e.stopPropagation();
    e.preventDefault();
  };

  // encaixe de cada eixo na grade escolhida
  const celula = tamanhoDaCelula(layout.largura, layout.altura, colunas, linhas);
  const ex = (v: number) => (grade === -1 ? naCelula(v, celula.x) : naGrade(v, grade));
  const ey = (v: number) => (grade === -1 ? naCelula(v, celula.y) : naGrade(v, grade));

  const aoMover = (e: EventoDePonteiro) => {
    const a = arrasto.current;
    if (!a) return;
    const p = ponto(e);
    if (a.modo === 'criar') {
      setRascunho(zonaDoArrasto({ x: ex(a.inicio.x), y: ey(a.inicio.y) }, { x: ex(p.x), y: ey(p.y) }, layout.largura, layout.altura));
    } else if (a.modo === 'mover') {
      alterar(a.chave, { x: ex(p.x - a.dx), y: ey(p.y - a.dy) }, a.grupo);
    } else {
      const z = layout.zonas.find((x) => x.chave === a.chave);
      if (z) alterar(a.chave, { largura: Math.max(1, ex(p.x) - z.x), altura: Math.max(1, ey(p.y) - z.y) }, a.grupo);
    }
  };

  const aoSoltar = (e: EventoDePonteiro) => {
    const a = arrasto.current;
    arrasto.current = null;
    palco.current?.releasePointerCapture?.(e.pointerId);
    if (a && a.modo !== 'criar') encerrarGrupo();
    if (a?.modo === 'criar') {
      const r = rascunho;
      setRascunho(null);
      if (r && arrastoVale(r)) {
        const z = novaZona(r, layout.zonas, layout.largura, layout.altura);
        setLayout({ ...layout, zonas: [...layout.zonas, z] });
        setSelecionada(z.chave);
      }
    }
  };

  // ------------------------------------------------------------------ conteúdo da zona
  const adicionarMidia = async (z: Zona, m: MidiaResumo) => {
    if (!user?.id) return;
    const resolucao = layout.altura > layout.largura ? '9x16' : '16x9';
    try {
      if (z.principal) {
        // zona principal = playlist da própria tela (entra em vigor na hora, como na Lista de Reprodução da tela)
        let alvo = telaPlaylistId;
        if (!alvo) {
          const nova = await criarPlaylistComMidias(user.id, tela.name, resolucao, [m]);
          const { error } = await supabase.from('screens').update({ playlist_id: nova.id } as never).eq('id', tela.id);
          if (error) throw new Error(error.message);
          alvo = nova.id;
          setTelaPlaylistId(nova.id);
          setPlaylists((ps) => [...ps, { id: nova.id, name: nova.name }].sort((a, b) => a.name.localeCompare(b.name)));
        } else await adicionarMidiaNaPlaylist(alvo, m);
        toast.success(`"${m.name}" entrou na playlist da tela (zona principal).`);
        if (z.chave === selecionada) carregarItens(alvo);
        onSalvo?.();
        return;
      }
      let playlistId = z.playlist_id;
      if (!playlistId) {
        const nova = await criarPlaylistComMidias(user.id, `${tela.name} — Zona ${z.numero}`, resolucao, [m]);
        playlistId = nova.id;
        setPlaylists((ps) => [...ps, { id: nova.id, name: nova.name }].sort((a, b) => a.name.localeCompare(b.name)));
        setLayout((l) => ({ ...l, zonas: l.zonas.map((x) => (x.chave === z.chave ? { ...x, playlist_id: nova.id } : x)) }));
      } else await adicionarMidiaNaPlaylist(playlistId, m);
      toast.success(`"${m.name}" entrou na zona ${z.numero}. Salve a divisão para valer na tela.`);
      if (z.chave === selecionada) carregarItens(playlistId);
    } catch (e) {
      toast.error((e as Error).message || 'Não foi possível colocar a mídia na zona.');
    }
  };

  const usarPlaylist = async (z: Zona, pl: PlaylistCriada) => {
    try {
      if (z.principal) {
        const { error } = await supabase.from('screens').update({ playlist_id: pl.id } as never).eq('id', tela.id);
        if (error) throw new Error(error.message);
        setTelaPlaylistId(pl.id);
        toast.success(`A tela passou a tocar a playlist "${pl.name}" (zona principal).`);
        onSalvo?.();
      } else {
        setLayout((l) => ({ ...l, zonas: l.zonas.map((x) => (x.chave === z.chave ? { ...x, playlist_id: pl.id } : x)) }));
        toast.success(`Zona ${z.numero} com a playlist "${pl.name}". Salve a divisão para valer na tela.`);
      }
      setSeletor(null);
    } catch (e) {
      toast.error((e as Error).message || 'Não foi possível usar a playlist.');
    }
  };

  const removerItem = async (id: string) => {
    const { error, count } = await supabase.from('playlist_items').delete({ count: 'exact' }).eq('id', id);
    if (error || !count) { toast.error(error?.message || 'Não foi possível remover: a playlist não é sua.'); return; }
    setItens((is) => is.filter((i) => i.id !== id));
  };

  // ------------------------------------------------------------------ salvar / remover
  const erros = validarLayout(layout);
  const avisos = avisosDoLayout(layout);
  const alterado = !carregando && !erroCarga && assinaturaDoEditor(layout) !== salvo;
  const fecharComCuidado = () => {
    if (alterado && !window.confirm('A divisão tem alterações que não foram salvas. Fechar mesmo assim?')) return;
    onFechar();
  };

  const salvar = async () => {
    if (erros.length) { toast.error(erros[0]); return; }
    setSalvando(true);
    const { error } = await supabase.rpc('fn_salvar_layout_da_tela' as never, {
      p_screen: tela.id, p_largura: layout.largura, p_altura: layout.altura, p_cor_fundo: layout.cor_fundo, p_zonas: paraSalvar(layout.zonas), p_ativo: true,
    } as never);
    setSalvando(false);
    if (error) { toast.error(`Não foi possível salvar a divisão: ${error.message}`); return; }
    toast.success(`Divisão salva: ${layout.zonas.length} zona(s). A tela atualiza sozinha em instantes.`);
    await carregar();
    onSalvo?.();
  };

  const removerDivisao = async () => {
    if (!window.confirm('Remover a divisão? A tela volta a tocar a playlist dela em tela cheia.')) return;
    const { error } = await supabase.rpc('fn_excluir_layout_da_tela' as never, { p_screen: tela.id } as never);
    if (error) { toast.error(`Não foi possível remover a divisão: ${error.message}`); return; }
    toast.success('Divisão removida. A tela voltou para tela cheia.');
    await carregar();
    onSalvo?.();
  };

  const pc = medida ? percentual(medida, layout.largura, layout.altura) : null;
  const zonasFiltradas = layout.zonas.filter((z) => !filtroZona.trim() || `${z.numero} ${z.nome}`.toLowerCase().includes(filtroZona.trim().toLowerCase())).sort((a, b) => a.numero - b.numero);

  return (
    <Dialog open={aberto} onOpenChange={(v) => { if (!v) fecharComCuidado(); }}>
      <DialogContent className="flex max-h-[94dvh] flex-col gap-3 overflow-hidden p-4 sm:p-5" style={{ width: 'min(1500px, 97vw)', maxWidth: 'none' }} onKeyDown={aoTeclar}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><LayoutGrid className="h-5 w-5 text-primary" /> Divisão da tela — {tela.name}</DialogTitle>
          <DialogDescription>
            Clique e arraste sobre a tela para criar uma zona, ou use "Nova zona" e digite os números. Em cada zona, toque em "Adicionar mídia" para colocar mídias da galeria ou uma playlist.
          </DialogDescription>
        </DialogHeader>

        {carregando ? <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-muted-foreground" /> : erroCarga ? (
          <div className="mx-auto my-12 flex max-w-md flex-col items-center gap-3 text-center" data-testid="erro-carga-divisao">
            <AlertTriangle className="h-8 w-8 text-amber-400" />
            <p className="text-sm font-semibold">Não consegui abrir a divisão desta tela.</p>
            <p className="text-xs text-muted-foreground">{erroCarga}</p>
            <Button type="button" variant="outline" onClick={() => carregar()}>Tentar de novo</Button>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden">
            {/* ---------------- tela ---------------- */}
            {/* no celular e no tablet as seções empilham e a janela rola; no computador cada coluna rola por conta própria */}
            <div className="flex flex-col gap-3 lg:min-h-0">
              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">Tamanho da tela</Label>
                  <select className="h-9 rounded-md border border-border/60 bg-background px-2 text-sm" data-testid="tela-pronta"
                    value={TELAS_PRONTAS.some((t) => t.largura === layout.largura && t.altura === layout.altura) ? `${layout.largura}x${layout.altura}` : 'sob-medida'}
                    onChange={(e) => { const [w, h] = e.target.value.split('x').map(Number); if (w && h) mudarTela(w, h); }}>
                    {TELAS_PRONTAS.map((t) => <option key={t.rotulo} value={`${t.largura}x${t.altura}`}>{t.rotulo}</option>)}
                    <option value="sob-medida">Sob medida</option>
                  </select>
                </div>
                <div className="w-24"><CampoDaTela id="tela-l" rotulo="Largura (px)" valor={layout.largura} onConfirmar={(n) => mudarTela(n, layout.altura)} /></div>
                <div className="w-24"><CampoDaTela id="tela-a" rotulo="Altura (px)" valor={layout.altura} onConfirmar={(n) => mudarTela(layout.largura, n)} /></div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">Encaixe ao arrastar</Label>
                  <select className="h-9 rounded-md border border-border/60 bg-background px-2 text-sm" value={grade} onChange={(e) => setGrade(Number(e.target.value))} data-testid="tipo-de-grade">
                    <option value={-1}>Grade de células</option><option value={0}>Livre (1 px)</option><option value={10}>De 10 em 10 px</option><option value={20}>De 20 em 20 px</option><option value={40}>De 40 em 40 px</option>
                  </select>
                </div>
                {grade === -1 && (
                  <>
                    <div className="w-16"><CampoNumero id="grade-colunas" rotulo="Colunas" valor={colunas} onChange={(n) => setColunas(Math.min(Math.max(n, 1), 200))} /></div>
                    <div className="w-16"><CampoNumero id="grade-linhas" rotulo="Linhas" valor={linhas} onChange={(n) => setLinhas(Math.min(Math.max(n, 1), 200))} /></div>
                  </>
                )}
                <Button type="button" size="sm" variant="outline" className="h-9 gap-1" onClick={adicionarPorNumeros} data-testid="nova-zona" disabled={previa}><Plus className="h-4 w-4" /> Nova zona</Button>
                <div className="flex gap-1">
                  <Button type="button" size="icon" variant="outline" className="h-9 w-9" title="Desfazer (Ctrl+Z)" aria-label="Desfazer" data-testid="desfazer"
                    disabled={previa || hist.passado.length === 0} onClick={voltar}><Undo2 className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="outline" className="h-9 w-9" title="Refazer (Ctrl+Y)" aria-label="Refazer" data-testid="refazer"
                    disabled={previa || hist.futuro.length === 0} onClick={avancar}><Redo2 className="h-4 w-4" /></Button>
                </div>
                <Button type="button" size="sm" variant={previa ? 'default' : 'outline'} className="h-9 gap-1" data-testid="ver-como-player" aria-pressed={previa}
                  title="Mostra a tela como o Player vai exibir: só as zonas visíveis, na ordem das camadas, sem rótulos"
                  onClick={() => setPrevia((p) => !p)}><Eye className="h-4 w-4" /> {previa ? 'Voltar a editar' : 'Ver como no Player'}</Button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DIVISOES.map((d) => (
                  <Button key={d.rotulo} type="button" size="sm" variant="secondary" className="h-7 px-2 text-[11px]" onClick={() => aplicarDivisao(d)}>{d.rotulo}</Button>
                ))}
              </div>

              {/* a tela cabe inteira na área disponível, na largura e na altura (medidas do próprio contêiner) */}
              <div className="flex h-[46dvh] min-h-[220px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-slate-950/60 p-3 lg:h-auto lg:flex-1"
                style={{ containerType: 'size' }}>
                <div ref={palco} data-testid="palco-zonas"
                  className="relative cursor-crosshair select-none overflow-hidden rounded-md shadow-lg ring-1 ring-white/20"
                  style={{ aspectRatio: `${layout.largura} / ${layout.altura}`, width: `min(100cqw, calc(100cqh * ${layout.largura / layout.altura}))`, maxWidth: 'none', backgroundColor: layout.cor_fundo, touchAction: 'none',
                           ...(grade !== 0 ? { backgroundImage: 'linear-gradient(to right, rgba(255,255,255,.10) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.10) 1px, transparent 1px)',
                                               backgroundSize: grade === -1 ? `${100 / Math.max(colunas, 1)}% ${100 / Math.max(linhas, 1)}%` : `${(grade / layout.largura) * 100}% ${(grade / layout.altura) * 100}%` } : {}) }}
                  data-grade={grade === -1 ? `${colunas}x${linhas}` : String(grade)}
                  data-previa={previa ? '1' : undefined}
                  onPointerDown={(e) => { if (!previa) aoPressionar(e); }} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}>
                  {previa ? (
                    // igual ao Player (ZonasDoPlayer): só as zonas visíveis, mesma conta de posição e a mesma ordem de camadas
                    layout.zonas.filter((z) => z.visivel).map((z) => {
                      const cor = corDaZona(z.numero);
                      const conteudo = z.principal ? telaPlaylistId : z.playlist_id;
                      const nomeDaPlaylist = conteudo ? playlists.find((p) => p.id === conteudo)?.name : null;
                      return (
                        <div key={z.chave} data-testid="zona-previa" data-numero={z.numero}
                          className="absolute flex items-center justify-center overflow-hidden"
                          style={{ ...estiloDaZona(z, layout.largura, layout.altura), backgroundColor: `${cor}40`, zIndex: z.ordem_z + 1 }}>
                          <span className="pointer-events-none max-w-[90%] truncate text-[10px] font-semibold text-white/80 drop-shadow">
                            {conteudo ? (nomeDaPlaylist ?? 'playlist') : 'sem conteúdo'}
                          </span>
                        </div>
                      );
                    })
                  ) : [...layout.zonas].sort((a, b) => a.ordem_z - b.ordem_z).map((z) => {
                    const ativa = z.chave === selecionada;
                    const cor = corDaZona(z.numero);
                    return (
                      <div key={z.chave} data-testid="zona" data-numero={z.numero} data-oculta={z.visivel ? undefined : '1'}
                        className={`absolute flex items-center justify-center overflow-hidden ${z.travada ? 'cursor-not-allowed' : 'cursor-move'}`}
                        style={{ ...estiloDaZona(z, layout.largura, layout.altura), backgroundColor: z.visivel ? `${cor}${ativa ? '66' : '33'}` : 'transparent',
                                 outline: `${ativa || alvoDoArraste === z.chave ? 3 : 1}px ${z.visivel ? 'solid' : 'dashed'} ${alvoDoArraste === z.chave ? '#22C55E' : cor}`, outlineOffset: '-1px',
                                 opacity: z.visivel ? 1 : 0.6, zIndex: ativa ? 9999 : z.ordem_z + 1 }}
                        onPointerDown={(e) => aoPressionar(e, { chave: z.chave, modo: 'mover' })}
                        onDragOver={(e) => { e.preventDefault(); setAlvoDoArraste(z.chave); }}
                        onDragLeave={() => setAlvoDoArraste((c) => (c === z.chave ? null : c))}
                        onDrop={(e) => {
                          e.preventDefault(); setAlvoDoArraste(null);
                          const m = midias.find((x) => x.id === e.dataTransfer.getData('text/midia'));
                          if (m) { setSelecionada(z.chave); adicionarMidia(z, m); }
                        }}>
                        <div className="pointer-events-none text-center leading-tight text-white drop-shadow">
                          <div className="text-sm font-black sm:text-base" data-testid="zona-nome">{z.nome?.trim() || `Zona ${z.numero}`}</div>
                          <div className="text-[10px] font-semibold opacity-90" data-testid="zona-percentual">{rotuloPercentual(z, layout.largura, layout.altura)}</div>
                          <div className="hidden text-[9px] opacity-70 sm:block">{z.largura} × {z.altura} px</div>
                          {z.principal && <div className="text-[9px] font-semibold uppercase">principal</div>}
                          {!z.visivel && <div className="text-[9px] font-semibold uppercase">oculta — não aparece na tela</div>}
                          {z.travada && <div className="text-[9px] font-semibold uppercase">travada</div>}
                          {z.rotacao !== 0 && <div className="text-[9px] font-semibold">girada {z.rotacao}°</div>}
                        </div>
                        {/* fechar a zona: quadrado colorido no canto, como no modelo de referência */}
                        <button type="button" data-testid="fechar-zona" aria-label={`Excluir zona ${z.numero}`} title={`Excluir zona ${z.numero}`}
                          onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); excluir(z.chave); }}
                          className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center text-[11px] font-black leading-none text-white" style={{ backgroundColor: cor }}>×</button>
                        <button type="button" data-testid="adicionar-na-zona" title={`Adicionar mídia na zona ${z.numero}`}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => { e.stopPropagation(); setSelecionada(z.chave); setSeletor({ chave: z.chave, passo: 'opcoes' }); }}
                          className="absolute bottom-1 left-1/2 flex max-w-[96%] -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-900 shadow hover:bg-emerald-300">
                          <Plus className="h-3 w-3 shrink-0" /><span className="truncate">Adicionar mídia</span>
                        </button>
                        {!z.travada && (
                          <div data-testid="alca-tamanho" className="absolute bottom-0 right-0 h-3.5 w-3.5 cursor-nwse-resize"
                            style={{ background: `linear-gradient(135deg, transparent 50%, ${ativa ? '#fff' : cor} 50%)` }}
                            onPointerDown={(e) => aoPressionar(e, { chave: z.chave, modo: 'tamanho' })} />
                        )}
                      </div>
                    );
                  })}
                  {rascunho && (
                    <div className="pointer-events-none absolute border-2 border-dashed border-white bg-white/20" data-testid="rascunho-zona"
                      style={estiloDaZona(rascunho, layout.largura, layout.altura)} />
                  )}
                </div>
              </div>

              {/* medidas ao vivo */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/60 bg-card/60 p-3 text-sm sm:grid-cols-5" data-testid="medidas-ao-vivo">
                {medida && pc ? (
                  <>
                    <div><span className="text-[11px] text-muted-foreground">X</span><div className="font-mono font-semibold">{medida.x} px <span className="text-muted-foreground">({pc.x}%)</span></div></div>
                    <div><span className="text-[11px] text-muted-foreground">Y</span><div className="font-mono font-semibold">{medida.y} px <span className="text-muted-foreground">({pc.y}%)</span></div></div>
                    <div><span className="text-[11px] text-muted-foreground">Largura</span><div className="font-mono font-semibold" data-testid="medida-largura">{medida.largura} px <span className="text-muted-foreground">({pc.largura}%)</span></div></div>
                    <div><span className="text-[11px] text-muted-foreground">Altura</span><div className="font-mono font-semibold" data-testid="medida-altura">{medida.altura} px <span className="text-muted-foreground">({pc.altura}%)</span></div></div>
                    <div><span className="text-[11px] text-muted-foreground">Área da tela</span><div className="font-mono font-semibold">{pc.area}%</div></div>
                  </>
                ) : <p className="col-span-full text-xs text-muted-foreground">Clique e arraste sobre a tela para criar a primeira zona. As medidas aparecem aqui enquanto você arrasta.</p>}
              </div>
            </div>

            {/* ---------------- painel lateral ---------------- */}
            <div className="flex flex-col gap-3 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
              <div className="rounded-xl border border-border/60 bg-card/60 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Zonas ({layout.zonas.length})</p>
                  {layout.zonas.length > 6 && (
                    <Input value={filtroZona} onChange={(e) => setFiltroZona(e.target.value)} placeholder="Procurar zona" className="h-7 w-36 text-xs" />
                  )}
                </div>
                <ul className="max-h-40 space-y-1 overflow-y-auto" data-testid="lista-de-zonas">
                  {zonasFiltradas.map((z) => (
                    <li key={z.chave}>
                      <button type="button" onClick={() => setSelecionada(z.chave)} title={z.nome}
                        className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-xs ${z.chave === selecionada ? 'border-primary bg-primary/15 text-foreground' : 'border-border/60 text-muted-foreground hover:bg-muted/40'}`}>
                        <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ backgroundColor: corDaZona(z.numero) }} />
                        <span className="min-w-0 flex-1 truncate font-semibold">{z.nome?.trim() || `Zona ${z.numero}`}{z.principal ? ' ★' : ''}</span>
                        <span className="shrink-0 font-mono text-[10px]">{rotuloPercentual(z, layout.largura, layout.altura)}{z.valor_anuncio ? ' · R$' : ''}</span>
                      </button>
                    </li>
                  ))}
                  {layout.zonas.length === 0 && <li className="text-xs text-muted-foreground">Nenhuma zona ainda.</li>}
                </ul>
              </div>

              {zona && (
                <div className="space-y-3 rounded-xl border border-border/60 bg-card/60 p-3" data-testid="painel-zona">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-semibold"><span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: corDaZona(zona.numero) }} /> Zona {zona.numero}</p>
                    <div className="flex gap-1">
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8" title="Trazer para a frente" aria-label="Trazer para a frente" data-testid="trazer-frente"
                        onClick={() => setLayout((l) => ({ ...l, zonas: trazerParaFrente(l.zonas, zona.chave) }))}><ArrowUpToLine className="h-4 w-4" /></Button>
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8" title="Enviar para trás" aria-label="Enviar para trás" data-testid="enviar-tras"
                        onClick={() => setLayout((l) => ({ ...l, zonas: enviarParaTras(l.zonas, zona.chave) }))}><ArrowDownToLine className="h-4 w-4" /></Button>
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8" title="Duplicar zona" onClick={() => duplicar(zona)}><Copy className="h-4 w-4" /></Button>
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-rose-400" title="Excluir zona" onClick={() => excluir(zona.chave)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-[72px_1fr] gap-2">
                    <CampoNumero id="z-numero" rotulo="Número" valor={zona.numero} onBlur={encerrarGrupo}
                      onChange={(n) => setLayout((l) => ({ ...l, zonas: l.zonas.map((z) => (z.chave === zona.chave ? { ...z, numero: Math.max(1, n) } : z)) }), `campo-${zona.chave}-numero`)} />
                    <div className="space-y-1">
                      <Label htmlFor="z-nome" className="text-[11px] text-muted-foreground">Nome</Label>
                      <Input id="z-nome" className="h-9" maxLength={80} value={zona.nome} onBlur={encerrarGrupo} onChange={(e) => alterar(zona.chave, { nome: e.target.value }, `campo-${zona.chave}-nome`)} />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <CampoNumero id="z-x" rotulo="X" valor={zona.x} onBlur={encerrarGrupo} onChange={(n) => alterar(zona.chave, { x: n }, `campo-${zona.chave}-x`)} />
                    <CampoNumero id="z-y" rotulo="Y" valor={zona.y} onBlur={encerrarGrupo} onChange={(n) => alterar(zona.chave, { y: n }, `campo-${zona.chave}-y`)} />
                    <CampoNumero id="z-l" rotulo="Largura" valor={zona.largura} onBlur={encerrarGrupo} onChange={(n) => alterar(zona.chave, { largura: n }, `campo-${zona.chave}-largura`)} />
                    <CampoNumero id="z-a" rotulo="Altura" valor={zona.altura} onBlur={encerrarGrupo} onChange={(n) => alterar(zona.chave, { altura: n }, `campo-${zona.chave}-altura`)} />
                  </div>
                  {/* F-150: valor desta zona — aparece na hora em que a zona é criada */}
                  <div className="space-y-1" data-testid="valor-da-zona">
                    <Label htmlFor="z-valor" className="text-[11px] text-muted-foreground">Valor para anunciar nesta zona (R$ por mês)</Label>
                    <Input id="z-valor" type="number" inputMode="decimal" min={0} step="0.01" className="h-9 font-mono" placeholder="Vazio = vale o valor da tela"
                      value={zona.valor_anuncio ?? ''}
                      onChange={(e) => {
                        const n = e.target.value === '' ? null : Math.max(0, Number(e.target.value));
                        setLayout((l) => ({ ...l, zonas: l.zonas.map((z) => (z.chave === zona.chave ? { ...z, valor_anuncio: n != null && Number.isFinite(n) ? n : null } : z)) }));
                      }} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Como a mídia ocupa a zona</Label>
                    <select className="h-9 w-full rounded-md border border-border/60 bg-background px-2 text-sm" value={zona.modo_encaixe}
                      onChange={(e) => alterar(zona.chave, { modo_encaixe: e.target.value as ModoEncaixe })}>
                      <option value="CONTER">Inteira, sem cortar (pode sobrar borda)</option>
                      <option value="COBRIR">Preenche a zona (pode cortar as bordas)</option>
                      <option value="ESTICAR">Estica até preencher</option>
                    </select>
                  </div>
                  <div className="space-y-1" data-testid="giro-da-zona">
                    <Label className="text-[11px] text-muted-foreground">Girar a mídia nesta zona</Label>
                    <select className="h-9 w-full rounded-md border border-border/60 bg-background px-2 text-sm" value={zona.rotacao}
                      onChange={(e) => alterar(zona.chave, { rotacao: Number(e.target.value) as Giro })}>
                      {GIROS.map((g) => <option key={g} value={g}>{g === 0 ? 'Sem giro' : `Girar ${g}°${g === 90 ? ' (para a direita)' : g === 270 ? ' (para a esquerda)' : ''}`}</option>)}
                    </select>
                    <p className="text-[10px] text-muted-foreground">Útil para colocar uma mídia em pé numa zona deitada (e vice-versa). Vale no Player web; no Player Android ainda não.</p>
                  </div>
                  <div className="space-y-2 text-sm">
                    <label className="flex items-center justify-between gap-2"><span>Zona principal <span className="text-xs text-muted-foreground">(toca a playlist da tela)</span></span>
                      <Switch checked={zona.principal} onCheckedChange={(v) => setLayout((l) => ({ ...l, zonas: marcarUnica(l.zonas, zona.chave, 'principal', v) }))} /></label>
                    <label className="flex items-center justify-between gap-2"><span>Recebe anúncios pagos do ponto</span>
                      <Switch checked={zona.anuncios_pagos} onCheckedChange={(v) => alterar(zona.chave, { anuncios_pagos: v })} /></label>
                    <label className="flex items-center justify-between gap-2"><span>Visível <span className="text-xs text-muted-foreground">(oculta não aparece na tela)</span></span>
                      <Switch checked={zona.visivel} data-testid="zona-visivel" onCheckedChange={(v) => alterar(zona.chave, { visivel: v })} /></label>
                    <label className="flex items-center justify-between gap-2"><span>Travada <span className="text-xs text-muted-foreground">(não sai do lugar ao arrastar)</span></span>
                      <Switch checked={zona.travada} data-testid="zona-travada" onCheckedChange={(v) => alterar(zona.chave, { travada: v })} /></label>
                  </div>

                  {/* conteúdo */}
                  <div className="space-y-2 border-t border-border/60 pt-3">
                    <p className="flex items-center gap-2 text-sm font-semibold"><ListVideo className="h-4 w-4" /> Conteúdo da zona</p>
                    <p className="text-xs text-muted-foreground" data-testid="playlist-atual-da-zona">
                      {zona.principal ? 'Zona principal: toca a playlist da própria tela. ' : ''}
                      {playlistDaZona ? <>Playlist: <strong className="text-foreground">{playlists.find((x) => x.id === playlistDaZona)?.name ?? 'playlist escolhida'}</strong></> : 'Ainda sem conteúdo.'}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button type="button" size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => setSeletor({ chave: zona.chave, passo: 'galeria' })} data-testid="conteudo-galeria"><Images className="h-4 w-4" /> Mídias da galeria</Button>
                      <Button type="button" size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => setSeletor({ chave: zona.chave, passo: 'playlist' })} data-testid="conteudo-playlist"><ListVideo className="h-4 w-4" /> Playlist</Button>
                    </div>
                    {!zona.principal && zona.playlist_id && (
                      <button type="button" className="text-[11px] text-rose-400 underline-offset-2 hover:underline" onClick={() => alterar(zona.chave, { playlist_id: null })}>Tirar a playlist desta zona</button>
                    )}
                    {itens.length > 0 && (
                      <ul className="max-h-32 space-y-1 overflow-y-auto text-xs" data-testid="itens-da-zona">
                        {itens.map((i) => (
                          <li key={i.id} className="flex items-center justify-between gap-2 rounded bg-muted/30 px-2 py-1">
                            <span className="flex min-w-0 items-center gap-1.5">{i.tipo === 'video' ? <Film className="h-3 w-3 shrink-0" /> : <ImagemIcone className="h-3 w-3 shrink-0" />}<span className="truncate">{i.nome}</span></span>
                            <button type="button" className="text-rose-400" title="Tirar da zona" onClick={() => removerItem(i.id)}><Trash2 className="h-3 w-3" /></button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* mídias: pesquisar por nome e arrastar para a zona */}
              <div className="space-y-2 rounded-xl border border-border/60 bg-card/60 p-3">
                <p className="text-sm font-semibold">Mídias</p>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar mídia pelo nome" className="h-9 pl-8" data-testid="busca-midia" />
                </div>
                <p className="text-[11px] text-muted-foreground">Arraste a mídia para uma zona da tela, ou toque nela para colocar na zona selecionada.</p>
                <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto">
                  {buscando && <Loader2 className="col-span-full mx-auto my-3 h-4 w-4 animate-spin text-muted-foreground" />}
                  {!buscando && midias.map((m) => (
                    <button key={m.id} type="button" draggable title={m.name} data-testid="midia"
                      onDragStart={(e) => { e.dataTransfer.setData('text/midia', m.id); e.dataTransfer.effectAllowed = 'copy'; }}
                      onClick={() => { if (zona) adicionarMidia(zona, m); else toast.info('Selecione uma zona primeiro.'); }}
                      className="group overflow-hidden rounded-md border border-border/60 bg-muted/20 text-left hover:border-primary">
                      <div className="flex aspect-video items-center justify-center bg-slate-900">
                        {m.thumbnail_url || (m.file_type === 'image' && m.file_url)
                          ? <img src={m.thumbnail_url || m.file_url || ''} alt="" loading="lazy" className="h-full w-full object-cover" draggable={false} />
                          : <Film className="h-5 w-5 text-muted-foreground" />}
                      </div>
                      <div className="truncate px-1 py-0.5 text-[10px]">{m.name}</div>
                    </button>
                  ))}
                  {!buscando && erroBusca && <p className="col-span-full py-3 text-center text-xs text-rose-400" data-testid="erro-busca-midia">Não consegui buscar as mídias: {erroBusca}</p>}
                  {!buscando && !erroBusca && midias.length === 0 && <p className="col-span-full py-3 text-center text-xs text-muted-foreground">{busca.trim() ? 'Nenhuma mídia com esse nome.' : 'Nenhuma mídia na galeria ainda.'}</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {!carregando && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
            <div className="min-w-0 space-y-0.5 text-xs" data-testid="rodape-divisao">
              {erroCarga ? <span className="text-rose-400">Nada foi alterado. Tente abrir de novo.</span>
                : erros.length > 0 ? <span className="text-rose-400">{erros[0]}{erros.length > 1 ? ` (e mais ${erros.length - 1})` : ''}</span>
                : avisos.length > 0 ? avisos.map((a) => <div key={a} className="text-amber-400">{a}</div>)
                : <span className="text-muted-foreground">A mesma mídia nunca toca em duas zonas ao mesmo tempo. As zonas não têm som: o som é só da mídia principal.</span>}
              {alterado && <div className="text-muted-foreground" data-testid="alteracoes-nao-salvas">Há alterações não salvas.</div>}
            </div>
            <div className="flex gap-2">
              {existe && !erroCarga && <Button type="button" variant="ghost" className="text-rose-400" onClick={removerDivisao}>Remover divisão</Button>}
              <Button type="button" variant="outline" onClick={fecharComCuidado}>Fechar</Button>
              <Button type="button" onClick={salvar} disabled={salvando || !!erroCarga || erros.length > 0} className="gap-2" data-testid="salvar-divisao">
                {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar divisão
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
      {(() => {
        const alvo = seletor ? layout.zonas.find((z) => z.chave === seletor.chave) ?? null : null;
        return (
          <SeletorDeConteudo aberto={!!alvo} passoInicial={seletor?.passo ?? 'opcoes'} onFechar={() => setSeletor(null)}
            donos={[user?.id, tela.user_id].filter(Boolean) as string[]}
            titulo={alvo ? `Adicionar mídia na zona ${alvo.numero}${alvo.principal ? ' (principal)' : ''}` : 'Adicionar mídia'}
            playlistAtual={alvo ? (alvo.principal ? telaPlaylistId : alvo.playlist_id) : null}
            onMidia={(m) => (alvo ? adicionarMidia(alvo, m) : undefined)}
            onPlaylist={(pl) => (alvo ? usarPlaylist(alvo, pl) : undefined)} />
        );
      })()}
    </Dialog>
  );
}

/** Cartão na página da tela: mostra se a tela está dividida e abre o editor. */
export function DivisaoDaTela({ tela }: { tela: TelaResumo }) {
  const [aberto, setAberto] = useState(false);
  const [zonas, setZonas] = useState<number | null>(null);
  // F-148: exibições por zona nos últimos 7 dias (prova de exibição)
  const [porZona, setPorZona] = useState<Array<{ zona_numero: number; zona_nome: string; exibicoes: number; segundos: number; midias: number }>>([]);

  // -1 = não deu para ler (não mostrar "Tela cheia" quando na verdade a leitura falhou)
  const contar = useCallback(async () => {
    const { data: l, error: e1 } = await supabase.from('screen_layouts' as never).select('id').eq('screen_id', tela.id).maybeSingle();
    if (e1) { setZonas(-1); return; }
    const id = (l as { id: string } | null)?.id;
    if (!id) { setZonas(0); return; }
    const { count, error: e2 } = await supabase.from('layout_zones' as never).select('id', { count: 'exact', head: true }).eq('layout_id', id);
    setZonas(e2 || count == null ? -1 : count);
  }, [tela.id]);

  useEffect(() => {
    const ate = new Date(); const de = new Date(ate.getTime() - 7 * 24 * 3600 * 1000);
    supabase.rpc('fn_playback_por_zona' as never, { p_screen_id: tela.id, p_from: de.toISOString(), p_to: ate.toISOString() } as never)
      .then(({ data }) => { if (Array.isArray(data)) setPorZona(data as never); });
  }, [tela.id, zonas]);
  useEffect(() => { contar(); }, [contar]);

  return (
    <Card className="glass border-border/60 mb-6" data-testid="cartao-divisao-da-tela">
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2"><LayoutGrid className="h-5 w-5 text-primary" /> Divisão da tela (zonas)</span>
          <Badge variant="outline" data-testid="badge-divisao">{zonas === null ? '…' : zonas < 0 ? 'Não consegui ler' : zonas > 0 ? `${zonas} zona(s)` : 'Tela cheia'}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          Divida a tela em várias áreas, cada uma com a sua playlist — por exemplo, anúncios em 75% da tela e um anunciante fixo nos outros 25%.
        </p>
        <Button type="button" onClick={() => setAberto(true)} className="gap-2" data-testid="abrir-editor-zonas"><LayoutGrid className="h-4 w-4" /> {zonas && zonas > 0 ? 'Editar divisão' : 'Dividir a tela'}</Button>
        {porZona.some((z) => z.zona_numero > 0) && (
          <div className="w-full overflow-x-auto" data-testid="exibicoes-por-zona">
            <p className="mb-1 text-xs font-semibold text-muted-foreground">Exibições por zona — últimos 7 dias</p>
            <table className="w-full min-w-[320px] text-sm">
              <thead><tr className="text-left text-[11px] text-muted-foreground"><th className="py-1 font-medium">Zona</th><th className="font-medium">Exibições</th><th className="font-medium">Tempo no ar</th><th className="font-medium">Mídias diferentes</th></tr></thead>
              <tbody>
                {porZona.map((z) => (
                  <tr key={z.zona_numero} className="border-t border-border/40">
                    <td className="py-1">{z.zona_nome}</td><td className="font-mono">{z.exibicoes}</td>
                    <td className="font-mono">{Math.floor(z.segundos / 3600)}h {String(Math.floor((z.segundos % 3600) / 60)).padStart(2, '0')}min</td>
                    <td className="font-mono">{z.midias}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
      {aberto && <EditorDeZonas tela={tela} aberto={aberto} onFechar={() => setAberto(false)} onSalvo={contar} />}
    </Card>
  );
}
