import { test } from '@playwright/test';
import { E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD, login } from './helpers';
import { FALTA_DONO, abrirSemErro } from './_leitura';

/** Jornada: ciclo campanha → playlist → tela (somente leitura; não publica nada nas telas). */
test.describe('Ciclo campanha → tela', () => {
  test.skip(!E2E_OWNER_PASSWORD, FALTA_DONO);

  test('dono percorre campanhas, playlists e telas sem erro', async ({ page }) => {
    test.setTimeout(300_000);
    await login(page, E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD);
    await abrirSemErro(page, '/workspace/campanhas', /\/workspace\/campanhas/);
    await abrirSemErro(page, '/dashboard/playlists', /\/dashboard\/playlists/);
    await abrirSemErro(page, '/dashboard/screens', /\/dashboard\/screens/);
  });
});
