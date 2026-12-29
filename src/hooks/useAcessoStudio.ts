import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { studioPlano } from '@/services/studioPlano.service';

export const CHAVE_ACESSO = 'studio-acesso';

/** F-490: o que a mensalidade libera para quem está logado. Quem não é assinante passa direto. */
export function useAcessoStudio() {
  const { user } = useAuth();
  return useQuery({ queryKey: [CHAVE_ACESSO, user?.id], queryFn: studioPlano.meuAcesso, enabled: !!user, staleTime: 30_000, refetchOnWindowFocus: true });
}
