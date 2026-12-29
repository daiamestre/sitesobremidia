import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AcessoStudio } from '@/services/studioPlano.service';
import { dataBr, reais } from '@/services/studioPlano.service';
import { nomeDoArquivo } from '@/lib/studioai/salvarNoAparelho';

const estado = vi.hoisted(() => ({ data: undefined as unknown, isLoading: false }));
vi.mock('@/hooks/useAcessoStudio', () => ({ CHAVE_ACESSO: 'studio-acesso', useAcessoStudio: () => estado }));
vi.mock('@/components/studioai/PagamentoMensalidade', () => ({
  PagamentoMensalidade: ({ valor }: { valor: number }) => <p data-testid="valor">{valor}</p>,
}));
import { PagueParaCriar, PortalDoAssinante, marcarStudioAberto } from '@/components/studioai/GuardaDaMensalidade';

const acesso = (p: Partial<AcessoStudio>): AcessoStudio => ({ assinante: true, pode_criar: true, painel_telas: true, ...p });
const abrir = (rota: string) => render(
  <MemoryRouter initialEntries={[rota]}>
    <Routes>
      <Route path="/studio" element={<p>STUDIO</p>} />
      <Route path="*" element={<PortalDoAssinante><p>PORTAL</p></PortalDoAssinante>} />
    </Routes>
  </MemoryRouter>,
);

describe('F-490 — os dois produtos', () => {
  beforeEach(() => { sessionStorage.clear(); estado.data = undefined; });
  afterEach(cleanup);

  it('cliente que não é assinante entra no portal como sempre', () => {
    estado.data = { assinante: false, pode_criar: true, painel_telas: true };
    abrir('/portal');
    expect(screen.getByText('PORTAL')).toBeInTheDocument();
  });

  it('assinante só do Studio não abre o painel de telas', () => {
    estado.data = acesso({ painel_telas: false });
    abrir('/portal/telas');
    expect(screen.getByText('STUDIO')).toBeInTheDocument();
  });

  it('a primeira tela do assinante com telas é o Studio; depois o painel abre', () => {
    estado.data = acesso({});
    abrir('/portal');
    expect(screen.getByText('STUDIO')).toBeInTheDocument();
    cleanup();
    marcarStudioAberto();
    abrir('/portal');
    expect(screen.getByText('PORTAL')).toBeInTheDocument();
  });

  it('mensalidade vencida volta para o Studio, onde fica o PIX', () => {
    marcarStudioAberto();
    estado.data = acesso({ pode_criar: false, status: 'BLOQUEADA' });
    abrir('/portal/telas');
    expect(screen.getByText('STUDIO')).toBeInTheDocument();
  });

  it('cobra a mensalidade em aberto, e não a fatura de telas', () => {
    render(<PagueParaCriar acesso={acesso({ status: 'BLOQUEADA', valor_mensal: 1, faturas: [
      { conta_id: 'a', tipo: 'TELAS', telas: 1, valor: 19.99, vencimento: '2027-01-05' },
      { conta_id: 'b', tipo: 'MENSALIDADE', telas: 2, valor: 89.97, vencimento: '2027-01-05' }] })} />);
    expect(screen.getByTestId('valor')).toHaveTextContent('89.97');
    expect(screen.getByText('Seu acesso está pausado')).toBeInTheDocument();
  });

  it('arquivo salvo no aparelho tem nome simples e a extensão real', () => {
    expect(nomeDoArquivo('Promoção / Açaí 14,90!', 'video/mp4', true)).toBe('promocao-acai-14-90.mp4');
    expect(nomeDoArquivo('Arte', 'image/png', false)).toBe('arte.png');
    expect(nomeDoArquivo('***', 'video/webm;codecs=vp9', true)).toMatch(/^[a-z0-9-]+\.webm$/);
  });

  it('data pura não muda de dia e o valor sai em reais', () => {
    expect(dataBr('2027-01-01')).toBe('01/01/2027');
    expect(reais(89.97).replace(/\s/g, ' ')).toBe('R$ 89,97');
  });

  it('regra do dono no banco: 49,99, 19,99 e 2 dias', () => {
    const sql = readFileSync('supabase/migrations/20261408_mensalidades_studio_telas.sql', 'utf8');
    expect(sql).toMatch(/49\.99/); expect(sql).toMatch(/19\.99/);
  });
});
