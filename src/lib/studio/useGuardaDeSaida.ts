import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/** F-520: qualquer saída da edição (link, menu, voltar do aparelho) passa pela mesma pergunta */
export function useGuardaDeSaida(ativa: boolean, perguntar: (seguir: () => void) => void) {
  const local = useLocation();
  const navegar = useNavigate();
  const agora = useRef({ ativa, perguntar, navegar, caminho: local.pathname });
  agora.current = { ativa, perguntar, navegar, caminho: local.pathname };
  const idx = useRef(0);
  const liberado = useRef(false);
  const voltando = useRef<(() => void) | null>(null);
  useEffect(() => { idx.current = window.history.state?.idx ?? 0; }, [local]);
  useEffect(() => {
    const fica = (u: { pathname: string; search: string }) => u.pathname === agora.current.caminho && new URLSearchParams(u.search).has('modelo');
    const clique = (e: MouseEvent) => {
      if (!agora.current.ativa || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const u = new URL(a.href, window.location.href);
      if (u.origin !== window.location.origin || fica(u)) return;
      e.preventDefault(); e.stopPropagation();
      agora.current.perguntar(() => agora.current.navegar(u.pathname + u.search + u.hash));
    };
    // o voltar do aparelho já mudou o endereço: desfaz, pergunta e só então vai
    const voltou = (e: PopStateEvent) => {
      if (voltando.current) { e.stopImmediatePropagation(); const f = voltando.current; voltando.current = null; f(); return; }
      if (liberado.current) { liberado.current = false; return; }
      if (!agora.current.ativa || fica(window.location)) return;
      const delta = idx.current - (window.history.state?.idx ?? idx.current - 1);
      if (!delta) return;
      e.stopImmediatePropagation();
      voltando.current = () => agora.current.perguntar(() => { liberado.current = true; window.history.go(-delta); });
      window.history.go(delta);
    };
    const fechando = (e: BeforeUnloadEvent) => { if (agora.current.ativa) { e.preventDefault(); e.returnValue = ''; } };
    document.addEventListener('click', clique, true);
    window.addEventListener('popstate', voltou, true);
    window.addEventListener('beforeunload', fechando);
    return () => { document.removeEventListener('click', clique, true); window.removeEventListener('popstate', voltou, true); window.removeEventListener('beforeunload', fechando); };
  }, []);
}
