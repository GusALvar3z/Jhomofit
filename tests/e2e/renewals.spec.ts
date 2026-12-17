import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('la alerta de renovación abre el formulario y renueva la membresía', async ({ page }) => {
  // La primera visita a /clients/[id] compila la ruta en `next dev`.
  test.setTimeout(180_000);
  await login(page);

  const panel = page.getByRole('region', { name: 'Renovaciones pendientes' });
  await expect(panel).toBeVisible();
  await expect(panel.getByText(/vencida/i).first()).toBeVisible();

  const reminder = panel.getByRole('link', { name: /^Recordar renovación de / }).first();
  const whatsappHref = await reminder.getAttribute('href');
  expect(whatsappHref).toBeTruthy();
  expect(whatsappHref).toMatch(/^https:\/\/wa\.me\/51\d{9}\?text=/);

  const reminderText = decodeURIComponent(whatsappHref!.split('text=')[1]);
  expect(reminderText).toContain('membresía');
  expect(reminderText).toContain('Monto de renovación: S/');
  expect(reminderText).toContain('¿Coordinamos la renovación?');

  const renewLink = panel.getByRole('link', { name: /^Renovar membresía de / }).first();
  const href = await renewLink.getAttribute('href');
  const clientId = href?.match(/\/clients\/([^?]+)/)?.[1];
  expect(clientId).toBeTruthy();

  await renewLink.click();

  await expect(page.getByRole('heading', { name: /Membresía y Pagos/ })).toBeVisible({
    timeout: 90_000,
  });

  const dialog = page.getByRole('dialog', { name: 'Renovar membresía' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Vence actualmente el/)).toBeVisible();

  // El parámetro se limpia al abrir para no reabrir el formulario al recargar.
  expect(new URL(page.url()).searchParams.has('renew')).toBe(false);

  await dialog.getByRole('button', { name: 'Confirmar renovación' }).click();
  await expect(page.getByText(/Membresía renovada hasta/)).toBeVisible({ timeout: 30_000 });

  const response = await page.request.get(`/api/memberships?clientId=${clientId}`);
  expect(response.status(), await response.text()).toBe(200);
  const data = await response.json();
  const renewalDate = data.memberships?.[0]?.renewalDate;
  expect(renewalDate).toBeTruthy();
  expect(new Date(`${renewalDate}T00:00:00`).getTime()).toBeGreaterThan(Date.now());
});
