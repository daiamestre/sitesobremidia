// F-408 — Aprovar postagens (só o dono): o Claude cria a postagem (scripts/ops/criar-postagem.mjs), o dono confere,
// ajusta a legenda e aprova; a Edge Function publicar-redes-sociais publica no Facebook e no Instagram.
// Lê e grava pelas RPCs redes_postagem_* (migração 20261401_postagens_redes_sociais.sql).
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Megaphone, RefreshCw, Send, X, Save, Loader2, Facebook, Instagram } from 'lucide-react';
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

const rpc = (nome: string, args?: Record<string, unknown>) =>
  (supabase.rpc as unknown as (n: string, a?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>)(nome, args);
const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function AprovarPostagensPage() {
  const { isOwner: dono, loading } = useAuth();
  const isOwner = !!dono;
  const [lista, setLista] = useState<Postagem[] | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('pendentes');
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
  const visiveis = (lista ?? []).filter((p) => (FILTROS[filtro] as readonly string[]).includes(p.status));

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

      <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
        <TabsList>
          <TabsTrigger value="pendentes">Para aprovar ({conta('pendentes')})</TabsTrigger>
          <TabsTrigger value="publicadas">Publicadas ({conta('publicadas')})</TabsTrigger>
          <TabsTrigger value="recusadas">Recusadas ({conta('recusadas')})</TabsTrigger>
        </TabsList>
      </Tabs>

      {!lista && !erro && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
      {lista && visiveis.length === 0 && (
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

  const semInsta = plats.includes('instagram') && !p.imagem_url;

  return (
    <div className="rounded-lg border bg-card overflow-hidden flex flex-col">
      {p.imagem_url && <img src={p.imagem_url} alt="" className="w-full aspect-square object-cover bg-muted" loading="lazy" />}
      <div className="p-4 space-y-3 flex-1 flex flex-col">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={STATUS[p.status].variante}>{STATUS[p.status].rotulo}</Badge>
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
        {semInsta && <p className="text-sm text-amber-700">O Instagram precisa de imagem.</p>}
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
