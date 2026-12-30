import { useEffect, useRef, type ReactNode } from 'react';

/** altura do cabeçalho do site + um respiro (px): onde a prévia para quando o cabeçalho está na tela */
const ALTO = 76;
const CLASSE = 'sem-cabecalho';
const MOSTRAR = 'previa:mostrar-abaixo';

/** põe um quadro logo abaixo da prévia presa, inteiro à vista (F-505) */
export function mostrarAbaixoDaPrevia(quadro: HTMLElement | null) {
  if (quadro) window.dispatchEvent(new CustomEvent(MOSTRAR, { detail: quadro }));
}

/**
 * F-498/F-500 (pedidos do dono): a prévia fica presa e o que rola passa por BAIXO dela, sem nada aparecer acima.
 * No celular, descendo a página o cabeçalho sobe e some e a prévia vai até o topo, do MESMO tamanho.
 * F-508 (pedido do dono): o cabeçalho só volta no topo de tudo, em "Formato da tela"; enquanto a pessoa edita, nunca aparece.
 */
export function PreviaPresa({ children }: { children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const antes = new WeakMap<object, number>();
    const semCabecalho = (sim: boolean) => {
      document.body.classList.toggle(CLASSE, sim);
      el.style.top = sim ? 'env(safe-area-inset-top, 0px)' : `${ALTO}px`;
    };
    const presa = () => {
      const topo = parseFloat(getComputedStyle(el).top) || 0;
      el.dataset.presa = String(el.getBoundingClientRect().top <= topo + 1);
    };
    const rolou = (ev: Event) => {
      const alvo = ev.target instanceof Element && ev.target !== document.documentElement ? ev.target : null;
      if (alvo && !alvo.contains(el)) return; // carrosséis e listas de dentro não mexem no cabeçalho
      if (window.innerWidth < 640) {
        const quem = alvo ?? document.documentElement;
        // o elástico do iPhone passa do começo e do fim: não conta como rolar
        const y = Math.min(Math.max(alvo ? alvo.scrollTop : window.scrollY, 0), Math.max(0, quem.scrollHeight - (alvo ? alvo.clientHeight : window.innerHeight)));
        const era = antes.get(quem) ?? 0;
        if (y <= 4) { semCabecalho(false); antes.set(quem, y); }
        // F-508: subir no meio da edição NÃO traz o cabeçalho
        else if (Math.abs(y - era) >= 8) { if (y > era) semCabecalho(true); antes.set(quem, y); }
      }
      presa();
    };
    const mostrar = (ev: Event) => {
      const quadro = (ev as CustomEvent<HTMLElement>).detail;
      if (window.innerWidth >= 640 || !quadro?.isConnected) return;
      let quem: HTMLElement = document.documentElement;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) { quem = p; break; }
      }
      semCabecalho(true);
      quem.scrollTop += quadro.getBoundingClientRect().top - el.offsetHeight - 8;
      antes.set(quem, quem.scrollTop); // esta descida não conta como o dedo rolando
      presa();
    };
    const mudou = () => { if (window.innerWidth >= 640) semCabecalho(false); presa(); };
    semCabecalho(false);
    presa();
    window.addEventListener('scroll', rolou, { passive: true, capture: true });
    window.addEventListener('resize', mudou);
    window.addEventListener(MOSTRAR, mostrar);
    return () => {
      window.removeEventListener('scroll', rolou, { capture: true });
      window.removeEventListener('resize', mudou);
      window.removeEventListener(MOSTRAR, mostrar);
      document.body.classList.remove(CLASSE);
    };
  }, []);
  return (
    <div ref={caixa} style={{ top: ALTO, transition: 'top .2s' }} data-testid="previa-presa"
      className="sticky z-10 self-start rounded-xl bg-[#140632] py-1 before:pointer-events-none before:absolute before:-inset-x-px before:-top-[140px] before:-z-10 before:hidden before:h-[156px] before:bg-[#140632] data-[presa=true]:before:block sm:before:!hidden">
      {children}
    </div>
  );
}
