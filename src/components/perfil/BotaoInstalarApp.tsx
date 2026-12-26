import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';

const APP_ABERTO = '(display-mode: standalone)';

/**
 * Botão amarelo "Instalar App". Pedido do dono (26/12/2026): só existe dentro
 * do sistema, depois do cadastro; na tela inicial do site ele não aparece.
 * Some quando o sistema já está aberto como aplicativo instalado.
 */
export function BotaoInstalarApp({ recolhido = false, onClick, className }: {
  recolhido?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const [instalado, setInstalado] = useState(false);
  useEffect(() => {
    setInstalado(window.matchMedia?.(APP_ABERTO)?.matches ?? false);
  }, []);
  if (instalado) return null;

  return (
    <Link
      to="/install"
      onClick={onClick}
      title="Instalar App"
      aria-label="Instalar App"
      data-testid="instalar-app"
      className={cn(
        'flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#FFD400] px-3 py-2 text-sm font-bold text-[#1a0b3d] transition-colors hover:bg-[#ffe04d]',
        recolhido && 'px-0',
        className,
      )}
    >
      <Smartphone className="h-5 w-5 flex-shrink-0" />
      {!recolhido && <span>Instalar App</span>}
    </Link>
  );
}
