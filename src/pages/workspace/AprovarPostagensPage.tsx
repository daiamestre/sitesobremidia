import { ImagemPrivada, VideoPrivado } from '@/components/ui/ImagemPrivada';
// F-408 — Aprovar postagens (só o dono): o Claude cria a postagem (scripts/ops/criar-postagem.mjs), o dono confere,
// ajusta a legenda e aprova; a Edge Function publicar-redes-sociais publica no Facebook e no Instagram.
// Lê e grava pelas RPCs redes_postagem_* (migração 20261401_postagens_redes_sociais.sql).
// F-410: vídeo (Reels) e Stories da fábrica diária; abas de Referências (texto/imagem do dono) e Concorrentes.
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Megaphone, RefreshCw, Send, X, Save, Loader2, Facebook, Instagram, Trash2, Plus, ImagePlus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Plataforma = 'facebook' | 'instagram';
type Status = 'aguardando' | 'publicando' | 'publicado' | 'erro' | 'recusado';
export type Postagem = {
  id: string; plataformas: Plataforma[]; legenda: string; imagem_url: string | null; status: Status;
  video_url?: string | null; formato?: 'feed' | 'story'; origem?: string | null;
  fb_post_id: string | null; ig_media_id: string | null; erro: string | null; motivo_recusa: string | null;
  criado_em: string; publicado_em: string | null;
};

const STATUS: Record<Status, { rotulo: string; variante: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  aguardando: { rotulo: 'Aguardando você', variante: 'default' },
  publicando: { rotulo: 'Publicando…', variante: 'secondary' },
  publicado: { rotulo: 'Publicado', variante: 'outline' },
  erro: { rotulo: 'Deu erro', variante: 'destructive' },
  recusado: { rotulo: 'Recusado', variante: 'secondary' },
};
const FILTROS = { pendentes: ['aguardando', 'erro', 'publicando'], publicadas: ['publicado'], recusadas: ['recusado'] } as const;
type Filtro = keyof typeof FILTROS;
type Aba = Filtro | 'referencias' | 'concorrentes';

