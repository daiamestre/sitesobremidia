import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Loader2, MailCheck } from 'lucide-react';
import { CampoDeSenha } from '@/components/auth/CampoDeSenha';
import { TurnstileWidget, captchaAtivo, type TurnstileHandle } from '@/components/auth/TurnstileWidget';
import { TvAnimada } from '@/components/studioai/CardsUpgrade';
import { cadastrarComCaptcha } from '@/services/turnstile.service';
import { reais, studioPlano } from '@/services/studioPlano.service';

const MODELOS = [
  { id: 'oferta-relampago', nome: 'Oferta relâmpago' }, { id: 'encarte-explosivo', nome: 'Encarte explosivo' },
  { id: 'explosao-de-fogo', nome: 'Explosão de fogo' }, { id: 'festa-de-ofertas', nome: 'Festa de ofertas' },
];
const ENTRAR = '/auth?tab=login&role=anunciantes&redirect=/studio';
const campo = 'h-12 w-full rounded-xl border border-white/20 bg-[#0b0320] px-4 text-base text-white placeholder:text-slate-400 focus:border-[#FFD400] focus:outline-none focus:ring-2 focus:ring-[#FFD400]/40';

/** F-491: página pública do Studio (produto 1), com cadastro próprio. O valor vem do banco. */
export default function CriarContaStudio() {
  const precos = useQuery({ queryKey: ['studio-precos'], queryFn: studioPlano.precos, staleTime: 300_000 });
  const captcha = useRef<TurnstileHandle>(null);
  const [token, setToken] = useState<string | null>(null);
  const [f, setF] = useState({ nome: '', loja: '', whatsapp: '', email: '', senha: '' });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState(false);
  useEffect(() => { document.title = 'Sobre Mídia Studio: vídeos de oferta prontos para postar'; }, []);

  const mudar = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    const telefone = f.whatsapp.replace(/[^0-9]/g, '');
    if (telefone.length < 10 || telefone.length > 13) { setErro('Digite o WhatsApp com DDD.'); return; }
    if (f.senha.length < 8) { setErro('A senha precisa de pelo menos 8 caracteres.'); return; }
    if (captchaAtivo() && !token) { setErro('Confirme que você não é um robô.'); return; }
    setEnviando(true);
    try {
      const { error } = await cadastrarComCaptcha({
        token, email: f.email.trim().toLowerCase(), password: f.senha, fullName: f.nome.trim(), companyName: f.loja.trim() || f.nome.trim(),
        redirectTo: `${window.location.origin}/studio`, produto: 'STUDIO', telefone,
      });
      if (error) { setErro(error.message || 'Não foi possível criar a conta.'); captcha.current?.reset(); setToken(null); return; }
      setPronto(true);
      window.scrollTo({ top: 0 });
    } catch { setErro('Não foi possível criar a conta. Tente de novo.'); captcha.current?.reset(); setToken(null); } finally { setEnviando(false); }
  };

  const valor = precos.data ? reais(precos.data.studio) : null;
  return (
    <div className="min-h-dvh bg-[#160033] text-slate-100">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <img src="/logo-3d.png" alt="Sobre Mídia" className="h-12 w-auto" />
        <Link to={ENTRAR} className="rounded-lg px-3 py-2 text-sm font-semibold text-white underline-offset-4 hover:underline">Já tenho conta</Link>
      </header>

      {pronto ? (
        <main className="mx-auto max-w-xl px-5 py-16 text-center" data-testid="conta-criada">
          <MailCheck className="mx-auto h-14 w-14 text-[#FFD400]" />
          <h1 className="mt-5 text-3xl font-extrabold text-white">Confirme no seu e-mail</h1>
          <p className="mt-3 text-slate-200">Enviamos um link para <b>{f.email}</b>. Toque nele, entre com a sua senha e pague o PIX de {valor}. O Studio abre na hora.</p>
          <p className="mt-3 text-sm text-slate-300">Não chegou? Olhe também a caixa de spam.</p>
          <Link to={ENTRAR} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#FFD400] px-6 py-3 font-bold text-[#22004A]">Já confirmei, entrar<ArrowRight className="h-4 w-4" /></Link>
        </main>
      ) : (
        <main>
          <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-14 pt-6 lg:grid-cols-[1.15fr_1fr] lg:items-start">
            <div>
              <h1 className="max-w-[16ch] text-balance text-4xl font-extrabold leading-[1.05] text-white md:text-6xl">Sua oferta vira vídeo hoje</h1>
              <p className="mt-4 max-w-[52ch] text-lg text-[#e3d4ff]">Escolha o modelo, troque produto e preço, baixe e poste no Instagram, no Facebook e no WhatsApp.</p>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {MODELOS.map((m) => (
                  <figure key={m.id}>
                    <video src={`/studio/capas/modelo-video-${m.id}.mp4`} poster={`/studio/capas/modelo-video-${m.id}.jpg`} muted loop autoPlay playsInline preload="metadata" className="aspect-[9/16] w-full rounded-xl bg-black object-cover" />
                    <figcaption className="mt-1.5 text-sm text-slate-200">{m.nome}</figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <form onSubmit={enviar} className="space-y-3 rounded-2xl bg-[#2a0a5e] p-5 md:p-7" id="criar" data-testid="form-conta-studio">
              <p className="text-white"><span className="text-4xl font-extrabold">{valor ?? <Loader2 className="inline h-7 w-7 animate-spin" />}</span><span className="text-lg"> por mês, no PIX</span></p>
              <p className="pb-1 text-sm text-[#e3d4ff]">Cancele quando quiser.</p>
              <label className="block text-sm font-semibold">Seu nome<input required minLength={3} autoComplete="name" value={f.nome} onChange={(e) => mudar('nome')(e.target.value)} className={`${campo} mt-1`} /></label>
              <label className="block text-sm font-semibold">Nome da loja<input autoComplete="organization" value={f.loja} onChange={(e) => mudar('loja')(e.target.value)} className={`${campo} mt-1`} /></label>
              <label className="block text-sm font-semibold">WhatsApp com DDD<input required type="tel" inputMode="tel" autoComplete="tel" value={f.whatsapp} onChange={(e) => mudar('whatsapp')(e.target.value)} className={`${campo} mt-1`} /></label>
              <label className="block text-sm font-semibold">E-mail<input required type="email" autoComplete="email" value={f.email} onChange={(e) => mudar('email')(e.target.value)} className={`${campo} mt-1`} /></label>
              <div><label htmlFor="senha-studio" className="mb-1 block text-sm font-semibold">Crie uma senha</label>
                <CampoDeSenha id="senha-studio" value={f.senha} onChange={mudar('senha')} autoComplete="new-password" required minLength={8} className={`${campo} pl-10 pr-11`} /></div>
              <TurnstileWidget ref={captcha} acao="cadastro" onToken={setToken} />
              {erro && <p role="alert" className="rounded-lg bg-rose-500/20 p-3 text-sm text-rose-100">{erro}</p>}
              <button type="submit" disabled={enviando || precos.data?.aberto === false} className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#FFD400] py-3.5 text-lg font-extrabold text-[#22004A] transition hover:brightness-105 disabled:opacity-60">
                {enviando && <Loader2 className="h-5 w-5 animate-spin" />}Criar minha conta</button>
              <p className="text-xs text-slate-300">Você paga depois de confirmar o e-mail. Todo mês chega um PIX novo, com aviso antes do vencimento.</p>
            </form>
          </section>

          <section className="bg-[#22004A]">
            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-2">
              <div>
                <h2 className="text-3xl font-extrabold text-white">O que você faz no Studio</h2>
                <ul className="mt-5 space-y-3 text-[#e3d4ff]">
                  {['Vídeos e artes em pé e deitados, com movimento e som', 'Produtos recortados do catálogo do sistema', 'Textos, preços, cores e logo da sua loja', 'Projetos guardados para trocar só o preço na semana seguinte'].map((t) => (
                    <li key={t} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[#FFD400]" />{t}</li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center gap-6">
                <TvAnimada className="w-32 shrink-0" />
                <div>
                  <h2 className="text-3xl font-extrabold text-white">Quer uma TV na loja?</h2>
                  <p className="mt-3 text-[#e3d4ff]">Dentro do Studio você cria a sua tela{precos.data ? ` por mais ${reais(precos.data.tela)} por mês cada` : ''} e também pode anunciar em pontos parceiros, pagando o valor de cada tela.</p>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
