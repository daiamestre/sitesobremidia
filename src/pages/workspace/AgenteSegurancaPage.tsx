import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, ShieldAlert, ShieldCheck, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Agente de Segurança (F-394) — página só do dono.
 * O agente roda dentro do SOBRE MÍDIA (pg_cron + edge function agente-seguranca), sem depender do Claude:
 * semanal no dia/hora escolhidos aqui, vigia a cada 6 h e o botão "Verificar agora".
 */
export type Nivel = 'critico' | 'alto' | 'medio' | 'baixo' | 'ok';
export type Achado = { id: string; nivel: Nivel; area: string; titulo: string; detalhe: string; corrigir: string; novo: boolean };
type Resumo = { total: number; ok: number; critico: number; alto: number; medio: number; baixo: number; novos: number; novos_graves: number };
type Verificacao = { id: string; criado_em: string; modo: string; resumo: Resumo; achados: Achado[]; site_conferido: boolean; alerta_enviado: boolean; alerta_detalhe: string | null };
type Config = { dia_semana: number; hora_brt: number; ativo: boolean };

export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ORDEM: Record<Nivel, number> = { critico: 0, alto: 1, medio: 2, baixo: 3, ok: 4 };
const ROTULO: Record<Nivel, string> = { critico: 'Crítico', alto: 'Alto', medio: 'Médio', baixo: 'Baixo', ok: 'OK' };
const COR: Record<Nivel, string> = {
  critico: 'bg-red-600 text-white', alto: 'bg-orange-500 text-white', medio: 'bg-yellow-400 text-black',
  baixo: 'bg-muted text-foreground', ok: 'bg-emerald-600 text-white',
};
const MODO: Record<string, string> = { semanal: 'Semanal', vigia: 'Vigia (6 h)', manual: 'Manual' };

export function ordenarAchados(a: Achado[]): Achado[] {
  return [...a].sort((x, y) => ORDEM[x.nivel] - ORDEM[y.nivel] || Number(y.novo) - Number(x.novo));
}

