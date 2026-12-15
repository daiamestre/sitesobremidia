import { CampoDeSenha } from '@/components/auth/CampoDeSenha';
import { registrarLembrarAcesso } from '@/lib/lembrarAcesso';
import { useEffect, useRef, useState } from 'react';
import { TurnstileWidget, type TurnstileHandle } from '@/components/auth/TurnstileWidget';
import { Link, useNavigate } from 'react-router-dom';
import { podeAcessarPortal, rotuloPortal, areaDoPerfil, loginDoPerfil, type PortalEntrada } from '@/lib/portalAccess';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { accessRequestService } from '@/services/accessRequest.service';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Mail, Lock, ArrowLeft, Loader2, Briefcase, ShieldCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function RepresentantesAuth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  // F-402: tokens do captcha (cada um vale uma tentativa)
  const [tokenLogin, setTokenLogin] = useState<string | null>(null);
  const [tokenCadastro, setTokenCadastro] = useState<string | null>(null);
  const captchaLogin = useRef<TurnstileHandle>(null);
  const captchaCadastro = useRef<TurnstileHandle>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [isEnviandoReset, setIsEnviandoReset] = useState(false);
  const [resetEnviado, setResetEnviado] = useState(false);

  // States para Solicitação de Cadastro
  const [regNome, setRegNome] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regTelefone, setRegTelefone] = useState('');
  const [regCidade, setRegCidade] = useState('');
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();
  const { signIn, signUp, user, isApproved, solicitacaoStatus, perfilNome, usuario } = useAuth();

  /** F-204: porta errada → aviso e ida automática para a porta certa do perfil (que leva direto para a área dele). */
  const irParaPortaCerta = (perfil: string | null | undefined) => {
    const area = areaDoPerfil(perfil, !!usuario?.is_owner);
    toast({
      title: `Esta conta entra pelo ${rotuloPortal(area === 'TODAS' ? 'CORPORATIVO' : area)}`,
      description: 'Levando você para a sua área de acesso.',
    });
    navigate(loginDoPerfil(perfil, !!usuario?.is_owner), { replace: true });
  };

  // Sessão já aberta: o Representante (e o dono/ADM) vai direto para o painel; os outros perfis, para a porta deles.
  useEffect(() => {
    if (!user || !isApproved || (solicitacaoStatus !== 'APPROVED' && solicitacaoStatus !== 'ACTIVE') || !perfilNome) return;
    if (podeAcessarPortal('REPRESENTANTES', perfilNome)) {
      navigate('/representantes/dashboard', { replace: true });
    } else {
      irParaPortaCerta(perfilNome);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isApproved, solicitacaoStatus, perfilNome]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({
        title: 'Campos Obrigatórios',
        description: 'Digite o e-mail e a senha para entrar no sistema.',
        variant: 'destructive',
      });
      return;
    }
    setIsLoading(true);

    const { error, status, role, routeRedirect } = await signIn(email, password, tokenLogin);
    setIsLoading(false);
    captchaLogin.current?.reset();

    if (error) {
      toast({
        title: 'Acesso Negado',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }

    if (status !== 'APPROVED') {
      toast({
        title: 'Acesso Não Liberado',
        description: 'Sua conta está PENDENTE de aprovação do administrador (sobremidiadesigner@gmail.com).',
        variant: 'destructive',
      });
      return;
    }

    // VALIDAÇÃO DA PORTA DE ENTRADA × PERFIL REAL (RBAC do banco)
    const portal: PortalEntrada = 'REPRESENTANTES';
    if (!podeAcessarPortal(portal, role)) {
      registrarLembrarAcesso(rememberMe);
      irParaPortaCerta(role); // F-204: porta errada → porta certa
      return;
    }

    registrarLembrarAcesso(rememberMe);
    toast({
      title: 'Bem-vindo ao sistema!',
      description: 'Acesso liberado com sucesso.',
    });
    navigate(routeRedirect || '/representantes/dashboard', { replace: true });
  };

  const handleCreateRequest = async () => {
    if (!regNome || !regEmail || !regPassword) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Informe seu nome, e-mail corporativo e crie uma senha para sua conta.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmittingReg(true);
    // 1. Cria conta de usuário real no Supabase Auth
    const { error: signUpError, data: authData } = await signUp(regEmail, regPassword, regNome, 'REPRESENTANTE COMERCIAL', tokenCadastro);
    captchaCadastro.current?.reset();
    if (signUpError) {
      setIsSubmittingReg(false);
      toast({
        title: 'Erro de Cadastro',
        description: signUpError.message,
        variant: 'destructive',
      });
      return;
    }

    // 2. Registra solicitação oficial com status PENDING no banco
    const result = await accessRequestService.createRequest({
      tipoAcesso: 'REPRESENTANTE',
      nomeUsuario: regNome,
      emailUsuario: regEmail,
      telefone: regTelefone,
      dadosCadastro: { cidade: regCidade },
      authUserId: authData?.user?.id,
    });
    setIsSubmittingReg(false);

    if (result.success) {
      setDialogOpen(false);
      toast({
        title: 'Cadastro Recebido com Sucesso!',
        description: 'Um e-mail de confirmação foi disparado. Seu status inicial é PENDING aguardando aprovação pelo administrador (sobremidiadesigner@gmail.com).',
      });
      setRegNome('');
      setRegEmail('');
      setRegPassword('');
      setRegTelefone('');
      setRegCidade('');
    } else {
      toast({
        title: 'Erro na Solicitação',
        description: result.error || 'Falha ao solicitar cadastro.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Dynamic Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/15 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/15 rounded-full blur-[120px]" />
      </div>

      {/* Voltar para página inicial */}
      <div className="w-full max-w-md mb-4 z-10 flex justify-start">
        <Link to="/">
          <Button variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-white/5 gap-2 px-3">
            <ArrowLeft className="h-4 w-4" />
            Voltar para a página inicial
          </Button>
        </Link>
      </div>

      {/* Card de Login do Representante */}
      <Card style={{ maxWidth: '28rem' }} className="w-full max-w-md border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl animate-fade-in relative z-10 rounded-2xl">
        <CardHeader className="text-center pb-6">
          <div className="flex flex-col items-center mb-4">
            <img 
              src="/logo-3d.png" 
              alt="SOBRE MÍDIA" 
              className="h-20 sm:h-24 w-auto object-contain mb-3 drop-shadow-md hover:scale-105 transition-transform duration-300 pointer-events-none select-none" 
            />
          </div>
          <div className="inline-flex items-center gap-2 justify-center px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-2">
            <Briefcase className="h-3.5 w-3.5" />
            Área do Representante
          </div>
          <CardTitle className="text-2xl sm:text-3xl font-display font-extrabold text-white">
            Área do Representante
          </CardTitle>
          <CardDescription className="text-slate-300 text-sm mt-1">
            Faça login para acessar o CRM Comercial.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Campo Email */}
            <div className="space-y-2">
              <Label htmlFor="rep-email" className="text-slate-200 font-medium text-sm">
                E-mail
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="rep-email"
                  type="email"
                  placeholder="seu.email@empresa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-slate-950/60 border-white/10 text-white placeholder:text-slate-500 focus:border-primary/60 focus:ring-primary/20 rounded-xl h-11"
                  required
                />
              </div>
            </div>

            {/* Campo Senha */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="rep-password" className="text-slate-200 font-medium text-sm">
                  Senha
                </Label>
                
                {/* Link Esqueci Minha Senha */}
                <Dialog>
                  <DialogTrigger asChild>
                    <button type="button" className="text-xs text-primary hover:underline font-medium">
                      Esqueci minha senha
                    </button>
                  </DialogTrigger>
                  <DialogContent className="bg-slate-950 border border-white/10 text-white rounded-2xl">
                    <DialogHeader>
                      <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-primary" />
                        Recuperação de Senha
                      </DialogTitle>
                      <DialogDescription className="text-slate-300 pt-2">
                        Informe seu e-mail de login. Sua solicitação será analisada pelo
                        administrador — nenhuma senha é alterada automaticamente.
                      </DialogDescription>
                    </DialogHeader>
                    {resetEnviado ? (
                      <div className="space-y-3 pt-2 text-center">
                        <ShieldCheck className="h-10 w-10 text-emerald-500 mx-auto" />
                        <p className="text-sm text-slate-200">
                          Solicitação registrada! Aguarde a autorização do administrador.
                          Após aprovada, você receberá uma senha temporária.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4 pt-2">
                        <Input
                          type="email"
                          placeholder="seu.email@empresa.com"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          className="bg-slate-900 border-white/10 text-white"
                        />
                        <Button
                          className="w-full gradient-primary glow-primary font-bold"
                          disabled={isEnviandoReset || !resetEmail.trim()}
                          onClick={async () => {
                            setIsEnviandoReset(true);
                            try {
                              const { error } = await supabase.rpc('solicitar_reset_senha', {
                                p_email: resetEmail.trim(),
                              });
                              if (error) throw new Error(error.message);
                              setResetEnviado(true);
                            } catch (err: any) {
                              toast({
                                title: 'Erro ao registrar solicitação',
                                description: err?.message || 'Tente novamente.',
                                variant: 'destructive',
                              });
                            } finally {
                              setIsEnviandoReset(false);
                            }
                          }}
                        >
                          {isEnviandoReset ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Enviando...
                            </>
                          ) : (
                            'Solicitar redefinição'
                          )}
                        </Button>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>
              </div>

              <CampoDeSenha
                id="rep-password"
                value={password}
                onChange={setPassword}
                iconClassName="left-3.5 text-slate-400"
                className="bg-slate-950/60 border-white/10 text-white placeholder:text-slate-500 focus:border-primary/60 focus:ring-primary/20 rounded-xl h-11"
                required
              />
            </div>

            {/* Checkbox Lembrar acesso */}
            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="remember-me"
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(checked === true)}
                className="border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <Label
                htmlFor="remember-me"
                className="text-xs sm:text-sm text-slate-300 font-normal cursor-pointer select-none"
              >
                Lembrar acesso
              </Label>
            </div>

            <TurnstileWidget ref={captchaLogin} acao="login" onToken={setTokenLogin} />
            {/* Botão Principal Entrar */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full gradient-primary glow-primary font-bold text-base h-12 rounded-xl transition-all duration-300 hover:scale-[1.02] shadow-xl"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Acessando...
                </>
              ) : (
                'Entrar'
              )}
            </Button>
          </form>

          {/* Link Secundário: Solicitar Cadastro */}
          <div className="pt-2 border-t border-white/10 text-center">
            <p className="text-xs text-slate-400 mb-2">Ainda não é um Representante Parceiro?</p>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <button type="button" className="text-sm text-primary font-semibold hover:underline">
                  Solicitar Cadastro
                </button>
              </DialogTrigger>
              <DialogContent className="bg-slate-950 border border-white/10 text-white rounded-2xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-primary" />
                    Seja um Representante Comercial
                  </DialogTitle>
                  <DialogDescription className="text-slate-300 pt-2">
                    A expansão da rede Sobre Mídia conta com parceiros e representantes em todo o Brasil. Preencha seus dados para receber nossa proposta de parceria.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 pt-2">
                  <Input 
                    placeholder="Nome Completo" 
                    value={regNome}
                    onChange={(e) => setRegNome(e.target.value)}
                    className="bg-slate-900 border-white/10 text-white" 
                  />
                  <Input 
                    placeholder="E-mail Corporativo" 
                    type="email" 
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="bg-slate-900 border-white/10 text-white" 
                  />
                  <CampoDeSenha
                    id="rep-reg-password"
                    value={regPassword}
                    onChange={setRegPassword}
                    placeholder="Senha de Acesso (mínimo 8 caracteres)"
                    autoComplete="new-password"
                    comIcone={false}
                    className="bg-slate-900 border-white/10 text-white"
                  />
                  <Input 
                    placeholder="Telefone / WhatsApp" 
                    value={regTelefone}
                    onChange={(e) => setRegTelefone(e.target.value)}
                    className="bg-slate-900 border-white/10 text-white" 
                  />
                  <Input 
                    placeholder="Cidade / Estado de Atuação" 
                    value={regCidade}
                    onChange={(e) => setRegCidade(e.target.value)}
                    className="bg-slate-900 border-white/10 text-white" 
                  />
                  <TurnstileWidget ref={captchaCadastro} acao="cadastro" onToken={setTokenCadastro} />
                  <Button
                    disabled={isSubmittingReg}
                    className="w-full gradient-primary glow-primary font-bold mt-2"
                    onClick={handleCreateRequest}
                  >
                    {isSubmittingReg ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Enviando solicitação...
                      </>
                    ) : (
                      'Enviar Solicitação de Parceria'
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
