import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const insercoes = vi.fn();
const fotos = vi.fn();
vi.mock('@/modules/crm/services/customerPortalData.service', () => ({
  customerPortalDataService: { getInsercoesDoAnunciante: (...a: unknown[]) => insercoes(...a) },
}));
vi.mock('@/modules/crm/services/customerPortal.service', () => ({
  customerPortalService: { getProofOfPlayList: () => fotos() },
}));

import { ProofOfPlayViewer } from '@/modules/crm/components/portal/ProofOfPlayViewer';

const vazio = { periodo_dias: 7, total: 0, hoje: 0, ultimos_7_dias: 0, ultima_exibicao: null, segundos: 0, telas: 0, locais: 0, por_dia: [], por_anuncio: [], por_local: [], por_campanha: [] };
const abrir = () => render(<MemoryRouter><ProofOfPlayViewer /></MemoryRouter>);

describe('Proof of Play do portal (exibições reais)', () => {
  beforeEach(() => { insercoes.mockReset(); fotos.mockReset(); });

  it('mostra as exibições reais por local, pedindo 7 dias', async () => {
    insercoes.mockResolvedValue({ ...vazio, total: 1234, hoje: 56, locais: 2, ultima_exibicao: '2026-12-03T12:00:00Z',
      por_local: [{ chave: 'a', tipo: 'tela', nome: 'Mercado Central', cidade: 'Goiânia', total: 1000, hoje: 40, ultimos_7_dias: 1000, ultima: '2026-12-03T12:00:00Z' }] });
    fotos.mockResolvedValue([]);
    abrir();
    expect(await screen.findByText('Mercado Central')).toBeTruthy();
    expect(insercoes).toHaveBeenCalledWith(7);
    expect(screen.getByText(/1\.234 exibições em 7 dias/)).toBeTruthy();
    expect(screen.getByText('56')).toBeTruthy();
    expect(screen.getByText(/Ver relatório completo/).closest('a')?.getAttribute('href')).toBe('/portal/insercoes');
  });

  it('sem exibição nem foto mostra o vazio', async () => {
    insercoes.mockResolvedValue(vazio);
    fotos.mockResolvedValue([]);
    abrir();
    expect(await screen.findByText(/Nenhuma exibição registrada/)).toBeTruthy();
  });

  it('fotos continuam aparecendo mesmo se as exibições falharem', async () => {
    insercoes.mockRejectedValue(new Error('x'));
    fotos.mockResolvedValue([{ id: 'f1', capturedAt: null, screenshotUrl: null, deviceName: 'TV 1', screenName: 'Farmácia', cidade: null, estado: null, enderecoInstalacao: null }]);
    abrir();
    expect(await screen.findByText('Farmácia')).toBeTruthy();
    expect(screen.getByText('Foto')).toBeTruthy();
  });

  it('as duas falhando mostra erro', async () => {
    insercoes.mockRejectedValue(new Error('x'));
    fotos.mockRejectedValue(new Error('y'));
    abrir();
    expect(await screen.findByText(/Não foi possível carregar/)).toBeTruthy();
  });
});