const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export default function AgenteSegurancaPage() {
  const { isOwner: dono, loading } = useAuth();
  const isOwner = !!dono;
  const [cfg, setCfg] = useState<Config | null>(null);
  const [lista, setLista] = useState<Verificacao[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [rodando, setRodando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [dia, setDia] = useState(1);
  const [hora, setHora] = useState(3);
  const [ativo, setAtivo] = useState(true);
  const timer = useRef<number | null>(null);

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.rpc('fn_agente_seguranca_historico' as never, { p_limite: 12 } as never);
    if (error) { setErro('Não foi possível ler o agente agora. Tente de novo em instantes.'); return null; }
    const d = data as unknown as { config: Config; verificacoes: Verificacao[] };
    setCfg(d.config); setDia(d.config.dia_semana); setHora(d.config.hora_brt); setAtivo(d.config.ativo);
    setLista(d.verificacoes || []);
    return d;
  }, []);

  useEffect(() => {
    if (!isOwner) return;
    carregar();
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [isOwner, carregar]);

  const verificarAgora = async () => {
    setRodando(true); setAviso(null);
    const { data, error } = await supabase.rpc('fn_agente_seguranca_rodar_agora' as never);
    if (error) { setRodando(false); setAviso(error.message.includes('minuto') ? 'Aguarde 1 minuto entre verificações.' : 'Não foi possível verificar agora.'); return; }
    const id = (data as unknown as { id: string }).id;
    let voltas = 0;
    timer.current = window.setInterval(async () => {
      voltas++;
      const d = await carregar();
      const v = d?.verificacoes.find((x) => x.id === id);
      if ((v && v.site_conferido) || voltas >= 20) {
        if (timer.current) window.clearInterval(timer.current);
        setRodando(false);
        setAviso(v?.site_conferido ? 'Verificação concluída.' : 'Banco conferido; o site ainda está sendo conferido.');
      }
    }, 3000);
  };

  const salvarAgenda = async () => {
    setAviso(null);
    const { error } = await supabase.rpc('fn_agente_seguranca_agendar' as never, { p_dia: dia, p_hora: hora, p_ativo: ativo } as never);
    if (error) { setAviso('Não foi possível salvar a agenda.'); return; }
    setAviso(ativo ? `Agenda salva: toda ${DIAS[dia].toLowerCase()} às ${String(hora).padStart(2, '0')}h.` : 'Verificação semanal desligada (a vigia de 6 h continua).');
    carregar();
  };

  if (loading) return null;
  if (!isOwner) return <Navigate to="/workspace" replace />;

  const ultima = lista?.[0];
  const graves = ultima ? ultima.resumo.critico + ultima.resumo.alto : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Agente de Segurança</h1>
          <p className="text-sm text-muted-foreground">Roda sozinho dentro do SOBRE MÍDIA: banco, contas de dono, 2FA, ataques e site.</p>
        </div>
        <Button onClick={verificarAgora} disabled={rodando}>
          {rodando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="mr-2 h-4 w-4" aria-hidden />}
          Verificar agora
        </Button>
      </header>

      {erro && <p role="alert" className="text-destructive">{erro}</p>}
      {aviso && <p role="status" className="text-sm">{aviso}</p>}

      {lista === null && !erro ? (
        <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Carregando…</div>
      ) : (
        <>
          <section className="rounded-lg border p-4">
            {ultima ? (
              <div className="flex flex-wrap items-center gap-4">
                {graves ? <ShieldAlert className="h-10 w-10 text-red-600" aria-hidden /> : <ShieldCheck className="h-10 w-10 text-emerald-600" aria-hidden />}
                <div className="min-w-0">
                  <p className="text-3xl font-bold tabular-nums">{ultima.resumo.ok}/{ultima.resumo.total} OK</p>
                  <p className="text-sm text-muted-foreground">
                    Última: {quando(ultima.criado_em)} · {MODO[ultima.modo] ?? ultima.modo}
                    {!ultima.site_conferido && ' · site ainda não conferido'}
                  </p>
                </div>
                <div className="ml-auto flex flex-wrap gap-2 text-sm">
                  {(['critico', 'alto', 'medio', 'baixo'] as Nivel[]).map((n) => (
                    <span key={n} className={`rounded px-2 py-1 ${COR[n]}`}>{ROTULO[n]}: {ultima.resumo[n]}</span>
                  ))}
                </div>
              </div>
            ) : <p>Ainda não houve verificação. Clique em “Verificar agora”.</p>}
          </section>

          {ultima && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">O que foi encontrado</h2>
              <ul className="divide-y rounded-lg border">
                {ordenarAchados(ultima.achados).map((a) => (
                  <li key={a.id} className="flex gap-3 p-3">
                    <span className={`h-fit shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${COR[a.nivel]}`}>{ROTULO[a.nivel]}</span>
                    <div className="min-w-0">
                      <p className="font-medium">{a.titulo}{a.novo && <span className="ml-2 rounded bg-blue-600 px-1.5 text-xs text-white">novo</span>}</p>
                      {a.detalhe && <p className="break-words text-sm text-muted-foreground">{a.detalhe}</p>}
                      {a.nivel !== 'ok' && a.corrigir && <p className="text-sm">Como corrigir: {a.corrigir}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-lg border p-4">
            <h2 className="mb-3 text-lg font-semibold">Agenda da verificação semanal</h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-sm">Dia
                <select id="agente-dia" className="mt-1 block rounded border bg-background p-2" value={dia} onChange={(e) => setDia(Number(e.target.value))}>
                  {DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              </label>
              <label className="text-sm">Hora (Brasília)
                <select id="agente-hora" className="mt-1 block rounded border bg-background p-2" value={hora} onChange={(e) => setHora(Number(e.target.value))}>
                  {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input id="agente-ativo" type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /> Ligada
              </label>
              <Button variant="outline" onClick={salvarAgenda}>Salvar agenda</Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {cfg?.ativo ? `Agora: toda ${DIAS[cfg.dia_semana].toLowerCase()} às ${String(cfg.hora_brt).padStart(2, '0')}h` : 'Semanal desligada'}
              {' '}· a vigia confere contas e ataques a cada 6 h e só avisa se surgir falha grave nova. O relatório semanal vai por e-mail.
            </p>
          </section>

          {!!lista?.length && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">Histórico</h2>
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-muted-foreground"><th className="p-2">Quando</th><th className="p-2">Tipo</th><th className="p-2">OK</th><th className="p-2">Crít.</th><th className="p-2">Altos</th><th className="p-2">Aviso</th></tr></thead>
                  <tbody>
                    {lista.map((v) => (
                      <tr key={v.id} className="border-t">
                        <td className="whitespace-nowrap p-2">{quando(v.criado_em)}</td>
                        <td className="p-2">{MODO[v.modo] ?? v.modo}</td>
                        <td className="p-2 tabular-nums">{v.resumo.ok}/{v.resumo.total}</td>
                        <td className="p-2 tabular-nums">{v.resumo.critico}</td>
                        <td className="p-2 tabular-nums">{v.resumo.alto}</td>
                        <td className="p-2">{v.alerta_enviado ? 'enviado' : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
