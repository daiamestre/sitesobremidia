import { BotaoInstalarApp } from '@/components/perfil/BotaoInstalarApp';
import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { useCrmSession } from '../contexts/CrmSessionContext';
import { useCentralUnread } from '@/hooks/useCentral';
import { useRbac } from '@/hooks/useRbac';
import { useAuth } from '@/contexts/AuthContext';
import { corporateUsersService } from '@/services/corporateUsers.service';
import { 
  Home, 
  Tag,
  Users, 
  FileText, 
  FileCheck, 
  Tv, 
  MapPin, 
  Calendar, 
  DollarSign, 
  BarChart3, 
  Settings, 
  User, 
  LogOut,
  ChevronRight,
  Briefcase,
  Bell,
  ShieldCheck,
  UserCog,
  TrendingUp,
  Monitor,
  Store,
  Target,
  PenLine,
  Eye,
  Smartphone,
  Clapperboard, Bot, Map as MapIcon, ShieldAlert, Presentation, StickyNote, MessageCircle, Megaphone, Headphones } from 'lucide-react';
import { cn } from '@/lib/utils';
import { areaDoCrm } from '@/lib/areaDoCrm';

export function CrmSidebar({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean } = {}) {
  const location = useLocation();
  const { userName, userEmail, userInitials, userCargo, handleCrmLogout, isLoggingOut } = useCrmSession();
  const { total: totalNaoLidas } = useCentralUnread();
  const { isOwner, isAdmin } = useRbac();
  // Dono de verdade (usuarios.is_owner), mesmo se o perfil for ADMIN.
  const ehDono = !!useAuth().isOwner;
  const [minhasPermissoes, setMinhasPermissoes] = useState<string[]>([]);

  // Central de Acessos é delegada: visível apenas para OWNER ou quem possui
  // users.view delegado (ADMIN por perfil sem delegação não acessa a Central).
  useEffect(() => {
    let ativo = true;
    corporateUsersService
      .getMyPermissions()
      .then((p) => {
        if (ativo) setMinhasPermissoes(p);
      })
      .catch(() => {
        if (ativo) setMinhasPermissoes([]);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const podeVerCentralAcessos = isOwner || minhasPermissoes.includes('users.view');
  const podeVerDesempenhoRepresentantes = isOwner || minhasPermissoes.includes('representantes.view_performance');

  // Determine base path dynamically
  const basePath = areaDoCrm(location.pathname, isOwner || isAdmin);
  const isWorkspace = basePath === '/workspace';

  const navItems = [
    // Dashboard aponta para rotas existentes em CADA painel (corrige o 404 do
    // painel de representantes: /representantes/corporate não existe)
    { label: 'Dashboard', icon: Home, path: isWorkspace ? '/workspace/corporate' : '/representantes/dashboard' },
    // F-219: SOBRE MÍDIA Studio para todos os perfis (modelos, edição e criação com IA)
    { label: 'Sobre Mídia Studio', icon: Clapperboard, path: '/studio' },
    // F-223: agente com IA grátis (relatórios, cobranças com confirmação, oportunidades)
    { label: 'Trabalhar com IA', icon: Bot, path: '/dashboard/ia' },
    // GATE 6.7 — CLIENT TYPE GATE unificado: mesma porta para REPRESENTANTE/ADM/OWNER
    { label: 'Nova Prospecção', icon: Target, path: `${basePath}/clientes/novo` },
    // Gestor de Mídias Digital Signage (F-204: área do Gestor — no corporativo, só dono/ADM entram nela)
    ...(isWorkspace && (isOwner || isAdmin)
      ? [
          { label: 'Gestor de Mídias', icon: Monitor, path: '/dashboard' },
        ]
      : []),
    // Grupo Comercial (apenas no workspace corporativo): gestão de representantes
    // + desempenho real, integrada à Central de Acessos.
    ...(isWorkspace
      ? [
          { label: 'Comercial', header: true as const },
          { label: 'Representantes', icon: UserCog, path: '/workspace/representantes' },
          ...(podeVerDesempenhoRepresentantes
            ? [{ label: 'Desempenho', icon: TrendingUp, path: '/workspace/representantes/desempenho' }]
            : []),
        ]
      : []),
    { label: 'Clientes', icon: Users, path: `${basePath}/clientes` },
    { label: 'Propostas', icon: FileText, path: `${basePath}/propostas` },
    { label: 'Contratos', icon: FileCheck, path: `${basePath}/contratos` },
    { label: 'Assinaturas', icon: PenLine, path: `${basePath}/assinaturas` },
    { label: 'Campanhas', icon: Tv, path: `${basePath}/campanhas` },
    // Pontos de Exibição: /workspace/screens existe; no painel de representantes a rota é /representantes/pontos
    { label: 'Pontos de Exibição', icon: MapPin, path: isWorkspace ? '/workspace/screens' : '/representantes/pontos' },
    // Pontos Parceiros & Gestão de Contratos (OWNER / ADMIN)
    ...((isOwner || isAdmin)
      ? [
          // F-190: o que cada conta (gestor, anunciante, representante...) tem e faz
          ...(isWorkspace ? [{ label: 'Visão das Contas', icon: Eye, path: '/workspace/contas' }] : []),
          ...(isWorkspace ? [{ label: 'Pontos Parceiros', icon: Store, path: '/workspace/pontos-parceiros' }] : []),
          // F-200: launcher Sobre Mídia dos aparelhos
          ...(isWorkspace ? [{ label: 'Launcher', icon: Smartphone, path: '/workspace/launcher' }] : []),
          { label: 'Gestão de Contratos', icon: ShieldCheck, path: '/workspace/admin/contratos' },
          // F-166: valor da mídia por anunciante e mídias grátis
          ...(isWorkspace ? [{ label: 'Valor da Mídia para Anunciantes', icon: Tag, path: '/workspace/valor-midias' }] : []),
        ]
      : []),
    { label: 'Agenda', icon: Calendar, path: `${basePath}/agenda` },
    { label: 'Financeiro', icon: DollarSign, path: `${basePath}/financeiro` },
    ...(isOwner || isAdmin ? [{ label: 'Central de Cobranças', icon: DollarSign, path: `${basePath}/financeiro/cobrancas` }] : []),
    { label: 'BI & Relatórios', icon: BarChart3, path: `${basePath}/bi` },
    // MENSAGENS: entra logo abaixo de BI & Relatórios em todos os painéis
    { label: 'Mensagens', icon: Bell, path: `${basePath}/central`, badge: totalNaoLidas },
    // F-403: atendimento automático por WhatsApp (só o dono)
    ...(isWorkspace && ehDono ? [{ label: 'Atendimento WhatsApp', icon: MessageCircle, path: '/workspace/atendimento' }] : []),
    ...(isWorkspace && ehDono ? [{ label: 'Central de Atendimento', icon: Headphones, path: '/workspace/central-atendimento' }] : []),
    // F-408: aprovar postagens do Facebook/Instagram (só o dono)
    ...(isWorkspace && ehDono ? [{ label: 'Aprovar postagens', icon: Megaphone, path: '/workspace/postagens' }] : []),
    // F-494: assinantes da mensalidade do Studio e das telas (só o dono)
    ...(isWorkspace && ehDono ? [{ label: 'Assinantes do Studio', icon: Clapperboard, path: '/workspace/assinantes' }] : []),
    ...(isWorkspace && (isOwner || isAdmin) ? [{ label: 'Tópicos para TV', icon: Presentation, path: '/workspace/topicos' }] : []),
    ...(isWorkspace && ehDono ? [{ label: 'Mapa Sobre Mídia', icon: MapIcon, path: '/workspace/mapa' }] : []),
    ...(isWorkspace && ehDono ? [{ label: 'Agente de Segurança', icon: ShieldAlert, path: '/workspace/seguranca' }] : []),
    // pedido do dono 07/12/2026: Bloco de notas abaixo de Agente de Segurança; Configurações abaixo de Meu Perfil
    ...(isWorkspace && (isOwner || isAdmin) ? [{ label: 'Bloco de notas', icon: StickyNote, path: '/workspace/notas' }] : []),
    { label: 'Meu Perfil', icon: User, path: `${basePath}/perfil` },
    { label: 'Configurações', icon: Settings, path: `${basePath}/configuracoes` },
  ];

  // Central de Acessos: item administrativo delegado (OWNER ou users.view)
  if (isWorkspace && podeVerCentralAcessos) {
    const agendaIndex = navItems.findIndex((i) => 'label' in i && i.label === 'Agenda');
    const insertAt = agendaIndex !== -1 ? agendaIndex : 14;
    navItems.splice(insertAt, 0, {
      label: 'Central de Acessos',
      icon: ShieldCheck,
      path: '/workspace/usuarios',
    });
  }

  return (
    <aside
      className={cn(
        'bg-slate-950 border-r border-white/10 flex flex-col justify-between h-screen sticky top-0 z-30 select-none transition-[width] duration-200',
        collapsed ? 'w-[72px]' : 'w-64'
      )}
      data-collapsed={collapsed ? 'true' : 'false'}
    >
      <div className="min-h-0 flex flex-col">
        {/* Top Logo */}
        <div className={cn('border-b border-white/10 flex items-center', collapsed ? 'p-4 justify-center' : 'p-5 justify-between')}>
          <Logo size="sm" iconOnly={collapsed} />
          {!collapsed && (
            <span className="text-[10px] font-bold tracking-wider uppercase bg-primary/20 text-primary px-2 py-0.5 rounded-full border border-primary/30">
              CRM
            </span>
          )}
        </div>

        {/* Navigation Items */}
        <nav className={cn('space-y-1 overflow-y-auto max-h-[calc(100vh-170px)] custom-scrollbar', collapsed ? 'p-2' : 'p-3')}>
          {navItems.map((item) => {
            if ('header' in item && item.header) {
              if (collapsed) return <div key={item.label} className="mx-2 my-2 border-t border-white/10" aria-hidden />;
              return (
                <div
                  key={item.label}
                  className="px-3.5 pt-3 pb-1 text-[10px] font-bold tracking-widest uppercase text-slate-500 select-none"
                >
                  {item.label}
                </div>
              );
            }
            const isActive = location.pathname === item.path || 
              (item.path !== '/representantes/dashboard' && location.pathname.startsWith(item.path)) &&
              !(item.path === '/workspace/representantes' && location.pathname.startsWith('/workspace/representantes/desempenho'));
            
            return (
              <Link key={item.path} to={item.path} onClick={onNavigate} title={collapsed ? item.label : undefined} aria-label={collapsed ? item.label : undefined}>
                <div
                  className={cn(
                    'relative flex items-center rounded-xl font-medium text-sm transition-all duration-200 group min-h-[44px]',
                    collapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3.5 py-2.5',
                    isActive
                      ? 'bg-primary text-white font-bold shadow-lg shadow-primary/25 glow-primary'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <item.icon
                      className={cn(
                        'h-4 w-4 transition-colors',
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-primary'
                      )}
                    />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                  {collapsed ? (
                    'badge' in item && item.badge > 0 && (
                      <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-primary ring-2 ring-slate-950" aria-label={`${item.badge} não lidas`} />
                    )
                  ) : (
                  <div className="flex items-center gap-1.5">
                    {'badge' in item && item.badge > 0 && (
                      <span className="min-w-4 h-4 px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                    {isActive && <ChevronRight className="h-4 w-4 opacity-80" />}
                  </div>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile & Logout */}
      <div className={cn('border-t border-white/10 bg-slate-900/50', collapsed ? 'p-2' : 'p-3')}>
        <BotaoInstalarApp recolhido={collapsed} onClick={onNavigate} className="mb-2" />
        <div className={cn('flex items-center gap-3 mb-2 rounded-xl bg-slate-900/80 border border-white/5', collapsed ? 'p-1.5 justify-center' : 'p-2')}>
          <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0" title={userEmail}>
            {userInitials}
          </div>
          <div className={cn('min-w-0 flex-1', collapsed && 'hidden')}>
            <p className="text-xs font-bold text-white truncate" title={userName}>{userName}</p>
            <p className="text-[11px] text-slate-400 truncate flex items-center gap-1">
              <Briefcase className="h-3 w-3 text-primary" />
              {userCargo}
            </p>
          </div>
        </div>

        <Button
          onClick={handleCrmLogout}
          disabled={isLoggingOut}
          variant="outline"
          title={collapsed ? 'Sair do CRM' : undefined}
          aria-label={collapsed ? 'Sair do CRM' : undefined}
          className="w-full border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-500/60 hover:text-red-300 font-semibold text-xs h-9 rounded-xl justify-center gap-2 transition-all"
        >
          <LogOut className="h-3.5 w-3.5" />
          {!collapsed && (isLoggingOut ? 'Encerrando...' : 'Sair do CRM')}
        </Button>
      </div>
    </aside>
  );
}
