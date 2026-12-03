import { test } from '@playwright/test';
import { E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD, login } from './helpers';
import { FALTA_DONO, abrirSemErro } from './_leitura';

/** Jornada: contrato → assinatura (somente leitura; não assina nem envia nada). */
test.describe('Assinatura de contrato', () => {
  test.skip(!E2E_OWNER_PASSWORD, FALTA_DONO);

  test('dono abre contratos e a fila de assinaturas sem erro', async ({ page }) => {
    test.setTimeout(240_000);
    await login(page, E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD);
    await abrirSemErro(page, '/workspace/contratos', /\/workspace\/contratos/);
    await abrirSemErro(page, '/workspace/assinaturas', /\/workspace\/assinaturas/);
  });
});
