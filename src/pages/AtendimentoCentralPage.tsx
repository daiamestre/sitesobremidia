// F-413 — Central de Atendimento (WhatsApp, Messenger e Instagram).
// Quem usa: o dono e os atendentes cadastrados (wa_atendentes). Lê e grava pelas RPCs wa_central_*
// (migração 20261403_central_atendimento.sql); a resposta do atendente sai pela Edge Function
// whatsapp-central, que confere a janela de 24 h e envia pelo número oficial.
// O robô (whatsapp-webhook) explica o que sabe, pede detalhes e só põe na fila o que é importante.
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Headphones, Search, Bot, User, UserCheck, Undo2, CheckCircle2, Send, Clock, AlertTriangle,
  Flag, StickyNote, Users, ArrowLeft, RefreshCw, Inbox, MessageSquare, Save, Plus, Zap,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Filtro = 'fila' | 'meus' | 'atendimento' | 'robo' | 'encerrados' | 'todos';
type Eu = { atendente: boolean; dono: boolean; id: string; nome: string };
type Item = {
  id: string; nome: string | null; telefone: string | null; canal: string | null; etapa: string; interesse: string | null;
  prioridade: 'normal' | 'alta'; motivo_humano: string | null; nao_lidas: number; ultima_mensagem_em: string;
  ultima_entrada_em: string | null; pedido_humano_em: string | null; atendente_id: string | null;
  atendente_nome: string | null; ultimo_texto: string | null; ultima_origem: string | null;
};
type Lista = { contadores: Record<Filtro, number>; itens: Item[] };
type Mensagem = {
  id: string; direcao: 'entrada' | 'saida'; tipo: string; texto: string; origem: string;
  envio_ok: boolean | null; envio_erro: string | null; criado_em: string; atendente_nome: string | null;
};
type Evento = { id: string; tipo: string; texto: string | null; criado_em: string; atendente_nome: string | null };
type Contato = Item & {
  resumo_humano: string | null; nota: string | null; assumido_em: string | null;
  janela_aberta: boolean; janela_fecha_em: string | null; total_mensagens: number;
};
type Conversa = { contato: Contato; mensagens: Mensagem[]; eventos: Evento[] };
type Atendente = { usuario_id: string; nome: string; ativo: boolean; email: string; em_atendimento: number };

// O site usa tema escuro; a Central é clara. Redefine as cores dos componentes só aqui dentro,
// senão botões "outline", campos e caixas de texto ficam pretos e sem leitura.
const TEMA_CLARO = {
  '--background': '0 0% 100%', '--foreground': '222 47% 11%',
  '--card': '0 0% 100%', '--card-foreground': '222 47% 11%',
  '--popover': '0 0% 100%', '--popover-foreground': '222 47% 11%',
  '--secondary': '210 40% 96%', '--secondary-foreground': '222 47% 11%',
  '--muted': '210 40% 96%', '--muted-foreground': '215 16% 40%',
  '--accent': '210 40% 94%', '--accent-foreground': '222 47% 11%',
  '--border': '214 32% 88%', '--input': '214 32% 80%', '--ring': '160 84% 39%',
  colorScheme: 'light',
} as React.CSSProperties;

