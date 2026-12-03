import { test, expect } from '@playwright/test';
import { E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD, login } from './helpers';
import { FALTA_DONO, abrirSemErro } from './_leitura';

/** Jornada: pareamento de tela (não pareia nenhum aparelho real). */
test.describe('Pareamento de tela', () => {
  test('tela pública de pareamento abre e mostra um estado conhecido', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/device-pairing', { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await expect(
      page.getByText(/Código de Pareamento|Conectando ao SOBRE MÍDIA|Erro de Conexão/).first(),
    ).toBeVisible({ timeout: 45_000 });
  });

  test('dono abre a lista de telas sem erro', async ({ page }) => {
    test.skip(!E2E_OWNER_PASSWORD, FALTA_DONO);
    test.setTimeout(240_000);
    await login(page, E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD);
    await abrirSemErro(page, '/dashboard/screens', /\/dashboard\/screens/);
  });
});
