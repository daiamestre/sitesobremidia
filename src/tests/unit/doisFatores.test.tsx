import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

// P-34 Verificação em duas etapas: portão do login e regra do código.
const mfa = vi.hoisted(() => ({
  getAuthenticatorAssuranceLevel: vi.fn(),
  listFactors: vi.fn(),
  challengeAndVerify: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { mfa } } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ session: { access_token: 't' }, signOut: vi.fn() }) }));

import { PortaoDoisFatores } from '@/components/auth/PortaoDoisFatores';
import { codigoValido, precisaCodigoDoisFatores } from '@/lib/doisFatores';

beforeEach(() => vi.clearAllMocks());

describe('P-34 2FA', () => {
  it('codigoValido só aceita 6 números', () => {
    expect(codigoValido('123456')).toBe(true);
    expect(codigoValido('12345')).toBe(false);
    expect(codigoValido('12a456')).toBe(false);
  });

  it('conta sem 2FA (ou erro na leitura) não é trancada', async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({ data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null });
    expect(await precisaCodigoDoisFatores()).toBe(false);
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({ data: null, error: new Error('x') });
    expect(await precisaCodigoDoisFatores()).toBe(false);
    mfa.getAuthenticatorAssuranceLevel.mockRejectedValueOnce(new Error('y'));
    expect(await precisaCodigoDoisFatores()).toBe(false);
  });

  it('sem 2FA o portão abre a página direto', async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null });
    render(<PortaoDoisFatores><p>painel</p></PortaoDoisFatores>);
    expect(await screen.findByText('painel')).toBeInTheDocument();
  });

  it('com 2FA pede o código e só abre depois do código certo', async () => {
    mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null });
    mfa.listFactors.mockResolvedValue({ data: { totp: [{ id: 'f1', status: 'verified' }] }, error: null });
    mfa.challengeAndVerify.mockResolvedValueOnce({ error: new Error('bad') }).mockResolvedValueOnce({ error: null });
    render(<PortaoDoisFatores><p>painel</p></PortaoDoisFatores>);
    const campo = await screen.findByLabelText('Código de 6 números');
    expect(screen.queryByText('painel')).toBeNull();
    fireEvent.change(campo, { target: { value: '111111' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Código incorreto');
    expect(screen.queryByText('painel')).toBeNull();
    fireEvent.change(campo, { target: { value: '222222' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(screen.getByText('painel')).toBeInTheDocument());
    expect(mfa.challengeAndVerify).toHaveBeenLastCalledWith({ factorId: 'f1', code: '222222' });
  });
});
