// Bloco de notas salvo no SOBRE MÍDIA — pastas, notas (texto com cores, tamanhos e tópicos), busca e datas.
// Banco: migração 20261398_bloco_notas.sql (notas + pastas da empresa). Abre em qualquer conta de dono/ADM,
// aparelho ou navegador. Rota: /workspace/notas. Tela inicial com cards; o editor abre por cima ao clicar numa nota.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft, CalendarDays, ChevronDown, ChevronUp, Clock, Copy, ExternalLink, Folder, FolderInput, FolderOpen, FolderPlus, Inbox, Maximize, MoreVertical,
  Mic, MicOff, Pencil, Pin, PinOff, Plus, Save, Search, StickyNote, Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import {
  TAMANHO_MAX_NOTA, abertasRecentes, dentroDoSegmento, filtrarNotas, limparHtmlNota, melhorTrecho, nomeDaNota, normalizarFala, ordenarNotas,
  quandoCurto, sugerirNome, CHAVE_BLOCO_LOCAL, CHAVE_BLOCO_IMPORTADO, notaLocalPendente, type FiltroPasta, type NotaResumo, type OrdemNotas, type SegmentoData,
} from '@/lib/blocoNotas';

type Pasta = { id: string; nome: string; cor: string; criado_em: string; total: number };

const CORES = ['#111111', '#ffffff', '#dc2626', '#ea580c', '#facc15', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777'];
const TAMS = [24, 36, 48, 64, 88, 120, 160];
const CORES_PASTA = ['#2563eb', '#16a34a', '#dc2626', '#ea580c', '#ca8a04', '#7c3aed', '#db2777', '#0891b2', '#475569'];
const SEGMENTOS: { id: SegmentoData; rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas as datas' }, { id: 'hoje', rotulo: 'Hoje' }, { id: '7d', rotulo: 'Últimos 7 dias' },
  { id: '30d', rotulo: 'Últimos 30 dias' }, { id: 'antigas', rotulo: 'Mais antigas' },
];
const SEM = 'sem';

const msgErro = (e: unknown) => {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/bloco_notas_/i.test(m) && /(does not exist|could not find|schema cache)/i.test(m)) return 'O banco ainda não tem as notas (falta aplicar a migração).';
  return m;
};
const rpc = (fn: string, args?: Record<string, unknown>) => supabase.rpc(fn as never, args as never);

