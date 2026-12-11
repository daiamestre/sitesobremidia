import { Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSoAtendente, ROTA_CENTRAL } from "@/hooks/useSoAtendente";
import { Loader2 } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { CrmSidebar } from "@/modules/crm/components/Sidebar";
import { CrmHeader } from "@/modules/crm/components/Header";
import { CrmSessionProvider } from "@/modules/crm/contexts/CrmSessionContext";
import { useState } from "react";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { Sheet, SheetContent } from "@/components/ui/sheet";

export default function WorkspaceLayout() {
  const { isAuthenticated, isApproved, loading, signOut } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, toggleSidebar] = useSidebarCollapsed("workspace");

  const soAtendente = useSoAtendente();

  if (loading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background text-foreground">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground animate-pulse">Autenticando Workspace...</p>
      </div>
    );
  }

  // If not authenticated, send to unified corporate login
  if (!isAuthenticated || !isApproved) {
    return <Navigate to="/auth/corporate" state={{ from: location }} replace />;
  }

  // Atendente da Central (F-415): só a Central, sem o menu do sistema.
  if (soAtendente === null) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (soAtendente) {
    if (location.pathname !== ROTA_CENTRAL) return <Navigate to={ROTA_CENTRAL} replace />;
    return (
      <div className="min-h-screen w-full max-w-full bg-background text-foreground overflow-x-clip">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-sm">
          <span className="font-semibold">SOBRE MÍDIA · Atendimento</span>
          <button type="button" onClick={() => void signOut()} className="text-muted-foreground hover:text-foreground">Sair</button>
        </div>
        <div className="p-3 sm:p-6"><Outlet /></div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full max-w-full bg-background text-foreground overflow-hidden overflow-x-clip">
        {/* Menu fixo só a partir de 1280 px (recolhível); abaixo disso abre por cima do conteúdo pelo botão do topo */}
        <div className="hidden xl:block flex-shrink-0">
          <CrmSidebar collapsed={sidebarCollapsed} />
        </div>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="p-0 w-72 max-w-[85vw] bg-slate-950 border-white/10 overflow-y-auto">
            <CrmSidebar onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>
        <main className="flex-1 flex flex-col min-w-0 max-w-full min-h-screen overflow-x-clip">
          <CrmHeader onMenuClick={() => setMobileOpen(true)} onToggleSidebar={toggleSidebar} sidebarCollapsed={sidebarCollapsed} />
          <div className="flex-1 overflow-y-auto overflow-x-clip w-full max-w-full min-w-0 p-4 sm:p-6 lg:p-8 bg-background animate-in fade-in duration-300 box-border">
            <div className="w-full max-w-full min-w-0">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
