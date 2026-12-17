import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { login, uniqueName } from './helpers';

test('registra un pago rápido desde el dashboard', async ({ page }) => {
  await login(page);
  const name = uniqueName('Alumno Pago');

  const created = await page.request.post('/api/clients', {
    data: { name, email: `pago-${Date.now()}@local.test`, consent_data: 1 },
  });
  expect(created.status(), await created.text()).toBe(200);
  await page.reload();

  await page.getByRole('button', { name: 'Registrar pago', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Registrar pago rápido' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Alumno').selectOption({ label: name });
  await dialog.getByLabel('Monto').fill('150.50');
  await dialog.getByLabel('Concepto').fill('Mensualidad E2E');
  await dialog.getByRole('button', { name: 'Guardar pago' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText(/Mensualidad E2E · Efectivo/)).toBeVisible();
});

test('descarga el CSV del mes con BOM y datos del pago', async ({ page }) => {
  await login(page);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: /Exportar CSV/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^jhomofit-pagos-\d{4}-\d{2}\.csv$/);

  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const content = fs.readFileSync(filePath as string);
  expect(Array.from(content.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  const text = content.toString('utf8');
  expect(text).toContain('"Fecha","Alumno","Concepto"');
  expect(text).toContain('Mensualidad E2E');
  expect(text).toContain('"150.50"');
});
