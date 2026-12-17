import { expect, test } from '@playwright/test';
import { login, uniqueName } from './helpers';

test('registra un alumno con consentimiento y lo muestra en la lista', async ({ page }) => {
  await login(page);
  const name = uniqueName('Alumno E2E');

  await page.getByRole('button', { name: /Registrar Nuevo Alumno/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Registrar Alumno' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Nombre del alumno').fill(name);
  await dialog.getByLabel('Email del alumno').fill(`e2e-${Date.now()}@local.test`);
  await dialog.getByLabel('Teléfono del alumno').fill('+51 999 888 777');
  await dialog.getByLabel('Objetivo del alumno').fill('Fuerza y recomposición');
  await dialog.getByRole('checkbox', { name: /tratamiento de datos/ }).check();
  await dialog.getByRole('button', { name: 'Registrar', exact: true }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
});

test('exige el consentimiento de datos antes de registrar', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: /Registrar Nuevo Alumno/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Registrar Alumno' });
  await dialog.getByLabel('Nombre del alumno').fill(uniqueName('Sin consentimiento'));

  let alertMessage = '';
  page.once('dialog', async (alert) => {
    alertMessage = alert.message();
    await alert.dismiss();
  });
  await dialog.getByRole('button', { name: 'Registrar', exact: true }).click();

  expect(alertMessage).toContain('consentimiento');
  await expect(dialog).toBeVisible();
});

test('cierra el alta con Escape y devuelve el foco al botón', async ({ page }) => {
  await login(page);
  const trigger = page.getByRole('button', { name: /Registrar Nuevo Alumno/ });
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'Registrar Alumno' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
