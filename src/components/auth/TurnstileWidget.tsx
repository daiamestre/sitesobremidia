import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

// F-402: captcha Cloudflare Turnstile (modo Managed + interaction-only):
// gente comum não vê nada; só quem parece robô recebe o desafio.
const SITE_KEY = '0x4AAAAAAGwX6PLF2vL1ge1n';
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
}
declare global {
  interface Window { turnstile?: TurnstileApi }
}

/** Captcha só no site publicado; em localhost e nos testes fica desligado. */
export function captchaAtivo(): boolean {
  if (import.meta.env.DEV || import.meta.env.MODE === 'test') return false;
  if (typeof window === 'undefined') return false;
  return !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
}

let carregando: Promise<void> | null = null;
function carregarScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!carregando) {
    carregando = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT_URL;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { carregando = null; reject(new Error('turnstile')); };
      document.head.appendChild(s);
    });
  }
  return carregando;
}

export interface TurnstileHandle { reset: () => void }

interface Props {
  acao: 'login' | 'cadastro';
  onToken: (token: string | null) => void;
}

export const TurnstileWidget = forwardRef<TurnstileHandle, Props>(({ acao, onToken }, ref) => {
  const caixa = useRef<HTMLDivElement>(null);
  const idWidget = useRef<string | null>(null);
  const aviso = useRef(onToken);
  aviso.current = onToken;

  useImperativeHandle(ref, () => ({
    reset: () => {
      aviso.current(null);
      if (idWidget.current && window.turnstile) window.turnstile.reset(idWidget.current);
    },
  }));

  useEffect(() => {
    if (!captchaAtivo()) return;
    let vivo = true;
    carregarScript()
      .then(() => {
        if (!vivo || !caixa.current || !window.turnstile) return;
        idWidget.current = window.turnstile.render(caixa.current, {
          sitekey: SITE_KEY,
          action: acao,
          appearance: 'interaction-only',
          language: 'pt-br',
          'refresh-expired': 'auto',
          callback: (t: string) => aviso.current(t),
          'expired-callback': () => aviso.current(null),
          'error-callback': () => aviso.current(null),
        });
      })
      .catch(() => aviso.current(null));
    return () => {
      vivo = false;
      if (idWidget.current && window.turnstile) window.turnstile.remove(idWidget.current);
      idWidget.current = null;
    };
  }, [acao]);

  if (!captchaAtivo()) return null;
  return <div ref={caixa} className="flex justify-center empty:hidden" />;
});
TurnstileWidget.displayName = 'TurnstileWidget';
