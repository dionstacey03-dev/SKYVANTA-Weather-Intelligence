import { expect, test } from '@playwright/test';

const routes = [
  ['Forecast', '/forecast', 'Forecast intelligence'],
  ['Weather Maps', '/maps', 'Weather maps'],
  ['Air Quality', '/air-quality', 'Air quality'],
  ['Weather Alerts', '/alerts', 'Alerts & warnings'],
  ['Comparison', '/comparison', 'Weather comparison'],
  ['Historical', '/historical', 'Past weather'],
  ['Travel Weather', '/travel', 'Travel weather'],
  ['Sri Lanka', '/sri-lanka', 'Sri Lanka weather intelligence'],
  ['SKYVANTA AI', '/ai', 'Ask the sky'],
  ['Saved Locations', '/locations', 'Saved locations'],
  ['Reports', '/reports', 'Weather reports'],
  ['Settings', '/settings', 'Settings'],
  ['Profile', '/profile', 'Your profile'],
] as const;

test('dashboard renders live provider data with provenance', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: /good (morning|afternoon|evening)/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Conditions in detail' })).toBeVisible();
  await expect(page.getByText('Live data', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Live atmospheric intelligence for Colombo/i)).toBeVisible();
});

for (const [label, path, heading] of routes) {
  test(`sidebar navigation opens ${label}`, async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
}

test('unknown routes show the not found page with a working link home', async ({ page }) => {
  await page.goto('/this-route-does-not-exist');
  await expect(page.getByRole('heading', { name: 'Route not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to dashboard' }).click();
  await expect(page).toHaveURL(new RegExp('/dashboard
});

test('mobile layout keeps the dashboard within the viewport and navigation usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');

  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);

  await page.getByRole('button', { name: 'Open navigation' }).click();
  const sidebar = page.locator('#primary-sidebar');
  await expect(sidebar).toBeVisible();
  await sidebar.getByRole('link', { name: 'Forecast' }).click();
  await expect(page).toHaveURL(new RegExp('/forecast
  await expect(page.getByRole('heading', { name: 'Forecast intelligence' })).toBeVisible();
});

test('mobile navigation closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#primary-sidebar')).toHaveCSS('transform', /matrix\\(1, 0, 0, 1, -/);
});
));
});

test('mobile layout keeps the dashboard within the viewport and navigation usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');

  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);

  await page.getByRole('button', { name: 'Open navigation' }).click();
  const sidebar = page.locator('#primary-sidebar');
  await expect(sidebar).toBeVisible();
  await sidebar.getByRole('link', { name: 'Forecast' }).click();
  await expect(page).toHaveURL(/\\/forecast$/);
  await expect(page.getByRole('heading', { name: 'Forecast intelligence' })).toBeVisible();
});

test('mobile navigation closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#primary-sidebar')).toHaveCSS('transform', /matrix\\(1, 0, 0, 1, -/);
});
));
  await expect(page.getByRole('heading', { name: 'Forecast intelligence' })).toBeVisible();
});

test('mobile navigation closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#primary-sidebar')).toHaveCSS('transform', /matrix\\(1, 0, 0, 1, -/);
});
));
});

test('mobile layout keeps the dashboard within the viewport and navigation usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');

  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);

  await page.getByRole('button', { name: 'Open navigation' }).click();
  const sidebar = page.locator('#primary-sidebar');
  await expect(sidebar).toBeVisible();
  await sidebar.getByRole('link', { name: 'Forecast' }).click();
  await expect(page).toHaveURL(/\\/forecast$/);
  await expect(page.getByRole('heading', { name: 'Forecast intelligence' })).toBeVisible();
});

test('mobile navigation closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#primary-sidebar')).toHaveCSS('transform', /matrix\\(1, 0, 0, 1, -/);
});
