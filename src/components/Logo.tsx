import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Só o ícone (menu lateral recolhido). */
  iconOnly?: boolean;
}

// Logo oficial da SOBRE MÍDIA (dez/2026): nome 3D azul→rosa com o play "Sm" (public/logo-3d.png, 1774×887).
// Recolhido usa só o play (public/logo-icone.png).
export function Logo({ className, size = 'md', iconOnly = false }: LogoProps) {
  const alturas = { sm: 'h-14', md: 'h-16', lg: 'h-24' };

  return (
    <Link to="/" aria-label="SOBRE MÍDIA" className={cn('flex items-center hover:opacity-80 transition-opacity', className)}>
      {iconOnly ? (
        <img src="/logo-icone.png" alt="SOBRE MÍDIA" className="h-9 w-9 object-contain select-none" draggable={false} />
      ) : (
        <img src="/logo-3d.png" alt="SOBRE MÍDIA" className={cn(alturas[size], 'w-auto object-contain select-none')} draggable={false} />
      )}
    </Link>
  );
}