// Reconhecimento de voz do navegador (Chrome, Edge, Safari). O Firefox não tem: o botão do microfone fica apagado.
type Reconhecedor = {
  lang: string; continuous: boolean; interimResults: boolean; start(trilha?: MediaStreamTrack): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
const construtorVoz = () => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Reconhecedor; webkitSpeechRecognition?: new () => Reconhecedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
// Placa de áudio (Behringer UMC/U-Phoria e parecidas): escolhida sozinha como entrada do microfone.
const PLACA_AUDIO = /behringer|umc|u-phoria|uphoria|usb audio codec/i;
const CHAVE_ENTRADA = 'notas-microfone';
const lerEntrada = () => { try { return localStorage.getItem(CHAVE_ENTRADA) ?? ''; } catch { return ''; } };
const BLOCO_LINHA = /^(P|LI|H[1-6]|DIV|BLOCKQUOTE|PRE|TD|TH|TR|UL|OL|TABLE)$/;

export default function NotasPage() {
  const folha = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const rolagem = useRef<HTMLDivElement>(null);
  const destaque = useRef<HTMLDivElement>(null);
  const faixa = useRef<Range | null>(null);
  const tSalvar = useRef<number>();
  const campoBusca = useRef<HTMLInputElement>(null);

  // dados
  const [notas, setNotas] = useState<NotaResumo[]>([]);
  const [pastas, setPastas] = useState<Pasta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState('');
  // tela inicial
  const [busca, setBusca] = useState('');
  const [filtroPasta, setFiltroPasta] = useState<FiltroPasta>('todas');
  const [segmento, setSegmento] = useState<SegmentoData>('todas');
  const [ordem, setOrdem] = useState<OrdemNotas>('recentes');
  const [dlgPasta, setDlgPasta] = useState<{ id: string | null; nome: string; cor: string } | null>(null);
  // editor
  const [editando, setEditando] = useState(false);
  const [atualId, setAtualId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [pastaNota, setPastaNota] = useState<string | null>(null);
  const [fixada, setFixada] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [armadoApagar, setArmadoApagar] = useState(false);
  const [vazia, setVazia] = useState(true);
  const estado = useRef({ atualId, nome, sujo, salvando, pastaNota, editando });
  estado.current = { atualId, nome, sujo, salvando, pastaNota, editando };

  const listar = useCallback(async () => {
    const [n, p] = await Promise.all([rpc('bloco_notas_listar'), rpc('bloco_notas_pastas_listar')]);
    setCarregando(false);
    const erro = n.error || p.error;
    if (erro) { setErroLista(msgErro(erro)); return; }
    setErroLista('');
    setNotas((n.data as unknown as NotaResumo[]) ?? []);
    setPastas((p.data as unknown as Pasta[]) ?? []);
  }, []);
  useEffect(() => { void listar(); }, [listar]);

  // A nota do /bloco.html fica só neste navegador: na primeira abertura vai para o sistema e depois acompanha as mudanças.
  const importouLocal = useRef(false);
  useEffect(() => {
    if (carregando || erroLista || importouLocal.current) return;
    importouLocal.current = true;
    let local: string | null = null; let marca: string | null = null;
    try { local = localStorage.getItem(CHAVE_BLOCO_LOCAL); marca = localStorage.getItem(CHAVE_BLOCO_IMPORTADO); } catch { return; }
    const p = notaLocalPendente(local, marca);
    if (!p || p.conteudo.length > TAMANHO_MAX_NOTA) return;
    const ja = p.idAnterior ? notas.find((n) => n.id === p.idAnterior) : undefined;
    void (async () => {
      const { data, error } = await rpc('bloco_notas_salvar', {
        p_id: ja?.id ?? null, p_nome: ja?.nome ?? (sugerirNome(p.conteudo) || 'Nota do bloco da TV'), p_conteudo: p.conteudo, p_pasta_id: ja?.pasta_id ?? null,
      });
      if (error || !data) { toast.error('A nota do bloco da TV não foi para o sistema: ' + msgErro(error)); return; }
      try { localStorage.setItem(CHAVE_BLOCO_IMPORTADO, JSON.stringify({ id: String(data), hash: p.hash })); } catch { /* segue */ }
      toast.success(ja ? 'Nota do bloco da TV atualizada no Sobre Mídia.' : 'A nota que estava no bloco da TV agora está salva no Sobre Mídia.');
      void listar();
    })();
  }, [carregando, erroLista, notas, listar]);

  const pastaPorId = useMemo(() => new Map(pastas.map((p) => [p.id, p])), [pastas]);
  const visiveis = useMemo(
    () => ordenarNotas(filtrarNotas(notas, { pasta: filtroPasta, segmento, busca }), ordem),
    [notas, filtroPasta, segmento, busca, ordem],
  );
  const recentes = useMemo(() => abertasRecentes(notas, 5), [notas]);
  const conta = useMemo(() => ({
    hoje: notas.filter((n) => dentroDoSegmento(n.atualizado_em, 'hoje')).length,
    semana: notas.filter((n) => dentroDoSegmento(n.atualizado_em, '7d')).length,
    fixadas: notas.filter((n) => n.fixada).length,
    semPasta: notas.filter((n) => !n.pasta_id).length,
  }), [notas]);

  // ───────── editor ─────────
  const marcarVazia = () => setVazia(!(folha.current?.textContent ?? '').replace(/\u200b/g, '').trim() && !folha.current?.querySelector('li'));

  const salvar = useCallback(async (silencioso = false) => {
    const f = folha.current;
    if (!f || estado.current.salvando) return false;
    window.clearTimeout(tSalvar.current);
    const conteudo = limparHtmlNota(f.innerHTML);
    if (conteudo.length > TAMANHO_MAX_NOTA) { toast.error('A nota ficou grande demais para salvar.'); return false; }
    const nomeFinal = nomeDaNota(estado.current.nome || sugerirNome(conteudo));
    setSalvando(true); setAviso('Salvando…');
    const { data, error } = await rpc('bloco_notas_salvar', {
      p_id: estado.current.atualId, p_nome: nomeFinal, p_conteudo: conteudo, p_pasta_id: estado.current.pastaNota,
    });
    setSalvando(false);
    if (error) { setAviso('Não salvou'); toast.error('Não salvou: ' + msgErro(error)); return false; }
    setAtualId(data as unknown as string);
    estado.current.atualId = data as unknown as string;
    setNome(nomeFinal);
    setSujo(false); estado.current.sujo = false;
    const d = new Date();
    setAviso(`Salvo ✓ ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    if (!silencioso) toast.success(`Nota "${nomeFinal}" salva no Sobre Mídia.`);
    void listar();
    return true;
  }, [listar]);

  // depois da primeira gravação, salva sozinho 2 s depois de parar de digitar
  const mudou = useCallback(() => {
    setSujo(true); setAviso('Não salvo'); marcarVazia();
    window.clearTimeout(tSalvar.current);
    if (estado.current.atualId) tSalvar.current = window.setTimeout(() => void salvar(true), 2000);
  }, [salvar]);

  const prepararEditor = (html: string) => {
    window.clearTimeout(tSalvar.current);
    if (folha.current) folha.current.innerHTML = html;
    faixa.current = null;
    setSujo(false); setArmadoApagar(false); marcarVazia();
    setEditando(true);
    window.scrollTo({ top: 0 });
  };

  const abrir = async (id: string) => {
    const { data, error } = await rpc('bloco_notas_abrir', { p_id: id });
    const n = (data as unknown as { id: string; nome: string; conteudo: string; pasta_id: string | null; fixada: boolean; atualizado_em: string }[] | null)?.[0];
    if (error || !n) { toast.error('Não abriu: ' + (error ? msgErro(error) : 'a nota não existe mais.')); void listar(); return; }
    prepararEditor(limparHtmlNota(n.conteudo));
    setAtualId(n.id); setNome(n.nome); setPastaNota(n.pasta_id); setFixada(n.fixada);
    setAviso('Salvo ✓ ' + quandoCurto(n.atualizado_em));
    void listar();
    window.setTimeout(() => folha.current?.focus(), 50);
  };

  const nova = (pasta: string | null = null) => {
    prepararEditor('');
    setAtualId(null); setNome(''); setPastaNota(pasta); setFixada(false); setAviso(''); setVazia(true);
    window.setTimeout(() => folha.current?.focus(), 50);
  };
  // "Nova guia": abre a nota em outra guia do navegador (/workspace/notas?nota=<id>)
  const abrirEmNovaGuia = (id: string) => {
    window.open(`/workspace/notas?nota=${encodeURIComponent(id)}`, '_blank', 'noopener');
  };
  // a nota aberta: grava antes (se mudou ou ainda não existe) para a outra guia abrir igual
  const novaGuiaDaAtual = async () => {
    if (estado.current.sujo || !estado.current.atualId) { if (!(await salvar(true))) return; }
    if (estado.current.atualId) abrirEmNovaGuia(estado.current.atualId);
  };
  // chegou por ?nota=<id> (botão "Nova guia"): abre a nota direto
  const [params, setParams] = useSearchParams();
  const abriuDaUrl = useRef(false);
  useEffect(() => {
    const id = params.get('nota');
    if (!id || abriuDaUrl.current) return;
    abriuDaUrl.current = true;
    void abrir(id);
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  // "Nova nota" na tela inicial já entra na pasta que está aberta
  const novaAqui = () => nova(filtroPasta !== 'todas' && filtroPasta !== 'fixadas' && filtroPasta !== 'sem' ? filtroPasta : null);

  // Voltar salva sozinho o que foi escrito
  const voltarALista = async () => {
    const temTexto = !!(folha.current?.textContent ?? '').replace(/\u200b/g, '').trim() || !!folha.current?.querySelector('li');
    if (estado.current.sujo && (estado.current.atualId || temTexto)) {
      const ok = await salvar(true);
      if (!ok && !window.confirm('A nota não salvou. Sair mesmo assim e perder as mudanças?')) return;
    }
    window.clearTimeout(tSalvar.current);
    setSujo(false); setEditando(false); setArmadoApagar(false);
    void listar();
  };

  const apagarAtual = async () => {
    if (!atualId) { setSujo(false); estado.current.sujo = false; setEditando(false); return; }
    if (!armadoApagar) { setArmadoApagar(true); window.setTimeout(() => setArmadoApagar(false), 3000); return; }
    setArmadoApagar(false);
    const { error } = await rpc('bloco_notas_apagar', { p_id: atualId });
    if (error) { toast.error('Não apagou: ' + msgErro(error)); return; }
    toast.success(`Nota "${nome}" apagada.`);
    window.clearTimeout(tSalvar.current);
    setSujo(false); estado.current.sujo = false; setEditando(false); setAtualId(null);
    void listar();
  };

  const trocarPastaDaNota = async (v: string) => {
    const nova = v === SEM ? null : v;
    setPastaNota(nova); estado.current.pastaNota = nova;
    if (!atualId) { setSujo(true); setAviso('Não salvo'); return; }
    const { error } = await rpc('bloco_notas_mover', { p_id: atualId, p_pasta_id: nova });
    if (error) { toast.error('Não mudou de pasta: ' + msgErro(error)); return; }
    toast.success(nova ? `Nota na pasta "${pastaPorId.get(nova)?.nome ?? ''}".` : 'Nota sem pasta.');
    void listar();
  };

  // ───────── ações das notas (cards e editor) ─────────
  const fixarNota = async (id: string, valor: boolean) => {
    const { error } = await rpc('bloco_notas_fixar', { p_id: id, p_fixada: valor });
    if (error) { toast.error('Não fixou: ' + msgErro(error)); return; }
    if (id === atualId) setFixada(valor);
    toast.success(valor ? 'Nota fixada no topo.' : 'Nota solta do topo.');
    void listar();
  };
  const duplicarNota = async (id: string) => {
    if (id === atualId && sujo && !(await salvar(true))) return;
    const { error } = await rpc('bloco_notas_duplicar', { p_id: id });
    if (error) { toast.error('Não duplicou: ' + msgErro(error)); return; }
    toast.success('Cópia criada.');
    void listar();
  };
  const moverNota = async (id: string, pasta: string | null) => {
    const { error } = await rpc('bloco_notas_mover', { p_id: id, p_pasta_id: pasta });
    if (error) { toast.error('Não mudou de pasta: ' + msgErro(error)); return; }
    toast.success(pasta ? `Movida para "${pastaPorId.get(pasta)?.nome ?? ''}".` : 'Movida para Sem pasta.');
    void listar();
  };
  const apagarNota = async (n: NotaResumo) => {
    if (!window.confirm(`Apagar a nota "${n.nome}"? Não dá para desfazer.`)) return;
    const { error } = await rpc('bloco_notas_apagar', { p_id: n.id });
    if (error) { toast.error('Não apagou: ' + msgErro(error)); return; }
    toast.success(`Nota "${n.nome}" apagada.`);
    void listar();
  };

  // ───────── pastas ─────────
  const salvarPasta = async () => {
    if (!dlgPasta) return;
    const n = dlgPasta.nome.trim();
    if (!n) { toast.error('Dê um nome para a pasta.'); return; }
    const { data, error } = await rpc('bloco_notas_pasta_salvar', { p_id: dlgPasta.id, p_nome: n, p_cor: dlgPasta.cor });
    if (error) { toast.error('Não salvou a pasta: ' + msgErro(error)); return; }
    toast.success(dlgPasta.id ? 'Pasta atualizada.' : `Pasta "${n}" criada.`);
    if (!dlgPasta.id) setFiltroPasta(data as unknown as string);
    setDlgPasta(null);
    void listar();
  };
  const apagarPasta = async (p: Pasta) => {
    const msg = p.total
      ? `Apagar a pasta "${p.nome}"? As ${p.total} notas dela NÃO são apagadas: vão para "Sem pasta".`
      : `Apagar a pasta "${p.nome}"?`;
    if (!window.confirm(msg)) return;
    const { error } = await rpc('bloco_notas_pasta_apagar', { p_id: p.id });
    if (error) { toast.error('Não apagou a pasta: ' + msgErro(error)); return; }
    toast.success(`Pasta "${p.nome}" apagada.`);
    if (filtroPasta === p.id) setFiltroPasta('todas');
    setDlgPasta(null);
    void listar();
  };

  // seleção guardada, Ctrl+S, aviso ao fechar e "/" para procurar
  useEffect(() => {
    const aoMudar = () => {
      const s = getSelection();
      if (s?.rangeCount && folha.current?.contains(s.anchorNode)) faixa.current = s.getRangeAt(0).cloneRange();
    };
    const teclas = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && estado.current.editando) { e.preventDefault(); void salvar(); return; }
      const alvo = e.target as HTMLElement;
      if (e.key === '/' && !estado.current.editando && !alvo.closest('input,textarea,[contenteditable="true"]')) { e.preventDefault(); campoBusca.current?.focus(); }
    };
    const sair = (e: BeforeUnloadEvent) => { if (estado.current.sujo) { e.preventDefault(); e.returnValue = ''; } };
    document.addEventListener('selectionchange', aoMudar);
    document.addEventListener('keydown', teclas);
    window.addEventListener('beforeunload', sair);
    return () => {
      document.removeEventListener('selectionchange', aoMudar);
      document.removeEventListener('keydown', teclas);
      window.removeEventListener('beforeunload', sair);
      window.clearTimeout(tSalvar.current);
    };
  }, [salvar]);

  const voltarSelecao = () => {
    folha.current?.focus();
    if (faixa.current) { const s = getSelection(); s?.removeAllRanges(); s?.addRange(faixa.current); }
  };

  const envolver = (estilo: Partial<CSSStyleDeclaration>) => {
    voltarSelecao();
    const s = getSelection();
    if (!s?.rangeCount) return;
    const r = s.getRangeAt(0);
    const span = document.createElement('span');
    Object.assign(span.style, estilo);
    if (r.collapsed) {
      span.textContent = '\u200b';
      r.insertNode(span);
      const n = document.createRange(); n.setStart(span.firstChild!, 1); n.collapse(true);
      s.removeAllRanges(); s.addRange(n);
    } else {
      span.appendChild(r.extractContents());
      span.querySelectorAll('span').forEach((x) => Object.keys(estilo).forEach((k) => { (x.style as unknown as Record<string, string>)[k] = ''; }));
      r.insertNode(span);
      const n = document.createRange(); n.selectNodeContents(span);
      s.removeAllRanges(); s.addRange(n);
    }
    faixa.current = s.getRangeAt(0).cloneRange();
    mudou();
  };

  const tamAtual = () => {
    const f = folha.current!;
    const s = getSelection();
    let n: Node | null = f;
    if (s?.rangeCount) {
      const r = s.getRangeAt(0);
      n = r.startContainer;
      if (n.nodeType === 1) {
        const w = document.createTreeWalker(r.commonAncestorContainer, NodeFilter.SHOW_TEXT);
        let t: Node | null;
        while ((t = w.nextNode())) { if (t.textContent?.trim() && r.intersectsNode(t)) { n = t; break; } }
      }
    }
    if (n && n.nodeType === 3) n = n.parentNode;
    if (!n || !f.contains(n)) n = f;
    return parseFloat(getComputedStyle(n as Element).fontSize) || 48;
  };

  const comando = (cmd: string) => { voltarSelecao(); document.execCommand(cmd); mudou(); };
  // Tela cheia: usa a do navegador quando ele deixa; no iPhone (Safari não deixa) a caixa da nota ocupa a tela toda.
  const [cheia, setCheia] = useState(false);
  const telaCheia = async () => {
    const el = caixa.current as (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    if (!el) return;
    const pedir = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
    try {
      if (!pedir) throw new Error('sem tela cheia');
      await pedir();
    } catch {
      setCheia(true);
    }
  };
  useEffect(() => {
    if (!cheia) return;
    const sair = (e: KeyboardEvent) => { if (e.key === 'Escape') setCheia(false); };
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', sair);
    return () => { window.removeEventListener('keydown', sair); document.body.style.overflow = antes; };
  }, [cheia]);
  // Rolagem da área branca: botões ▲▼ (servem também no iPhone, que esconde a barra).
  const rolar = (dir: 1 | -1) => { const r = rolagem.current; if (r) r.scrollBy({ top: dir * r.clientHeight * 0.8, behavior: 'smooth' }); };

  // Voz: com o microfone ligado, cada tópico ou frase falada leva até o trecho da nota que tem essas palavras.
  const [ouvindo, setOuvindo] = useState(false);
  const [ouvido, setOuvido] = useState('');
  const reconhecedor = useRef<Reconhecedor | null>(null);
  const querOuvir = useRef(false);
  const ultimoPulo = useRef({ linha: -1, quando: 0 });
  const tDestaque = useRef<number>();
  const temVoz = !!construtorVoz();
  const linhasDaNota = () => {
    const f = folha.current;
    const saida: { texto: string; faixa: Range }[] = [];
    if (!f) return saida;
    let texto = ''; let ini: Text | null = null; let fim: Text | null = null;
    const fechar = () => {
      if (ini && fim && texto.trim()) { const r = document.createRange(); r.setStart(ini, 0); r.setEnd(fim, fim.length); saida.push({ texto, faixa: r }); }
      texto = ''; ini = null; fim = null;
    };
    const andar = (n: Node) => {
      for (const c of Array.from(n.childNodes)) {
        if (c.nodeType === Node.TEXT_NODE) { const t = c as Text; if (t.data.trim()) { if (!ini) ini = t; fim = t; } texto += t.data; }
        else if (c.nodeName === 'BR') fechar();
        else if (c.nodeType === Node.ELEMENT_NODE) { const bl = BLOCO_LINHA.test(c.nodeName); if (bl) fechar(); andar(c); if (bl) fechar(); }
      }
    };
    andar(f); fechar();
    return saida;
  };
  const irPara = (falado: string, final: boolean) => {
    const linhas = linhasDaNota();
    const { indice, nota } = melhorTrecho(linhas.map((l) => l.texto), falado);
    if (indice < 0) return false;
    if (!final && (nota < 2 || normalizarFala(falado).split(' ').length < 3)) return false;
    const agora = Date.now();
    if (indice === ultimoPulo.current.linha && agora - ultimoPulo.current.quando < 4000) return true;
    ultimoPulo.current = { linha: indice, quando: agora };
    const r = rolagem.current; const d = destaque.current;
    if (!r || !d) return true;
    const alvo = linhas[indice].faixa.getBoundingClientRect();
    const topo = alvo.top - r.getBoundingClientRect().top + r.scrollTop;
    r.scrollTo({ top: Math.max(0, topo - (r.clientHeight - alvo.height) / 2), behavior: 'smooth' });
    d.style.top = topo - 6 + 'px'; d.style.height = alvo.height + 12 + 'px'; d.style.opacity = '1';
    window.clearTimeout(tDestaque.current);
    tDestaque.current = window.setTimeout(() => { d.style.opacity = '0'; }, 2500);
    return true;
  };
  // Microfone: o primeiro M liga; depois o M só muta e desmuta (a escuta continua aberta, sem pedir permissão de novo).
  const [mudo, setMudo] = useState(false);
  const mudoRef = useRef(false);
  const fluxo = useRef<MediaStream | null>(null);
  const sessaoMic = useRef(0);
  const [entradas, setEntradas] = useState<{ id: string; nome: string }[]>([]);
  const [entradaId, setEntradaId] = useState(lerEntrada);
  const entradaRef = useRef(entradaId);
  entradaRef.current = entradaId;
  const pararFluxo = () => { fluxo.current?.getTracks().forEach((t) => t.stop()); fluxo.current = null; };
  const desligarMicrofone = () => {
    sessaoMic.current++;
    querOuvir.current = false; setOuvindo(false); mudoRef.current = false; setMudo(false);
    const rec = reconhecedor.current; reconhecedor.current = null;
    try { rec?.abort(); } catch { /* já parado */ }
    pararFluxo();
  };
  const definirMudo = (m: boolean) => {
    mudoRef.current = m; setMudo(m);
    fluxo.current?.getAudioTracks().forEach((t) => { t.enabled = !m; });
    if (m) setOuvido('');
  };
  // Abre a entrada escolhida; sem escolha, procura a placa Behringer; sem placa, usa o microfone padrão.
  const abrirEntrada = async () => {
    const md = navigator.mediaDevices;
    if (!md?.getUserMedia) return null;
    const pedir = (id: string) => md.getUserMedia({ audio: id ? { deviceId: { exact: id } } : true });
    let s: MediaStream;
    try { s = await pedir(entradaRef.current); } catch (e) {
      if (!entradaRef.current || (e as Error).name === 'NotAllowedError') throw e;
      s = await pedir('');
    }
    const lista = (await md.enumerateDevices().catch(() => [] as MediaDeviceInfo[]))
      .filter((d) => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications')
      .map((d, i) => ({ id: d.deviceId, nome: d.label || `Entrada ${i + 1}` }));
    setEntradas(lista);
    if (!entradaRef.current) {
      const placa = lista.find((d) => PLACA_AUDIO.test(d.nome));
      const atual = s.getAudioTracks()[0]?.getSettings().deviceId;
      if (placa && placa.id !== atual) {
        try { const s2 = await pedir(placa.id); s.getTracks().forEach((t) => t.stop()); s = s2; } catch { /* fica com a padrão */ }
      }
    }
    return s;
  };
  const ligarMicrofone = async () => {
    const C = construtorVoz();
    if (!C) { toast.error('Este navegador não entende voz. Use o Chrome, o Edge ou o Safari.'); return; }
    const sessao = ++sessaoMic.current;
    querOuvir.current = true; setOuvindo(true); setOuvido(''); mudoRef.current = false; setMudo(false);
    (document.activeElement as HTMLElement | null)?.blur?.();
    let s: MediaStream | null = null;
    try { s = await abrirEntrada(); } catch {
      if (sessao === sessaoMic.current) {
        desligarMicrofone();
        toast.error('O microfone não ligou. Confira se a placa está conectada e liberada no cadeado ao lado do endereço do site.');
      }
      return;
    }
    if (sessao !== sessaoMic.current) { s?.getTracks().forEach((t) => t.stop()); return; }
    fluxo.current = s;
    const trilha = s?.getAudioTracks()[0];
    const rec = new C();
    rec.lang = 'pt-BR'; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e) => {
      if (mudoRef.current) return;
      for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; setOuvido(r[0].transcript); irPara(r[0].transcript, r.isFinal); }
    };
    rec.onerror = (e) => {
      if (!['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) return;
      desligarMicrofone();
      toast.error('O microfone não ligou. Confira se a placa está conectada e liberada no cadeado ao lado do endereço do site.');
    };
    // Ouve pela placa escolhida quando o navegador aceita; se não aceitar, ouve pelo microfone padrão do Windows.
    const comecar = () => {
      try { if (trilha && trilha.readyState === 'live') rec.start(trilha); else rec.start(); }
      catch { try { rec.start(); } catch { /* já ouvindo */ } }
    };
    // O navegador para de ouvir sozinho depois de um tempo: liga de novo enquanto o microfone estiver ligado.
    rec.onend = () => { if (querOuvir.current && reconhecedor.current === rec) comecar(); };
    reconhecedor.current = rec;
    comecar();
  };
  const alternarMicrofone = () => {
    if (!querOuvir.current) { void ligarMicrofone(); return; }
    definirMudo(!mudoRef.current);
  };
  const trocarEntrada = (id: string) => {
    setEntradaId(id); entradaRef.current = id;
    try { if (id) localStorage.setItem(CHAVE_ENTRADA, id); else localStorage.removeItem(CHAVE_ENTRADA); } catch { /* sem armazenamento */ }
    if (querOuvir.current) { desligarMicrofone(); void ligarMicrofone(); }
  };
  const alternarRef = useRef(alternarMicrofone);
  alternarRef.current = alternarMicrofone;
  const desligarRef = useRef(desligarMicrofone);
  desligarRef.current = desligarMicrofone;
  // Tecla M: o primeiro aperto liga o microfone; depois muta e desmuta (fora do texto; com o microfone ligado a nota fica só para leitura).
  useEffect(() => {
    if (!editando) { if (querOuvir.current) desligarRef.current(); return; }
    const tecla = (e: KeyboardEvent) => {
      if ((e.key !== 'm' && e.key !== 'M') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName))) return;
      e.preventDefault(); alternarRef.current();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [editando]);
  useEffect(() => () => { querOuvir.current = false; try { reconhecedor.current?.abort(); } catch { /* já parado */ } fluxo.current?.getTracks().forEach((t) => t.stop()); }, []);

  const segurar = (e: React.MouseEvent) => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); };
  const b = 'h-9 min-w-[40px] rounded-lg border border-[#3a3a48] bg-[#23232e] px-2.5 text-[15px] font-bold text-white hover:bg-[#33333f]';

  const tituloLista = filtroPasta === 'todas' ? 'Todas as notas' : filtroPasta === 'fixadas' ? 'Fixadas'
    : filtroPasta === 'sem' ? 'Sem pasta' : (pastaPorId.get(filtroPasta)?.nome ?? 'Pasta');
  const pastaAberta = filtroPasta !== 'todas' && filtroPasta !== 'fixadas' && filtroPasta !== 'sem' ? pastaPorId.get(filtroPasta) : undefined;

  const chipPasta = (id: string | null) => {
    const p = id ? pastaPorId.get(id) : undefined;
    return (
      <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p?.cor ?? '#94a3b8' }} />
        <span className="truncate">{p?.nome ?? 'Sem pasta'}</span>
      </span>
    );
  };

  const menuNota = (n: NotaResumo) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Opções da nota ${n.nome}`} onClick={(e) => e.stopPropagation()}>
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => void abrir(n.id)}><Pencil className="mr-2 h-4 w-4" />Abrir e editar</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => abrirEmNovaGuia(n.id)}><ExternalLink className="mr-2 h-4 w-4" />Abrir em nova guia</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void fixarNota(n.id, !n.fixada)}>
          {n.fixada ? <PinOff className="mr-2 h-4 w-4" /> : <Pin className="mr-2 h-4 w-4" />}{n.fixada ? 'Soltar do topo' : 'Fixar no topo'}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void duplicarNota(n.id)}><Copy className="mr-2 h-4 w-4" />Duplicar</DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger><FolderInput className="mr-2 h-4 w-4" />Mover para pasta</DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
            <DropdownMenuItem disabled={!n.pasta_id} onSelect={() => void moverNota(n.id, null)}><Inbox className="mr-2 h-4 w-4" />Sem pasta</DropdownMenuItem>
            {pastas.map((p) => (
              <DropdownMenuItem key={p.id} disabled={n.pasta_id === p.id} onSelect={() => void moverNota(n.id, p.id)}>
                <span className="mr-2 h-3 w-3 rounded-full" style={{ background: p.cor }} />{p.nome}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => void apagarNota(n)}><Trash2 className="mr-2 h-4 w-4" />Apagar</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const itemPasta = (id: FiltroPasta, rotulo: string, total: number, cor?: string, icone?: React.ReactNode) => (
    <button
      key={id}
      onClick={() => setFiltroPasta(id)}
      className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted', filtroPasta === id && 'bg-primary/10 font-semibold text-primary')}
    >
      {icone ?? <Folder className="h-4 w-4 shrink-0" style={{ color: cor }} fill={cor} fillOpacity={0.2} />}
      <span className="min-w-0 flex-1 truncate">{rotulo}</span>
      <span className="text-xs tabular-nums text-muted-foreground">{total}</span>
    </button>
  );

  return (
    <>
      {/* ───────── TELA INICIAL ───────── */}
      <div className={cn('mx-auto max-w-7xl space-y-6 p-4 md:p-6', editando && 'hidden')} data-testid="notas-inicio">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold"><StickyNote className="h-6 w-6 text-primary" />Bloco de notas</h1>
            <p className="text-sm text-muted-foreground">Suas notas ficam salvas no Sobre Mídia e abrem em qualquer aparelho ou navegador.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDlgPasta({ id: null, nome: '', cor: CORES_PASTA[0] })}><FolderPlus className="mr-2 h-4 w-4" />Nova pasta</Button>
            <Button onClick={novaAqui}><Plus className="mr-2 h-4 w-4" />Nova nota</Button>
          </div>
        </header>

        {/* cards de resumo (clicáveis) */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { rotulo: 'Total de notas', valor: notas.length, icone: StickyNote, cor: 'text-blue-600 bg-blue-500/10', ativo: filtroPasta === 'todas' && segmento === 'todas', clique: () => { setFiltroPasta('todas'); setSegmento('todas'); } },
            { rotulo: 'Editadas hoje', valor: conta.hoje, icone: Clock, cor: 'text-green-600 bg-green-500/10', ativo: segmento === 'hoje', clique: () => { setFiltroPasta('todas'); setSegmento('hoje'); } },
            { rotulo: 'Últimos 7 dias', valor: conta.semana, icone: CalendarDays, cor: 'text-violet-600 bg-violet-500/10', ativo: segmento === '7d', clique: () => { setFiltroPasta('todas'); setSegmento('7d'); } },
            { rotulo: 'Fixadas', valor: conta.fixadas, icone: Pin, cor: 'text-amber-600 bg-amber-500/10', ativo: filtroPasta === 'fixadas', clique: () => { setFiltroPasta('fixadas'); setSegmento('todas'); } },
          ].map((c) => (
            <button key={c.rotulo} onClick={c.clique} className="text-left">
              <Card className={cn('transition hover:shadow-md', c.ativo && 'ring-2 ring-primary')}>
                <CardContent className="flex items-center gap-3 p-4">
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', c.cor)}><c.icone className="h-5 w-5" /></span>
                  <span className="min-w-0">
                    <span className="block text-2xl font-bold tabular-nums leading-tight">{c.valor}</span>
                    <span className="block truncate text-xs text-muted-foreground">{c.rotulo}</span>
                  </span>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          {/* pastas */}
          <Card className="h-fit">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
              <CardTitle className="text-base">Pastas</CardTitle>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Nova pasta" onClick={() => setDlgPasta({ id: null, nome: '', cor: CORES_PASTA[pastas.length % CORES_PASTA.length] })}>
                <FolderPlus className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-0.5 p-2 pt-0" data-testid="lista-pastas">
              {itemPasta("todas", "Todas as notas", notas.length, undefined, <StickyNote className="h-4 w-4 shrink-0" />)}
              {itemPasta("fixadas", "Fixadas", conta.fixadas, undefined, <Pin className="h-4 w-4 shrink-0" />)}
              {itemPasta("sem", "Sem pasta", conta.semPasta, undefined, <Inbox className="h-4 w-4 shrink-0" />)}
              {pastas.length > 0 && <div className="my-2 border-t" />}
              {pastas.map((p) => itemPasta(p.id, p.nome, p.total, p.cor))}
              {!carregando && !erroLista && pastas.length === 0 && (
                <button onClick={() => setDlgPasta({ id: null, nome: '', cor: CORES_PASTA[0] })} className="mt-2 w-full rounded-lg border border-dashed p-3 text-left text-xs text-muted-foreground hover:bg-muted">
                  Crie pastas para separar as notas (ex.: Clientes, Ideias, Ofertas da semana).
                </button>
              )}
            </CardContent>
          </Card>

          <div className="min-w-0 space-y-5">
            {/* busca, datas e ordem */}
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input ref={campoBusca} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar nas notas (nome ou texto) — atalho: /" className="pl-9" aria-label="Procurar notas" />
                </div>
                <Select value={ordem} onValueChange={(v) => setOrdem(v as OrdemNotas)}>
                  <SelectTrigger className="w-[200px]" aria-label="Ordenar"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recentes">Editadas por último</SelectItem>
                    <SelectItem value="nome">Nome (A–Z)</SelectItem>
                    <SelectItem value="criacao">Criadas por último</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por data">
                {SEGMENTOS.map((s) => (
                  <button key={s.id} onClick={() => setSegmento(s.id)}
                    className={cn('rounded-full border px-3 py-1 text-sm transition', segmento === s.id ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>
                    {s.rotulo}
                  </button>
                ))}
              </div>
            </div>

            {/* abertas recentemente */}
            {recentes.length > 0 && !busca && (
              <Card>
                <CardHeader className="p-4 pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-primary" />Abertas recentemente</CardTitle></CardHeader>
                <CardContent className="flex gap-3 overflow-x-auto p-4 pt-1" data-testid="abertas-recentes">
                  {recentes.map((n) => (
                    <button key={n.id} onClick={() => void abrir(n.id)} className="w-48 shrink-0 rounded-lg border bg-muted/30 p-3 text-left transition hover:border-primary hover:bg-muted">
                      <span className="block truncate text-sm font-semibold">{n.nome}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">Aberta {quandoCurto(n.aberto_em!)}</span>
                      <span className="mt-2 block">{chipPasta(n.pasta_id)}</span>
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* notas */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex min-w-0 items-center gap-2 text-lg font-semibold">
                  {pastaAberta ? <FolderOpen className="h-5 w-5 shrink-0" style={{ color: pastaAberta.cor }} /> : null}
                  <span className="truncate">{tituloLista}</span>
                  <span className="text-sm font-normal text-muted-foreground">· {visiveis.length} {visiveis.length === 1 ? 'nota' : 'notas'}</span>
                </h2>
                {pastaAberta && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setDlgPasta({ id: pastaAberta.id, nome: pastaAberta.nome, cor: pastaAberta.cor })}><Pencil className="mr-1 h-4 w-4" />Editar pasta</Button>
                    <Button variant="ghost" size="sm" onClick={novaAqui}><Plus className="mr-1 h-4 w-4" />Nota nesta pasta</Button>
                  </div>
                )}
              </div>

              {carregando && <p className="py-10 text-center text-sm text-muted-foreground">Carregando notas…</p>}
              {!carregando && erroLista && <Card><CardContent className="p-6 text-sm text-destructive" data-testid="erro-notas">{erroLista}</CardContent></Card>}
              {!carregando && !erroLista && visiveis.length === 0 && (
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
                    <StickyNote className="h-10 w-10 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      {notas.length === 0 ? 'Nenhuma nota ainda. Crie a primeira e ela fica salva no Sobre Mídia.'
                        : busca ? `Nenhuma nota com "${busca}".` : 'Nenhuma nota aqui com esse filtro.'}
                    </p>
                    <Button onClick={novaAqui}><Plus className="mr-2 h-4 w-4" />Nova nota{pastaAberta ? ` em ${pastaAberta.nome}` : ''}</Button>
                  </CardContent>
                </Card>
              )}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="lista-notas">
                {visiveis.map((n) => (
                  <Card key={n.id} role="button" tabIndex={0} onClick={() => void abrir(n.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter') void abrir(n.id); }}
                    className="group flex cursor-pointer flex-col transition hover:border-primary hover:shadow-md"
                    style={{ borderTop: `3px solid ${pastaPorId.get(n.pasta_id ?? '')?.cor ?? 'transparent'}` }}>
                    <CardContent className="flex flex-1 flex-col gap-2 p-4">
                      <div className="flex items-start gap-2">
                        <h3 className="min-w-0 flex-1 truncate font-semibold">{n.fixada && <Pin className="mr-1 inline h-3.5 w-3.5 -rotate-45 text-amber-500" />}{n.nome}</h3>
                        {menuNota(n)}
                      </div>
                      <p className="line-clamp-3 min-h-[3.75rem] text-sm text-muted-foreground">{n.resumo || <em>Nota vazia</em>}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                        {chipPasta(n.pasta_id)}
                        <span className="whitespace-nowrap text-xs text-muted-foreground" title={new Date(n.atualizado_em).toLocaleString('pt-BR')}>{quandoCurto(n.atualizado_em)}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ───────── EDITOR ───────── */}
      <div className={cn('flex h-[calc(100vh-4rem)] min-h-[560px] flex-col gap-3 p-3 md:p-4', !editando && 'hidden')} data-testid="notas-editor">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2">
          <Button variant="ghost" onClick={() => void voltarALista()}><ArrowLeft className="mr-1 h-4 w-4" />Notas</Button>
          <Input
            value={nome}
            onChange={(e) => { setNome(e.target.value); setSujo(true); setAviso('Não salvo'); }}
            placeholder="Nome da nota"
            className="h-9 min-w-[180px] flex-1 text-base font-semibold"
            maxLength={120}
            aria-label="Nome da nota"
          />
          <Select value={pastaNota ?? SEM} onValueChange={(v) => void trocarPastaDaNota(v)}>
            <SelectTrigger className="h-9 w-[170px]" aria-label="Pasta da nota"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={SEM}>Sem pasta</SelectItem>
              {pastas.map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={() => void salvar()} disabled={salvando} className="bg-green-600 text-white hover:bg-green-700"><Save className="mr-1 h-4 w-4" />Salvar</Button>
          <span className={cn('whitespace-nowrap text-[13px]', sujo ? 'text-amber-600' : 'text-green-600')} data-testid="aviso-nota">{aviso}</span>
          <div className="ml-auto flex gap-1">
            <Button variant="outline" size="icon" disabled={!atualId} title={fixada ? 'Soltar do topo' : 'Fixar no topo'} aria-label={fixada ? 'Soltar do topo' : 'Fixar no topo'}
              onClick={() => atualId && void fixarNota(atualId, !fixada)} className={cn(fixada && 'border-amber-500 text-amber-600')}>
              {fixada ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
            </Button>
            <Button variant="outline" disabled={!atualId && vazia} title="Abrir esta nota em outra guia do navegador" onClick={() => void novaGuiaDaAtual()}>
              <ExternalLink className="mr-1 h-4 w-4" />Nova guia
            </Button>
            <Button variant="outline" size="icon" disabled={!atualId} title="Duplicar" aria-label="Duplicar nota" onClick={() => atualId && void duplicarNota(atualId)}><Copy className="h-4 w-4" /></Button>
            <Button variant="outline" onClick={() => void apagarAtual()} className={cn(armadoApagar && 'border-red-600 bg-red-600 text-white hover:bg-red-700 hover:text-white')}>
              <Trash2 className="mr-1 h-4 w-4" />{armadoApagar ? 'Clique de novo para apagar' : atualId ? 'Apagar' : 'Descartar'}
            </Button>
          </div>
        </div>

        <div ref={caixa} data-testid="caixa-nota" className={cn('flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-white', cheia && 'fixed inset-0 z-[9999] h-[100dvh] rounded-none border-0 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]')}>
          <div className="flex flex-wrap items-center gap-2 bg-[#16161f] px-3 py-2 text-white" onMouseDown={segurar}>
            <div className="flex flex-wrap items-center gap-1.5 border-r border-[#33333f] pr-2.5">
              <span className="mr-0.5 text-[13px] text-[#aaa]">Cor</span>
              {CORES.map((c) => (
                <button key={c} title="Cor" aria-label={`Cor ${c}`} onClick={() => envolver({ color: c })}
                  className="h-8 w-8 rounded-full border-2 border-[#555] hover:outline hover:outline-2 hover:outline-[#facc15]" style={{ background: c }} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-r border-[#33333f] pr-2.5">
              <span className="mr-0.5 text-[13px] text-[#aaa]">Tamanho</span>
              <button className={b} title="Diminuir" onClick={() => { voltarSelecao(); envolver({ fontSize: Math.max(12, Math.round(tamAtual() / 1.2)) + 'px' }); }}>A−</button>
              {TAMS.map((t) => <button key={t} className={b} title={`Tamanho ${t}`} onClick={() => envolver({ fontSize: t + 'px' })}>{t}</button>)}
              <button className={b} title="Aumentar" onClick={() => { voltarSelecao(); envolver({ fontSize: Math.round(tamAtual() * 1.2) + 'px' }); }}>A+</button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-r border-[#33333f] pr-2.5">
              <button className={b} title="Negrito" onClick={() => comando('bold')}><b>N</b></button>
              <button className={b} title="Tópicos numerados" onClick={() => comando('insertOrderedList')}>1. 2. 3.</button>
              <button className={b} title="Tópicos com bolinha" onClick={() => comando('insertUnorderedList')}>• Tópicos</button>
              <button className={b} title="Desfazer" onClick={() => comando('undo')}>↶</button>
            </div>
            <button className={cn(b, 'border-0 bg-[#facc15] text-[#111] hover:bg-[#fde047]')} onClick={() => (cheia ? setCheia(false) : void telaCheia())}>
              <Maximize className="mr-1 inline h-4 w-4" />{cheia ? 'Sair da tela cheia' : 'Tela cheia'}
            </button>
            <button className={cn(b, ouvindo && !mudo && 'border-0 bg-[#dc2626] hover:bg-[#ef4444]', ouvindo && mudo && 'border-[#facc15] text-[#facc15]', !temVoz && 'cursor-not-allowed opacity-50')} disabled={!temVoz}
              aria-pressed={ouvindo && !mudo} data-testid="botao-microfone" onClick={alternarMicrofone}
              title={temVoz ? 'Tecla M: liga o microfone e depois muta e desmuta. Fale um tópico ou uma frase e a nota vai até ela.' : 'Este navegador não entende voz. Use o Chrome, o Edge ou o Safari.'}>
              {ouvindo && !mudo ? <Mic className="mr-1 inline h-4 w-4" /> : <MicOff className="mr-1 inline h-4 w-4" />}{!ouvindo ? 'Microfone (M)' : mudo ? 'Microfone mudo (M)' : 'Microfone ligado (M)'}
            </button>
            {ouvindo && (
              <button className={b} onClick={desligarMicrofone} title="Desligar o microfone" data-testid="desligar-microfone">Desligar</button>
            )}
            {entradas.length > 0 && (
              <select className="h-9 max-w-[22ch] rounded-lg border border-[#3a3a48] bg-[#23232e] px-2 text-[13px] text-white" data-testid="entrada-microfone"
                aria-label="Entrada do microfone" title="Entrada do microfone (placa de áudio)" value={entradaId} onChange={(e) => trocarEntrada(e.target.value)}>
                <option value="">Automática (placa Behringer)</option>
                {entradas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
              </select>
            )}
            {ouvindo && (
              <span className="min-w-0 max-w-[48ch] truncate text-[13px] text-[#ccc]" data-testid="ouvido">
                {mudo ? 'Mudo: aperte M para voltar a ouvir' : ouvido ? `Ouvi: “${ouvido}”` : 'Fale um tópico ou uma frase da nota…'}
              </span>
            )}
          </div>
          <div className="relative min-h-0 flex-1">
          <div ref={rolagem} className="rolagem-nota absolute inset-0 overflow-y-auto" data-testid="rolagem-nota">
            <div ref={destaque} aria-hidden className="pointer-events-none absolute left-0 right-0 rounded-md bg-[#facc15]/50 opacity-0 mix-blend-multiply transition-opacity duration-700" />
            {vazia && (
              <p className="pointer-events-none absolute left-0 top-0 px-[max(5vw,16px)] py-7 text-[28px] font-medium text-[#bbb]">
                Clique aqui e escreva o que quiser. Selecione um trecho para mudar a cor e o tamanho.
              </p>
            )}
            <div
              ref={folha}
              contentEditable={!ouvindo}
              suppressContentEditableWarning
              spellCheck={false}
              onInput={mudou}
              data-testid="folha-nota"
              className="folha-nota min-h-full px-[max(5vw,16px)] py-7 text-[48px] font-bold leading-[1.2] text-[#111] outline-none [overflow-wrap:anywhere]"
            />
          </div>
          <div className="absolute bottom-4 right-8 flex flex-col gap-2">
            <button type="button" aria-label="Subir" title="Subir" onMouseDown={(e) => e.preventDefault()} onClick={() => rolar(-1)}
              className="grid h-12 w-12 place-items-center rounded-full bg-[#111]/80 text-white shadow-lg hover:bg-[#111]"><ChevronUp className="h-7 w-7" /></button>
            <button type="button" aria-label="Descer" title="Descer" onMouseDown={(e) => e.preventDefault()} onClick={() => rolar(1)}
              className="grid h-12 w-12 place-items-center rounded-full bg-[#111]/80 text-white shadow-lg hover:bg-[#111]"><ChevronDown className="h-7 w-7" /></button>
          </div>
          </div>
        </div>
      </div>

      {/* ───────── PASTA (criar / editar) ───────── */}
      <Dialog open={!!dlgPasta} onOpenChange={(o) => { if (!o) setDlgPasta(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dlgPasta?.id ? 'Editar pasta' : 'Nova pasta'}</DialogTitle>
            <DialogDescription>Separe as notas por assunto. Apagar a pasta não apaga as notas.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void salvarPasta(); }}>
            <Input autoFocus value={dlgPasta?.nome ?? ''} maxLength={60} placeholder="Nome da pasta (ex.: Clientes)" aria-label="Nome da pasta"
              onChange={(e) => setDlgPasta((d) => d && { ...d, nome: e.target.value })} />
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cor da pasta">
              {CORES_PASTA.map((c) => (
                <button type="button" key={c} role="radio" aria-checked={dlgPasta?.cor === c} aria-label={`Cor ${c}`}
                  onClick={() => setDlgPasta((d) => d && { ...d, cor: c })}
                  className={cn('h-8 w-8 rounded-full ring-offset-2 ring-offset-background', dlgPasta?.cor === c && 'ring-2 ring-foreground')} style={{ background: c }} />
              ))}
            </div>
            <DialogFooter className="gap-2 sm:justify-between">
              {dlgPasta?.id ? (
                <Button type="button" variant="ghost" className="text-destructive hover:text-destructive"
                  onClick={() => { const p = pastaPorId.get(dlgPasta.id!); if (p) void apagarPasta(p); }}>
                  <Trash2 className="mr-1 h-4 w-4" />Apagar pasta
                </Button>
              ) : <span />}
              <Button type="submit"><Save className="mr-1 h-4 w-4" />{dlgPasta?.id ? 'Salvar' : 'Criar pasta'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