const FILTROS: { id: Filtro; rotulo: string }[] = [
  { id: 'fila', rotulo: 'Fila' }, { id: 'meus', rotulo: 'Meus' }, { id: 'atendimento', rotulo: 'Em atendimento' },
  { id: 'robo', rotulo: 'Com o robô' }, { id: 'encerrados', rotulo: 'Encerrados' }, { id: 'todos', rotulo: 'Todos' },
];
const ETAPAS: Record<string, { rotulo: string; cor: string }> = {
  novo: { rotulo: 'Novo', cor: 'bg-slate-100 text-slate-700' },
  conversando: { rotulo: 'Com o robô', cor: 'bg-sky-100 text-sky-800' },
  coletando: { rotulo: 'Robô colhendo detalhes', cor: 'bg-indigo-100 text-indigo-800' },
  quer_humano: { rotulo: 'Na fila', cor: 'bg-amber-100 text-amber-900' },
  humano: { rotulo: 'Em atendimento', cor: 'bg-emerald-100 text-emerald-800' },
  atendido: { rotulo: 'Encerrado', cor: 'bg-zinc-100 text-zinc-600' },
  parou: { rotulo: 'Parou', cor: 'bg-zinc-100 text-zinc-600' },
};
const EVENTOS: Record<string, string> = {
  pediu_humano: 'Robô encaminhou para a fila', assumiu: 'assumiu o atendimento', devolveu: 'devolveu ao robô',
  encerrou: 'encerrou o atendimento', nota: 'anotou',
};
const CANAIS: Record<string, string> = { whatsapp: 'WhatsApp', messenger: 'Messenger', instagram: 'Instagram' };
const RESPOSTAS_RAPIDAS = [
  'Olá! Aqui é da Sobre Mídia, já estou com o seu atendimento. Um instante, por favor.',
  'Entendi. Vou verificar isso agora e já te retorno.',
  'Pode me enviar o nome da empresa e o número do contrato, por favor?',
  'Prontinho! Ficou alguma dúvida? Se precisar, é só chamar por aqui.',
];

