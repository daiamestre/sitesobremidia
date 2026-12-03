import { Page, expect } from '@playwright/test';

/**
 * Apoio das jornadas SOMENTE LEITURA (assinatura, pareamento, cobrança, ciclo campanha→tela).
 * O E2E roda contra o Supabase de PRODUÇÃO: estas specs nunca criam, alteram ou apagam dados.
 */
export const FALTA_DONO =
  'TEST_USER_PASSWORD ausente: defina a senha do usuário dono de teste ' +
  '(local: ~/.sobremidia-secrets/tokens.env; CI: secret do GitHub). Jornada pulada.';

/** Abre a rota e confere que ela carregou de verdade: sem voltar ao login e sem tela de erro. */
export async function abrirSemErro(page: Page, rota: string, padraoUrl: RegExp): Promise<void> {
  await page.goto(rota, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await expect(page).toHaveURL(padraoUrl, { timeout: 45_000 });
  await expect(page).not.toHaveURL(/\/auth(\?|$|\/)/);
  await expect(page.locator('#root')).not.toBeEmpty({ timeout: 30_000 });
  await expect(page.getByText(/Algo deu errado|Something went wrong|Unexpected Application Error/i)).toHaveCount(0);
}
