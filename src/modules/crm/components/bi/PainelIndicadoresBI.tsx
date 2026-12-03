import { useEffect, useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { IndicadorBI } from '../../services/biIndicadores.service';

interface Props {
  titulo: string;
  subtitulo: string;
  Icone: ComponentType<{ className?: string }>;
  corIcone: string;
  carregar: (empresa?: string | null) => Promise<IndicadorBI[]>;
}

/** Casca comum das páginas de BI: cabeçalho + cartões com dado real ou "—" com o motivo. */
export default function PainelIndicadoresBI({ titulo, subtitulo, Icone, corIcone, carregar }: Props) {
  const navigate = useNavigate();
  const { empresaOperadoraId } = useAuth();
  const [itens, setItens] = useState<IndicadorBI[] | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    setItens(null);
    setErro(false);
    carregar(empresaOperadoraId)
      .then((r) => { if (vivo) setItens(r); })
      .catch((e) => {
        console.error('[BI] Falha ao carregar indicadores:', e);
        if (vivo) { setErro(true); setItens([]); }
      });
    return () => { vivo = false; };
  }, [carregar, empresaOperadoraId]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in pb-12">
      <div className="p-6 rounded-2xl border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl flex items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Icone className={`h-6 w-6 ${corIcone}`} />
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white">{titulo}</h2>
          </div>
          <p className="text-slate-300 text-xs">{subtitulo}</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/representantes/bi')} className="border-slate-700 text-slate-300 rounded-xl gap-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Voltar ao BI
        </Button>
      </div>

      {itens === null ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
      ) : erro ? (
        <Card className="border border-white/10 bg-slate-900/80 rounded-2xl" data-testid="bi-erro">
          <CardContent className="p-6 text-sm text-slate-300">Não foi possível carregar os indicadores agora. Tente novamente em instantes.</CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs" data-testid="bi-indicadores">
          {itens.map((i) => (
            <Card key={i.rotulo} className="border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-xl rounded-2xl">
              <CardContent className="p-4 space-y-1">
                <span className="text-slate-400 block font-semibold">{i.rotulo}</span>
                <strong className={`text-xl font-bold ${i.valor ? 'text-white' : 'text-slate-500'}`}>{i.valor ?? '—'}</strong>
                <p className="text-[11px] text-slate-500 leading-snug">{i.nota}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
