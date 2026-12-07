// Tópicos para TV — editor de textos grandes e coloridos para palestra/gravação de vídeo,
// com modo apresentação em tela cheia (teclado e passador de slides) e janela própria para a TV.
// Guarda tudo no navegador (src/lib/topicosTv.ts). Rota: /workspace/topicos (dono/admin).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Bold, ChevronLeft, ChevronRight, ClipboardList, Copy,
  CopyPlus, Download, FilePlus2, GripVertical, Layers, ListPlus, Maximize, Palette, Play, Plus, Redo2, RotateCcw,
  Square, StickyNote, Trash2, Tv, Undo2, Upload, Wand2, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import {
  CANAL_TOPICOS, PALETA, TAMANHO_MAX, TAMANHO_MIN, carregar, corLegivelSobre, duplicarApresentacao, duplicarTopico,
  formatarTempo, limparApresentacao, mover, novaApresentacao, novoId, novoTopico, salvar, textoDaSequencia,
  textoDoTopico, topicosDeTexto,
  type Alinhamento, type Apresentacao, type EstadoTopicos, type ModoExibicao, type Topico,
} from '@/lib/topicosTv';

type AoVivo = { indice: number; preto: boolean };
type MsgCanal =
  | { tipo: 'estado'; ativo: boolean; apresentacao?: Apresentacao; indice?: number; preto?: boolean }
  | { tipo: 'pedir' }
  | { tipo: 'nav'; acao: 'proximo' | 'anterior' | 'preto' };

/** Tamanho de letra relativo à tela onde o slide está (vale na prévia pequena e na TV). */
const fs = (pct: number) => `min(${pct}cqw, ${(pct * 16) / 9}cqh)`;
const ALINHA: Record<Alinhamento, CSSProperties['textAlign']> = { esquerda: 'left', centro: 'center', direita: 'right' };

function alternarTelaCheia() {
  const d = document;
  if (d.fullscreenElement) d.exitFullscreen?.().catch(() => undefined);
  else d.documentElement.requestFullscreen?.().catch(() => toast.error('O navegador não deixou abrir em tela cheia.'));
}

function copiar(texto: string, aviso: string) {
  if (!navigator.clipboard) { toast.error('Este navegador não deixa copiar automaticamente.'); return; }
  navigator.clipboard.writeText(texto).then(() => toast.success(aviso), () => toast.error('Não consegui copiar.'));
}

function campoDeTexto(alvo: EventTarget | null) {
  const el = alvo as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}

