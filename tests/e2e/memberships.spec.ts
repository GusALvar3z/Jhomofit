import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('filtra, busca y ofrece acciones desde la vista de membresías', async ({ page }) => {
  // La primera visita a /memberships compila la ruta en `next dev`.
  test.setTimeout(180_000);
  await login(page);

  await page.getByRole('link', { name: 'Membresías', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Membresías', level: 1 })).toBeVisible({
    timeout: 90_000,
  });

  const rows = page.getByTestId('membership-row');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThanOrEqual(2);
  await expect(rows.first().getByText(/Vencida \d+ d/)).toBeVisible();

  // La vista arranca con "Todas" activo y las vencidas marcadas.
  const todas = page.getByRole('button', { name: /^Todas/ });
  const vencidas = page.getByRole('button', { name: /^Vencidas/ });
  await expect(todas).toHaveAttribute('aria-pressed', 'true');

  await vencidas.click();
  await expect(vencidas).toHaveAttribute('aria-pressed', 'true');
  await expect(todas).toHaveAttribute('aria-pressed', 'false');
  await expect(rows.first()).toBeVisible();

  // Búsqueda por nombre: oculta a los demás alumnos.
  await todas.click();
  const search = page.getByLabel('Buscar por nombre o teléfono');
  await search.fill('Valentina');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Valentina');
  await expect(rows.getByText('Jhoel Moises')).toHaveCount(0);

  // La búsqueda también acepta dígitos del teléfono.
  await search.fill('988776655');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Jhoel Moises');

  await page.getByRole('button', { name: 'Limpiar filtros' }).first().click();
  await expect(search).toHaveValue('');
  expect(await rows.count()).toBeGreaterThanOrEqual(2);

  // Sin membresías al día, el filtro muestra el estado vacío.
  await page.getByRole('button', { name: /^Al día/ }).click();
  await expect(page.getByText('No hay membresías que coincidan con los filtros.')).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar filtros' }).first().click();
  await expect(rows.first()).toBeVisible();

  // Cada fila ofrece recordatorio manual por WhatsApp y renovación directa.
  const firstRow = rows.first();
  const reminder = firstRow.getByRole('link', { name: /^Recordar renovación de / });
  const whatsappHref = await reminder.getAttribute('href');
  expect(whatsappHref).toMatch(/^https:\/\/wa\.me\/51\d{9}\?text=/);

  const reminderText = decodeURIComponent(whatsappHref!.split('text=')[1]);
  expect(reminderText).toContain('Monto de renovación: S/');
  expect(reminderText).toContain('¿Coordinamos la renovación?');

  const renew = firstRow.getByRole('link', { name: /^Renovar membresía de / });
  await expect(renew).toHaveAttribute('href', /\/clients\/.+\?renew=1$/);
});
