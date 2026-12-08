import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// F-403: Atendimento WhatsApp é item só do dono, logo abaixo de Mensagens.
let dono = true;
vi.mock('@/hooks/useRbac', () => ({ useRbac: () => ({ isOwner: false, isAdmin: true, hasRole: () => true }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ isOwner: dono, loading: false }) }));
vi.mock('@/hooks/useCentral', () => ({ useCentralUnread: () => ({ total: 0 }) }));
vi.mock('@/services/corporateUsers.service', () => ({ corporateUsersService: { getMyPermissions: async () => [] } }));
vi.mock('@/modules/crm/contexts/CrmSessionContext', () => ({
  useCrmSession: () => ({ userName: 'Teste', userEmail: 't@t', userInitials: 'T', userCargo: '', handleCrmLogout: vi.fn(), isLoggingOut: false }),
}));

import { CrmSidebar } from '@/modules/crm/components/Sidebar';

const abrir = () => render(<MemoryRouter initialEntries={['/workspace']}><CrmSidebar /></MemoryRouter>);

describe('Menu: Atendimento WhatsApp só para o dono', () => {
  it('dono vê o item logo abaixo de Mensagens', () => {
    dono = true;
    abrir();
    expect(screen.getByText('Atendimento WhatsApp').closest('a')).toHaveAttribute('href', '/workspace/atendimento');
    const nomes = screen.getAllByRole('link').map((a) => a.textContent?.trim() || '');
    const i = nomes.findIndex((n) => n.startsWith('Mensagens'));
    expect(nomes[i + 1]).toBe('Atendimento WhatsApp');
  });

  it('admin não vê o item', () => {
    dono = false;
    abrir();
    expect(screen.queryByText('Atendimento WhatsApp')).toBeNull();
  });

  it('rota existe e a página confere o dono', () => {
    const app = readFileSync(path.resolve(__dirname, '../../App.tsx'), 'utf8');
    expect(app).toContain('<Route path="atendimento" element={<AtendimentoWhatsAppPage />} />');
    const pagina = readFileSync(path.resolve(__dirname, '../../pages/workspace/AtendimentoWhatsAppPage.tsx'), 'utf8');
    expect(pagina).toContain('if (!isOwner) return <Navigate to="/workspace" replace />;');
  });
});
