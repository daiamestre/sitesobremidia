// Atendente da Central (F-415): quem o dono cadastrou em Equipe e não é dono nem ADMIN
// só enxerga a Central de Atendimento. O dono continua com acesso completo.
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const ROTA_CENTRAL = '/workspace/central-atendimento';

type Rpc = (nome: string) => Promise<{ data: unknown }>;
const rpc = supabase.rpc.bind(supabase) as unknown as Rpc;

/** null = ainda conferindo; true = só pode ver a Central. */
export function useSoAtendente(): boolean | null {
  const { user, isOwner, perfilNome } = useAuth();
  const [so, setSo] = useState<boolean | null>(null);
  const livre = !user || isOwner || (perfilNome || '').toUpperCase() === 'ADMIN';

  useEffect(() => {
    if (livre) { setSo(false); return; }
    let vivo = true;
    void rpc('wa_central_sou_atendente')
      .then(({ data }) => {
        const d = (data || {}) as { atendente?: boolean; dono?: boolean };
        if (vivo) setSo(Boolean(d.atendente) && !d.dono);
      })
      .catch(() => { if (vivo) setSo(false); });
    return () => { vivo = false; };
  }, [livre, user?.id]);

  return livre ? false : so;
}
