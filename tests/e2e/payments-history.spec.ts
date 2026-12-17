import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { login, uniqueName } from './helpers';

test('filtra, busca y exporta el historial de pagos', async ({ page }) => {
  // La primera visita a /payments compila la ruta en `next dev`.
  test.setTimeout(180_000);
  await page.addInitScript(() => {
    Object.assign(window, { __closingPrintCalled: false });
    window.print = () => {
      Object.assign(window, { __closingPrintCalled: true });
    };
  });
  await login(page);

  const stamp = Date.now();
  const nameA = uniqueName('Alumno Yape');
  const nameB = uniqueName('Alumno Dólares');
  const conceptA = `Mensualidad E2E Historial ${stamp}`;
  const conceptB = `Asesoría USD ${stamp}`;

  const now = new Date();
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 5);
  const previousMonth = `${previous.getFullYear()}-${String(
    previous.getMonth() + 1
  ).padStart(2, '0')}`;
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const createdA = await page.request.post('/api/clients', {
    data: {
      name: nameA,
      phone: '+51 900000111',
      email: `historial-a-${stamp}@local.test`,
      consent_data: 1,
    },
  });
  expect(createdA.status(), await createdA.text()).toBe(200);
  const clientA = (await createdA.json()).client;

  const createdB = await page.request.post('/api/clients', {
    data: {
      name: nameB,
      email: `historial-b-${stamp}@local.test`,
      consent_data: 1,
    },
  });
  expect(createdB.status(), await createdB.text()).toBe(200);
  const clientB = (await createdB.json()).client;

  const paymentA = await page.request.post('/api/payments', {
    data: {
      clientId: clientA.id,
      amount: 123.45,
      currency: 'PEN',
      method: 'Yape',
      concept: conceptA,
      date: now.toISOString().slice(0, 10),
    },
  });
  expect(paymentA.status(), await paymentA.text()).toBe(200);

  const paymentB = await page.request.post('/api/payments', {
    data: {
      clientId: clientB.id,
      amount: 50,
      currency: 'USD',
      method: 'Efectivo',
      concept: conceptB,
      date: `${previousMonth}-05`,
    },
  });
  expect(paymentB.status(), await paymentB.text()).toBe(200);

  await page.getByRole('link', { name: 'Pagos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pagos', level: 1 })).toBeVisible({
    timeout: 90_000,
  });

  const rows = page.getByTestId('payment-row');
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(1);

  // Con "Todos los meses", el cierre usa el mes actual sin mezclar monedas.
  const closing = page.locator('#payment-closing');
  await expect(closing.getByRole('heading', { name: 'Cierre de caja' })).toBeVisible();
  await expect(closing).toContainText('se cierra el mes actual');
  await expect(closing.getByTestId('closing-currency')).toHaveCount(1);
  await expect(closing.getByTestId('closing-currency').first()).toContainText('Yape');
  await expect(closing.getByTestId('closing-currency').first()).toContainText('S/123.45');
  await expect(closing.getByTestId('closing-comparison')).toHaveCount(2);
  await expect(
    closing.getByTestId('closing-comparison').filter({ hasText: 'PEN' })
  ).toContainText('Sin base previa');
  await expect(
    closing.getByTestId('closing-comparison').filter({ hasText: 'USD' })
  ).toContainText('-100.0%');

  // Búsqueda por nombre, concepto y dígitos del teléfono.
  const search = page.getByLabel('Buscar por alumno, concepto o teléfono');
  await search.fill(nameA);
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(0);

  await search.fill('e2e historial');
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);

  await search.fill('900000');
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);

  await search.fill('sin coincidencias');
  await expect(page.getByText('No hay pagos que coincidan con los filtros.')).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar filtros' }).first().click();
  await expect(search).toHaveValue('');
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);

  // Filtro por método.
  const method = page.getByLabel('Método');
  await method.selectOption({ label: 'Yape' });
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(0);

  await method.selectOption({ label: 'Efectivo' });
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(0);

  await method.selectOption({ label: 'Todos los métodos' });
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);

  // Filtro por mes.
  const month = page.getByLabel('Mes');
  await month.selectOption(currentMonth);
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(0);

  await month.selectOption(previousMonth);
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(0);
  await expect(closing.getByTestId('closing-currency')).toHaveCount(1);
  await expect(closing.getByTestId('closing-currency').first()).toContainText('Efectivo');
  await expect(closing.getByTestId('closing-currency').first()).toContainText('USD 50.00');
  await expect(closing).not.toContainText('se cierra el mes actual');

  await month.selectOption({ label: 'Todos los meses' });
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);
  await expect(closing.getByTestId('closing-currency').first()).toContainText('S/123.45');

  // Filtro por moneda.
  const currency = page.getByLabel('Moneda');
  await currency.selectOption('PEN');
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(0);

  await currency.selectOption('USD');
  await expect(rows.filter({ hasText: conceptB })).toHaveCount(1);
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(0);

  await currency.selectOption({ label: 'Todas las monedas' });
  await expect(rows.filter({ hasText: conceptA })).toHaveCount(1);

  // Reutiliza el diálogo de pago rápido ya existente.
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  const dialog = page.getByRole('dialog', { name: 'Registrar pago rápido' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  // Exporta solo lo visible, con BOM y datos de ambos pagos.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar CSV' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('jhomofit-pagos-historial.csv');

  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const content = fs.readFileSync(filePath as string);
  expect(Array.from(content.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);

  const text = content.toString('utf8');
  expect(text).toContain('"Fecha","Alumno","Concepto"');
  expect(text).toContain(conceptA);
  expect(text).toContain(conceptB);
  expect(text).toContain('"123.45"');
  expect(text).toContain('"50.00"');
  expect(text).toContain('"Yape"');

  // La búsqueda vacía el historial, pero no altera los totales completos del cierre.
  await search.fill('sin coincidencias');
  await expect(page.getByText('No hay pagos que coincidan con los filtros.')).toBeVisible();
  await expect(closing.getByTestId('closing-currency')).toHaveCount(1);
  await expect(closing.getByTestId('closing-currency').first()).toContainText('S/123.45');
  await page.getByRole('button', { name: 'Limpiar filtros' }).first().click();

  const closingDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar resumen' }).click();
  const closingDownload = await closingDownloadPromise;
  expect(closingDownload.suggestedFilename()).toBe(`jhomofit-cierre-${currentMonth}.csv`);

  const closingPath = await closingDownload.path();
  expect(closingPath).toBeTruthy();
  const closingContent = fs.readFileSync(closingPath as string);
  expect(Array.from(closingContent.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  const closingText = closingContent.toString('utf8');
  expect(closingText).toContain('"Cierre de caja"');
  expect(closingText).toContain('"Totales por moneda"');
  expect(closingText).toContain('"PEN","Yape","1","123.45"');
  expect(closingText).toContain('"Comparación con el mes anterior"');
  expect(closingText).toContain('"50.00"');

  await page.getByRole('button', { name: 'Imprimir cierre' }).click();
  const printCalled = await page.evaluate(
    () => (window as Window & { __closingPrintCalled?: boolean }).__closingPrintCalled
  );
  expect(printCalled).toBe(true);

  // El modo de impresión deja visible solo el cierre y oculta sus acciones.
  await page.emulateMedia({ media: 'print' });
  await expect(closing).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pagos', level: 1 })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Imprimir cierre' })).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
});
