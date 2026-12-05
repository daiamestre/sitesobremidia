import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Webhook, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

/**
 * C7: só o admin vê. Cadastra no Inter o aviso de pagamento (webhook) já com o token secreto.
 * A URL com o token é montada no servidor; o navegador nunca vê o token.
 */
/** Verde só quando o servidor confirma que o Inter tem o NOSSO endereço com o token do cofre. */
export function estadoDoWebhook(r: any): 'ok' | 'falta' | 'diferente' {
  const url = String(r?.webhook?.webhookUrl || '');
  if (!url) return 'falta';
  return r?.tokenConfere === true && r?.enderecoConfere === true ? 'ok' : 'diferente';
}

export function WebhookInterBotao() {
  const [admin, setAdmin] = useState(false);
  const [estado, setEstado] = useState<'?' | 'ok' | 'falta' | 'diferente' | 'carregando'>('?');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      if (data !== true) return;
      setAdmin(true);
      const { data: r } = await supabase.functions.invoke('inter-billing-engine', { body: { action: 'webhook_get' } });
      setEstado(estadoDoWebhook(r));
    })().catch(() => setEstado('falta'));
  }, []);

  if (!admin) return null;

  const cadastrar = async () => {
    setEstado('carregando');
    const { data, error } = await supabase.functions.invoke('inter-billing-engine', { body: { action: 'webhook_register' } });
    if (error || !data?.success) {
      setEstado('falta');
      toast.error('O Inter não aceitou o cadastro do aviso de pagamento.');
      return;
    }
    const { data: r } = await supabase.functions.invoke('inter-billing-engine', { body: { action: 'webhook_get' } });
    setEstado(estadoDoWebhook(r));
    toast.success('Aviso de pagamento do Inter cadastrado com o token secreto.');
  };

  return (
    <Button
      onClick={cadastrar}
      disabled={estado === 'carregando'}
      variant="outline"
      title="Cadastra no Banco Inter o endereço que avisa os pagamentos (com token secreto)"
      className={`rounded-xl text-xs gap-1.5 ${estado === 'ok' ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10' : estado === 'diferente' ? 'border-red-500/40 text-red-400 hover:bg-red-500/10' : 'border-amber-500/30 text-amber-400 hover:bg-amber-500/10'}`}
    >
      {estado === 'carregando' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Webhook className="h-4 w-4" />}
      {estado === 'ok' ? 'Webhook Inter ativo · token confere' : estado === 'diferente' ? 'Token do webhook diferente: recadastrar' : 'Cadastrar webhook Inter'}
    </Button>
  );
}
