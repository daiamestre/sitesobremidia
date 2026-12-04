import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * Mapa Sobre Mídia — página só do dono.
 * O HTML do mapa fica na pasta PRIVADA audit_logs (não vai no código do site nem em pasta pública),
 * é baixado com a sessão do dono e mostrado numa moldura isolada (sandbox, sem acesso ao site).
 * Atualizar o arquivo: node scripts/ops/publicar-mapa.mjs
 */
export const CAMINHO_DO_MAPA = 'mapa/mapa-sobre-midia.html';

// O mapa é escrito como página do Claude: o esqueleto (charset, viewport e a regra [hidden]) vem de fora.
const ESQUELETO = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>';
export function montarDocumento(conteudo: string): string {
  return /<html[\s>]/i.test(conteudo) ? conteudo : ESQUELETO + conteudo + '</body></html>';
}

export default function MapaSobreMidiaPage() {
  const { isOwner: dono, loading } = useAuth();
  const isOwner = !!dono;
  const [html, setHtml] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!isOwner) return;
    let vivo = true;
    supabase.storage.from('audit_logs').download(CAMINHO_DO_MAPA)
      .then(async ({ data, error }) => {
        if (!vivo) return;
        if (error || !data) { setErro('Não foi possível abrir o mapa agora. Tente de novo em instantes.'); return; }
        setHtml(montarDocumento(await data.text()));
      })
      .catch(() => vivo && setErro('Não foi possível abrir o mapa agora. Tente de novo em instantes.'));
    return () => { vivo = false; };
  }, [isOwner]);

  if (loading) return null;
  if (!isOwner) return <Navigate to="/workspace" replace />;

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-[600px] flex-col">
      {erro ? (
        <p role="alert" className="m-6 text-base text-destructive">{erro}</p>
      ) : html === null ? (
        <div className="flex flex-1 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Abrindo o mapa…
        </div>
      ) : (
        <iframe
          title="Mapa Sobre Mídia"
          srcDoc={html}
          sandbox="allow-scripts allow-popups"
          className="w-full flex-1 border-0 bg-white"
        />
      )}
    </div>
  );
}
