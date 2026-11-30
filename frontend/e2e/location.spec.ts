import { expect, test } from '@playwright/test';

test('searching a city changes the active location across the dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  const search = page.getByRole('textbox', { name: 'Search locations' });
  await search.fill('Kandy');
  await expect(page.getByRole('button', { name: /Kandy/ }).first()).toBeVisible();
  await page.getByRole('button', { name: /Kandy/ }).first().click();

  await expect(search).toHaveAttribute('placeholder', /currently Kandy/i);
  await expect(page.getByText(/Live atmospheric intelligence for Kandy/i)).toBeVisible();
});

test('coordinate search works without a geocoding provider', async ({ page }) => {
  await page.goto('/dashboard');
  const search = page.getByRole('textbox', { name: 'Search locations' });
  await search.fill('7.29, 80.63');
  await page.getByRole('button', { name: /7\.29, 80\.63/ }).first().click();

  await expect(search).toHaveAttribute('placeholder', /currently 7\.29, 80\.63/i);
  await expect(page.getByText(/Live atmospheric intelligence for 7\.29, 80\.63/i)).toBeVisible();
});
