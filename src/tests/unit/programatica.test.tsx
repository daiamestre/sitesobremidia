import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const rpc = vi.fn();
const lista = vi.fn();
const toast = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (...a: unknown[]) => rpc(...a),
    from: () => ({ select: () => ({ order: () => ({ limit: () => lista() }) }) }),
  },
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));

import ProgramaticaPage from '@/modules/crm/pages/ProgramaticaPage';
import { programaticaService } from '@/modules/crm/services/programatica.service';

const ponto = {
  ponto_id: 'p1', nome: 'Mercado Central', categoria: 'Supermercado', cidade: 'Goiânia', estado: 'GO',
  telas: 2, telas_online: 1, valor_anuncio: 300, publico_estimado_dia: 1000, campanhas: 1, deals_aceitos: 1,
  cotas_total: 8, cotas_ocupadas: 3, cotas_livres: 5, ocupacao_pct: '37.5', publico_periodo: '31000',
};
const deal = {
  id: 'd1', ponto_id: 'p1', comprador: 'Agência X', contato: null, data_inicio: '2026-12-03', data_fim: '2026-12-10',
  cotas: 2, valor: 500, status: 'PROPOSTO', observacao: null, created_at: '2026-12-03T00:00:00Z', pontos: { nome: 'Mercado Central' },
};

const abrir = () => render(<MemoryRouter><ProgramaticaPage /></MemoryRouter>);

describe('Programática DOOH', () => {
  beforeEach(() => {
    rpc.mockReset(); lista.mockReset(); toast.mockReset();
    rpc.mockImplementation(async (nome: string) =>
      nome === 'fn_programatica_inventario' ? { data: [ponto], error: null } : { data: 'ok', error: null });
    lista.mockResolvedValue({ data: [deal], error: null });
  });

  it('serviço converte números e repassa o erro do banco', async () => {
    const inv = await programaticaService.inventario('2026-12-01', '2026-12-31', 8);
    expect(rpc).toHaveBeenCalledWith('fn_programatica_inventario', { p_inicio: '2026-12-01', p_fim: '2026-12-31', p_cotas: 8 });
    expect(inv[0].ocupacao_pct).toBe(37.5);
    expect(inv[0].publico_periodo).toBe(31000);
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'sem cotas livres no período (livres: 0)' } });
    await expect(programaticaService.proporDeal({ pontoId: 'p1', comprador: 'A', inicio: 'a', fim: 'b', cotas: 9, valor: 0 }))
      .rejects.toThrow('sem cotas livres');
  });

  it('mostra inventário, resumo e deals', async () => {
    abrir();
    expect(await screen.findByTestId('programatica-linha')).toBeTruthy();
    expect(screen.getByText('5 de 8')).toBeTruthy();
    expect(screen.getByText('31.000')).toBeTruthy();
    expect(screen.getByText('Agência X')).toBeTruthy();
    expect(screen.getByText('PROPOSTO')).toBeTruthy();
  });

  it('propõe deal com os campos certos', async () => {
    abrir();
    fireEvent.click(await screen.findByRole('button', { name: 'Vender' }));
    fireEvent.change(screen.getByLabelText('Comprador'), { target: { value: 'Marca Y' } });
    fireEvent.change(screen.getByLabelText('Cotas'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Valor'), { target: { value: '1.500,50' } });
    fireEvent.click(screen.getByRole('button', { name: /Propor deal/ }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_programatica_propor_deal', expect.objectContaining({
      p_ponto_id: 'p1', p_comprador: 'Marca Y', p_cotas: 2, p_valor: 1500.5,
    })));
  });

  it('sem comprador não chama o banco', async () => {
    abrir();
    await screen.findByTestId('programatica-linha');
    fireEvent.click(screen.getByRole('button', { name: /Propor deal/ }));
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'destructive' }));
    expect(rpc).not.toHaveBeenCalledWith('fn_programatica_propor_deal', expect.anything());
  });

  it('aceitar chama a mudança de status', async () => {
    abrir();
    fireEvent.click(await screen.findByRole('button', { name: /Aceitar/ }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('fn_programatica_status_deal', { p_deal_id: 'd1', p_status: 'ACEITO' }));
  });
});
