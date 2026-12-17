import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

const HELPERS_DIR = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HELPERS_DIR, '..', '..');
export const TEST_USERNAME = 'smoke-trainer';
export const TEST_PASSWORD = 'SmokeTest2026!';

function copyFile(source, destination) {
  fs.copyFileSync(path.join(PROJECT_ROOT, source), path.join(destination, source));
}

function copyDirectory(source, destination) {
  fs.cpSync(path.join(PROJECT_ROOT, source), path.join(destination, source), { recursive: true });
}

async function availablePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  await new Promise((resolve) => server.close(resolve));
  if (!port) throw new Error('No se pudo reservar un puerto para las pruebas.');
  return port;
}

async function prepareDatabase(tempRoot) {
  const dataDir = path.join(tempRoot, 'data');
  const destination = path.join(dataDir, 'jhomofit_database.db');
  const sourcePath = path.join(PROJECT_ROOT, 'data', 'jhomofit_database.db');
  fs.mkdirSync(dataDir, { recursive: true });

  if (fs.existsSync(sourcePath)) {
    const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
    try {
      // backup() incluye los cambios que aún estén en el WAL y no bloquea la app real.
      await source.backup(destination);
    } finally {
      source.close();
    }
  }

  const copiedDatabase = fs.existsSync(destination);
  if (copiedDatabase) {
    const isolated = new Database(destination);
    try {
      isolated
        .prepare('INSERT OR REPLACE INTO Users (id, username, passwordHash) VALUES (?, ?, ?)')
        .run('user-smoke-tests', TEST_USERNAME, bcrypt.hashSync(TEST_PASSWORD, 4));
    } finally {
      isolated.close();
    }
  }

  return {
    dbPath: destination,
    credentials: copiedDatabase
      ? { username: TEST_USERNAME, password: TEST_PASSWORD }
      : { username: 'jhoelmoises', password: 'Jhomofit2026!' },
  };
}

async function waitUntilReady(baseUrl, child, output) {
  const deadline = Date.now() + 120_000;
  let lastError;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Next.js terminó antes de iniciar.\n${output()}`);
    }

    try {
      const response = await fetch(`${baseUrl}/api/clients`);
      if (response.status === 401) return;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Next.js no estuvo listo a tiempo: ${String(lastError)}\n${output()}`);
}

export async function startIsolatedServer(options = {}) {
  const { port: preferredPort, prefix = 'smoke-' } = options;
  const tempParent = path.join(PROJECT_ROOT, '.test-tmp');
  fs.mkdirSync(tempParent, { recursive: true });
  const tempRoot = fs.mkdtempSync(path.join(tempParent, prefix));

  for (const directory of ['app', 'components', 'lib', 'public']) {
    copyDirectory(directory, tempRoot);
  }
  fs.symlinkSync(
    path.join(PROJECT_ROOT, 'node_modules'),
    path.join(tempRoot, 'node_modules'),
    'junction'
  );

  for (const file of [
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    'next-env.d.ts',
    'next.config.js',
    'postcss.config.js',
    'tailwind.config.js',
    'middleware.ts',
  ]) {
    copyFile(file, tempRoot);
  }

  const { dbPath, credentials } = await prepareDatabase(tempRoot);
  const port = preferredPort ?? (await availablePort());
  const baseUrl = `http://127.0.0.1:${port}`;
  const nextBinary = path.join(PROJECT_ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
  const logs = [];
  const output = () => logs.join('').slice(-12_000);

  const child = spawn(process.execPath, [nextBinary, 'dev', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: tempRoot,
    env: {
      ...process.env,
      JHOMOFIT_SESSION_SECRET: 'jhomofit-isolated-smoke-tests-only',
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => logs.push(chunk));
  child.stderr.on('data', (chunk) => logs.push(chunk));

  const exited = new Promise((resolve) => child.once('exit', resolve));

  async function stop() {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5_000))]);
      if (child.exitCode === null) {
        child.kill('SIGKILL');
        await exited;
      }
    }

    fs.rmSync(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  try {
    await waitUntilReady(baseUrl, child, output);
  } catch (error) {
    await stop();
    throw error;
  }

  return { baseUrl, credentials, dbPath, tempRoot, output, stop };
}
