import { expect, test } from '@playwright/test';

test.describe('installable PWA with offline fallback', () => {
  test.use({ baseURL: 'http://127.0.0.1:4173' });

  test('exposes a valid manifest and icon', async ({ page }) => {
    const manifestResponse = await page.request.get('/manifest.webmanifest');
    expect(manifestResponse.ok()).toBeTruthy();
    const manifest = await manifestResponse.json();
    expect(manifest.name).toContain('SKYVANTA');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThan(0);

    const iconResponse = await page.request.get('/icons/skyvanta-icon-192.png');
    expect(iconResponse.ok()).toBeTruthy();
  });

  test('shows explicitly stale weather data after an offline reload', async ({ page, context }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /good (morning|afternoon|evening)/i })).toBeVisible();

    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect(page.getByRole('heading', { name: /good (morning|afternoon|evening)/i })).toBeVisible();

    await context.setOffline(true);
    await page.reload();

    await expect(page.getByRole('heading', { name: /good (morning|afternoon|evening)/i })).toBeVisible();
    await expect(page.getByText('Cached data — live refresh failed')).toBeVisible();
    await expect(page.getByText('Cached / possibly outdated').first()).toBeVisible();
  });
});
