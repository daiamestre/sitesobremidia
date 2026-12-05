/**
 * F-387 — Detalhe da campanha no portal do anunciante (/portal/campanhas/:campanhaId).
 * Mostra situação, motivo da recusa, datas, artes e telas. Em rascunho (inclusive recusada)
 * o anunciante troca a arte e envia de novo para revisão. Quem manda é o banco:
 * RLS (cmidias_delete_rascunho) e o gatilho guarda_externo só deixam mexer em DRAFT da própria empresa.
 */
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ArrowLeft, CalendarDays, Film, Loader2, MapPin, Send, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { tipoDaMidia } from '@/lib/revisaoCampanha';
import { statusCampanhaPortal } from '../../services/statusCampanhaPortal';
import { customerCommerceService } from '../../services/customerCommerce.service';

const db = supabase as unknown as SupabaseClient;

interface CampanhaDoAnunciante {
  id: string;
  titulo: string;
  status: string;
  data_inicio: string | null;
  data_fim: string | null;
  duracao_segundos: number | null;
  objetivo: string | null;
  motivo_revisao: string | null;
  campanha_midias: Array<{ id: string; storage_path: string; file_name: string | null; content_type: string | null }>;
  campanha_telas: Array<{ id: string; pontos: { nome: string | null; bairro: string | null; cidade: string | null } | null }>;
}

const SELECT = 'id, titulo, status, data_inicio, data_fim, duracao_segundos, objetivo, motivo_revisao, '
  + 'campanha_midias(id, storage_path, file_name, content_type), campanha_telas(id, pontos(nome, bairro, cidade))';

const data = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—');
const urlDaMidia = (caminho: string) => db.storage.from('campanhas_midia').getPublicUrl(caminho).data.publicUrl;
const caixa = 'rounded-xl border border-white/10 bg-slate-900/60 p-4';

