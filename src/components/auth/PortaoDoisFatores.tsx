import { ReactNode, useEffect, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { codigoValido, conferirCodigo, precisaCodigoDoisFatores } from '@/lib/doisFatores';

/**
 * P-34: depois da senha, se a conta tem 2FA ligado, pede o código de 6 dígitos antes de abrir qualquer área protegida.
 * Fica dentro do RequireApproval (painel, workspace, portal, studio, representantes, financeiro). O Player não passa aqui.
 */
export function PortaoDoisFatores({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth();
  const [precisa, setPrecisa] = useState<boolean | null>(null);
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vivo = true;
    precisaCodigoDoisFatores().then((p) => { if (vivo) setPrecisa(p); });
    return () => { vivo = false; };
  }, [session?.access_token]);

  if (precisa === null) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 text-white">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }
  if (!precisa) return <>{children}</>;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigoValido(codigo)) { setErro('Digite os 6 números do app autenticador.'); return; }
    setEnviando(true); setErro('');
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      const fator = (data?.totp ?? []).find((f) => f.status === 'verified');
      if (error || !fator) throw new Error('Não achei o 2FA desta conta. Saia e entre de novo.');
      await conferirCodigo(fator.id, codigo);
      setPrecisa(false);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível conferir o código.');
      setCodigo('');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 text-white p-4">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-5 rounded-2xl border border-white/10 bg-slate-900 p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-xl font-bold">Verificação em duas etapas</h1>
            <p className="text-sm text-slate-400">Abra o app autenticador e digite o código de 6 números.</p>
          </div>
        </div>
        <Input
          id="codigo-2fa"
          aria-label="Código de 6 números"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/[^0-9]/g, ''))}
          className="text-center text-2xl tracking-[0.5em] h-14 bg-slate-950"
          placeholder="000000"
        />
        {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
        <Button type="submit" className="w-full" disabled={enviando}>
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Entrar'}
        </Button>
        <button type="button" onClick={() => signOut()} className="w-full text-sm text-slate-400 hover:text-white">
          Sair e voltar ao login
        </button>
      </form>
    </div>
  );
}