// ─────────────────────────────── Slide (prévia, apresentação e TV) ───────────────────────────────
function Slide({ apresentacao, indice, preto, className }: { apresentacao: Apresentacao; indice: number; preto?: boolean; className?: string }) {
  const lista = apresentacao.topicos;
  const i = Math.max(0, Math.min(indice, lista.length - 1));
  const atual = lista[i];
  const base: CSSProperties = { containerType: 'size' };

  if (preto || !atual) return <div className={cn('bg-black', className)} style={base} />;

  if (apresentacao.modo === 'acumulado') {
    const vistos = lista.slice(0, i + 1);
    const f = Math.max(0.42, Math.min(1, 5 / vistos.length));
    return (
      <div className={cn('flex flex-col justify-center gap-[2cqh] overflow-hidden bg-[#07070b] px-[5cqw] py-[4cqh]', className)} style={base}>
        {vistos.map((t, k) => {
          const tam = Math.max(2, t.tamanho * 0.5 * f);
          const ativo = k === i;
          return (
            <div
              key={t.id}
              className={cn('flex items-center gap-[2cqw] rounded-[1.6cqmin] px-[2.4cqw] py-[1.4cqh] transition-all duration-500', ativo && 'animate-in fade-in slide-in-from-bottom-4')}
              style={{ background: t.fundo, color: t.cor, opacity: ativo ? 1 : 0.5, boxShadow: `inset 0 0 0 0.25cqmin ${t.cor}55` }}
            >
              {apresentacao.mostrarNumero && (
                <span
                  className="grid shrink-0 place-items-center rounded-full font-black tabular-nums"
                  style={{ background: t.cor, color: corLegivelSobre(t.cor), fontSize: fs(tam * 0.8), width: `calc(${fs(tam)} * 1.6)`, height: `calc(${fs(tam)} * 1.6)` }}
                >
                  {k + 1}
                </span>
              )}
              <div className="min-w-0" style={{ textAlign: ALINHA[t.alinhamento], flex: 1 }}>
                <div style={{ fontSize: fs(tam), fontWeight: t.negrito ? 800 : 500, lineHeight: 1.1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{t.texto}</div>
                {t.subtitulo && ativo && <div style={{ fontSize: fs(Math.max(1.6, tam * 0.5)), opacity: 0.85, marginTop: '0.3em' }}>{t.subtitulo}</div>}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn('relative flex flex-col justify-center overflow-hidden px-[7cqw] py-[9cqh]', className)} style={{ ...base, background: atual.fundo, color: atual.cor }}>
      {apresentacao.mostrarNumero && (
        <div
          className="absolute left-[4cqw] top-[5cqh] grid place-items-center rounded-full font-black tabular-nums"
          style={{ background: atual.cor, color: corLegivelSobre(atual.cor), fontSize: fs(3), width: `calc(${fs(3)} * 1.9)`, height: `calc(${fs(3)} * 1.9)` }}
        >
          {i + 1}
        </div>
      )}
      <div key={atual.id} className="animate-in fade-in slide-in-from-bottom-6 duration-500" style={{ textAlign: ALINHA[atual.alinhamento] }}>
        <div style={{ fontSize: fs(atual.tamanho), fontWeight: atual.negrito ? 800 : 500, lineHeight: 1.08, letterSpacing: '-0.02em', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {atual.texto}
        </div>
        {atual.subtitulo && (
          <div style={{ fontSize: fs(Math.max(2.2, atual.tamanho * 0.42)), opacity: 0.85, marginTop: '0.7em', lineHeight: 1.25, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {atual.subtitulo}
          </div>
        )}
      </div>
      {lista.length > 1 && (
        <div className="absolute inset-x-[4cqw] bottom-[4cqh] flex gap-[0.8cqw]">
          {lista.map((t, k) => (
            <span key={t.id} className="h-[0.8cqh] flex-1 rounded-full transition-opacity duration-300" style={{ background: atual.cor, opacity: k <= i ? 0.85 : 0.2 }} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────── Janela da TV (?tela=tv) ───────────────────────────────
function TelaTv() {
  const [dados, setDados] = useState<{ apresentacao: Apresentacao; indice: number; preto: boolean } | null>(null);
  const [parado, setParado] = useState(false);
  const canal = useRef<BroadcastChannel | null>(null);
  const semCanal = typeof BroadcastChannel === 'undefined';

  useEffect(() => {
    if (semCanal) return;
    const c = new BroadcastChannel(CANAL_TOPICOS);
    canal.current = c;
    c.onmessage = (ev: MessageEvent<MsgCanal>) => {
      const m = ev.data;
      if (m?.tipo !== 'estado') return;
      const a = m.ativo ? limparApresentacao(m.apresentacao) : null;
      setDados(a ? { apresentacao: a, indice: Number(m.indice) || 0, preto: !!m.preto } : null);
    };
    c.postMessage({ tipo: 'pedir' } satisfies MsgCanal);
    return () => { c.close(); canal.current = null; };
  }, [semCanal]);

  useEffect(() => {
    document.title = 'TV · Tópicos Sobre Mídia';
    const nav = (acao: 'proximo' | 'anterior' | 'preto') => canal.current?.postMessage({ tipo: 'nav', acao } satisfies MsgCanal);
    const tecla = (e: KeyboardEvent) => {
      const k = e.key;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) nav('proximo');
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) nav('anterior');
      else if (k === 'b' || k === 'B' || k === '.') nav('preto');
      else if (k === 'f' || k === 'F') alternarTelaCheia();
      else return;
      e.preventDefault();
    };
    let t = 0;
    const mexeu = () => { setParado(false); window.clearTimeout(t); t = window.setTimeout(() => setParado(true), 2500); };
    window.addEventListener('keydown', tecla);
    window.addEventListener('mousemove', mexeu);
    mexeu();
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('mousemove', mexeu); window.clearTimeout(t); };
  }, []);

  return (
    <div className={cn('fixed inset-0 z-[200] bg-black', parado && 'cursor-none')} onDoubleClick={alternarTelaCheia} data-testid="topicos-tela-tv">
      {dados ? (
        <Slide className="h-full w-full" apresentacao={dados.apresentacao} indice={dados.indice} preto={dados.preto} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-6 px-8 text-center text-white">
          <Tv className="h-16 w-16 text-yellow-400" />
          <h1 className="text-4xl font-black tracking-tight md:text-6xl">Tela da TV pronta</h1>
          <p className="max-w-2xl text-lg text-white/75 md:text-2xl">
            {semCanal
              ? 'Este navegador não consegue ligar as duas janelas. Use o Chrome ou o Edge.'
              : 'Arraste esta janela para a TV e aperte F (ou dois cliques) para tela cheia. Depois clique em “Apresentar” na outra janela.'}
          </p>
          <Button size="lg" variant="secondary" onClick={alternarTelaCheia}><Maximize className="mr-2 h-5 w-5" /> Tela cheia</Button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────── Modo apresentação ───────────────────────────────
interface PropsApresentar {
  apresentacao: Apresentacao;
  aoVivo: AoVivo;
  inicio: number;
  onIr: (i: number) => void;
  onPreto: () => void;
  onModo: (m: ModoExibicao) => void;
  onZerar: () => void;
  onTv: () => void;
  onSair: () => void;
}

function ModoApresentacao({ apresentacao, aoVivo, inicio, onIr, onPreto, onModo, onZerar, onTv, onSair }: PropsApresentar) {
  const [agora, setAgora] = useState(Date.now());
  const [controles, setControles] = useState(true);
  const [notas, setNotas] = useState(false);
  const esconder = useRef(0);
  const total = apresentacao.topicos.length;
  const atual = apresentacao.topicos[aoVivo.indice];
  const proximo = apresentacao.topicos[aoVivo.indice + 1];

  useEffect(() => { const t = window.setInterval(() => setAgora(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  const mostrar = useCallback(() => {
    setControles(true);
    window.clearTimeout(esconder.current);
    esconder.current = window.setTimeout(() => setControles(false), 2600);
  }, []);
  useEffect(() => { mostrar(); return () => window.clearTimeout(esconder.current); }, [mostrar]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'n' || e.key === 'N') { setNotas((v) => !v); e.preventDefault(); } };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  const clicar = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onIr(e.clientX - r.left < r.width * 0.3 ? aoVivo.indice - 1 : aoVivo.indice + 1);
  };

  return (
    <div className={cn('fixed inset-0 z-[100] bg-black', !controles && 'cursor-none')} onMouseMove={mostrar} data-testid="topicos-apresentacao">
      <div className="absolute inset-0" onClick={clicar}>
        <Slide className="h-full w-full" apresentacao={apresentacao} indice={aoVivo.indice} preto={aoVivo.preto} />
      </div>

      {notas && (
        <div className="absolute right-4 top-4 w-[min(420px,calc(100vw-2rem))] space-y-2 rounded-xl bg-black/85 p-4 text-white shadow-2xl ring-1 ring-white/15">
          <p className="text-xs font-semibold uppercase tracking-wide text-yellow-300">Só aparece nesta tela</p>
          <p className="whitespace-pre-wrap text-base">{atual?.notas?.trim() || 'Sem anotações neste tópico.'}</p>
          <p className="border-t border-white/15 pt-2 text-sm text-white/70">
            Próximo: {proximo ? `${aoVivo.indice + 2}. ${proximo.texto || '(sem texto)'}` : 'fim da apresentação'}
          </p>
        </div>
      )}

      <div
        className={cn('absolute inset-x-0 bottom-0 flex justify-center p-4 transition-opacity duration-300', controles ? 'opacity-100' : 'pointer-events-none opacity-0')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl bg-black/80 p-2 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur">
          <Button size="icon" variant="ghost" className="text-white hover:bg-white/15" onClick={() => onIr(aoVivo.indice - 1)} disabled={aoVivo.indice === 0} title="Anterior (←)"><ChevronLeft /></Button>
          <span className="min-w-[4.5rem] text-center text-sm font-semibold tabular-nums">{aoVivo.indice + 1} / {total}</span>
          <Button size="icon" variant="ghost" className="text-white hover:bg-white/15" onClick={() => onIr(aoVivo.indice + 1)} disabled={aoVivo.indice >= total - 1} title="Próximo (→ ou espaço)"><ChevronRight /></Button>
          <span className="mx-1 h-6 w-px bg-white/20" />
          <span className="px-1 text-sm tabular-nums" title="Tempo de fala">{formatarTempo((agora - inicio) / 1000)}</span>
          <Button size="icon" variant="ghost" className="text-white hover:bg-white/15" onClick={onZerar} title="Zerar o tempo"><RotateCcw className="h-4 w-4" /></Button>
          <span className="mx-1 h-6 w-px bg-white/20" />
          <Button size="sm" variant="ghost" className="text-white hover:bg-white/15" onClick={() => onModo(apresentacao.modo === 'um' ? 'acumulado' : 'um')} title="Trocar modo (M)">
            {apresentacao.modo === 'um' ? <Square className="mr-1 h-4 w-4" /> : <Layers className="mr-1 h-4 w-4" />}
            {apresentacao.modo === 'um' ? 'Um por vez' : 'Acumulado'}
          </Button>
          <Button size="sm" variant="ghost" className={cn('text-white hover:bg-white/15', notas && 'bg-white/20')} onClick={() => setNotas((v) => !v)} title="Anotações (N)"><StickyNote className="mr-1 h-4 w-4" />Notas</Button>
          <Button size="sm" variant="ghost" className={cn('text-white hover:bg-white/15', aoVivo.preto && 'bg-white/20')} onClick={onPreto} title="Tela preta (B)">Tela preta</Button>
          <Button size="icon" variant="ghost" className="text-white hover:bg-white/15" onClick={alternarTelaCheia} title="Tela cheia (F)"><Maximize className="h-4 w-4" /></Button>
          <Button size="sm" variant="ghost" className="text-white hover:bg-white/15" onClick={onTv} title="Abrir janela para a TV"><Tv className="mr-1 h-4 w-4" />TV</Button>
          <Button size="icon" variant="ghost" className="text-white hover:bg-white/15" onClick={onSair} title="Sair (Esc)"><X /></Button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────── Editor ───────────────────────────────
function EditorTopicos() {
  const [estado, setEstado] = useState<EstadoTopicos>(() => carregar());
  const estadoRef = useRef(estado);
  const passado = useRef<EstadoTopicos[]>([]);
  const futuro = useRef<EstadoTopicos[]>([]);
  const grupo = useRef({ chave: '', em: 0 });
  const [selId, setSelId] = useState<string | null>(null);
  const [aoVivo, setAoVivo] = useState<AoVivo | null>(null);
  const [inicio, setInicio] = useState(Date.now());
  const [telaCheia, setTelaCheia] = useState(true);
  const [arrastavel, setArrastavel] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [colarAberto, setColarAberto] = useState(false);
  const [colarTexto, setColarTexto] = useState('');
  const [apagarDeck, setApagarDeck] = useState(false);
  const [focar, setFocar] = useState<string | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const canal = useRef<BroadcastChannel | null>(null);
  const avisouSalvar = useRef(false);

  const atual = estado.apresentacoes.find((a) => a.id === estado.atualId) ?? estado.apresentacoes[0];
  const topicos = atual.topicos;
  const sel = topicos.find((t) => t.id === selId) ?? topicos[0];
  const selIndice = sel ? topicos.indexOf(sel) : 0;

  // ── histórico (desfazer/refazer) ──
  const mudar = useCallback((fn: (e: EstadoTopicos) => EstadoTopicos, chave?: string) => {
    const antes = estadoRef.current;
    const depois = fn(antes);
    if (depois === antes) return;
    const agora = Date.now();
    const g = grupo.current;
    if (!(chave && g.chave === chave && agora - g.em < 1200)) {
      passado.current.push(antes);
      if (passado.current.length > 150) passado.current.shift();
    }
    grupo.current = { chave: chave ?? '', em: agora };
    futuro.current = [];
    estadoRef.current = depois;
    setEstado(depois);
  }, []);

  const desfazer = useCallback(() => {
    const anterior = passado.current.pop();
    if (!anterior) return;
    futuro.current.push(estadoRef.current);
    grupo.current = { chave: '', em: 0 };
    estadoRef.current = anterior;
    setEstado(anterior);
  }, []);

  const refazer = useCallback(() => {
    const seguinte = futuro.current.pop();
    if (!seguinte) return;
    passado.current.push(estadoRef.current);
    grupo.current = { chave: '', em: 0 };
    estadoRef.current = seguinte;
    setEstado(seguinte);
  }, []);

  const mudarAtual = useCallback((fn: (a: Apresentacao) => Apresentacao, chave?: string) => {
    mudar((e) => ({ ...e, apresentacoes: e.apresentacoes.map((a) => (a.id === e.atualId ? { ...fn(a), atualizadoEm: Date.now() } : a)) }), chave);
  }, [mudar]);

  const mudarTopico = useCallback((id: string, patch: Partial<Topico>, chave?: string) => {
    mudarAtual((a) => ({ ...a, topicos: a.topicos.map((t) => (t.id === id ? { ...t, ...patch } : t)) }), chave);
  }, [mudarAtual]);

  useEffect(() => {
    if (!salvar(estado) && !avisouSalvar.current) {
      avisouSalvar.current = true;
      toast.error('Não consegui guardar no navegador. Use “Exportar” para não perder o texto.');
    }
  }, [estado]);

  useEffect(() => {
    if (!focar) return;
    document.getElementById(`topico-texto-${focar}`)?.focus();
    setFocar(null);
  }, [focar, estado]);

  // ── tópicos ──
  const adicionar = (depoisDe?: number) => {
    const pos = depoisDe === undefined ? topicos.length : depoisDe + 1;
    const t = novoTopico(pos);
    mudarAtual((a) => { const l = [...a.topicos]; l.splice(pos, 0, t); return { ...a, topicos: l }; });
    setSelId(t.id);
    setFocar(t.id);
  };

  const duplicar = (t: Topico) => {
    const c = duplicarTopico(t);
    mudarAtual((a) => { const l = [...a.topicos]; l.splice(a.topicos.findIndex((x) => x.id === t.id) + 1, 0, c); return { ...a, topicos: l }; });
    setSelId(c.id);
    toast.success('Tópico duplicado');
  };

  const apagar = (t: Topico) => {
    mudarAtual((a) => ({ ...a, topicos: a.topicos.filter((x) => x.id !== t.id) }));
    toast('Tópico apagado', { action: { label: 'Desfazer', onClick: desfazer } });
  };

  const moverPara = (de: number, para: number) => mudarAtual((a) => ({ ...a, topicos: mover(a.topicos, de, para) }));

  const coresAutomaticas = () => {
    mudarAtual((a) => ({ ...a, topicos: a.topicos.map((t, i) => { const p = PALETA[i % PALETA.length]; return { ...t, cor: p.cor, fundo: p.fundo }; }) }));
    toast.success('Cada tópico ganhou uma cor');
  };

  const estiloEmTodos = () => {
    if (!sel) return;
    mudarAtual((a) => ({ ...a, topicos: a.topicos.map((t) => ({ ...t, tamanho: sel.tamanho, alinhamento: sel.alinhamento, negrito: sel.negrito })) }));
    toast.success('Tamanho, alinhamento e negrito aplicados em todos');
  };

  const criarDaLista = () => {
    const novos = topicosDeTexto(colarTexto, topicos.length);
    if (!novos.length) { toast.error('Escreva pelo menos uma linha.'); return; }
    mudarAtual((a) => ({ ...a, topicos: [...a.topicos, ...novos] }));
    setSelId(novos[0].id);
    setColarTexto('');
    setColarAberto(false);
    toast.success(`${novos.length} ${novos.length === 1 ? 'tópico criado' : 'tópicos criados'}`);
  };

  // ── arrastar ──
  const soltar = (e: DragEvent, alvo: string) => {
    e.preventDefault();
    if (arrastando && arrastando !== alvo) moverPara(topicos.findIndex((t) => t.id === arrastando), topicos.findIndex((t) => t.id === alvo));
    setArrastando(null); setSobre(null); setArrastavel(null);
  };

  // ── apresentações ──
  const trocarDeck = (id: string) => { mudar((e) => ({ ...e, atualId: id })); setSelId(null); };
  const novoDeck = () => {
    const a = novaApresentacao(`Apresentação ${estado.apresentacoes.length + 1}`);
    mudar((e) => ({ apresentacoes: [...e.apresentacoes, a], atualId: a.id }));
    setSelId(a.topicos[0].id); setFocar(a.topicos[0].id);
  };
  const duplicarDeck = () => {
    const a = duplicarApresentacao(atual);
    mudar((e) => ({ apresentacoes: [...e.apresentacoes, a], atualId: a.id }));
    setSelId(null);
    toast.success('Apresentação duplicada');
  };
  const confirmarApagarDeck = () => {
    mudar((e) => {
      const resto = e.apresentacoes.filter((a) => a.id !== e.atualId);
      if (!resto.length) { const n = novaApresentacao(); return { apresentacoes: [n], atualId: n.id }; }
      return { apresentacoes: resto, atualId: resto[0].id };
    });
    setSelId(null);
    setApagarDeck(false);
    toast('Apresentação apagada', { action: { label: 'Desfazer', onClick: desfazer } });
  };

  const exportar = () => {
    const blob = new Blob([JSON.stringify({ app: 'sobremidia-topicos', versao: 1, apresentacoes: [atual] }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `topicos-${atual.nome.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'apresentacao'}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const bruto = JSON.parse(await f.text());
      const lista: unknown[] = Array.isArray(bruto?.apresentacoes) ? bruto.apresentacoes : [bruto];
      const novas = lista.map(limparApresentacao).filter((a): a is Apresentacao => !!a && a.topicos.length > 0)
        .map((a) => ({ ...a, id: novoId(), topicos: a.topicos.map(duplicarTopico) }));
      if (!novas.length) throw new Error('vazio');
      mudar((e) => ({ apresentacoes: [...e.apresentacoes, ...novas], atualId: novas[0].id }));
      setSelId(null);
      toast.success(novas.length === 1 ? `“${novas[0].nome}” importada` : `${novas.length} apresentações importadas`);
    } catch {
      toast.error('Arquivo inválido. Use um arquivo exportado por esta página.');
    } finally {
      if (arquivo.current) arquivo.current.value = '';
    }
  };

  // ── apresentar + TV ──
  const apresentar = (de = 0) => {
    if (!topicos.length) { toast.error('Crie pelo menos um tópico.'); return; }
    if (telaCheia && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => undefined);
    setInicio(Date.now());
    setAoVivo({ indice: Math.max(0, Math.min(de, topicos.length - 1)), preto: false });
  };
  const sair = useCallback(() => {
    setAoVivo(null);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
  }, []);
  const irPara = useCallback((i: number) => {
    setAoVivo((v) => (v ? { indice: Math.max(0, Math.min(i, estadoRef.current.apresentacoes.find((a) => a.id === estadoRef.current.atualId)!.topicos.length - 1)), preto: false } : v));
  }, []);
  const alternarPreto = useCallback(() => setAoVivo((v) => (v ? { ...v, preto: !v.preto } : v)), []);
  const abrirTv = () => {
    const w = window.open(`${window.location.pathname}?tela=tv`, 'sobremidia-topicos-tv', 'popup,width=1280,height=720');
    if (!w) toast.error('O navegador bloqueou a janela. Libere as janelas (pop-ups) deste site e tente de novo.');
    else toast.success('Janela da TV aberta: arraste para a TV e aperte F.');
  };

  // Canal com a janela da TV: manda o slide atual e recebe os comandos do passador de lá.
  const enviar = useRef<() => void>(() => undefined);
  const nav = useRef<(acao: string) => void>(() => undefined);
  enviar.current = () => canal.current?.postMessage(
    (aoVivo ? { tipo: 'estado', ativo: true, apresentacao: atual, indice: aoVivo.indice, preto: aoVivo.preto } : { tipo: 'estado', ativo: false }) satisfies MsgCanal,
  );
  nav.current = (acao) => {
    if (!aoVivo) return;
    if (acao === 'proximo') irPara(aoVivo.indice + 1);
    else if (acao === 'anterior') irPara(aoVivo.indice - 1);
    else if (acao === 'preto') alternarPreto();
  };
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const c = new BroadcastChannel(CANAL_TOPICOS);
    canal.current = c;
    c.onmessage = (ev: MessageEvent<MsgCanal>) => {
      if (ev.data?.tipo === 'pedir') enviar.current();
      else if (ev.data?.tipo === 'nav') nav.current(ev.data.acao);
    };
    return () => { c.postMessage({ tipo: 'estado', ativo: false } satisfies MsgCanal); c.close(); canal.current = null; };
  }, []);
  useEffect(() => { enviar.current(); }, [aoVivo, atual]);

  // ── teclado ──
  const digitos = useRef({ texto: '', t: 0 });
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (!aoVivo) {
        if (campoDeTexto(e.target)) return;
        if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); desfazer(); }
        else if (ctrl && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); refazer(); }
        return;
      }
      if (campoDeTexto(e.target) || ctrl || e.altKey) return;
      const k = e.key;
      const total = topicos.length;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) {
        if (digitos.current.texto) { irPara(Number(digitos.current.texto) - 1); digitos.current.texto = ''; } else irPara(aoVivo.indice + 1);
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) irPara(aoVivo.indice - 1);
      else if (k === 'Home') irPara(0);
      else if (k === 'End') irPara(total - 1);
      else if (k === 'b' || k === 'B' || k === '.') alternarPreto();
      else if (k === 'f' || k === 'F') alternarTelaCheia();
      else if (k === 'm' || k === 'M') mudarAtual((a) => ({ ...a, modo: a.modo === 'um' ? 'acumulado' : 'um' }));
      else if (k === 'Escape') sair();
      else if (/^[0-9]$/.test(k)) {
        const d = digitos.current;
        d.texto = (d.texto + k).slice(-3);
        window.clearTimeout(d.t);
        d.t = window.setTimeout(() => { if (d.texto) irPara(Number(d.texto) - 1); d.texto = ''; }, 700);
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aoVivo, topicos.length, desfazer, refazer, irPara, alternarPreto, mudarAtual, sair]);

  const podeDesfazer = passado.current.length > 0;
  const podeRefazer = futuro.current.length > 0;
  const nomesDecks = useMemo(() => estado.apresentacoes.map((a) => ({ id: a.id, nome: a.nome || 'Sem nome', n: a.topicos.length })), [estado.apresentacoes]);

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 p-4 md:p-6" data-testid="topicos-editor">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-black tracking-tight md:text-4xl">Tópicos para TV</h1>
          <p className="text-sm text-muted-foreground">Escreva os tópicos da palestra ou do vídeo, cada um com sua cor, e passe um por um na televisão.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" onClick={desfazer} disabled={!podeDesfazer} title="Desfazer (Ctrl+Z)"><Undo2 className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" onClick={refazer} disabled={!podeRefazer} title="Refazer (Ctrl+Y)"><Redo2 className="h-4 w-4" /></Button>
          <Button variant="outline" onClick={abrirTv}><Tv className="mr-2 h-4 w-4" />Abrir janela da TV</Button>
          <Button size="lg" onClick={() => apresentar(0)} className="font-bold"><Play className="mr-2 h-5 w-5" />Apresentar</Button>
        </div>
      </div>

      {/* Barra da apresentação */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
        <Select value={atual.id} onValueChange={trocarDeck}>
          <SelectTrigger className="w-[220px]" aria-label="Escolher apresentação"><SelectValue /></SelectTrigger>
          <SelectContent>
            {nomesDecks.map((d) => <SelectItem key={d.id} value={d.id}>{d.nome} · {d.n}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input
          id="topicos-nome"
          aria-label="Nome da apresentação"
          className="w-[220px]"
          value={atual.nome}
          onChange={(e) => mudarAtual((a) => ({ ...a, nome: e.target.value.slice(0, 120) }), `nome-${atual.id}`)}
        />
        <Button variant="outline" size="sm" onClick={novoDeck}><FilePlus2 className="mr-1 h-4 w-4" />Nova</Button>
        <Button variant="outline" size="sm" onClick={duplicarDeck}><CopyPlus className="mr-1 h-4 w-4" />Duplicar</Button>
        <Button variant="outline" size="sm" onClick={() => setApagarDeck(true)}><Trash2 className="mr-1 h-4 w-4" />Apagar</Button>
        <span className="mx-1 hidden h-6 w-px bg-border md:block" />
        <Button variant="outline" size="sm" onClick={() => copiar(textoDaSequencia(atual), 'Sequência copiada')}><ClipboardList className="mr-1 h-4 w-4" />Copiar tudo</Button>
        <Button variant="outline" size="sm" onClick={exportar}><Download className="mr-1 h-4 w-4" />Exportar</Button>
        <Button variant="outline" size="sm" onClick={() => arquivo.current?.click()}><Upload className="mr-1 h-4 w-4" />Importar</Button>
        <input ref={arquivo} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importar(e.target.files?.[0])} />
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border p-0.5" role="group" aria-label="Modo de exibição">
            {(['um', 'acumulado'] as ModoExibicao[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => mudarAtual((a) => ({ ...a, modo: m }))}
                className={cn('rounded-md px-3 py-1 text-sm font-medium', atual.modo === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}
              >
                {m === 'um' ? 'Um por vez' : 'Acumulado'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={atual.mostrarNumero} onCheckedChange={(v) => mudarAtual((a) => ({ ...a, mostrarNumero: v }))} />Número</label>
          <label className="flex items-center gap-2 text-sm"><Switch checked={telaCheia} onCheckedChange={setTelaCheia} />Tela cheia</label>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
        {/* Lista de tópicos */}
        <div className="min-w-0 space-y-3" data-testid="topicos-lista">
          {topicos.length === 0 && (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <p className="text-lg font-semibold">Nenhum tópico ainda</p>
              <p className="text-sm text-muted-foreground">Crie o primeiro ou cole uma lista pronta.</p>
            </div>
          )}
          {topicos.map((t, i) => {
            const selecionado = sel?.id === t.id;
            return (
              <div
                key={t.id}
                data-testid="topico-card"
                draggable={arrastavel === t.id}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.id); setArrastando(t.id); }}
                onDragOver={(e) => { if (arrastando) { e.preventDefault(); if (sobre !== t.id) setSobre(t.id); } }}
                onDrop={(e) => soltar(e, t.id)}
                onDragEnd={() => { setArrastando(null); setSobre(null); setArrastavel(null); }}
                onClick={() => setSelId(t.id)}
                className={cn(
                  'flex gap-3 rounded-xl border bg-card p-3 transition-shadow',
                  selecionado && 'ring-2 ring-primary',
                  arrastando === t.id && 'opacity-40',
                  sobre === t.id && arrastando !== t.id && 'border-2 border-dashed border-primary',
                )}
              >
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    className="cursor-grab rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
                    title="Arrastar para mudar a ordem"
                    aria-label={`Arrastar tópico ${i + 1}`}
                    onPointerDown={() => setArrastavel(t.id)}
                    onPointerUp={() => setArrastavel(null)}
                  >
                    <GripVertical className="h-5 w-5" />
                  </button>
                  <span className="grid h-10 w-10 place-items-center rounded-full text-lg font-black tabular-nums" style={{ background: t.fundo, color: t.cor, boxShadow: `inset 0 0 0 2px ${t.cor}` }}>
                    {i + 1}
                  </span>
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <Textarea
                    id={`topico-texto-${t.id}`}
                    aria-label={`Texto do tópico ${i + 1}`}
                    value={t.texto}
                    placeholder="Escreva o tópico… (Ctrl+Enter cria o próximo)"
                    rows={2}
                    className="min-h-[64px] resize-y text-lg font-bold leading-snug"
                    style={{ borderLeft: `6px solid ${t.cor}` }}
                    onFocus={() => setSelId(t.id)}
                    onChange={(e) => mudarTopico(t.id, { texto: e.target.value }, `texto-${t.id}`)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); adicionar(i); } }}
                  />
                  <Input
                    aria-label={`Frase de apoio do tópico ${i + 1}`}
                    value={t.subtitulo}
                    placeholder="Frase de apoio (opcional, aparece menor)"
                    onFocus={() => setSelId(t.id)}
                    onChange={(e) => mudarTopico(t.id, { subtitulo: e.target.value }, `sub-${t.id}`)}
                  />
                  {(selecionado || t.notas) && (
                    <Textarea
                      aria-label={`Anotações do tópico ${i + 1}`}
                      value={t.notas}
                      rows={2}
                      placeholder="Anotações só para você (não aparecem na TV; veja com N na apresentação)"
                      className="min-h-[48px] text-sm"
                      onFocus={() => setSelId(t.id)}
                      onChange={(e) => mudarTopico(t.id, { notas: e.target.value }, `notas-${t.id}`)}
                    />
                  )}
                </div>
                <div className="grid h-fit grid-cols-2 gap-1" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Subir" disabled={i === 0} onClick={() => moverPara(i, i - 1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Descer" disabled={i === topicos.length - 1} onClick={() => moverPara(i, i + 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Copiar texto" onClick={() => copiar(textoDoTopico(t, i + 1), `Tópico ${i + 1} copiado`)}><Copy className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Duplicar" onClick={() => duplicar(t)}><CopyPlus className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Apresentar a partir daqui" onClick={() => apresentar(i)}><Play className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" title="Apagar" onClick={() => apagar(t)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => adicionar()} className="flex-1 sm:flex-none"><Plus className="mr-2 h-4 w-4" />Adicionar tópico {topicos.length + 1}</Button>
            <Button variant="outline" onClick={() => setColarAberto(true)}><ListPlus className="mr-2 h-4 w-4" />Colar vários de uma vez</Button>
          </div>
        </div>

        {/* Prévia + estilo do tópico escolhido */}
        <div className="min-w-0 space-y-3 lg:sticky lg:top-4 lg:self-start">
          <div className="overflow-hidden rounded-xl border bg-black shadow-sm">
            <Slide className="aspect-video w-full" apresentacao={atual} indice={selIndice} />
          </div>
          <p className="text-xs text-muted-foreground">
            Prévia do tópico {topicos.length ? selIndice + 1 : 0} de {topicos.length}, do jeito que aparece na TV.
          </p>

          {sel && (
            <div className="space-y-4 rounded-xl border bg-card p-4" data-testid="topicos-estilo">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-semibold"><Palette className="h-4 w-4" />Cores do tópico {selIndice + 1}</p>
                <Button variant="ghost" size="sm" onClick={coresAutomaticas} title="Uma cor diferente para cada tópico"><Wand2 className="mr-1 h-4 w-4" />Uma cor por tópico</Button>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {PALETA.map((p) => (
                  <button
                    key={p.nome}
                    type="button"
                    title={p.nome}
                    aria-label={`Cor ${p.nome}`}
                    onClick={() => mudarTopico(sel.id, { cor: p.cor, fundo: p.fundo })}
                    className={cn('grid h-11 place-items-center rounded-lg text-base font-black ring-offset-2 ring-offset-background', sel.cor === p.cor && sel.fundo === p.fundo && 'ring-2 ring-primary')}
                    style={{ background: p.fundo, color: p.cor, boxShadow: `inset 0 0 0 1px ${p.cor}44` }}
                  >
                    Aa
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-sm">
                  <span className="text-muted-foreground">Cor do texto</span>
                  <span className="flex items-center gap-2 rounded-md border p-1">
                    <input id="topicos-cor-texto" type="color" value={sel.cor} onChange={(e) => mudarTopico(sel.id, { cor: e.target.value }, `cor-${sel.id}`)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" />
                    <span className="font-mono text-xs uppercase">{sel.cor}</span>
                  </span>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-muted-foreground">Cor do fundo</span>
                  <span className="flex items-center gap-2 rounded-md border p-1">
                    <input id="topicos-cor-fundo" type="color" value={sel.fundo} onChange={(e) => mudarTopico(sel.id, { fundo: e.target.value }, `fundo-${sel.id}`)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" />
                    <span className="font-mono text-xs uppercase">{sel.fundo}</span>
                  </span>
                </label>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Tamanho da letra</span><span className="font-semibold tabular-nums">{sel.tamanho}</span></div>
                <Slider min={TAMANHO_MIN} max={TAMANHO_MAX} step={0.5} value={[sel.tamanho]} onValueChange={([v]) => mudarTopico(sel.id, { tamanho: v }, `tam-${sel.id}`)} aria-label="Tamanho da letra" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {([['esquerda', AlignLeft], ['centro', AlignCenter], ['direita', AlignRight]] as const).map(([v, Icone]) => (
                  <Button key={v} variant={sel.alinhamento === v ? 'default' : 'outline'} size="icon" title={`Alinhar à ${v === 'centro' ? 'centro' : v}`} onClick={() => mudarTopico(sel.id, { alinhamento: v })}>
                    <Icone className="h-4 w-4" />
                  </Button>
                ))}
                <Button variant={sel.negrito ? 'default' : 'outline'} size="icon" title="Negrito" onClick={() => mudarTopico(sel.id, { negrito: !sel.negrito })}><Bold className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="ml-auto" onClick={estiloEmTodos}>Usar em todos</Button>
              </div>
            </div>
          )}

          <details className="rounded-xl border bg-card p-4 text-sm">
            <summary className="cursor-pointer font-semibold">Atalhos na apresentação (teclado e passador)</summary>
            <ul className="mt-2 space-y-1 text-muted-foreground">
              <li><b>→ / Espaço / PageDown</b>: próximo · <b>← / PageUp</b>: anterior</li>
              <li><b>Número + espera</b>: vai direto ao tópico (ex.: 1, 2 = tópico 12)</li>
              <li><b>B</b> ou <b>.</b>: tela preta · <b>F</b>: tela cheia · <b>M</b>: um por vez / acumulado</li>
              <li><b>N</b>: anotações (só no seu computador) · <b>Esc</b>: sair</li>
              <li>Clique na esquerda da tela volta, no resto avança.</li>
              <li>Com a janela da TV aberta, o passador funciona nas duas janelas.</li>
            </ul>
          </details>
        </div>
      </div>

      {/* Colar vários */}
      <Dialog open={colarAberto} onOpenChange={setColarAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Colar vários tópicos</DialogTitle>
            <DialogDescription>Uma linha vira um tópico, cada um com uma cor. Números e marcadores do começo da linha são tirados.</DialogDescription>
          </DialogHeader>
          <Textarea id="topicos-colar" rows={8} value={colarTexto} onChange={(e) => setColarTexto(e.target.value)} placeholder={'Quem somos\nComo funciona\nResultados\nPerguntas'} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setColarAberto(false)}>Cancelar</Button>
            <Button onClick={criarDaLista}>Criar {topicosDeTexto(colarTexto, 0).length || ''} tópicos</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={apagarDeck} onOpenChange={setApagarDeck}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar “{atual.nome}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Os {topicos.length} tópicos desta apresentação somem. Logo depois dá para desfazer (Ctrl+Z); se quiser guardar, exporte antes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarApagarDeck}>Apagar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {aoVivo && (
        <ModoApresentacao
          apresentacao={atual}
          aoVivo={aoVivo}
          inicio={inicio}
          onIr={irPara}
          onPreto={alternarPreto}
          onModo={(m) => mudarAtual((a) => ({ ...a, modo: m }))}
          onZerar={() => setInicio(Date.now())}
          onTv={abrirTv}
          onSair={sair}
        />
      )}
    </div>
  );
}

export default function TopicosTvPage() {
  const [params] = useSearchParams();
  return params.get('tela') === 'tv' ? <TelaTv /> : <EditorTopicos />;
}