export default function DetalheCampanhaPortalPage() {
  const { campanhaId = '' } = useParams();
  const { usuario } = useAuth();
  const qc = useQueryClient();
  const arquivo = useRef<HTMLInputElement>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const chave = ['portal-campanha', campanhaId];
  const { data: c, isLoading, error } = useQuery({
    queryKey: chave,
    enabled: !!campanhaId,
    queryFn: async () => {
      const { data: row, error: e } = await db.from('campanhas').select(SELECT).eq('id', campanhaId).is('deleted_at', null).maybeSingle();
      if (e) throw e;
      return row as unknown as CampanhaDoAnunciante | null;
    },
  });
  const recarregar = () => qc.invalidateQueries({ queryKey: chave });

  async function enviarArte(file: File | undefined) {
    if (!file || !c) return;
    if (!/^(image|video)\//.test(file.type)) { toast.error('Envie uma imagem ou um vídeo.'); return; }
    setOcupado('arte');
    const url = await customerCommerceService.uploadCriativoCampanha(c.id, file);
    setOcupado(null);
    if (arquivo.current) arquivo.current.value = '';
    if (!url) { toast.error('Não foi possível enviar a arte. Tente de novo.'); return; }
    toast.success('Arte enviada.');
    recarregar();
  }

  async function removerArte(id: string) {
    setOcupado(id);
    const { error: e, count } = await db.from('campanha_midias').delete({ count: 'exact' }).eq('id', id);
    setOcupado(null);
    if (e || !count) { toast.error('Não foi possível remover a arte.'); return; }
    toast.success('Arte removida.');
    recarregar();
  }

  async function removerTela(id: string) {
    setOcupado(id);
    const { error: e, count } = await db.from('campanha_telas').delete({ count: 'exact' }).eq('id', id);
    setOcupado(null);
    if (e || !count) { toast.error('Não foi possível tirar a tela.'); return; }
    toast.success('Tela retirada da campanha.');
    recarregar();
  }

  async function reenviar() {
    if (!c || !usuario?.empresa_operadora_id) return;
    if (!c.campanha_midias.length) { toast.error('Envie pelo menos uma arte antes.'); return; }
    setOcupado('enviar');
    const ok = await customerCommerceService.submeterCampanhaParaRevisao(usuario.empresa_operadora_id, c.id);
    setOcupado(null);
    if (!ok) { toast.error('Não foi possível enviar para revisão. Tente de novo.'); return; }
    toast.success('Campanha enviada para revisão. Avisaremos quando for analisada.');
    recarregar();
    qc.invalidateQueries({ queryKey: ['portal-campanhas'] });
  }

  if (isLoading) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  if (error || !c) {
    return (
      <div className="space-y-4 p-4">
        <Link to="/portal/campanhas" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" />Minhas campanhas</Link>
        <p className="text-sm text-red-300">Campanha não encontrada.</p>
      </div>
    );
  }

  const st = statusCampanhaPortal({ status: c.status, inicio: c.data_inicio, fim: c.data_fim, motivoRevisao: c.motivo_revisao });
  const editavel = ['DRAFT', 'RASCUNHO'].includes((c.status ?? '').toUpperCase());

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 md:p-6 text-slate-200">
      <Link to="/portal/campanhas" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" />Minhas campanhas</Link>

      <div className={caixa}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold text-white">{c.titulo}</h1>
          <Badge className={st.cor}>{st.texto}</Badge>
        </div>
        <div className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-3">
          <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-500" />{data(c.data_inicio)} a {data(c.data_fim)}</p>
          <p className="flex items-center gap-2"><Film className="h-4 w-4 text-slate-500" />{c.duracao_segundos ?? '—'} s por inserção</p>
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-500" />{c.campanha_telas.length} tela(s)</p>
        </div>
        {st.detalhe && <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">{st.detalhe}</p>}
      </div>

      <div className={caixa}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium text-white">Artes da campanha</h2>
          {editavel && (
            <>
              <input ref={arquivo} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => enviarArte(e.target.files?.[0])} />
              <Button size="sm" variant="secondary" disabled={!!ocupado} onClick={() => arquivo.current?.click()}>
                {ocupado === 'arte' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}Enviar nova arte
              </Button>
            </>
          )}
        </div>
        {!c.campanha_midias.length && <p className="text-sm text-slate-400">Nenhuma arte enviada ainda.</p>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {c.campanha_midias.map((m) => {
            const url = urlDaMidia(m.storage_path);
            const tipo = tipoDaMidia(m.content_type, m.storage_path);
            return (
              <div key={m.id} className="overflow-hidden rounded-lg border border-white/10 bg-black">
                {tipo === 'imagem' && <img src={url} alt={m.file_name ?? 'arte'} className="aspect-video w-full object-contain" />}
                {tipo === 'video' && <video src={url} controls muted className="aspect-video w-full" />}
                {tipo === 'outro' && <a href={url} target="_blank" rel="noreferrer" className="block p-6 text-center text-sm underline">Abrir arquivo</a>}
                <div className="flex items-center justify-between gap-2 bg-slate-900 px-2 py-1">
                  <p className="truncate text-xs text-slate-400">{m.file_name ?? 'arte'}</p>
                  {editavel && (
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-400 hover:text-red-300" aria-label="Remover arte" disabled={!!ocupado} onClick={() => removerArte(m.id)}>
                      {ocupado === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={caixa}>
        <h2 className="mb-3 font-medium text-white">Telas escolhidas</h2>
        {!c.campanha_telas.length ? <p className="text-sm text-slate-400">Nenhuma tela escolhida.</p> : (
          <ul className="grid gap-1 text-sm text-slate-300 sm:grid-cols-2">
            {c.campanha_telas.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">{t.pontos?.nome ?? 'Ponto'}{t.pontos?.bairro ? ` · ${t.pontos.bairro}` : ''}{t.pontos?.cidade ? ` · ${t.pontos.cidade}` : ''}</span>
                {editavel && (
                  <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-slate-400 hover:text-red-300" aria-label="Tirar tela" disabled={!!ocupado} onClick={() => removerTela(t.id)}>
                    {ocupado === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {editavel && (
        <div className={`${caixa} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-slate-400">Depois de corrigir, envie de novo. A campanha só vai ao ar depois de aprovada.</p>
          <Button onClick={reenviar} disabled={!!ocupado || !c.campanha_midias.length}>
            {ocupado === 'enviar' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}Enviar para revisão
          </Button>
        </div>
      )}
    </div>
  );
}
