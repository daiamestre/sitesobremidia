import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// F-394 Agente de Segurança nativo: item só do dono, logo abaixo do Mapa Sobre Mídia; a página confere o dono sozinha.
let dono = true;
vi.mock('@/hooks/useRbac', () => ({ useRbac: () => ({ isOwner: false, isAdmin: true, hasRole: () => true }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ isOwner: dono, loading: false }) }));
vi.mock('@/hooks/useCentral', () => ({ useCentralUnread: () => ({ total: 0 }) }));
vi.mock('@/services/corporateUsers.service', () => ({ corporateUsersService: { getMyPermissions: async () => [] } }));
vi.mock('@/modules/crm/contexts/CrmSessionContext', () => ({
  useCrmSession: () => ({ userName: 'Teste', userEmail: 't@t', userInitials: 'T', userCargo: '', handleCrmLogout: vi.fn(), isLoggingOut: false }),
}));

import { CrmSidebar } from '@/modules/crm/components/Sidebar';
import { ordenarAchados, type Achado } from '@/pages/workspace/AgenteSegurancaPage';

const abrir = () => render(<MemoryRouter initialEntries={['/workspace']}><CrmSidebar /></MemoryRouter>);

describe('Menu: Agente de Segurança só para o dono', () => {
  it('dono vê o item logo abaixo do Mapa Sobre Mídia', () => {
    dono = true;
    abrir();
    const link = screen.getByText('Agente de Segurança').closest('a')!;
    expect(link).toHaveAttribute('href', '/workspace/seguranca');
    const nomes = screen.getAllByRole('link').map((a) => a.textContent?.trim());
    expect(nomes.indexOf('Agente de Segurança')).toBe(nomes.indexOf('Mapa Sobre Mídia') + 1);
  });

  it('admin não vê o item', () => {
    dono = false;
    abrir();
    expect(screen.queryByText('Agente de Segurança')).toBeNull();
  });

  it('rota /workspace/seguranca existe e a página confere o dono', () => {
    const app = readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(app).toContain('<Route path="seguranca" element={<AgenteSegurancaPage />} />');
    const pg = readFileSync('src/pages/workspace/AgenteSegurancaPage.tsx', 'utf8');
    expect(pg).toContain('if (!isOwner) return <Navigate to="/workspace" replace />;');
  });
});

describe('ordenarAchados', () => {
  it('crítico primeiro, ok por último, novo à frente no mesmo nível', () => {
    const a = (id: string, nivel: Achado['nivel'], novo = false): Achado => ({ id, nivel, novo, area: 'x', titulo: id, detalhe: '', corrigir: '' });
    const r = ordenarAchados([a('ok1', 'ok'), a('m', 'medio'), a('c', 'critico'), a('a-velho', 'alto'), a('a-novo', 'alto', true)]);
    expect(r.map((x) => x.id)).toEqual(['c', 'a-novo', 'a-velho', 'm', 'ok1']);
  });
});
