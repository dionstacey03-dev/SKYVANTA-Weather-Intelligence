import { stat } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('downloads a server-generated PDF report', async ({ page }) => {
  await page.goto('/reports');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Generate PDF report' }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/^SKYVANTA-Colombo-\d{4}-\d{2}-\d{2}\.pdf$/);
  const path = await download.path();
  expect(path).not.toBeNull();
  if (path) expect((await stat(path)).size).toBeGreaterThan(500);
});
