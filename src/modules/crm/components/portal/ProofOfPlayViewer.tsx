import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tv, CheckCircle2, MapPin, Loader2, ImageOff, WifiOff, Camera, ArrowRight } from 'lucide-react';
import { customerPortalService, ProofOfPlayItem } from '../../services/customerPortal.service';
import { customerPortalDataService } from '../../services/customerPortalData.service';
import type { InsercoesDoAnunciante } from '../../types/portal.types';

const DIAS = 7;

const quando = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('pt-BR') : '—');
const numero = (n: number) => n.toLocaleString('pt-BR');

/**
 * Proof of Play do portal: exibições REAIS gravadas pelo Player (prova de exibição, últimos 7 dias, por local)
 * + fotos de comprovação quando houver. Antes lia só as fotos (tabela vazia) e sempre aparecia "nenhum comprovante".
 */
export function ProofOfPlayViewer() {
  const [fotos, setFotos] = useState<ProofOfPlayItem[]>([]);
  const [exib, setExib] = useState<InsercoesDoAnunciante | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    Promise.allSettled([
      customerPortalDataService.getInsercoesDoAnunciante(DIAS),
      customerPortalService.getProofOfPlayList(),
    ]).then(([rExib, rFotos]) => {
      if (!ativo) return;
      if (rExib.status === 'fulfilled') setExib(rExib.value);
      if (rFotos.status === 'fulfilled') setFotos(rFotos.value);
      setErro(rExib.status === 'rejected' && rFotos.status === 'rejected');
      setLoading(false);
    });
    return () => {
      ativo = false;
    };
  }, []);

  const locais = exib?.por_local ?? [];
  const total = exib?.total ?? 0;
  const vazio = total === 0 && fotos.length === 0;

  return (
    <Card className="border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-xl rounded-2xl" data-testid="proof-of-play">
      <CardHeader className="pb-3 border-b border-white/10">
        <CardTitle className="text-base font-bold text-white flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Tv className="h-4 w-4 text-emerald-400" /> Transmissões Ao Vivo & Proof of Play
          </span>
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
            {loading ? 'Carregando' : `${numero(total)} exibições em ${DIAS} dias`}
          </Badge>
        </CardTitle>
        <CardDescription className="text-slate-400 text-xs">
          Cada exibição é registrada pelo Player da tela no momento em que o seu anúncio passa.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4 space-y-3 text-xs">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando comprovantes...
          </div>
        ) : erro ? (
          <div className="flex items-center gap-2 py-6 text-rose-400">
            <WifiOff className="h-4 w-4" /> Não foi possível carregar os comprovantes.
          </div>
        ) : vazio ? (
          <div className="flex items-center gap-2 py-6 text-slate-400">
            <ImageOff className="h-4 w-4" /> Nenhuma exibição registrada nos últimos {DIAS} dias.
          </div>
        ) : (
          <>
            {total > 0 && (
              <div className="grid grid-cols-3 gap-2" data-testid="pop-resumo">
                <div className="p-2 rounded-xl bg-slate-950/60 border border-white/5">
                  <div className="text-[10px] text-slate-400">Hoje</div>
                  <div className="text-lg font-bold text-white">{numero(exib?.hoje ?? 0)}</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-950/60 border border-white/5">
                  <div className="text-[10px] text-slate-400">Locais</div>
                  <div className="text-lg font-bold text-white">{numero(exib?.locais ?? locais.length)}</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-950/60 border border-white/5">
                  <div className="text-[10px] text-slate-400">Última</div>
                  <div className="text-[11px] font-semibold text-white leading-tight pt-1">{quando(exib?.ultima_exibicao)}</div>
                </div>
              </div>
            )}

            {locais.slice(0, 6).map((l) => (
              <div key={l.chave} className="p-3 rounded-xl bg-slate-950/60 border border-white/5 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-white truncate">{l.nome || 'Local não identificado'}</strong>
                    {l.cidade && (
                      <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                        <MapPin className="h-3 w-3 shrink-0" /> {l.cidade}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block truncate">
                    {numero(l.ultimos_7_dias ?? l.total)} exibições · hoje {numero(l.hoje)} · última {quando(l.ultima)}
                  </span>
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 gap-1 shrink-0">
                  <CheckCircle2 className="h-3 w-3" /> Exibido
                </Badge>
              </div>
            ))}

            {fotos.slice(0, 6).map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-slate-950/60 border border-white/5 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-white truncate">{item.screenName || item.deviceName || 'Tela não identificada'}</strong>
                    {(item.cidade || item.estado) && (
                      <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                        <MapPin className="h-3 w-3 shrink-0" /> {[item.cidade, item.estado].filter(Boolean).join(' - ')}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block truncate">
                    {item.enderecoInstalacao || 'Endereço não informado'}
                    {item.capturedAt ? ` · ${quando(item.capturedAt)}` : ''}
                  </span>
                </div>
                <Badge className="bg-sky-500/20 text-sky-400 border-sky-500/30 gap-1 shrink-0">
                  <Camera className="h-3 w-3" /> Foto
                </Badge>
              </div>
            ))}
          </>
        )}

        <Link to="/portal/insercoes" className="flex items-center justify-end gap-1 pt-1 text-emerald-400 hover:text-emerald-300 font-semibold">
          Ver relatório completo <ArrowRight className="h-3 w-3" />
        </Link>
      </CardContent>
    </Card>
  );
}
