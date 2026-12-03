import { test, expect } from '@playwright/test';
import { E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD, login } from './helpers';
import { FALTA_DONO, abrirSemErro } from './_leitura';

/**
 * Jornada: cobrança (PIX/boleto). Somente leitura — não gera cobrança, não chama webhook
 * e não paga nada. E2E_COBRANCA_CODIGO (opcional) = código público de uma cobrança de TESTE.
 */
const CODIGO_TESTE = process.env.E2E_COBRANCA_CODIGO || '';

test.describe('Cobrança', () => {
  test('página pública com código inexistente nega acesso sem quebrar', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/cobranca/COB-0000-000000', { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await expect(
      page.getByText(/Cobrança não encontrada ou acesso negado\.|Acesso Negado/).first(),
    ).toBeVisible({ timeout: 45_000 });
  });

  test('página pública de uma cobrança de teste mostra PIX ou boleto', async ({ page }) => {
    test.skip(!CODIGO_TESTE, 'E2E_COBRANCA_CODIGO ausente: sem cobrança de teste cadastrada. Jornada pulada.');
    test.setTimeout(120_000);
    await page.goto(`/cobranca/${encodeURIComponent(CODIGO_TESTE)}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await expect(page.getByTestId('invoice-title')).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText(/PIX|Pix|Boleto/).first()).toBeVisible();
  });

  test('dono abre o painel de cobranças sem erro', async ({ page }) => {
    test.skip(!E2E_OWNER_PASSWORD, FALTA_DONO);
    test.setTimeout(240_000);
    await login(page, E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD);
    await abrirSemErro(page, '/financeiro/cobrancas', /\/financeiro\/cobrancas/);
  });
});
