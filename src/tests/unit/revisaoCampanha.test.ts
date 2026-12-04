/** F-386/F-387 — revisão de campanhas (operador) e correção pelo anunciante no portal. */
import { describe, expect, it } from 'vitest';
import { erroDaRevisao, motivoValido, nomeDoCliente, tipoDaMidia } from '@/lib/revisaoCampanha';
import { statusCampanhaPortal } from '@/modules/crm/services/statusCampanhaPortal';

describe('revisaoCampanha', () => {
  it('motivo precisa de pelo menos 5 letras', () => {
    expect(motivoValido('  abc ')).toBe(false);
    expect(motivoValido(null)).toBe(false);
    expect(motivoValido('logo borrada')).toBe(true);
  });

  it('nome do cliente usa fantasia, depois razão social', () => {
    expect(nomeDoCliente([{ nome_fantasia: 'Padaria Sol', razao_social: 'Sol LTDA' }])).toBe('Padaria Sol');
    expect(nomeDoCliente([{ nome_fantasia: null, razao_social: 'Sol LTDA' }])).toBe('Sol LTDA');
    expect(nomeDoCliente(null)).toBe('Cliente sem nome');
  });

  it('tipo da mídia pelo content-type ou pela extensão', () => {
    expect(tipoDaMidia('image/png')).toBe('imagem');
    expect(tipoDaMidia(null, 'a/b.MP4')).toBe('video');
    expect(tipoDaMidia('application/pdf', 'x.pdf')).toBe('outro');
  });

  it('erro do banco vira frase simples', () => {
    expect(erroDaRevisao('campanha de outra empresa')).toMatch(/outra empresa/);
    expect(erroDaRevisao('Só campanhas em revisão podem ser revisadas')).toMatch(/já foi revisada/);
    expect(erroDaRevisao('42501')).toMatch(/perfil/);
    expect(erroDaRevisao(undefined)).toMatch(/Tente de novo/);
  });
});

describe('status no portal', () => {
  const base = { inicio: '2026-12-10', fim: '2026-12-20' };

  it('rascunho com motivo é campanha recusada e mostra o motivo', () => {
    const s = statusCampanhaPortal({ ...base, status: 'DRAFT', motivoRevisao: 'logo borrada' });
    expect(s.etapa).toBe('RECUSADA');
    expect(s.detalhe).toContain('Motivo: logo borrada');
  });

  it('rascunho sem motivo continua rascunho', () => {
    expect(statusCampanhaPortal({ ...base, status: 'DRAFT', motivoRevisao: null }).etapa).toBe('RASCUNHO');
  });

  it('enviada para revisão fica em análise', () => {
    expect(statusCampanhaPortal({ ...base, status: 'REVIEW' }).etapa).toBe('EM_ANALISE');
  });
});
