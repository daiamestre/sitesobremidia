import { test, expect, type Page } from '@playwright/test';

const viewports = [
  { w: 360, h: 800, label: '360x800' },
  { w: 375, h: 812, label: '375x812' },
  { w: 390, h: 844, label: '390x844' },
  { w: 393, h: 873, label: '393x873' },
  { w: 412, h: 915, label: '412x915' },
  { w: 430, h: 932, label: '430x932' },
  { w: 768, h: 1024, label: '768x1024 tablet portrait' },
  { w: 820, h: 1180, label: '820x1180 tablet' },
  { w: 1024, h: 1366, label: '1024x1366 tablet landscape' },
  { w: 1280, h: 720, label: '1280x720 notebook' },
  { w: 1440, h: 900, label: '1440x900 desktop' },
  { w: 1920, h: 1080, label: '1920x1080 large' },
];

async function checkNoGlobalHorizontalOverflow(page: Page) {
  const result = await page.evaluate(() => {
    const de = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');
    return {
      deClient: de.clientWidth,
      deScroll: de.scrollWidth,
      bodyClient: body.clientWidth,
      bodyScroll: body.scrollWidth,
      rootClient: root ? (root as HTMLElement).clientWidth : null,
      rootScroll: root ? (root as HTMLElement).scrollWidth : null,
      overflowElements: Array.from(document.querySelectorAll('*'))
        .filter(el => (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 2)
        .filter(el => {
          const style = window.getComputedStyle(el as HTMLElement);
          // only consider elements that are not intentionally scrollable (tables, etc)
          const isScrollable = style.overflowX === 'auto' || style.overflowX === 'scroll';
          if (isScrollable) return false;
          // ignore hidden
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          return (el as HTMLElement).scrollWidth - (el as HTMLElement).clientWidth > 5;
        })
        .slice(0, 5)
        .map(el => ({
          tag: el.tagName,
          cls: (el as HTMLElement).className?.toString().slice(0, 80),
          cw: (el as HTMLElement).clientWidth,
          sw: (el as HTMLElement).scrollWidth,
        })),
    };
  });
  // global scrollWidth must not exceed clientWidth (allow 2px tolerance for rounding)
  expect(result.deScroll, `documentElement scrollWidth ${result.deScroll} > clientWidth ${result.deClient} — overflowElements: ${JSON.stringify(result.overflowElements)}`).toBeLessThanOrEqual(result.deClient + 2);
  expect(result.bodyScroll, `body scrollWidth ${result.bodyScroll} > clientWidth ${result.bodyClient}`).toBeLessThanOrEqual(result.bodyClient + 2);
  if (result.rootClient !== null) {
    expect(result.rootScroll!, ` #root scrollWidth ${result.rootScroll} > clientWidth ${result.rootClient}`).toBeLessThanOrEqual(result.rootClient + 2);
  }
}

for (const vp of viewports) {
  test(`viewport ${vp.label} — Index sem overflow horizontal`, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await checkNoGlobalHorizontalOverflow(page);
  });

  test(`viewport ${vp.label} — PaginaCobranca sem overflow horizontal`, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    // usar código fictício — renderiza card de Acesso Negado, que também deve ser responsivo
    await page.goto('/cobranca/COB-TESTE123/COB-TESTE123', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await checkNoGlobalHorizontalOverflow(page);
    // logo deve estar visível quando em rota humanizada (mesmo erro, mas header não renderiza billing data — testamos Index)
  });
}

// Teste específico da logo no cabeçalho quando dados existem (mock via rota humanizada com billing mock não disponível sem DB,
// então validamos estático: o header da PaginaCobranca deve conter <img alt="SOBRE MÍDIA"> acima do issuerName)
test('PaginaCobranca header contém logo acima do nome da empresa', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  // intercepta RPC para mockar billing para validar logo visível com dados reais
  await page.route('**/rest/v1/rpc/rpc_get_public_billing*', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'test',
        numero_documento: 'DOC-123',
        codigo_operacional: 'COB-MOCK',
        public_identifier: 'COB-MOCK',
        competencia: '2026-08-01',
        vencimento: '2026-08-15',
        valor_original: 1000,
        valor_pago: 0,
        saldo: 1000,
        status: 'PENDENTE',
        numero_parcela: null,
        total_parcelas: null,
        metodo: 'PIX',
        metodos_gateway: ['PIX'],
        recorrencia: 'mensal',
        observacoes: '',
        cliente_nome: 'Restaurante Alpha Premium',
        cliente_documento: '00.000.000/0001-00',
        empresa_nome: 'Sobre Mídia Designer Ltda',
        empresa_documento: '00.000.000/0001-00',
        contrato_codigo: 'CTR-001',
        contrato_tipo: 'Anual',
        servico_faturado: 'Aluguel de Software de Mídia',
        pagamentos: [],
        establishment_name: 'Restaurante Alpha Premium',
        establishment_slug: 'restaurante-alpha-premium',
        invoice_month: 8,
        invoice_year: 2026,
        service_name: 'Aluguel de Software de Mídia',
        issuer_name: 'Sobre Mídia Designer Ltda',
      }),
    });
  });
  // mock bank data
  await page.route('**/functions/v1/inter-pix-engine', async route => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { pix: { pixCopiaECola: '00020101021226830014BR.GOV.BCB.PIX...' } } }) });
  });
  await page.goto('/cobranca/restaurante-alpha-premium/fatura-agosto/COB-MOCK', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  const logo = page.locator('img[alt="SOBRE MÍDIA"]');
  await expect(logo).toBeVisible();
  const logoBox = await logo.boundingBox();
  const issuer = page.locator('text=Sobre Mídia Designer Ltda').first();
  await expect(issuer).toBeVisible();
  const issuerBox = await issuer.boundingBox();
  // logo deve estar acima (y menor)
  expect(logoBox!.y).toBeLessThan(issuerBox!.y);
  // estabelecimento
  await expect(page.locator('[data-testid="establishment-name"]')).toContainText('Restaurante Alpha Premium');
  await expect(page.locator('[data-testid="invoice-title"]')).toContainText('Fatura');
  // sem overflow
  await checkNoGlobalHorizontalOverflow(page);
});
