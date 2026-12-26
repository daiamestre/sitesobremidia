import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Search,
  Bell,
  Plus,
  Briefcase,
  Loader2,
  CheckCircle2,
  Inbox,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCrmSession } from '../contexts/CrmSessionContext';
import { useCentralUnread, centralUnreadKey } from '@/hooks/useCentral';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { centralService } from '@/services/central.service';
import { cn } from '@/lib/utils';
import { areaDoCrm } from '@/lib/areaDoCrm';
import { useRbac } from '@/hooks/useRbac';
import { formatDateTime } from '@/utils/formatters';
import { AvatarCabecalho } from '@/components/perfil/AvatarCabecalho';

interface CrmHeaderProps {
  /** Abre o menu por cima do conteúdo (telas abaixo de 1280 px). */
  onMenuClick?: () => void;
  /** Recolhe/abre o menu fixo (computador, 1280 px ou mais). */
  onToggleSidebar?: () => void;
  sidebarCollapsed?: boolean;
}

export function CrmHeader({ onMenuClick, onToggleSidebar, sidebarCollapsed = false }: CrmHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { userInitials, userName } = useCrmSession();
  const { total: totalNaoLidas } = useCentralUnread();

  const { isOwner, isAdmin } = useRbac();
  const basePath = areaDoCrm(location.pathname, isOwner || isAdmin);
  const centralPath = `${basePath}/central`;

  const { data: recentes, isLoading: loadingRecentes } = useQuery({
    queryKey: ['central-recentes'],
    // F-167: o sino mostra só o que ainda não foi lido; lido ou dispensado some daqui.
    queryFn: () => centralService.listarNotificacoes({ itensPorPagina: 8, status: 'NAO_LIDA' }),
    staleTime: 20000,
  });
  const qc = useQueryClient();
  const atualizarAvisos = () => {
    qc.invalidateQueries({ queryKey: ['central-recentes'] });
    qc.invalidateQueries({ queryKey: ['central-feed'] });
    qc.invalidateQueries({ queryKey: centralUnreadKey });
  };

  return (
    <header className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4">
      {/* Left Title & Mobile Brand */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {onMenuClick && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onMenuClick}
            aria-label="Abrir menu"
            className="xl:hidden text-slate-300 hover:text-white hover:bg-white/10 flex-shrink-0 h-9 w-9"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Abrir menu lateral' : 'Recolher menu lateral'}
            title={sidebarCollapsed ? 'Abrir menu lateral' : 'Recolher menu lateral'}
            aria-expanded={!sidebarCollapsed}
            className="hidden xl:inline-flex text-slate-300 hover:text-white hover:bg-white/10 flex-shrink-0 h-9 w-9"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </Button>
        )}
        {/* F-134: círculo do perfil (foto ou iniciais) logo depois do botão de menu */}
        <AvatarCabecalho nomeDaSessao={userName} iniciaisDaSessao={userInitials} />
        <div className="md:hidden flex-shrink-0">
          {/* F-470: logo na proporção da foto de perfil, para o cabeçalho ficar baixo */}
          <Logo size="sm" className="[&_img]:h-9" />
        </div>
        <div className="hidden md:flex items-center gap-2">
          <div className="p-2 rounded-xl bg-primary/10 border border-primary/20 text-primary">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-white text-lg leading-none">CRM Comercial</h1>
            <p className="text-xs text-slate-400 mt-0.5">Gestão de Vendas & Clientes</p>
          </div>
        </div>
      </div>

      {/* Center Search Bar */}
      <div className="flex-1 max-w-md hidden sm:block">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="text"
            placeholder="Pesquisar clientes, propostas ou CNPJ..."
            className="pl-10 bg-slate-900/80 border-white/10 text-white placeholder:text-slate-500 rounded-xl h-10 text-sm focus:border-primary/60 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Notificações — Sino Global conectado à Central (dados reais + realtime) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative text-slate-300 hover:text-white hover:bg-white/10 rounded-xl"
              aria-label={`Notificações${totalNaoLidas > 0 ? ` (${totalNaoLidas} não lidas)` : ''}`}
            >
              <Bell className="h-5 w-5" />
              {totalNaoLidas > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-slate-950">
                  {totalNaoLidas > 99 ? '99+' : totalNaoLidas}
                </span>
              ) : (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-slate-600 rounded-full ring-2 ring-slate-950" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-slate-950 border-white/10 text-white rounded-xl p-2">
            <DropdownMenuLabel className="font-bold text-sm flex items-center justify-between">
              <span>Central de Comunicação</span>
              {totalNaoLidas > 0 && (
                <span className="text-[10px] text-primary font-semibold">{totalNaoLidas} não lidas</span>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/10" />

            {loadingRecentes ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : recentes && recentes.length > 0 ? (
              recentes.slice(0, 5).map((n) => (
                <DropdownMenuItem
                  key={n.id}
                  className="p-3 text-xs focus:bg-slate-900 focus:text-white rounded-lg cursor-pointer flex flex-col items-start gap-1"
                  onClick={async () => {
                    await centralService.marcarComoLida(n.id);
                    atualizarAvisos();
                    navigate(centralPath);
                  }}
                >
                  <div className="flex items-center gap-2 w-full">
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full flex-shrink-0',
                        n.status_notificacao === 'NAO_LIDA' ? 'bg-primary' : 'bg-slate-600'
                      )}
                    />
                    <p className={cn('font-bold text-white', n.status_notificacao === 'LIDA' && 'text-slate-400 font-semibold')}>
                      {n.titulo}
                    </p>
                    {n.prioridade === 'CRITICO' && (
                      <span className="ml-auto text-[9px] font-bold text-red-400 border border-red-500/40 rounded px-1">CRÍTICO</span>
                    )}
                    <button
                      type="button"
                      data-testid="dispensar-notificacao"
                      aria-label="Excluir aviso (já li)"
                      title="Excluir aviso (já li)"
                      className={cn('rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white', n.prioridade === 'CRITICO' ? '' : 'ml-auto')}
                      onClick={async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        await centralService.dispensarNotificacoes([n.id]);
                        atualizarAvisos();
                      }}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                  <p className="text-slate-400 line-clamp-1 w-full pl-4">{n.mensagem}</p>
                  <span className="text-[10px] text-primary mt-0.5 pl-4">{formatDateTime(n.created_at)}</span>
                </DropdownMenuItem>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                <Inbox className="h-6 w-6 mx-auto mb-2 opacity-40" />
                Nenhuma notificação no momento.
              </div>
            )}

            <DropdownMenuSeparator className="bg-white/10" />
            <DropdownMenuItem
              className="text-xs font-semibold text-primary justify-center py-2 focus:bg-slate-900 rounded-lg cursor-pointer"
              onClick={() => navigate(centralPath)}
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-2" />
              Abrir Central de Comunicação
            </DropdownMenuItem>
            {totalNaoLidas > 0 && (
              <DropdownMenuItem
                className="text-xs text-slate-300 justify-center py-2 focus:bg-slate-900 rounded-lg cursor-pointer"
                onClick={async () => { await centralService.dispensarNotificacoes(); atualizarAvisos(); }}
              >
                Excluir todas (já li)
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* MAIN TOP RIGHT BUTTON: + Novo Cliente — responsivo */}
        <Button
          onClick={() => navigate(`${basePath}/clientes/novo`)}
          size="lg"
          className="gradient-primary glow-primary font-bold text-sm px-3 sm:px-5 py-2.5 h-9 sm:h-10 rounded-xl shadow-xl transition-all duration-300 hover:scale-105 gap-1.5 sm:gap-2 flex-shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">+ Novo Cliente</span>
          <span className="sm:hidden">Novo</span>
        </Button>
      </div>
    </header>
  );
}