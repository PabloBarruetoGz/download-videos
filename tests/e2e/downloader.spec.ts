import { expect, test } from '@playwright/test';

test('muestra las plataformas y reconoce enlaces admitidos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('YouTube', { exact: true })).toBeVisible();
  await page.getByPlaceholder('Pega aqui el enlace del video').fill('https://youtu.be/example');
  await expect(page.locator('.badge')).toHaveText('YT');
});

test('inicia una descarga desde el formulario', async ({ page }) => {
  await page.route('**/api/download?**', (route) => route.fulfill({
    status: 200,
    headers: { 'Content-Type': 'video/mp4', 'Content-Disposition': 'attachment; filename="fixture.mp4"' },
    body: 'fixture',
  }));
  await page.goto('/');
  await page.getByPlaceholder('Pega aqui el enlace del video').fill('https://youtu.be/example');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar' }).click();
  expect((await pending).suggestedFilename()).toBe('fixture.mp4');
});
