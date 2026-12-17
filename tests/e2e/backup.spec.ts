import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('descarga un respaldo completo en ZIP desde Seguridad', async ({ page }) => {
  await login(page);
  await page.goto('/settings/security');
  await expect(page.getByText('Seguridad, Respaldos y Normativa ISO')).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Respaldo completo \(\.zip\)/ }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/^jhomofit-backup-.*\.zip$/);
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  expect(fs.statSync(filePath as string).size).toBeGreaterThan(1024);
});
