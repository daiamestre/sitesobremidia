/**
 * F-386 — Operador revisa as campanhas que o anunciante enviou pelo portal.
 * /workspace/campanhas/revisao (fila) e /workspace/campanhas/revisao/:id (prévia + Aprovar/Recusar).
 * A decisão vai pela RPC revisar_campanha (o banco confere perfil, empresa e status; avisa o anunciante).
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, Film, Loader2, MapPin, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { erroDaRevisao, motivoValido, MOTIVO_MINIMO, nomeDoCliente, tipoDaMidia } from '@/lib/revisaoCampanha';

const db = supabase as unknown as SupabaseClient;

interface CampanhaEmRevisao {
  id: string;
  titulo: string;
  status: string;
  data_inicio: string | null;
  data_fim: string | null;
  duracao_segundos: number | null;
  objetivo: string | null;
  updated_at: string | null;
  clientes: { codigo_cliente: string | number | null; empresas: Array<{ nome_fantasia: string | null; razao_social: string | null }> } | null;
  campanha_midias: Array<{ id: string; storage_path: string; file_name: string | null; content_type: string | null }>;
  campanha_telas: Array<{ id: string; pontos: { nome: string | null; bairro: string | null; cidade: string | null } | null }>;
}

const SELECT = 'id, titulo, status, data_inicio, data_fim, duracao_segundos, objetivo, updated_at, '
  + 'clientes(codigo_cliente, empresas(nome_fantasia, razao_social)), '
  + 'campanha_midias(id, storage_path, file_name, content_type), '
  + 'campanha_telas(id, pontos(nome, bairro, cidade))';

const data = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—');
const urlDaMidia = (caminho: string) => db.storage.from('campanhas_midia').getPublicUrl(caminho).data.publicUrl;

function useFila() {
  return useQuery({
    queryKey: ['revisao-campanhas'],
    queryFn: async () => {
      const { data: rows, error } = await db.from('campanhas').select(SELECT)
        .eq('status', 'REVIEW').is('deleted_at', null).order('updated_at', { ascending: true });
      if (error) throw error;
      return (rows ?? []) as unknown as CampanhaEmRevisao[];
    },
  });
}

function Fila() {
  const { data: fila, isLoading, error } = useFila();
  if (isLoading) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (error) return <p className="text-sm text-destructive">Não foi possível carregar a fila de revisão.</p>;
  if (!fila?.length) {
    return (
      <Card><CardContent className="py-12 text-center text-muted-foreground">
        <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-emerald-500" />
        Nenhuma campanha esperando revisão.
      </CardContent></Card>
    );
  }
  return (
    <div className="grid gap-3">
      {fila.map((c) => (
        <Link key={c.id} to={`/workspace/campanhas/revisao/${c.id}`} className="block">
          <Card className="transition-colors hover:border-primary">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{c.titulo}</p>
                <p className="text-sm text-muted-foreground">{nomeDoCliente(c.clientes?.empresas)} · {data(c.data_inicio)} a {data(c.data_fim)}</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="secondary">{c.campanha_midias.length} mídia(s)</Badge>
                <Badge variant="secondary">{c.campanha_telas.length} tela(s)</Badge>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" />enviada {c.updated_at ? new Date(c.updated_at).toLocaleDateString('pt-BR') : ''}</span>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

function Detalhe({ id }: { id: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [motivo, setMotivo] = useState('');
  const [recusando, setRecusando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const { data: c, isLoading, error } = useQuery({
    queryKey: ['revisao-campanha', id],
    queryFn: async () => {
      const { data: row, error: e } = await db.from('campanhas').select(SELECT).eq('id', id).maybeSingle();
      if (e) throw e;
      return row as unknown as CampanhaEmRevisao | null;
    },
  });

  async function decidir(aprovar: boolean) {
    if (!aprovar && !motivoValido(motivo)) { toast.error(`Escreva o motivo (mínimo ${MOTIVO_MINIMO} letras).`); return; }
    setSalvando(true);
    const { error: e } = await db.rpc('revisar_campanha', { p_campanha_id: id, p_aprovar: aprovar, p_motivo: aprovar ? null : motivo.trim() });
    setSalvando(false);
    if (e) { toast.error(erroDaRevisao(e.message)); return; }
    toast.success(aprovar ? 'Campanha aprovada. O anunciante foi avisado.' : 'Campanha devolvida ao anunciante com o motivo.');
    await qc.invalidateQueries({ queryKey: ['revisao-campanhas'] });
    navigate('/workspace/campanhas/revisao');
  }

  if (isLoading) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (error || !c) return <p className="text-sm text-destructive">Campanha não encontrada ou sem acesso.</p>;
  const emRevisao = c.status === 'REVIEW';

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{c.titulo}</CardTitle>
            <Badge variant={emRevisao ? 'default' : 'secondary'}>{emRevisao ? 'Aguardando revisão' : `Já revisada (${c.status})`}</Badge>
          </div>
          <CardDescription>{nomeDoCliente(c.clientes?.empresas)}{c.clientes?.codigo_cliente ? ` · cliente ${c.clientes.codigo_cliente}` : ''}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-3">
          <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-muted-foreground" />{data(c.data_inicio)} a {data(c.data_fim)}</p>
          <p className="flex items-center gap-2"><Film className="h-4 w-4 text-muted-foreground" />{c.duracao_segundos ?? '—'} s por inserção</p>
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" />{c.campanha_telas.length} tela(s)</p>
          {c.objetivo && <p className="sm:col-span-3 text-muted-foreground">{c.objetivo}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Mídias enviadas</CardTitle></CardHeader>
        <CardContent>
          {!c.campanha_midias.length && <p className="text-sm text-destructive">O anunciante não enviou nenhuma mídia.</p>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {c.campanha_midias.map((m) => {
              const url = urlDaMidia(m.storage_path);
              const tipo = tipoDaMidia(m.content_type, m.storage_path);
              return (
                <div key={m.id} className="overflow-hidden rounded-md border bg-black/5">
                  {tipo === 'imagem' && <img src={url} alt={m.file_name ?? 'mídia'} className="aspect-video w-full object-contain bg-black" />}
                  {tipo === 'video' && <video src={url} controls muted className="aspect-video w-full bg-black" />}
                  {tipo === 'outro' && <a href={url} target="_blank" rel="noreferrer" className="block p-6 text-center text-sm underline">Abrir arquivo</a>}
                  <p className="truncate px-2 py-1 text-xs text-muted-foreground">{m.file_name ?? m.storage_path}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Telas escolhidas</CardTitle></CardHeader>
        <CardContent>
          {!c.campanha_telas.length ? <p className="text-sm text-muted-foreground">Nenhuma tela escolhida.</p> : (
            <ul className="grid gap-1 text-sm sm:grid-cols-2">
              {c.campanha_telas.map((t) => <li key={t.id}>{t.pontos?.nome ?? 'Ponto'}{t.pontos?.bairro ? ` · ${t.pontos.bairro}` : ''}{t.pontos?.cidade ? ` · ${t.pontos.cidade}` : ''}</li>)}
            </ul>
          )}
        </CardContent>
      </Card>

      {emRevisao && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            {recusando && (
              <div className="space-y-1">
                <Label htmlFor="motivo">O que o anunciante precisa corrigir?</Label>
                <Textarea id="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: a logo está borrada; envie a arte em 1920x1080." rows={3} />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => decidir(true)} disabled={salvando || recusando}>
                {salvando && !recusando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}Aprovar
              </Button>
              {!recusando ? (
                <Button variant="outline" onClick={() => setRecusando(true)} disabled={salvando}><XCircle className="mr-2 h-4 w-4" />Recusar</Button>
              ) : (
                <>
                  <Button variant="destructive" onClick={() => decidir(false)} disabled={salvando || !motivoValido(motivo)}>
                    {salvando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}Devolver ao anunciante
                  </Button>
                  <Button variant="ghost" onClick={() => { setRecusando(false); setMotivo(''); }} disabled={salvando}>Cancelar</Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function RevisaoCampanhasPage() {
  const { campanhaId } = useParams();
  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 md:p-6">
      <div className="flex items-center gap-2">
        {campanhaId && <Button asChild variant="ghost" size="icon"><Link to="/workspace/campanhas/revisao" aria-label="Voltar"><ArrowLeft className="h-4 w-4" /></Link></Button>}
        <div>
          <h1 className="text-2xl font-semibold">Revisão de campanhas</h1>
          <p className="text-sm text-muted-foreground">Campanhas que os anunciantes enviaram pelo portal. Só vão ao ar depois de aprovadas.</p>
        </div>
      </div>
      {campanhaId ? <Detalhe id={campanhaId} /> : <Fila />}
    </div>
  );
}
