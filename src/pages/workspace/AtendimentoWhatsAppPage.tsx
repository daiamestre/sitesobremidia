// F-403 — Painel do atendimento automático por WhatsApp (só o dono).
// Lê e grava pelas RPCs wa_painel_* (migração 20261399_atendimento_whatsapp.sql).
// O robô roda 24 h na Edge Function whatsapp-webhook; este painel é onde o dono acompanha,
// aprova o que a IA aprendeu, preenche preços ({{chave}}) e liga/desliga.
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { MessageCircle, RefreshCw, Check, X, Trash2, Plus, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Config = {
  ligado: boolean; numero_humano: string | null; nome_humano: string; boas_vindas: string;
  fora_do_menu: string; aprovacao_automatica: boolean; usar_ia: boolean; limiar: number;
};
type Canal = 'whatsapp' | 'messenger' | 'instagram';
const CANAIS: Record<Canal, string> = { whatsapp: 'WhatsApp', messenger: 'Messenger', instagram: 'Instagram' };
const canalDe = (c: { canal?: Canal }): Canal => c.canal || 'whatsapp';
const rotuloContato = (c: { nome: string | null; telefone: string | null; canal?: Canal }) =>
  c.nome || (c.telefone ? `+${c.telefone}` : `Cliente do ${CANAIS[canalDe(c)]}`);
type Variavel = { chave: string; valor: string; descricao: string };
type Contato = {
  id: string; telefone: string | null; canal?: Canal; externo_id?: string | null; nome: string | null; etapa: string; interesse: string | null;
  ultima_mensagem_em: string; ultima: string | null; total: number;
};
type Mensagem = { id: string; direcao: 'entrada' | 'saida'; tipo: string; texto: string; origem: string; envio_ok: boolean | null; envio_erro: string | null; criado_em: string };
type Memoria = { id: string; gatilho: string | null; pergunta: string; resposta: string; status: string; origem: string; usos: number; criado_em: string; indexada: boolean };
type Resumo = { config: Config; variaveis: Variavel[]; pendentes: number; contatos: Contato[] };

const ETAPAS: Record<string, string> = {
  novo: 'Novo', conversando: 'Conversando', quer_humano: 'Quer atendente', atendido: 'Atendido', parou: 'Parou',
};

// RPCs novas ainda não estão nos tipos gerados do Supabase.
const rpc = (nome: string, args?: Record<string, unknown>) =>
  (supabase.rpc as unknown as (n: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>)(nome, args);

const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function AtendimentoWhatsAppPage() {
  const { isOwner: dono, loading } = useAuth();
  const isOwner = !!dono;
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const carregar = useCallback(async () => {
    const { data, error } = await rpc('wa_painel_resumo');
    if (error) { setErro(error.message); return; }
    setErro(''); setResumo(data as Resumo);
  }, []);

  useEffect(() => { if (isOwner) void carregar(); }, [isOwner, carregar]);

  if (loading) return null;
  if (!isOwner) return <Navigate to="/workspace" replace />;

  const avisar = (t: string) => { setAviso(t); window.setTimeout(() => setAviso(''), 3000); };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <MessageCircle className="h-7 w-7 text-green-600" />
        <h1 className="text-2xl font-bold">Atendimento WhatsApp</h1>
        {resumo && (
          <Badge variant={resumo.config.ligado ? 'default' : 'secondary'}>{resumo.config.ligado ? 'Robô ligado' : 'Robô desligado'}</Badge>
        )}
        {!!resumo?.pendentes && <Badge variant="destructive">{resumo.pendentes} resposta(s) para aprovar</Badge>}
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => void carregar()}><RefreshCw className="h-4 w-4 mr-1" />Atualizar</Button>
      </div>
      <p className="text-sm text-muted-foreground">
        O robô responde sozinho 24 h pelo número oficial (API da Meta). Aqui você acompanha as conversas, aprova o que a IA aprendeu e preenche preços.
      </p>
      {erro && <p className="text-sm text-red-600">Erro: {erro}</p>}
      {aviso && <p className="text-sm text-green-700">{aviso}</p>}

      {resumo && (
        <Tabs defaultValue="conversas">
          <TabsList className="flex flex-wrap h-auto">
            <TabsTrigger value="conversas">Conversas ({resumo.contatos.length})</TabsTrigger>
            <TabsTrigger value="memoria">Memória{resumo.pendentes ? ` (${resumo.pendentes})` : ''}</TabsTrigger>
            <TabsTrigger value="variaveis">Preços e dados</TabsTrigger>
            <TabsTrigger value="config">Configuração</TabsTrigger>
          </TabsList>
          <TabsContent value="conversas"><Conversas contatos={resumo.contatos} onMudou={carregar} /></TabsContent>
          <TabsContent value="memoria"><MemoriaAba onMudou={carregar} avisar={avisar} /></TabsContent>
          <TabsContent value="variaveis"><Variaveis lista={resumo.variaveis} onMudou={carregar} avisar={avisar} /></TabsContent>
          <TabsContent value="config"><Configuracao cfg={resumo.config} onMudou={carregar} avisar={avisar} /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function Conversas({ contatos, onMudou }: { contatos: Contato[]; onMudou: () => Promise<void> }) {
  const [sel, setSel] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const atual = contatos.find((c) => c.id === sel) || null;

  useEffect(() => {
    if (!sel) return;
    void rpc('wa_painel_conversa', { p_contato: sel }).then(({ data }) => setMsgs((data as Mensagem[]) || []));
  }, [sel]);

  const mudarEtapa = async (etapa: string) => {
    if (!sel) return;
    await rpc('wa_painel_contato_etapa', { p_contato: sel, p_etapa: etapa });
    await onMudou();
  };

  if (!contatos.length) {
    return <p className="text-sm text-muted-foreground py-6">Nenhuma conversa ainda. Quando o número estiver ligado, cada cliente que escrever aparece aqui.</p>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <ul className="border rounded-md divide-y max-h-[70vh] overflow-auto">
        {contatos.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => setSel(c.id)} className={`w-full text-left p-3 hover:bg-muted ${sel === c.id ? 'bg-muted' : ''}`}>
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">{rotuloContato(c)}</span>
                {canalDe(c) !== 'whatsapp' && <Badge variant="secondary">{CANAIS[canalDe(c)]}</Badge>}
                {c.etapa === 'quer_humano' && <Badge variant="destructive">Quer atendente</Badge>}
                <span className="ml-auto text-xs text-muted-foreground whitespace-nowrap">{quando(c.ultima_mensagem_em)}</span>
              </div>
              <p className="text-xs text-muted-foreground truncate">{c.ultima || '—'}</p>
            </button>
          </li>
        ))}
      </ul>
      <div className="border rounded-md p-3 min-h-[300px]">
        {!atual ? <p className="text-sm text-muted-foreground">Escolha uma conversa.</p> : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{atual.nome || 'Sem nome'}</span>
              <span className="text-sm text-muted-foreground">{atual.telefone ? `+${atual.telefone}` : CANAIS[canalDe(atual)]}</span>
              {atual.interesse && <Badge variant="outline">{atual.interesse}</Badge>}
              <select aria-label="Etapa" className="ml-auto border rounded px-2 py-1 text-sm bg-background" value={atual.etapa}
                onChange={(e) => void mudarEtapa(e.target.value)}>
                {Object.entries(ETAPAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              {canalDe(atual) === 'whatsapp' && atual.telefone && (
                <a className="text-sm text-green-700 underline" href={`https://wa.me/${atual.telefone}`} target="_blank" rel="noreferrer">Abrir no WhatsApp</a>
              )}
            </div>
            <div className="space-y-2 max-h-[60vh] overflow-auto">
              {msgs.map((m) => (
                <div key={m.id} className={`flex ${m.direcao === 'saida' ? 'justify-end' : ''}`}>
                  <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${m.direcao === 'saida' ? 'bg-green-100 text-green-950' : 'bg-muted'}`}>
                    {m.texto}
                    <div className="text-[11px] opacity-70 mt-1">
                      {quando(m.criado_em)}{m.direcao === 'saida' ? ` · ${m.origem}` : ''}
                      {m.direcao === 'saida' && m.envio_ok === false ? ` · não enviada (${m.envio_erro})` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MemoriaAba({ onMudou, avisar }: { onMudou: () => Promise<void>; avisar: (t: string) => void }) {
  const [status, setStatus] = useState('pendente');
  const [lista, setLista] = useState<Memoria[]>([]);
  const [edit, setEdit] = useState<Record<string, { pergunta: string; resposta: string }>>({});
  const [nova, setNova] = useState({ pergunta: '', resposta: '' });

  const carregar = useCallback(async () => {
    const { data } = await rpc('wa_painel_memoria', { p_status: status === 'todas' ? null : status });
    setLista((data as Memoria[]) || []);
  }, [status]);
  useEffect(() => { void carregar(); }, [carregar]);

  const decidir = async (m: Memoria, novo: string) => {
    const e = edit[m.id];
    const { error } = await rpc('wa_painel_memoria_decidir', {
      p_id: m.id, p_status: novo, p_resposta: e?.resposta ?? null, p_pergunta: e?.pergunta ?? null,
    });
    if (error) { avisar(`Erro: ${error.message}`); return; }
    avisar(novo === 'aprovada' ? 'Resposta aprovada.' : novo === 'recusada' ? 'Resposta recusada.' : 'Salvo.');
    await carregar(); await onMudou();
  };

  const criar = async () => {
    if (!nova.pergunta.trim() || !nova.resposta.trim()) return;
    const { error } = await rpc('wa_painel_memoria_criar', { p_pergunta: nova.pergunta, p_resposta: nova.resposta });
    if (error) { avisar(`Erro: ${error.message}`); return; }
    setNova({ pergunta: '', resposta: '' }); avisar('Resposta criada e aprovada.');
    await carregar(); await onMudou();
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Pergunta nova que a IA respondeu fica aqui como pendente. Aprovada, o robô passa a responder igual sem usar a IA.
        Preço sempre como <code>{'{{chave}}'}</code> (ex.: <code>{'{{preco_anuncio_tela_mes}}'}</code>), preenchido em "Preços e dados".
      </p>
      <div className="flex flex-wrap gap-2">
        {['pendente', 'aprovada', 'recusada', 'todas'].map((s) => (
          <Button key={s} size="sm" variant={status === s ? 'default' : 'outline'} onClick={() => setStatus(s)}>{s[0].toUpperCase() + s.slice(1)}</Button>
        ))}
      </div>
      {!lista.length && <p className="text-sm text-muted-foreground">Nada aqui.</p>}
      {lista.map((m) => {
        const e = edit[m.id] ?? { pergunta: m.pergunta, resposta: m.resposta };
        const set = (k: 'pergunta' | 'resposta', v: string) => setEdit((x) => ({ ...x, [m.id]: { ...e, [k]: v } }));
        return (
          <div key={m.id} className="border rounded-md p-3 space-y-2">
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="outline">{m.origem}</Badge>
              <Badge variant={m.status === 'aprovada' ? 'default' : m.status === 'pendente' ? 'secondary' : 'destructive'}>{m.status}</Badge>
              {m.gatilho && <Badge variant="outline">botão: {m.gatilho}</Badge>}
              <span className="text-muted-foreground">usada {m.usos}x · {quando(m.criado_em)}{m.indexada ? '' : ' · aguardando índice'}</span>
            </div>
            <Label>Pergunta</Label>
            <Input value={e.pergunta} onChange={(ev) => set('pergunta', ev.target.value)} />
            <Label>Resposta</Label>
            <Textarea rows={3} value={e.resposta} onChange={(ev) => set('resposta', ev.target.value)} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void decidir(m, 'aprovada')}><Check className="h-4 w-4 mr-1" />{m.status === 'aprovada' ? 'Salvar' : 'Aprovar'}</Button>
              {m.status !== 'recusada' && <Button size="sm" variant="outline" onClick={() => void decidir(m, 'recusada')}><X className="h-4 w-4 mr-1" />Recusar</Button>}
            </div>
          </div>
        );
      })}
      <div className="border rounded-md p-3 space-y-2 bg-muted/40">
        <h3 className="font-semibold">Ensinar uma resposta nova</h3>
        <Label htmlFor="wa-nova-p">Pergunta do cliente</Label>
        <Input id="wa-nova-p" value={nova.pergunta} onChange={(e) => setNova({ ...nova, pergunta: e.target.value })} placeholder="Ex.: Vocês fazem o vídeo do anúncio?" />
        <Label htmlFor="wa-nova-r">Resposta</Label>
        <Textarea id="wa-nova-r" rows={3} value={nova.resposta} onChange={(e) => setNova({ ...nova, resposta: e.target.value })} />
        <Button size="sm" onClick={() => void criar()}><Plus className="h-4 w-4 mr-1" />Ensinar</Button>
      </div>
    </div>
  );
}

function Variaveis({ lista, onMudou, avisar }: { lista: Variavel[]; onMudou: () => Promise<void>; avisar: (t: string) => void }) {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [nova, setNova] = useState({ chave: '', valor: '', descricao: '' });

  const salvar = async (chave: string, valor: string, descricao: string | null) => {
    const { error } = await rpc('wa_painel_salvar_variavel', { p_chave: chave, p_valor: valor, p_descricao: descricao });
    if (error) { avisar(`Erro: ${error.message}`); return; }
    avisar('Salvo.'); await onMudou();
  };
  const apagar = async (chave: string) => {
    await rpc('wa_painel_apagar_variavel', { p_chave: chave });
    await onMudou();
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Vazio = o robô diz "o atendente confirma o valor". Ele nunca inventa preço.</p>
      {lista.map((v) => (
        <div key={v.chave} className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] items-end border rounded-md p-3">
          <div className="min-w-0">
            <code className="text-sm break-all">{`{{${v.chave}}}`}</code>
            <p className="text-xs text-muted-foreground">{v.descricao}</p>
          </div>
          <Input aria-label={v.chave} value={vals[v.chave] ?? v.valor} onChange={(e) => setVals({ ...vals, [v.chave]: e.target.value })} placeholder="(vazio)" />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void salvar(v.chave, vals[v.chave] ?? v.valor, null)}><Save className="h-4 w-4" /></Button>
            <Button size="sm" variant="outline" aria-label={`Apagar ${v.chave}`} onClick={() => void apagar(v.chave)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
      ))}
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-end border rounded-md p-3 bg-muted/40">
        <Input aria-label="Nova chave" placeholder="chave (ex.: preco_video)" value={nova.chave} onChange={(e) => setNova({ ...nova, chave: e.target.value.replace(/[^a-z0-9_]/gi, '_').toLowerCase() })} />
        <Input aria-label="Valor" placeholder="valor" value={nova.valor} onChange={(e) => setNova({ ...nova, valor: e.target.value })} />
        <Input aria-label="Descrição" placeholder="o que é" value={nova.descricao} onChange={(e) => setNova({ ...nova, descricao: e.target.value })} />
        <Button size="sm" onClick={() => { if (nova.chave) { void salvar(nova.chave, nova.valor, nova.descricao); setNova({ chave: '', valor: '', descricao: '' }); } }}><Plus className="h-4 w-4 mr-1" />Criar</Button>
      </div>
    </div>
  );
}

function Configuracao({ cfg, onMudou, avisar }: { cfg: Config; onMudou: () => Promise<void>; avisar: (t: string) => void }) {
  const [f, setF] = useState<Config>(cfg);
  useEffect(() => setF(cfg), [cfg]);

  const salvar = async () => {
    const { error } = await rpc('wa_painel_salvar_config', { p: { ...f, numero_humano: f.numero_humano || '' } });
    if (error) { avisar(`Erro: ${error.message}`); return; }
    avisar('Configuração salva.'); await onMudou();
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center gap-3">
        <Switch id="wa-ligado" checked={f.ligado} onCheckedChange={(v) => setF({ ...f, ligado: v })} />
        <Label htmlFor="wa-ligado">Robô ligado (responde os clientes)</Label>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <div>
          <Label htmlFor="wa-num">Número do atendente (outro número, com DDD)</Label>
          <Input id="wa-num" inputMode="tel" value={f.numero_humano || ''} onChange={(e) => setF({ ...f, numero_humano: e.target.value })} placeholder="DDD + número" />
        </div>
        <div>
          <Label htmlFor="wa-nome">Nome do atendente</Label>
          <Input id="wa-nome" value={f.nome_humano} onChange={(e) => setF({ ...f, nome_humano: e.target.value })} />
        </div>
      </div>
      <div>
        <Label htmlFor="wa-bv">Boas-vindas (vai com o menu)</Label>
        <Textarea id="wa-bv" rows={2} value={f.boas_vindas} onChange={(e) => setF({ ...f, boas_vindas: e.target.value })} />
      </div>
      <div>
        <Label htmlFor="wa-fora">Quando não sabe responder</Label>
        <Textarea id="wa-fora" rows={2} value={f.fora_do_menu} onChange={(e) => setF({ ...f, fora_do_menu: e.target.value })} />
      </div>
      <div className="flex items-center gap-3">
        <Switch id="wa-ia" checked={f.usar_ia} onCheckedChange={(v) => setF({ ...f, usar_ia: v })} />
        <Label htmlFor="wa-ia">Usar IA grátis em pergunta nova</Label>
      </div>
      <div className="flex items-center gap-3">
        <Switch id="wa-auto" checked={f.aprovacao_automatica} onCheckedChange={(v) => setF({ ...f, aprovacao_automatica: v })} />
        <Label htmlFor="wa-auto">Aprovar sozinho o que a IA aprende (sem passar por mim)</Label>
      </div>
      <div className="max-w-xs">
        <Label htmlFor="wa-lim">Rigor da memória (0,70 a 0,95)</Label>
        <Input id="wa-lim" type="number" step="0.01" min="0.7" max="0.95" value={f.limiar}
          onChange={(e) => setF({ ...f, limiar: Math.min(0.95, Math.max(0.7, Number(e.target.value) || 0.86)) })} />
        <p className="text-xs text-muted-foreground">Mais alto = só usa resposta guardada quando a pergunta é bem parecida.</p>
      </div>
      <Button onClick={() => void salvar()}><Save className="h-4 w-4 mr-1" />Salvar configuração</Button>
    </div>
  );
}
