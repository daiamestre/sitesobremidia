import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Mapa Sobre Mídia: item só do dono; ordem pedida pelo dono 07/12/2026: Tópicos, Mapa, Agente, Bloco de notas, Meu Perfil, Configurações.
let dono = true;
// Perfil ADMIN nos dois casos (como a conta de teste): quem decide é usuarios.is_owner (useAuth().isOwner).
vi.mock('@/hooks/useRbac', () => ({ useRbac: () => ({ isOwner: false, isAdmin: true, hasRole: () => true }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ isOwner: dono, loading: false }) }));
vi.mock('@/hooks/useCentral', () => ({ useCentralUnread: () => ({ total: 0 }) }));
vi.mock('@/services/corporateUsers.service', () => ({ corporateUsersService: { getMyPermissions: async () => [] } }));
vi.mock('@/modules/crm/contexts/CrmSessionContext', () => ({
  useCrmSession: () => ({ userName: 'Teste', userEmail: 't@t', userInitials: 'T', userCargo: '', handleCrmLogout: vi.fn(), isLoggingOut: false }),
}));

import { CrmSidebar } from '@/modules/crm/components/Sidebar';

const abrir = () => render(<MemoryRouter initialEntries={['/workspace']}><CrmSidebar /></MemoryRouter>);

describe('Menu: Mapa Sobre Mídia só para o dono', () => {
  it('dono vê a ordem pedida no fim do menu', () => {
    dono = true;
    abrir();
    const link = screen.getByText('Mapa Sobre Mídia').closest('a')!;
    expect(link).toHaveAttribute('href', '/workspace/mapa');
    const nomes = screen.getAllByRole('link').map((a) => a.textContent?.trim());
    const fim = ['Tópicos para TV', 'Mapa Sobre Mídia', 'Agente de Segurança', 'Bloco de notas', 'Meu Perfil', 'Configurações'];
    const i = nomes.indexOf('Tópicos para TV');
    expect(nomes.slice(i, i + fim.length)).toEqual(fim);
  });

  it('admin não vê o item', () => {
    dono = false;
    abrir();
    expect(screen.queryByText('Mapa Sobre Mídia')).toBeNull();
  });

  it('rota /workspace/mapa existe e a página confere o dono', () => {
    const app = readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(app).toContain('<Route path="mapa" element={<MapaSobreMidiaPage />} />');
    const pg = readFileSync('src/pages/workspace/MapaSobreMidiaPage.tsx', 'utf8');
    expect(pg).toContain('if (!isOwner) return <Navigate to="/workspace" replace />;');
  });
});

describe('montarDocumento', () => {
  it('põe o esqueleto com a regra [hidden] quando o mapa não tem <html>', async () => {
    const { montarDocumento } = await import('@/pages/workspace/MapaSobreMidiaPage');
    const doc = montarDocumento('<title>x</title><div id="modal" hidden></div>');
    expect(doc).toContain('[hidden]{display:none!important}');
    expect(doc.startsWith('<!doctype html>')).toBe(true);
    expect(montarDocumento('<!doctype html><html lang="pt"><body>a</body></html>')).toBe('<!doctype html><html lang="pt"><body>a</body></html>');
  });
});
