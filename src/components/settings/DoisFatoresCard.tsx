import { useEffect, useState } from 'react';
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { codigoValido, conferirCodigo, fatorTotpConfirmado } from '@/lib/doisFatores';

type Cadastro = { factorId: string; qr: string; segredo: string };

/** P-34: ligar/desligar a verificação em duas etapas da conta logada (Configurações). */
export function DoisFatoresCard() {
  const [carregando, setCarregando] = useState(true);
  const [ligado, setLigado] = useState<{ id: string } | null>(null);
  const [cadastro, setCadastro] = useState<Cadastro | null>(null);
  const [codigo, setCodigo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [confirmarDesligar, setConfirmarDesligar] = useState(false);

  const recarregar = async () => {
    setCarregando(true);
    try { setLigado(await fatorTotpConfirmado()); } catch { setLigado(null); } finally { setCarregando(false); }
  };
  useEffect(() => { recarregar(); }, []);

  const comecar = async () => {
    setOcupado(true);
    try {
      // apaga tentativas antigas não confirmadas (senão o Supabase recusa um novo cadastro com o mesmo nome)
      const { data } = await supabase.auth.mfa.listFactors();
      for (const f of data?.all ?? []) if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data: novo, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'SOBRE MÍDIA', issuer: 'SOBRE MÍDIA' });
      if (error || !novo) throw error ?? new Error('sem resposta');
      setCadastro({ factorId: novo.id, qr: novo.totp.qr_code, segredo: novo.totp.secret });
      setCodigo('');
    } catch {
      toast.error('Não foi possível iniciar o 2FA. Tente de novo.');
    } finally {
      setOcupado(false);
    }
  };

  const confirmar = async () => {
    if (!cadastro) return;
    if (!codigoValido(codigo)) { toast.error('Digite os 6 números do app.'); return; }
    setOcupado(true);
    try {
      await conferirCodigo(cadastro.factorId, codigo);
      toast.success('Verificação em duas etapas ligada.');
      setCadastro(null);
      await recarregar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Código incorreto.');
      setCodigo('');
    } finally {
      setOcupado(false);
    }
  };

  const cancelar = async () => {
    const id = cadastro?.factorId;
    setCadastro(null);
    if (id) await supabase.auth.mfa.unenroll({ factorId: id }).catch(() => undefined); // não deixa cadastro pela metade
  };

  const desligar = async () => {
    if (!ligado) return;
    setOcupado(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: ligado.id });
      if (error) throw error;
      toast.success('Verificação em duas etapas desligada.');
      setConfirmarDesligar(false);
      await recarregar();
    } catch {
      toast.error('Não foi possível desligar. Saia, entre de novo com o código e tente outra vez.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Card className="glass" data-testid="cartao-2fa">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-primary" />
          Verificação em duas etapas (2FA)
        </CardTitle>
        <CardDescription>Além da senha, o login pede um código do app autenticador do seu celular.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {carregando ? (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        ) : ligado ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-medium text-success">
              <ShieldCheck className="h-5 w-5" /> Ligada nesta conta
            </div>
            {confirmarDesligar ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">Desligar deixa a conta só com a senha. Confirma?</span>
                <Button variant="destructive" size="sm" onClick={desligar} disabled={ocupado}>Sim, desligar</Button>
                <Button variant="outline" size="sm" onClick={() => setConfirmarDesligar(false)}>Cancelar</Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setConfirmarDesligar(true)}>Desligar 2FA</Button>
            )}
          </div>
        ) : cadastro ? (
          <div className="space-y-4">
            <ol className="list-decimal pl-5 text-sm space-y-1">
              <li>No celular, abra o Google Authenticator (ou Microsoft Authenticator / Authy).</li>
              <li>Toque em “+” e escaneie o QR code abaixo.</li>
              <li>Digite aqui o código de 6 números que aparecer no app.</li>
            </ol>
            <img src={cadastro.qr} alt="QR code do 2FA" className="h-48 w-48 rounded-lg bg-white p-2" />
            <p className="text-xs text-muted-foreground break-all">
              Sem câmera? Digite esta chave no app: <code className="font-mono">{cadastro.segredo}</code>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                aria-label="Código de 6 números"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-36 text-center text-lg tracking-widest"
                placeholder="000000"
              />
              <Button onClick={confirmar} disabled={ocupado}>Confirmar e ligar</Button>
              <Button variant="ghost" onClick={cancelar} disabled={ocupado}>Cancelar</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Desligada. Recomendado para contas de dono e administrador.</p>
            <Button onClick={comecar} disabled={ocupado}>
              {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Ligar verificação em duas etapas'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
