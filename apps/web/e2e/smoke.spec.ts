import { expect, test } from '@playwright/test';

test('la portada se muestra en el idioma del navegador', async ({ browser }) => {
  for (const [locale, title] of [
    ['es-CL', 'Base Multiempresa'],
    ['en-US', 'Multi-company Base'],
  ] as const) {
    const context = await browser.newContext({ locale });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await context.close();
  }
});

test('la API v1 responde y exige sesión con clave de error', async ({ request }) => {
  const health = await request.get('/api/v1/health');
  expect(await health.json()).toEqual({ ok: true, api: 'v1' });

  const me = await request.get('/api/v1/me');
  expect(me.status()).toBe(401);
  expect(await me.json()).toEqual({ error: { key: 'errors.auth.required' } });
});

test('el panel sin sesión lleva al login', async ({ page }) => {
  await page.goto('/app');
  await expect(page).toHaveURL(/\/login$/);
});
