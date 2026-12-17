import fs from 'node:fs';
import path from 'node:path';
import { startIsolatedServer, PROJECT_ROOT } from '../helpers/isolated-server.mjs';

const PORT = Number(process.env.E2E_PORT || 3100);
const RUNTIME_FILE = path.join(PROJECT_ROOT, '.test-tmp', 'e2e-runtime.json');

function removeStaleRuns() {
  const tempParent = path.join(PROJECT_ROOT, '.test-tmp');
  if (!fs.existsSync(tempParent)) return;
  for (const entry of fs.readdirSync(tempParent, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name.startsWith('e2e-')) {
      fs.rmSync(path.join(tempParent, entry.name), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  }
}

let server;
let shuttingDown = false;

async function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  try {
    await server?.stop();
  } catch {
    // El proceso de Next.js puede haber terminado ya.
  }
  fs.rmSync(RUNTIME_FILE, { force: true });
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

try {
  removeStaleRuns();
  server = await startIsolatedServer({ port: PORT, prefix: 'e2e-' });
  fs.mkdirSync(path.dirname(RUNTIME_FILE), { recursive: true });
  fs.writeFileSync(
    RUNTIME_FILE,
    JSON.stringify({ baseUrl: server.baseUrl, credentials: server.credentials }, null, 2)
  );
  // Playwright apaga el proceso al terminar la ejecución.
  setInterval(() => {}, 60_000);
} catch (error) {
  console.error('[e2e] No se pudo iniciar el servidor aislado:', error);
  await shutdown(1);
}
