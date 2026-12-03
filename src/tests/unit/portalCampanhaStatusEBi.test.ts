import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

import { statusCampanhaPortal } from '@/modules/crm/services/statusCampanhaPortal';
import { csvExibicoes, tabelaExibicoes, type ExibicaoLinha } from '@/pages/dashboard/Reports';

const ler = (arquivo: string) => readFileSync(path.join(process.cwd(), arquivo), 'utf8').replace(/\r\n/g, '\n');
const HOJE = '2026-12-02';
const fatura = (vencimento: string) => ({ codigo: 'SM-1', identificador: 'abc', status: 'PENDENTE', vencimento });

describe('Status real da campanha no portal', () => {
  it('mapeia status do banco sem inventar estado', () => {
    const st = (status: string, extra = {}) => statusCampanhaPortal({ status, hoje: HOJE, ...extra }).etapa;
    expect(st('DRAFT')).toBe('RASCUNHO');
    expect(st('REVIEW')).toBe('EM_ANALISE');
    expect(st('REJECTED')).toBe('RECUSADA');
    expect(st('ACTIVE', { inicio: '2026-11-01', fim: '2026-12-31' })).toBe('NO_AR');
    expect(st('APPROVED', { inicio: '2026-12-10', fim: '2026-12-31' })).toBe('AGENDADA');
    expect(st('ACTIVE', { fim: '2026-11-30' })).toBe('ENCERRADA');
    expect(st('ACTIVE', { contratoStatus: 'CANCELADO' })).toBe('CANCELADA');
    expect(st('PAUSED')).toBe('PAUSADA');
    const desconhecido = statusCampanhaPortal({ status: 'XYZ', hoje: HOJE });
    expect(desconhecido.etapa).toBe('DESCONHECIDA');
    expect(desconhecido.texto).toBe('XYZ');
  });

  it('suspensa por atraso mostra o link REAL da fatura', () => {
    const r = statusCampanhaPortal({ status: 'ACTIVE', contratoStatus: 'SUSPENSO_FINANCEIRO', fatura: fatura('2026-11-20'), hoje: HOJE });
    expect(r.etapa).toBe('SUSPENSA');
    expect(r.linkPagamento).toBeTruthy();
    expect(r.detalhe).toBeTruthy();
  });

  it('aguardando pagamento sem cobrança gerada é honesto', () => {
    const r = statusCampanhaPortal({ status: 'APPROVED', contratoStatus: 'AGUARDANDO_PAGAMENTO', hoje: HOJE });
    expect(r.etapa).toBe('AGUARDANDO_PAGAMENTO');
    expect(r.linkPagamento).toBeNull();
    expect(r.detalhe).toMatch(/ainda não foi gerada/);
  });

  it('encerrada e cancelada vão para o histórico', () => {
    expect(statusCampanhaPortal({ status: 'FINISHED', hoje: HOJE }).historico).toBe(true);
    expect(statusCampanhaPortal({ status: 'ACTIVE', fim: '2026-12-31', hoje: HOJE }).historico).toBe(false);
  });
});

describe('Portal: sem PIX falso e agendamento real', () => {
  it('NovaCampanhaPage usa a fatura real, sem QR de enfeite nem preço fixo', () => {
    const s = ler('src/modules/crm/pages/portal/NovaCampanhaPage.tsx');
    expect(s).not.toMatch(/qrserver/i);
    expect(s).not.toMatch(/\*\s*150/);
    expect(s).toMatch(/linkDaFatura/);
    expect(s).toMatch(/sem-cobranca/);
  });

  it('MinhasCampanhasPage usa o status real', () => {
    expect(ler('src/modules/crm/pages/portal/MinhasCampanhasPage.tsx')).toMatch(/statusCampanhaPortal/);
  });

  it('Schedule lista agendamentos reais e leva ao módulo real', () => {
    const s = ler('src/pages/dashboard/Schedule.tsx');
    expect(s).toMatch(/agendamentoService\s*\.\s*listSchedules/);
    expect(s).toMatch(/AGENDAMENTO_REAL = '\/representantes\/agendamento'/);
  });
});

describe('Relatórios: exportação real', () => {
  const linhas: ExibicaoLinha[] = [
    { id: '1', started_at: '2026-12-01T10:00:00Z', ended_at: '2026-12-01T10:00:15Z', duracao_segundos: 15, duration: null, media_id: 'm1', resultado: null, status: 'completed', signature: null },
    { id: '2', started_at: '2026-12-01T11:00:00Z', ended_at: null, duracao_segundos: null, duration: 10, media_id: 'm2', resultado: 'ERROR', signature: 'x' },
  ];
  const nomes = { m1: 'Oferta; "Natal"', m2: 'Vídeo 2' };

  it('CSV abre certo no Excel (BOM, ";" e aspas escapadas)', () => {
    const csv = csvExibicoes(linhas, nomes);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toMatch(/\r\n/);
    expect(csv.split('\r\n')[0]).toContain(';');
    expect(csv).toContain('"Oferta; ""Natal"""');
    expect(csv).toContain('completed');
    expect(csv).toContain('ERROR');
  });

  it('tabela tem uma linha por exibição', () => {
    const t = tabelaExibicoes(linhas, nomes);
    expect(t.corpo).toHaveLength(2);
    expect(t.cabecalho).toContain('Mídia');
  });

  it('Reports lê playback_logs de verdade', () => {
    const s = ler('src/pages/dashboard/Reports.tsx');
    expect(s).toMatch(/from\("playback_logs"\)/);
    expect(s).toMatch(/jsPDF/);
  });
});

describe('BI sem número de enfeite', () => {
  const FIXOS = ['1.458.900', '99.8%', '288 / dia', '92.4%', '7.6%', '3.4x', 'R$ 450,00', '85.3x', '99.2%'];
  it.each(['OperationalAnalytics', 'OccupancyAnalytics', 'CommercialAnalytics'])('%s não tem número fixo', (pagina) => {
    const s = ler(`src/modules/crm/pages/${pagina}.tsx`);
    for (const f of FIXOS) expect(s).not.toContain(f);
    expect(s).toMatch(/biIndicadores\.service/);
  });

  it('analytics.service sem EBITDA 42%, comissão 5% nem campanhas 0 fixas', () => {
    const s = ler('src/modules/crm/services/analytics.service.ts');
    expect(s).not.toMatch(/\*\s*0\.42/);
    expect(s).not.toMatch(/\*\s*0\.05/);
    expect(s).not.toMatch(/campanhasAtivas:\s*0,\s*\/\/ TODO/);
    expect(s).toMatch(/dreService\.calculateDRE/);
    expect(s).toMatch(/from\('comissoes'\)/);
  });

  it('NOC conta falha do Player web (status failed) e não finge 100%', () => {
    const s = ler('src/modules/crm/services/noc.service.ts');
    expect(s).toMatch(/status\.in\.\(failed,error\)/);
    expect(s).not.toMatch(/: 100;/);
  });
});
