import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('sin sesión redirige al login', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Acceso JHOMOFIT' })).toBeVisible();
});

test('rechaza credenciales inválidas sin abrir la aplicación', async ({ page }) => {
  await page.goto('/login');
  await page.getByPlaceholder('Usuario').fill('usuario-inexistente');
  await page.getByPlaceholder('Contraseña').fill('clave-incorrecta');
  await page.getByRole('button', { name: 'Iniciar Sesión' }).click();
  await expect(page.getByText('Credenciales inválidas')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('inicia sesión y muestra el dashboard ejecutivo', async ({ page }) => {
  await login(page);
  await expect(page.getByText('Atletas Activos')).toBeVisible();
  await expect(page.getByText('Resumen Financiero')).toBeVisible();
  await expect(page.getByRole('link', { name: /Exportar CSV/ })).toBeVisible();
});
