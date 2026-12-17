import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('oculta importes y los mantiene ocultos tras recargar', async ({ page }) => {
  await login(page);

  const activate = page.getByRole('button', { name: 'Activar modo privacidad' });
  await expect(activate).toBeVisible();
  await activate.click();

  const deactivate = page.getByRole('button', { name: 'Desactivar modo privacidad' });
  await expect(deactivate).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('••••••').first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Desactivar modo privacidad' })).toBeVisible();
  await expect(page.getByText('••••••').first()).toBeVisible();

  await page.getByRole('button', { name: 'Desactivar modo privacidad' }).click();
  await expect(page.getByRole('button', { name: 'Activar modo privacidad' })).toBeVisible();
  await expect(page.getByText(/S\/\d/).first()).toBeVisible();
});
