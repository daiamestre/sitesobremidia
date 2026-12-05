import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// O botão "Cadastrar webhook Inter" tem de estar na tela que o Financeiro do menu do dono abre (/workspace/financeiro).
describe('Botão do webhook Inter no Financeiro do dono', () => {
  it('/workspace/financeiro abre o painel executivo, e ele mostra o botão', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    const workspace = app.slice(app.indexOf('<Route path="/workspace"'));
    expect(workspace).toContain('<Route path="financeiro" element={<FinanceExecutiveDashboard />} />');
    const pg = readFileSync('src/modules/crm/pages/FinanceExecutiveDashboard.tsx', 'utf8');
    expect(pg).toContain("import { WebhookInterBotao } from '../components/financeiro/WebhookInterBotao';");
    expect(pg).toContain('<WebhookInterBotao />');
  });

  it('a tela antiga (/representantes/financeiro) continua com o botão', () => {
    expect(readFileSync('src/modules/crm/pages/FinanceDashboard.tsx', 'utf8')).toContain('<WebhookInterBotao />');
  });
});

import { estadoDoWebhook } from '@/modules/crm/components/financeiro/WebhookInterBotao';

describe('Botão do webhook Inter só fica verde com o token certo', () => {
  it('verde só se o servidor confirma endereço e token', () => {
    const url = 'https://x.supabase.co/functions/v1/inter-billing-engine?token=***';
    expect(estadoDoWebhook({ webhook: { webhookUrl: url }, tokenConfere: true, enderecoConfere: true })).toBe('ok');
    expect(estadoDoWebhook({ webhook: { webhookUrl: url }, tokenConfere: false, enderecoConfere: true })).toBe('diferente');
    expect(estadoDoWebhook({ webhook: { webhookUrl: url } })).toBe('diferente');
    expect(estadoDoWebhook({ webhook: {} })).toBe('falta');
    expect(estadoDoWebhook(null)).toBe('falta');
  });
});
