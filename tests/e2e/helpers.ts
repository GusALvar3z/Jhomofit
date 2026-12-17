import fs from 'node:fs';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';

export interface E2eRuntime {
  baseUrl: string;
  credentials: { username: string; password: string };
}

const SESSION_COOKIE = 'jhomofit_session';

export function readRuntime(): E2eRuntime {
  const file = path.join(process.cwd(), '.test-tmp', 'e2e-runtime.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')) as E2eRuntime;
}

export function uniqueName(prefix: string): string {
  return `${prefix} ${Date.now()}`;
}

async function hasSessionCookie(page: Page): Promise<boolean> {
  const cookies = await page.context().cookies();
  return cookies.some((cookie) => cookie.name === SESSION_COOKIE);
}

export async function login(page: Page): Promise<void> {
  const { credentials } = readRuntime();

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto('/login');

    // La tarjeta del login anima su opacidad al hidratar; esperar esa señal
    // evita enviar el formulario antes de que React conecte el onSubmit.
    await page
      .waitForFunction(
        () => {
          const form = document.querySelector('form');
          const card = form?.parentElement;
          if (!card) return false;
          return Number.parseFloat(getComputedStyle(card).opacity || '0') > 0.99;
        },
        undefined,
        { timeout: 15_000 }
      )
      .catch(() => undefined);

    await page.getByPlaceholder('Usuario').fill(credentials.username);
    await page.getByPlaceholder('Contraseña').fill(credentials.password);
    await page.getByRole('button', { name: 'Iniciar Sesión' }).click();

    let authenticated = false;
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      if (await hasSessionCookie(page)) {
        authenticated = true;
        break;
      }
      if (new URL(page.url()).pathname !== '/login') break;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    if (authenticated) {
      await page.goto('/');
      break;
    }
  }

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: /Bienvenido, Entrenador/ })).toBeVisible();
}
