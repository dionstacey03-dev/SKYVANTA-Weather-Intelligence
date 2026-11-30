import { expect, test } from '@playwright/test';

test('AI chat answers from grounded weather context', async ({ page }) => {
  await page.goto('/ai');
  await page.getByRole('textbox', { name: 'Ask SKYVANTA AI' }).fill('What will the weather be tomorrow?');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByText('Tomorrow in Colombo', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Data grounded', { exact: true })).toBeVisible();
  await expect(page.getByText(/forecast/i).first()).toBeVisible();
});