const rpc = (nome: string, args?: Record<string, unknown>) =>
  (supabase.rpc as unknown as (n: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>)(nome, args);
const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function AprovarPostagensPage() {
  const { isOwner: dono, loading } = useAuth();
  const isOwner = !!dono;
  const [lista, setLista] = useState<Postagem[] | null>(null);
  const [filtro, setFiltro] = useState<Aba>('pendentes');
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    const { data, error } = await rpc('redes_postagens_listar');
    if (error) { setErro(error.message); return; }
    setErro(''); setLista((data as Postagem[]) || []);
  }, []);

  useEffect(() => { if (isOwner) void carregar(); }, [isOwner, carregar]);

  if (loading) return null;
  if (!isOwner) return <Navigate to="/workspace" replace />;

  const conta = (f: Filtro) => (lista ?? []).filter((p) => (FILTROS[f] as readonly string[]).includes(p.status)).length;
  const ehLista = filtro in FILTROS;
  const visiveis = ehLista ? (lista ?? []).filter((p) => (FILTROS[filtro as Filtro] as readonly string[]).includes(p.status)) : [];

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Megaphone className="h-7 w-7 text-pink-600" />
        <h1 className="text-2xl font-bold">Aprovar postagens</h1>
        {conta('pendentes') > 0 && <Badge>{conta('pendentes')} para aprovar</Badge>}
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => void carregar()}><RefreshCw className="h-4 w-4 mr-1" />Atualizar</Button>
      </div>
      <p className="text-sm text-muted-foreground">
        O Claude prepara as postagens. Nada vai para o Facebook ou o Instagram sem você clicar em <b>Aprovar e publicar</b>.
      </p>
      {erro && <p className="text-sm text-red-600">Erro: {erro}</p>}

      <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Aba)}>
        <TabsList>
          <TabsTrigger value="pendentes">Para aprovar ({conta('pendentes')})</TabsTrigger>
          <TabsTrigger value="publicadas">Publicadas ({conta('publicadas')})</TabsTrigger>
          <TabsTrigger value="recusadas">Recusadas ({conta('recusadas')})</TabsTrigger>
          <TabsTrigger value="referencias">Referências</TabsTrigger>
          <TabsTrigger value="concorrentes">Concorrentes</TabsTrigger>
        </TabsList>
      </Tabs>

      {!lista && !erro && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
      {filtro === 'referencias' && <Referencias />}
      {filtro === 'concorrentes' && <Concorrentes />}
      {ehLista && lista && visiveis.length === 0 && (
        <p className="text-sm text-muted-foreground py-10 text-center">
          {filtro === 'pendentes' ? 'Nenhuma postagem esperando. Peça ao Claude: "crie uma postagem sobre…"' : 'Nada aqui ainda.'}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {visiveis.map((p) => <Cartao key={p.id} p={p} onMudou={carregar} />)}
      </div>
    </div>
  );
}

function Cartao({ p, onMudou }: { p: Postagem; onMudou: () => Promise<void> }) {
  const editavel = p.status === 'aguardando' || p.status === 'erro';
  const [legenda, setLegenda] = useState(p.legenda);
  const [plats, setPlats] = useState<Plataforma[]>(p.plataformas);
  const [motivo, setMotivo] = useState('');
  const [modo, setModo] = useState<'normal' | 'confirmar' | 'recusar'>('normal');
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  const mudou = legenda !== p.legenda || plats.join() !== p.plataformas.join();

  const alternar = (x: Plataforma) => setPlats((a) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]));

  const salvar = async () => {
    const { error } = await rpc('redes_postagem_editar', { p_id: p.id, p_legenda: legenda, p_plataformas: plats });
    if (error) throw new Error(error.message);
  };

  const executar = async (f: () => Promise<void>) => {
    setOcupado(true); setMsg('');
    try { await f(); await onMudou(); } catch (e) { setMsg((e as Error).message); } finally { setOcupado(false); setModo('normal'); }
  };

  const publicar = () => executar(async () => {
    if (mudou) await salvar();
    const { data, error } = await supabase.functions.invoke('publicar-redes-sociais', { body: { id: p.id } });
    if (error) {
      const corpo = await (error as { context?: Response }).context?.json?.().catch(() => null);
      throw new Error(corpo?.erro || corpo?.error || error.message);
    }
    if (!(data as { ok?: boolean })?.ok) throw new Error((data as { erro?: string })?.erro || 'Falhou.');
  });

  const semInsta = plats.includes('instagram') && !p.imagem_url && !p.video_url;
  const story = p.formato === 'story';

  return (
    <div className="rounded-lg border bg-card overflow-hidden flex flex-col">
      {p.video_url
        ? <VideoPrivado src={p.video_url} controls playsInline preload="metadata" className={`w-full bg-black ${story ? 'aspect-[9/16] max-h-[520px]' : 'aspect-[9/16] max-h-[520px]'} object-contain`} />
        : p.imagem_url && <ImagemPrivada src={p.imagem_url} alt="" className={`w-full bg-muted ${story ? 'aspect-[9/16] max-h-[520px] object-contain' : 'aspect-square object-cover'}`} loading="lazy" />}
      <div className="p-4 space-y-3 flex-1 flex flex-col">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={STATUS[p.status].variante}>{STATUS[p.status].rotulo}</Badge>
          <Badge variant="outline">{story ? 'Story' : 'Feed'} · {p.video_url ? 'vídeo' : p.imagem_url ? 'imagem' : 'texto'}</Badge>
          {p.origem === 'fabrica' && <Badge variant="secondary">Fábrica diária</Badge>}
          <span className="text-xs text-muted-foreground">criada {quando(p.criado_em)}</span>
          {p.publicado_em && <span className="text-xs text-muted-foreground">· publicada {quando(p.publicado_em)}</span>}
        </div>

        <div className="flex gap-2">
          {(['facebook', 'instagram'] as Plataforma[]).map((x) => {
            const Icone = x === 'facebook' ? Facebook : Instagram;
            const ativo = plats.includes(x);
            return (
              <button key={x} type="button" disabled={!editavel || ocupado} onClick={() => alternar(x)}
                aria-pressed={ativo}
                className={`flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition ${ativo ? 'bg-primary text-primary-foreground border-primary' : 'text-muted-foreground'} disabled:opacity-60`}>
                <Icone className="h-4 w-4" />{x === 'facebook' ? 'Facebook' : 'Instagram'}
              </button>
            );
          })}
        </div>

        {editavel
          ? <Textarea value={legenda} onChange={(e) => setLegenda(e.target.value)} rows={6} disabled={ocupado} aria-label="Legenda" />
          : <p className="text-sm whitespace-pre-wrap">{p.legenda}</p>}

        {p.erro && <p className="text-sm text-red-600">{p.erro}</p>}
        {p.motivo_recusa && <p className="text-sm text-muted-foreground">Motivo: {p.motivo_recusa}</p>}
        {p.status === 'publicado' && (
          <p className="text-sm text-green-700">
            {p.fb_post_id && <a className="underline" href={`https://www.facebook.com/${p.fb_post_id}`} target="_blank" rel="noreferrer">Ver no Facebook</a>}
            {p.fb_post_id && p.ig_media_id && ' · '}
            {p.ig_media_id && <a className="underline" href="https://www.instagram.com/sobremidiadesigner/" target="_blank" rel="noreferrer">Ver no Instagram</a>}
          </p>
        )}
        {semInsta && <p className="text-sm text-amber-700">O Instagram precisa de imagem ou vídeo.</p>}
        {msg && <p className="text-sm text-red-600">{msg}</p>}

        {editavel && (
          <div className="mt-auto pt-2 space-y-2">
            {modo === 'normal' && (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setModo('confirmar')} disabled={ocupado || plats.length === 0 || semInsta || !legenda.trim()}>
                  <Send className="h-4 w-4 mr-1" />{p.status === 'erro' ? 'Tentar de novo' : 'Aprovar e publicar'}
                </Button>
                {mudou && <Button variant="outline" disabled={ocupado} onClick={() => void executar(salvar)}><Save className="h-4 w-4 mr-1" />Salvar</Button>}
                <Button variant="ghost" disabled={ocupado} onClick={() => setModo('recusar')}><X className="h-4 w-4 mr-1" />Recusar</Button>
              </div>
            )}
            {modo === 'confirmar' && (
              <div className="rounded-md border border-primary/40 bg-primary/5 p-3 space-y-2">
                <p className="text-sm">Publicar agora no {plats.map((x) => (x === 'facebook' ? 'Facebook' : 'Instagram')).join(' e no ')}? Todo mundo vai ver.</p>
                <div className="flex gap-2">
                  <Button onClick={() => void publicar()} disabled={ocupado}>
                    {ocupado ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Send className="h-4 w-4 mr-1" />}Sim, publicar
                  </Button>
                  <Button variant="ghost" disabled={ocupado} onClick={() => setModo('normal')}>Voltar</Button>
                </div>
              </div>
            )}
            {modo === 'recusar' && (
              <div className="rounded-md border p-3 space-y-2">
                <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="O que não gostou? (opcional, o Claude aprende)" aria-label="Motivo da recusa" />
                <div className="flex gap-2">
                  <Button variant="destructive" disabled={ocupado} onClick={() => void executar(async () => {
                    const { error } = await rpc('redes_postagem_recusar', { p_id: p.id, p_motivo: motivo });
                    if (error) throw new Error(error.message);
                  })}>Recusar</Button>
                  <Button variant="ghost" disabled={ocupado} onClick={() => setModo('normal')}>Voltar</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type Referencia = { id: string; texto: string | null; imagem_url: string | null; criado_em: string; usado_em: string | null };

// O dono manda imagem de referência e/ou texto explicando como quer. A fábrica diária usa a mais recente ainda não usada.
function Referencias() {
  const [lista, setLista] = useState<Referencia[] | null>(null);
  const [texto, setTexto] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  const carregar = useCallback(async () => {
    const { data, error } = await rpc('redes_referencias_listar');
    if (error) { setMsg(error.message); return; }
    setLista((data as Referencia[]) || []);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const salvar = async () => {
    setOcupado(true); setMsg('');
    try {
      let url: string | null = null;
      if (arquivo) {
        const ext = (arquivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const nome = `referencias/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from('redes_sociais').upload(nome, arquivo, { contentType: arquivo.type });
        if (error) throw new Error(error.message);
        url = supabase.storage.from('redes_sociais').getPublicUrl(nome).data.publicUrl;
      }
      const { error } = await rpc('redes_referencia_salvar', { p_texto: texto, p_imagem_url: url });
      if (error) throw new Error(error.message);
      setTexto(''); setArquivo(null); await carregar();
    } catch (e) { setMsg((e as Error).message); } finally { setOcupado(false); }
  };
  const remover = async (id: string) => {
    const { error } = await rpc('redes_referencia_remover', { p_id: id });
    if (error) setMsg(error.message); else await carregar();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4 space-y-3">
        <p className="text-sm">Mande uma imagem de referência e/ou explique como quer. A fábrica diária usa a próxima referência nas postagens do dia.</p>
        <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} placeholder="Ex.: vídeo curto mostrando a tela no mercado, texto grande amarelo, final com o WhatsApp" aria-label="Texto da referência" disabled={ocupado} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1 rounded-md border px-3 py-2 text-sm cursor-pointer">
            <ImagePlus className="h-4 w-4" />{arquivo ? arquivo.name.slice(0, 30) : 'Escolher imagem'}
            <input id="ref-imagem" type="file" accept="image/*" className="hidden" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} />
          </label>
          <Button onClick={() => void salvar()} disabled={ocupado || (!texto.trim() && !arquivo)}>
            {ocupado ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}Adicionar referência
          </Button>
        </div>
        {msg && <p className="text-sm text-red-600">{msg}</p>}
      </div>
      {!lista && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
      {lista && lista.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nenhuma referência ainda.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {(lista ?? []).map((r) => (
          <div key={r.id} className="rounded-lg border bg-card overflow-hidden flex">
            {r.imagem_url && <ImagemPrivada src={r.imagem_url} alt="" className="w-28 h-28 object-cover bg-muted shrink-0" loading="lazy" />}
            <div className="p-3 flex-1 min-w-0 space-y-1">
              {r.texto && <p className="text-sm whitespace-pre-wrap break-words">{r.texto}</p>}
              <p className="text-xs text-muted-foreground">{quando(r.criado_em)}{r.usado_em ? ` · usada ${quando(r.usado_em)}` : ' · ainda não usada'}</p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Remover referência" onClick={() => void remover(r.id)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}

type Melhor = { id: string; tipo: string | null; curtidas: number | null; comentarios: number | null; link: string | null; legenda: string | null; por_que: string | null; gancho: string | null; duracao: number | null };
type Concorrente = { id: string; usuario: string; nome: string | null; tipo: string; segmento: string; seguidores: number | null; total_posts: number | null; coletado_em: string | null; erro: string | null; melhores: Melhor[] };

type Pedido = { id: string; texto: string; situacao: string; resposta: string | null };

// "@empresa" ou link do Instagram entra na hora; nome ou link de outra rede vai para o robô descobrir.
const ehInstagram = (t: string) => /^@[a-z0-9._]{1,30}$/i.test(t) || /^(https?:\/\/)?(www\.)?instagram\.com\/(?!p\/|reels?\/|tv\/|stories\/|share\/|explore\/)[a-z0-9._]+/i.test(t);

// Concorrentes e empresas de referência (Instagram). O robô diário coleta os posts mais vistos e analisa quadro a quadro.
function Concorrentes() {
  const [lista, setLista] = useState<Concorrente[] | null>(null);
  const [usuario, setUsuario] = useState('');
  const [tipo, setTipo] = useState('concorrente');
  const [segmento, setSegmento] = useState('indoor');
  const [msg, setMsg] = useState('');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const carregar = useCallback(async () => {
    const [{ data, error }, fila] = await Promise.all([rpc('redes_concorrentes_listar'), rpc('redes_concorrentes_pedidos_listar')]);
    if (error) { setMsg(error.message); return; }
    setLista((data as Concorrente[]) || []);
    setPedidos((fila.data as Pedido[]) || []);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  const adicionar = async () => {
    setMsg('');
    const texto = usuario.trim();
    const { error } = ehInstagram(texto)
      ? await rpc('redes_concorrente_salvar', { p_usuario: texto, p_tipo: tipo, p_segmento: segmento })
      : await rpc('redes_concorrente_pedir', { p_texto: texto, p_tipo: tipo, p_segmento: segmento });
    if (error) { setMsg(error.message); return; }
    setUsuario(''); await carregar();
  };
  const remover = async (id: string) => {
    const { error } = await rpc('redes_concorrente_remover', { p_id: id });
    if (error) setMsg(error.message); else await carregar();
  };
  const sel = 'rounded-md border bg-background px-2 py-2 text-sm';

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4 space-y-3">
        <p className="text-sm">Cole o link da rede social ou do site, ou escreva só o nome do concorrente. O robô descobre o Instagram, pega os posts mais vistos e estuda os vídeos quadro a quadro. Conta pessoal o Instagram não deixa ler.</p>
        <div className="flex flex-wrap gap-2">
          <Input id="conc-usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} placeholder="Link, @empresa ou nome" className="w-full sm:w-72" aria-label="Link ou nome do concorrente" />
          <select id="conc-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className={sel} aria-label="Tipo">
            <option value="concorrente">Concorrente</option><option value="referencia">Referência</option>
          </select>
          <select id="conc-segmento" value={segmento} onChange={(e) => setSegmento(e.target.value)} className={sel} aria-label="Segmento">
            <option value="indoor">Mídia indoor</option><option value="outdoor">Outdoor</option><option value="corporativa">Corporativa</option><option value="outro">Outro</option>
          </select>
          <Button onClick={() => void adicionar()} disabled={!usuario.trim()}><Plus className="h-4 w-4 mr-1" />Adicionar</Button>
        </div>
        {msg && <p className="text-sm text-red-600">{msg}</p>}
        {pedidos.length > 0 && (
          <ul className="space-y-1 text-sm" aria-label="Pedidos de concorrente">
            {pedidos.map((p) => (
              <li key={p.id}><span className="font-medium break-all">{p.texto}</span>: <span className={p.situacao === 'nao_achado' ? 'text-amber-700' : 'text-muted-foreground'}>{p.situacao === 'pendente' ? 'o robô está procurando (olha a fila a cada 2 horas, das 8h às 20h)' : p.resposta}</span></li>
            ))}
          </ul>
        )}
      </div>
      {!lista && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
      <div className="space-y-3">
        {(lista ?? []).map((c) => (
          <div key={c.id} className="rounded-lg border bg-card p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <a className="font-semibold underline" href={`https://www.instagram.com/${encodeURIComponent(c.usuario)}/`} target="_blank" rel="noreferrer">@{c.usuario}</a>
              {c.nome && <span className="text-sm text-muted-foreground">{c.nome}</span>}
              <Badge variant="outline">{c.tipo === 'referencia' ? 'Referência' : 'Concorrente'} · {c.segmento}</Badge>
              {c.seguidores != null && <span className="text-xs text-muted-foreground">{c.seguidores.toLocaleString('pt-BR')} seguidores</span>}
              <Button variant="ghost" size="icon" className="ml-auto" aria-label={`Remover @${c.usuario}`} onClick={() => void remover(c.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
            {c.erro && <p className="text-sm text-amber-700">{c.erro}</p>}
            {!c.erro && !c.coletado_em && <p className="text-xs text-muted-foreground">Ainda não coletado (o robô roda todo dia às 8h).</p>}
            {c.melhores.length > 0 && (
              <ul className="space-y-1">
                {c.melhores.slice(0, 3).map((m) => (
                  <li key={m.id} className="text-sm">
                    <span className="text-xs text-muted-foreground mr-1">{m.tipo === 'VIDEO' ? 'Vídeo' : m.tipo === 'CAROUSEL_ALBUM' ? 'Carrossel' : 'Imagem'} · {(m.curtidas ?? 0).toLocaleString('pt-BR')} curtidas</span>
                    {m.link && <a className="underline text-xs mr-1" href={m.link} target="_blank" rel="noreferrer">ver</a>}
                    {m.por_que ? <span>— {m.por_que}</span> : m.legenda && <span className="text-muted-foreground">— {m.legenda}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