// RPCs novas ainda não estão nos tipos gerados do Supabase.
const rpc = (nome: string, args?: Record<string, unknown>) =>
  (supabase.rpc as unknown as (n: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>)(nome, args);

const nomeDe = (c: { nome: string | null; telefone: string | null; canal: string | null }) =>
  c.nome || (c.telefone ? `+${c.telefone}` : `Cliente do ${CANAIS[c.canal || 'whatsapp'] || 'WhatsApp'}`);
const iniciais = (s: string) => s.replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dia = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
function haQuanto(iso: string | null) {
  if (!iso) return '';
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'agora';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  return dia(iso);
}
function quemFalou(m: Mensagem) {
  if (m.direcao === 'entrada') return 'Cliente';
  if (m.origem === 'humano') return m.atendente_nome || 'Atendente';
  if (m.origem === 'ia') return 'Robô (IA)';
  if (m.origem === 'sistema') return 'Sistema';
  return 'Robô';
}

async function erroDaFuncao(error: unknown): Promise<string> {
  const ctx = (error as { context?: Response })?.context;
  if (ctx && typeof ctx.json === 'function') {
    try { const j = await ctx.json(); if (j?.erro) return String(j.erro); } catch { /* sem corpo */ }
  }
  return (error as Error)?.message || 'Não foi possível enviar.';
}

export default function AtendimentoCentralPage() {
  const [eu, setEu] = useState<Eu | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>('fila');
  const [busca, setBusca] = useState('');
  const [lista, setLista] = useState<Lista | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [conversa, setConversa] = useState<Conversa | null>(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; msg: string } | null>(null);
  const [nota, setNota] = useState('');
  const [notaMudou, setNotaMudou] = useState(false);
  const [verEquipe, setVerEquipe] = useState(false);
  const fimRef = useRef<HTMLDivElement>(null);
  const filaAnterior = useRef<number | null>(null);
  const ultimoAberto = useRef<string | null>(null);

  const avisar = (tipo: 'ok' | 'erro', msg: string) => { setAviso({ tipo, msg }); window.setTimeout(() => setAviso(null), 5000); };

  useEffect(() => {
    void (async () => {
      const { data } = await rpc('wa_central_sou_atendente');
      setEu((data as Eu) || null);
      setCarregando(false);
    })();
  }, []);

  const carregarLista = useCallback(async () => {
    const { data, error } = await rpc('wa_central_lista', { p_filtro: filtro, p_busca: busca || null });
    if (error) return;
    const l = data as Lista;
    setLista(l);
    const fila = l.contadores?.fila ?? 0;
    if (filaAnterior.current !== null && fila > filaAnterior.current) {
      try {
        const ac = new AudioContext(); const o = ac.createOscillator(); const g = ac.createGain();
        o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.25);
      } catch { /* navegador sem som */ }
      avisar('ok', 'Novo cliente na fila de atendimento.');
    }
    filaAnterior.current = fila;
    document.title = fila > 0 ? `(${fila}) Central de Atendimento` : 'Central de Atendimento';
  }, [filtro, busca]);

  const carregarConversa = useCallback(async (id: string) => {
    const { data, error } = await rpc('wa_central_conversa', { p_contato: id });
    if (error) { avisar('erro', error.message); return; }
    const c = data as Conversa;
    if (ultimoAberto.current !== c.contato.id) { ultimoAberto.current = c.contato.id; setNota(c.contato.nota || ''); setNotaMudou(false); }
    setConversa(c);
  }, []);

  // Lista e conversa abertas se atualizam sozinhas a cada 5 s.
  useEffect(() => {
    if (!eu?.atendente) return;
    void carregarLista();
    const t = window.setInterval(() => { void carregarLista(); }, 5000);
    return () => window.clearInterval(t);
  }, [eu, carregarLista]);
  useEffect(() => {
    if (!aberto) { setConversa(null); return; }
    void carregarConversa(aberto);
    const t = window.setInterval(() => { void carregarConversa(aberto); }, 5000);
    return () => window.clearInterval(t);
  }, [aberto, carregarConversa]);

  const totalMsgs = conversa?.mensagens.length ?? 0;
  useEffect(() => { fimRef.current?.scrollIntoView({ block: 'end' }); }, [totalMsgs, aberto]);
  useEffect(() => () => { document.title = 'Sobre Mídia'; }, []);

  const linhaDoTempo = useMemo(() => {
    if (!conversa) return [];
    const msgs = conversa.mensagens.map((m) => ({ tipo: 'msg' as const, quando: m.criado_em, m }));
    const evs = conversa.eventos.map((e) => ({ tipo: 'ev' as const, quando: e.criado_em, e }));
    return [...msgs, ...evs].sort((a, b) => a.quando.localeCompare(b.quando));
  }, [conversa]);

  const c = conversa?.contato;
  const meu = !!c && c.etapa === 'humano' && c.atendente_id === eu?.id;
  const deOutro = !!c && c.etapa === 'humano' && !!c.atendente_id && c.atendente_id !== eu?.id;
  const podeResponder = !!c && !deOutro && c.janela_aberta;

  async function acao(nome: 'wa_central_assumir' | 'wa_central_devolver' | 'wa_central_encerrar', ok: string) {
    if (!c) return;
    const { error } = await rpc(nome, { p_contato: c.id });
    if (error) { avisar('erro', error.message); return; }
    avisar('ok', ok);
    await Promise.all([carregarConversa(c.id), carregarLista()]);
  }

  async function enviar() {
    const t = texto.trim();
    if (!c || !t || enviando) return;
    setEnviando(true);
    const { error } = await supabase.functions.invoke('whatsapp-central', { body: { contato_id: c.id, texto: t } });
    setEnviando(false);
    if (error) { avisar('erro', await erroDaFuncao(error)); return; }
    setTexto('');
    await Promise.all([carregarConversa(c.id), carregarLista()]);
  }

  async function salvar(prioridade?: 'normal' | 'alta') {
    if (!c) return;
    const { error } = await rpc('wa_central_salvar', { p_contato: c.id, p_nota: notaMudou ? nota : null, p_prioridade: prioridade ?? null });
    if (error) { avisar('erro', error.message); return; }
    setNotaMudou(false);
    avisar('ok', prioridade ? `Prioridade: ${prioridade === 'alta' ? 'alta' : 'normal'}.` : 'Nota salva.');
    await Promise.all([carregarConversa(c.id), carregarLista()]);
  }

  if (carregando) return <div className="flex h-[60vh] items-center justify-center text-muted-foreground">Carregando a Central…</div>;
  if (!eu?.atendente) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <Headphones className="h-10 w-10 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Central de Atendimento</h1>
        <p className="max-w-md text-sm text-muted-foreground">Seu acesso ainda não está liberado. Peça ao responsável pela Sobre Mídia para cadastrar o seu e-mail como atendente.</p>
        <Button asChild variant="outline"><Link to="/">Voltar</Link></Button>
      </div>
    );
  }

  const cont = lista?.contadores;

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] min-h-[560px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-slate-900" style={TEMA_CLARO}>
      {/* Cabeçalho */}
      <header className="flex items-center gap-3 border-b bg-white px-4 py-2.5">
        {eu.dono && <Link to="/workspace" className="text-slate-500 hover:text-slate-900" title="Voltar ao painel"><ArrowLeft className="h-5 w-5" /></Link>}
        <Headphones className="h-5 w-5 text-emerald-600" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold leading-tight">Central de Atendimento</h1>
          <p className="truncate text-xs text-slate-500">Sobre Mídia · WhatsApp oficial</p>
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">{cont?.fila ?? 0} na fila</Badge>
          <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">{cont?.meus ?? 0} meus</Badge>
        </div>
        {eu.dono && <Button size="sm" variant="outline" title="Atendentes" onClick={() => setVerEquipe(true)}><Users className="h-4 w-4 sm:mr-1.5" /><span className="hidden sm:inline">Atendentes</span></Button>}
        <span className="hidden text-sm text-slate-600 md:inline">{eu.nome}</span>
      </header>

      {aviso && (
        <div className={`px-4 py-2 text-sm ${aviso.tipo === 'erro' ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{aviso.msg}</div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Lista */}
        <aside className={`${aberto ? 'hidden lg:flex' : 'flex'} w-full flex-col border-r bg-white lg:w-[340px] lg:shrink-0`}>
          <div className="space-y-2 border-b p-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou telefone" className="pl-8" />
            </div>
            <div className="flex flex-wrap gap-1">
              {FILTROS.map((f) => (
                <button key={f.id} onClick={() => setFiltro(f.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${filtro === f.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                  {f.rotulo}{cont ? ` ${cont[f.id] ?? 0}` : ''}
                </button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {!lista && <p className="p-4 text-sm text-slate-500">Carregando…</p>}
            {lista && lista.itens.length === 0 && (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-slate-500">
                <Inbox className="h-8 w-8" />
                {filtro === 'fila' ? 'Ninguém esperando. O robô está dando conta.' : 'Nenhuma conversa aqui.'}
              </div>
            )}
            {lista?.itens.map((i) => {
              const n = nomeDe(i);
              const et = ETAPAS[i.etapa] || ETAPAS.novo;
              return (
                <button key={i.id} onClick={() => setAberto(i.id)}
                  className={`flex w-full gap-3 border-b px-3 py-3 text-left transition hover:bg-slate-50 ${aberto === i.id ? 'bg-slate-100' : ''} ${i.etapa === 'quer_humano' && i.prioridade === 'alta' ? 'border-l-4 border-l-red-500' : i.etapa === 'quer_humano' ? 'border-l-4 border-l-amber-400' : ''}`}>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700">{iniciais(n)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{n}</span>
                      <span className="ml-auto shrink-0 text-xs text-slate-500">{haQuanto(i.etapa === 'quer_humano' ? i.pedido_humano_em : i.ultima_mensagem_em)}</span>
                    </div>
                    <p className="truncate text-xs text-slate-600">
                      {i.ultima_origem && i.ultima_origem !== 'cliente' ? (i.ultima_origem === 'humano' ? 'Atendente: ' : 'Robô: ') : ''}{i.ultimo_texto || '—'}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${et.cor}`}>{et.rotulo}</span>
                      {i.etapa === 'quer_humano' && i.prioridade === 'alta' && <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">Urgente</span>}
                      {i.motivo_humano && <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">{i.motivo_humano}</span>}
                      {i.atendente_nome && i.etapa === 'humano' && <span className="text-[11px] text-slate-500">com {i.atendente_nome}</span>}
                      {i.nao_lidas > 0 && <span className="ml-auto rounded-full bg-emerald-600 px-1.5 text-[11px] font-semibold text-white">{i.nao_lidas}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Conversa */}
        <main className={`${aberto ? 'flex' : 'hidden lg:flex'} min-w-0 flex-1 flex-col`}>
          {!c ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-slate-500">
              <MessageSquare className="h-10 w-10" />
              <p className="text-sm">Escolha uma conversa. A fila mostra quem o robô encaminhou, com o motivo e o resumo do pedido.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b bg-white px-4 py-2.5">
                <button className="lg:hidden" onClick={() => setAberto(null)} title="Voltar à lista"><ArrowLeft className="h-5 w-5" /></button>
                <div className="min-w-0 flex-1 basis-[60%]">
                  <p className="truncate font-semibold">{nomeDe(c)}</p>
                  <p className="truncate text-xs text-slate-500">
                    {CANAIS[c.canal || 'whatsapp']}{c.telefone ? ` · +${c.telefone}` : ''} · {(ETAPAS[c.etapa] || ETAPAS.novo).rotulo}
                    {c.atendente_nome && c.etapa === 'humano' ? ` com ${c.atendente_nome}` : ''}
                  </p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                {c.etapa !== 'humano' && <Button size="sm" onClick={() => acao('wa_central_assumir', 'Você assumiu. O robô ficou em silêncio para este cliente.')} className="bg-emerald-600 hover:bg-emerald-700"><UserCheck className="mr-1.5 h-4 w-4" />Assumir</Button>}
                {(meu || (eu.dono && c.etapa === 'humano')) && <Button size="sm" variant="outline" onClick={() => acao('wa_central_devolver', 'Devolvido ao robô.')}><Undo2 className="mr-1.5 h-4 w-4" />Devolver ao robô</Button>}
                {c.etapa !== 'atendido' && !deOutro && <Button size="sm" variant="outline" onClick={() => acao('wa_central_encerrar', 'Atendimento encerrado.')}><CheckCircle2 className="mr-1.5 h-4 w-4" />Encerrar</Button>}
                <Button size="icon" variant="ghost" onClick={() => carregarConversa(c.id)} title="Atualizar" className="ml-auto sm:ml-0"><RefreshCw className="h-4 w-4" /></Button>
                </div>
              </div>

              <div className="flex min-h-0 flex-1">
                <div className="flex min-w-0 flex-1 flex-col">
                  {/* Resumo do pedido feito pelo robô */}
                  {(c.etapa === 'quer_humano' || c.etapa === 'humano') && (c.motivo_humano || c.resumo_humano) && (
                    <div className={`mx-4 mt-3 rounded-lg border px-3 py-2 text-sm ${c.prioridade === 'alta' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
                      <p className="font-semibold">{c.prioridade === 'alta' && <AlertTriangle className="mr-1 inline h-4 w-4 text-red-600" />}{c.motivo_humano || 'Pedido de atendimento'}</p>
                      {c.resumo_humano && <p className="mt-0.5 text-slate-700">{c.resumo_humano}</p>}
                    </div>
                  )}

                  <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3">
                    {linhaDoTempo.length === 0 && <p className="text-center text-sm text-slate-500">Sem mensagens ainda.</p>}
                    {linhaDoTempo.map((x, idx) => {
                      const anterior = linhaDoTempo[idx - 1];
                      const novoDia = !anterior || dia(anterior.quando) !== dia(x.quando);
                      return (
                        <div key={x.tipo === 'msg' ? `m${x.m.id}` : `e${x.e.id}`}>
                          {novoDia && <p className="my-2 text-center text-[11px] font-medium text-slate-400">{dia(x.quando)}</p>}
                          {x.tipo === 'ev' ? (
                            <p className="my-1 text-center text-xs text-slate-500">
                              <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5">
                                {x.e.tipo === 'pediu_humano' ? EVENTOS.pediu_humano : `${x.e.atendente_nome || 'Atendente'} ${EVENTOS[x.e.tipo] || x.e.tipo}`}
                                {x.e.texto && x.e.tipo !== 'nota' && !(x.e.tipo === 'pediu_humano' && x.e.texto === c.motivo_humano) ? `: ${x.e.texto}` : ''} · {hora(x.quando)}
                              </span>
                            </p>
                          ) : (
                            <div className={`flex ${x.m.direcao === 'entrada' ? 'justify-start' : 'justify-end'}`}>
                              <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                                x.m.direcao === 'entrada' ? 'rounded-bl-sm bg-white'
                                  : x.m.origem === 'humano' ? 'rounded-br-sm bg-emerald-600 text-white'
                                    : 'rounded-br-sm bg-sky-100 text-slate-900'}`}>
                                <p className={`mb-0.5 flex items-center gap-1 text-[11px] font-semibold ${x.m.origem === 'humano' && x.m.direcao === 'saida' ? 'text-emerald-100' : 'text-slate-500'}`}>
                                  {x.m.direcao === 'entrada' ? <User className="h-3 w-3" /> : x.m.origem === 'humano' ? <Headphones className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                                  {quemFalou(x.m)}
                                </p>
                                <p className="whitespace-pre-wrap break-words">{x.m.texto}</p>
                                <p className={`mt-0.5 text-right text-[10px] ${x.m.origem === 'humano' && x.m.direcao === 'saida' ? 'text-emerald-100' : 'text-slate-400'}`}>
                                  {hora(x.m.criado_em)}{x.m.direcao === 'saida' && x.m.envio_ok === false ? ' · não entregue' : ''}
                                </p>
                                {x.m.envio_ok === false && x.m.envio_erro && <p className="text-[11px] text-red-200">{x.m.envio_erro}</p>}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div ref={fimRef} />
                  </div>

                  {/* Resposta */}
                  <div className="border-t bg-white p-3">
                    {deOutro ? (
                      <p className="text-sm text-slate-600">Este cliente está com {c.atendente_nome || 'outro atendente'}. Só ele responde.</p>
                    ) : !c.janela_aberta ? (
                      <p className="flex items-start gap-2 text-sm text-amber-800"><Clock className="mt-0.5 h-4 w-4 shrink-0" />A janela de 24 h fechou (última mensagem do cliente {c.ultima_entrada_em ? `em ${dia(c.ultima_entrada_em)} às ${hora(c.ultima_entrada_em)}` : 'não registrada'}). O WhatsApp só deixa responder quando o cliente voltar a escrever.</p>
                    ) : (
                      <>
                        <div className="mb-2 flex flex-wrap gap-1">
                          {RESPOSTAS_RAPIDAS.map((r) => (
                            <button key={r} onClick={() => setTexto(r)} className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-200" title={r}>
                              <Zap className="h-3 w-3" />{r.slice(0, 28)}…
                            </button>
                          ))}
                        </div>
                        <div className="flex items-end gap-2">
                          <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} maxLength={4000}
                            placeholder={meu ? 'Escreva a resposta (Enter envia, Shift+Enter quebra linha)' : 'Ao enviar, você assume a conversa e o robô se cala'}
                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void enviar(); } }}
                            className="min-h-[44px] flex-1 resize-none text-base sm:text-sm" />
                          <Button onClick={() => void enviar()} disabled={!podeResponder || !texto.trim() || enviando} className="h-11 shrink-0 bg-emerald-600 hover:bg-emerald-700" title="Enviar">
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                        {c.janela_fecha_em && <p className="mt-1 text-[11px] text-slate-500">Janela de 24 h aberta até {dia(c.janela_fecha_em)} às {hora(c.janela_fecha_em)}.</p>}
                      </>
                    )}
                  </div>
                </div>

                {/* Ficha do cliente */}
                <aside className="hidden w-[280px] shrink-0 space-y-4 overflow-y-auto border-l bg-white p-4 xl:block">
                  <div className="text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-200 text-lg font-semibold">{iniciais(nomeDe(c))}</div>
                    <p className="mt-2 font-semibold">{nomeDe(c)}</p>
                    {c.telefone && <p className="text-xs text-slate-500">+{c.telefone}</p>}
                  </div>
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2"><dt className="text-slate-500">Canal</dt><dd>{CANAIS[c.canal || 'whatsapp']}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-slate-500">Situação</dt><dd>{(ETAPAS[c.etapa] || ETAPAS.novo).rotulo}</dd></div>
                    {c.interesse && <div className="flex justify-between gap-2"><dt className="text-slate-500">Interesse</dt><dd className="text-right">{c.interesse}</dd></div>}
                    <div className="flex justify-between gap-2"><dt className="text-slate-500">Mensagens</dt><dd>{c.total_mensagens}</dd></div>
                    {c.pedido_humano_em && <div className="flex justify-between gap-2"><dt className="text-slate-500">Pediu atendente</dt><dd>{dia(c.pedido_humano_em)} {hora(c.pedido_humano_em)}</dd></div>}
                  </dl>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1 text-sm font-medium"><Flag className="h-4 w-4" />Prioridade</p>
                    <div className="flex gap-1">
                      {(['normal', 'alta'] as const).map((p) => (
                        <button key={p} onClick={() => void salvar(p)}
                          className={`flex-1 rounded-md border px-2 py-1 text-xs font-medium ${c.prioridade === p ? (p === 'alta' ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-300 bg-slate-100') : 'text-slate-600'}`}>
                          {p === 'alta' ? 'Urgente' : 'Normal'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1 text-sm font-medium"><StickyNote className="h-4 w-4" />Nota interna</p>
                    <Textarea value={nota} onChange={(e) => { setNota(e.target.value); setNotaMudou(true); }} rows={4} maxLength={2000} placeholder="Só a equipe vê. Ex.: cliente do ponto X, prefere ligação." />
                    <Button size="sm" variant="outline" className="mt-1.5 w-full" disabled={!notaMudou} onClick={() => void salvar()}><Save className="mr-1.5 h-4 w-4" />Salvar nota</Button>
                  </div>
                </aside>
              </div>
            </>
          )}
        </main>
      </div>

      {eu.dono && <EquipeDialog aberto={verEquipe} fechar={() => setVerEquipe(false)} />}
    </div>
  );
}

function EquipeDialog({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const [lista, setLista] = useState<Atendente[]>([]);
  const [email, setEmail] = useState('');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    const { data, error } = await rpc('wa_painel_atendentes');
    if (error) { setErro(error.message); return; }
    setLista((data as Atendente[]) || []);
  }, []);
  useEffect(() => { if (aberto) void carregar(); }, [aberto, carregar]);

  async function salvar(e: string, n: string, ativo: boolean) {
    setErro('');
    const { error } = await rpc('wa_painel_atendente_salvar', { p_email: e, p_nome: n, p_ativo: ativo });
    if (error) { setErro(error.message); return false; }
    await carregar();
    return true;
  }

  return (
    <Dialog open={aberto} onOpenChange={(o) => { if (!o) fechar(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Atendentes da Central</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Crie o login dele antes, na Central de Acessos (perfil Funcionário). Depois de cadastrado aqui, ele entra com o próprio login e <b>só enxerga esta Central</b>: o restante do sistema fica fechado para ele. Você (dono) continua com acesso completo.</p>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={async (ev) => {
          ev.preventDefault();
          if (!email.trim() || !nome.trim()) return;
          if (await salvar(email, nome, true)) { setEmail(''); setNome(''); }
        }}>
          <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome que o cliente verá" />
          <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail do login" type="email" />
          <Button type="submit"><Plus className="mr-1 h-4 w-4" />Adicionar</Button>
        </form>
        {erro && <p className="text-sm text-red-700">{erro}</p>}
        <div className="divide-y rounded-md border">
          {lista.length === 0 && <p className="p-3 text-sm text-muted-foreground">Nenhum atendente ainda. Você (dono) já tem acesso.</p>}
          {lista.map((a) => (
            <div key={a.usuario_id} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.nome}</p>
                <p className="truncate text-xs text-muted-foreground">{a.email} · {a.em_atendimento} em atendimento</p>
              </div>
              <Switch checked={a.ativo} onCheckedChange={(v) => void salvar(a.email, a.nome, v)} />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Desligar um atendente devolve as conversas dele para a fila.</p>
      </DialogContent>
    </Dialog>
  );
}
