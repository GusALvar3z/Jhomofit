import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import Database from 'better-sqlite3';
import { zipSync } from 'fflate';
import { PROJECT_ROOT, startIsolatedServer } from './helpers/isolated-server.mjs';

let server;
let sessionCookie = '';
let clientId;
let firstAnthropometricId;
let secondAnthropometricId;
let backupBuffer;

async function api(pathname, options = {}) {
  const headers = new Headers(options.headers);
  if (options.authenticated !== false && sessionCookie) headers.set('Cookie', sessionCookie);

  let body = options.body;
  if (options.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.json);
  }

  const response = await fetch(`${server.baseUrl}${pathname}`, {
    method: options.method ?? 'GET',
    headers,
    body,
    redirect: 'manual',
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Los respaldos y las fotos no son JSON; sus pruebas usan fetch directamente.
  }
  return { response, data, text };
}

function imageForm({ buffer, filename, type, slot = 'front', date = '2026-12-14' }) {
  const form = new FormData();
  form.set('clientId', clientId);
  form.set('date', date);
  form.set('slot', slot);
  form.set('file', new Blob([buffer], { type }), filename);
  return form;
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function addWeeks(date, weeks) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + weeks * 7);
  return result.toISOString().slice(0, 10);
}

describe('Humo de API sobre una copia aislada', { concurrency: 1 }, () => {
  before(async () => {
    server = await startIsolatedServer();
    assert.notEqual(
      path.resolve(server.dbPath),
      path.join(PROJECT_ROOT, 'data', 'jhomofit_database.db'),
      'La prueba jamás debe abrir la base real como destino'
    );
  });

  after(async () => {
    if (server) await server.stop();
  });

  it('devuelve 401 sin sesión y rechaza credenciales inválidas', async () => {
    const protectedResponse = await api('/api/clients', { authenticated: false });
    assert.equal(protectedResponse.response.status, 401);
    assert.equal(protectedResponse.data.error, 'No autorizado');

    const invalidLogin = await api('/api/auth', {
      method: 'POST',
      authenticated: false,
      json: { username: server.credentials.username, password: 'incorrecta' },
    });
    assert.equal(invalidLogin.response.status, 401);
    assert.equal(invalidLogin.data.error, 'Credenciales inválidas');
  });

  it('inicia sesión y habilita el acceso con la cookie HMAC', async () => {
    const login = await api('/api/auth', {
      method: 'POST',
      authenticated: false,
      json: server.credentials,
    });
    assert.equal(login.response.status, 200, login.text);
    assert.equal(login.data.success, true);

    const setCookie = login.response.headers.get('set-cookie');
    assert.ok(setCookie?.startsWith('jhomofit_session='));
    assert.match(setCookie, /HttpOnly/i);
    sessionCookie = setCookie.split(';', 1)[0];

    const authorized = await api('/api/clients');
    assert.equal(authorized.response.status, 200);
    assert.ok(Array.isArray(authorized.data.clients));
  });

  it('valida y completa el alta, consulta y edición de un alumno', async () => {
    const invalid = await api('/api/clients', { method: 'POST', json: { name: '  ' } });
    assert.equal(invalid.response.status, 400);

    const withoutConsent = await api('/api/clients', {
      method: 'POST',
      json: { name: 'Alumno Sin Consentimiento' },
    });
    assert.equal(withoutConsent.response.status, 400);
    assert.match(withoutConsent.data.error, /consentimiento.*datos/i);

    const created = await api('/api/clients', {
      method: 'POST',
      json: {
        name: 'Alumno Smoke Temporal',
        email: 'smoke@example.test',
        birthDate: '1990-06-15',
        gender: 'M',
        goal: 'Validación automatizada',
        activityLevel: 'Moderado',
        consent_data: 1,
        consent_photos: 0,
      },
    });
    assert.equal(created.response.status, 200, created.text);
    clientId = created.data.client.id;
    assert.ok(clientId.startsWith('client-'));
    assert.equal(created.data.client.consent_data, 1);
    assert.equal(created.data.client.consent_photos, 0);
    assert.ok(created.data.client.date_accepted);

    const photoWithoutConsent = await api('/api/progress-photos', {
      method: 'POST',
      body: imageForm({
        buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
        filename: 'no-consent.jpg',
        type: 'image/jpeg',
      }),
    });
    assert.equal(photoWithoutConsent.response.status, 403);
    assert.match(photoWithoutConsent.data.error, /consentimiento.*fotograf/i);

    const updated = await api('/api/clients', {
      method: 'PUT',
      json: {
        id: clientId,
        name: 'Alumno Smoke Editado',
        goal: 'Actualización verificada',
        consent_data: 1,
        consent_photos: 1,
      },
    });
    assert.equal(updated.response.status, 200, updated.text);
    assert.equal(updated.data.client.name, 'Alumno Smoke Editado');
    assert.equal(updated.data.client.consent_data, 1);

    const listed = await api('/api/clients');
    assert.equal(listed.data.clients.filter((client) => client.id === clientId).length, 1);
  });

  it('crea, actualiza por fecha y elimina antropometrías con validación', async () => {
    const invalid = await api('/api/anthropometrics', {
      method: 'POST',
      json: { clientId, weight: 0, height: 178 },
    });
    assert.equal(invalid.response.status, 400);

    const measurement = {
      clientId,
      date: '2026-12-14',
      weight: 82.5,
      targetWeight: 78,
      height: 178,
      skinfoldTriceps: 12,
      skinfoldBiceps: 6,
      skinfoldSubscapular: 15,
      skinfoldSuprailiac: 18,
      skinfoldAbdominal: 22,
      skinfoldThigh: 16,
      skinfoldCalf: 10,
      perimWaist: 86,
      perimHip: 102,
      boneHumerus: 7,
      boneFemur: 9.5,
      boneBistyloid: 5.8,
    };
    const created = await api('/api/anthropometrics', { method: 'POST', json: measurement });
    assert.equal(created.response.status, 200, created.text);
    firstAnthropometricId = created.data.anthropometric.id;

    const updated = await api('/api/anthropometrics', {
      method: 'POST',
      json: { ...measurement, weight: 83 },
    });
    assert.equal(updated.response.status, 200, updated.text);
    assert.equal(updated.data.anthropometric.id, firstAnthropometricId);
    assert.equal(updated.data.anthropometric.weight, 83);

    const second = await api('/api/anthropometrics', {
      method: 'POST',
      json: { ...measurement, date: '2026-12-15', weight: 82.8 },
    });
    secondAnthropometricId = second.data.anthropometric.id;

    let history = await api(`/api/anthropometrics?clientId=${encodeURIComponent(clientId)}`);
    assert.equal(history.data.anthropometrics.length, 2);

    const removed = await api(`/api/anthropometrics?id=${encodeURIComponent(secondAnthropometricId)}`, {
      method: 'DELETE',
    });
    assert.equal(removed.response.status, 200, removed.text);
    assert.equal(removed.data.deletedId, secondAnthropometricId);

    history = await api(`/api/anthropometrics?clientId=${encodeURIComponent(clientId)}`);
    assert.equal(history.data.anthropometrics.length, 1);
    assert.equal(history.data.anthropometrics[0].id, firstAnthropometricId);
  });

  it('registra molestias por zona, valida la escala y genera alerta preventiva', async () => {
    const invalid = await api('/api/discomfort', {
      method: 'POST',
      json: { clientId, date: '2026-12-14', zone: 'Rodilla izquierda', painLevel: 0 },
    });
    assert.equal(invalid.response.status, 400);

    const created = await api('/api/discomfort', {
      method: 'POST',
      json: {
        clientId,
        date: '2026-12-14',
        zone: 'Rodilla izquierda',
        painLevel: 8,
        notes: 'Molestia posterior al entrenamiento, sin diagnóstico.',
      },
    });
    assert.equal(created.response.status, 200, created.text);
    assert.equal(created.data.report.painLevel, 8);
    assert.equal(created.data.severity, 'high');

    const history = await api(`/api/discomfort?clientId=${encodeURIComponent(clientId)}`);
    assert.equal(history.response.status, 200);
    assert.equal(history.data.reports.length, 1);
    assert.equal(history.data.reports[0].zone, 'Rodilla izquierda');
  });

  it('registra pagos y renueva membresías con periodo y sesiones coherentes', async () => {
    const membership = await api('/api/memberships', {
      method: 'POST',
      json: {
        clientId,
        modality: 'Mensual',
        fee: 100,
        currency: 'PEN',
        startDate: '2026-01-01',
        renewalDate: '2020-01-01',
        weeks: 4,
        sessionsContracted: 8,
        sessionsUsed: 5,
        paymentStatus: 'Pendiente',
      },
    });
    assert.equal(membership.response.status, 200, membership.text);

    const invalidPayment = await api('/api/payments', {
      method: 'POST',
      json: { clientId, amount: 0 },
    });
    assert.equal(invalidPayment.response.status, 400);

    const payment = await api('/api/payments', {
      method: 'POST',
      json: {
        clientId,
        date: '2026-12-14',
        amount: 120,
        method: 'Efectivo',
        concept: 'Pago smoke',
        markMembershipPaid: true,
      },
    });
    assert.equal(payment.response.status, 200, payment.text);
    assert.equal(payment.data.payment.amount, 120);

    const renewed = await api('/api/memberships/renew', {
      method: 'POST',
      json: { clientId, amount: 150, weeks: 4, sessionsContracted: 12 },
    });
    assert.equal(renewed.response.status, 200, renewed.text);
    assert.equal(renewed.data.membership.paymentStatus, 'Pagado');
    assert.equal(renewed.data.membership.sessionsUsed, 0);
    assert.equal(renewed.data.membership.sessionsContracted, 12);
    assert.equal(renewed.data.payment.periodStart, todayUtc());
    assert.equal(renewed.data.membership.renewalDate, addWeeks(todayUtc(), 4));
    assert.equal(renewed.data.client.sessionsCompleted, 0);

    const payments = await api(`/api/payments?clientId=${encodeURIComponent(clientId)}`);
    assert.equal(payments.data.payments.length, 2);
    assert.equal(payments.data.payments.reduce((total, item) => total + item.amount, 0), 270);
  });

  it('acepta JPG, PNG y WebP y sirve los archivos con su MIME real', async () => {
    const images = [
      {
        buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46]),
        filename: 'front.jpg',
        type: 'image/jpeg',
        slot: 'front',
      },
      {
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]),
        filename: 'back.png',
        type: 'image/png',
        slot: 'back',
      },
      {
        buffer: (() => {
          const buffer = Buffer.alloc(20);
          buffer.write('RIFF', 0, 'ascii');
          buffer.write('WEBP', 8, 'ascii');
          return buffer;
        })(),
        filename: 'right.webp',
        type: 'image/webp',
        slot: 'profileRight',
      },
    ];

    for (const image of images) {
      const uploaded = await api('/api/progress-photos', {
        method: 'POST',
        body: imageForm(image),
      });
      assert.equal(uploaded.response.status, 200, uploaded.text);
      assert.equal(uploaded.data.mimeType, image.type);

      const served = await fetch(`${server.baseUrl}${uploaded.data.url}`, {
        headers: { Cookie: sessionCookie },
      });
      assert.equal(served.status, 200);
      assert.equal(served.headers.get('content-type'), image.type);
      assert.deepEqual(Buffer.from(await served.arrayBuffer()), image.buffer);
    }

    const photos = await api(`/api/progress-photos?clientId=${encodeURIComponent(clientId)}`);
    assert.equal(photos.data.progressPhotos.length, 1);
    assert.ok(photos.data.progressPhotos[0].frontUrl);
    assert.ok(photos.data.progressPhotos[0].backUrl);
    assert.ok(photos.data.progressPhotos[0].profileRightUrl);
  });

  it('rechaza imágenes inválidas y archivos que superan 8 MB', async () => {
    const invalid = await api('/api/progress-photos', {
      method: 'POST',
      body: imageForm({ buffer: Buffer.from('no es una imagen'), filename: 'fake.jpg', type: 'image/jpeg' }),
    });
    assert.equal(invalid.response.status, 400);
    assert.match(invalid.data.error, /Formato no permitido/);

    const oversizedBuffer = Buffer.alloc(8 * 1024 * 1024 + 1);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(oversizedBuffer);
    const oversized = await api('/api/progress-photos', {
      method: 'POST',
      body: imageForm({ buffer: oversizedBuffer, filename: 'large.png', type: 'image/png' }),
    });
    assert.equal(oversized.response.status, 400);
    assert.match(oversized.data.error, /8 MB/);
  });

  it('exporta el expediente individual completo con registros y fotos', async () => {
    const exported = await api(`/api/clients/export?clientId=${encodeURIComponent(clientId)}`);
    assert.equal(exported.response.status, 200, exported.text);
    assert.match(exported.response.headers.get('content-type') ?? '', /application\/json/);
    assert.equal(exported.response.headers.get('cache-control'), 'no-store');
    assert.match(exported.response.headers.get('content-disposition') ?? '', /\.json/);
    assert.equal(exported.data.client.id, clientId);
    assert.equal(exported.data.anthropometrics.length, 1);
    assert.equal(exported.data.payments.length, 2);
    assert.equal(exported.data.discomfortReports.length, 1);
    assert.equal(exported.data.photoFiles.length, 3);
    assert.ok(
      exported.data.photoFiles.some(
        (photo) => photo.dataBase64 === Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46]).toString('base64')
      )
    );
  });

  it('exporta pagos mensuales en CSV con filtro y validación', async () => {
    const exported = await api('/api/payments/export?month=2026-12');
    assert.equal(exported.response.status, 200, exported.text);
    assert.match(exported.response.headers.get('content-type') ?? '', /text\/csv/);
    assert.match(exported.response.headers.get('content-disposition') ?? '', /2026-12\.csv/);
    assert.equal(exported.response.headers.get('cache-control'), 'no-store');
    const rawResponse = await fetch(`${server.baseUrl}/api/payments/export?month=2026-12`, {
      headers: { Cookie: sessionCookie },
    });
    const rawBytes = Buffer.from(await rawResponse.arrayBuffer());
    assert.deepEqual(Array.from(rawBytes.subarray(0, 3)), [0xef, 0xbb, 0xbf]);
    assert.match(exported.text, /"Fecha","Alumno","Concepto"/);
    assert.match(exported.text, /Alumno Smoke Editado/);
    assert.match(exported.text, /Pago smoke/);
    assert.match(exported.text, /"120\.00"/);
    assert.match(exported.text, /"150\.00"/);

    const empty = await api('/api/payments/export?month=2025-01');
    assert.equal(empty.response.status, 200);
    assert.equal(empty.text.trim().split('\r\n').length, 1);

    const invalid = await api('/api/payments/export?month=2026-99');
    assert.equal(invalid.response.status, 400);
  });

  it('genera un respaldo SQLite íntegro y lo restaura con Payments', async () => {
    const response = await fetch(`${server.baseUrl}/api/backup`, { headers: { Cookie: sessionCookie } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/vnd.sqlite3');
    backupBuffer = Buffer.from(await response.arrayBuffer());
    assert.equal(backupBuffer.subarray(0, 16).toString('latin1'), 'SQLite format 3\u0000');

    const expectedHash = createHash('sha256').update(backupBuffer).digest('hex');
    assert.equal(response.headers.get('x-backup-sha256'), expectedHash);

    const form = new FormData();
    form.set('file', new Blob([backupBuffer], { type: 'application/vnd.sqlite3' }), 'smoke-with-payments.db');
    const restored = await api('/api/restore', { method: 'POST', body: form });
    assert.equal(restored.response.status, 200, restored.text);
    assert.equal(restored.data.success, true);
    assert.equal(restored.data.restored.sha256, expectedHash);
    assert.equal(restored.data.counts.Payments, 2);
    assert.ok(restored.data.counts.Clients >= 1);
  });

  it('descarga y restaura conjuntamente SQLite y las fotos desde un ZIP', async () => {
    const photosBefore = await api(`/api/progress-photos?clientId=${encodeURIComponent(clientId)}`);
    const frontUrl = photosBefore.data.progressPhotos[0].frontUrl;
    const originalFront = await fetch(`${server.baseUrl}${frontUrl}`, { headers: { Cookie: sessionCookie } });
    const originalBytes = Buffer.from(await originalFront.arrayBuffer());

    const response = await fetch(`${server.baseUrl}/api/backup?format=zip`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/zip');
    assert.equal(response.headers.get('x-backup-photos'), '3');
    assert.match(response.headers.get('x-backup-filename') ?? '', /\.zip$/);
    const archive = Buffer.from(await response.arrayBuffer());
    assert.equal(archive.subarray(0, 2).toString('latin1'), 'PK');
    assert.equal(
      response.headers.get('x-backup-sha256'),
      createHash('sha256').update(archive).digest('hex')
    );

    const deleted = await api(
      `/api/progress-photos?clientId=${encodeURIComponent(clientId)}&date=2026-12-14&slot=front`,
      { method: 'DELETE' }
    );
    assert.equal(deleted.response.status, 200, deleted.text);
    const missing = await fetch(`${server.baseUrl}${frontUrl}`, { headers: { Cookie: sessionCookie } });
    assert.equal(missing.status, 404);

    const form = new FormData();
    form.set('file', new Blob([archive], { type: 'application/zip' }), 'smoke-complete.zip');
    const restored = await api('/api/restore', { method: 'POST', body: form });
    assert.equal(restored.response.status, 200, restored.text);
    assert.equal(restored.data.restored.format, 'zip');
    assert.equal(restored.data.restored.photos, 3);
    assert.ok(restored.data.restored.photoBytes > 0);
    assert.ok(restored.data.safetyBackup.photosPath);
    assert.equal(restored.data.counts.Payments, 2);

    const recovered = await fetch(`${server.baseUrl}${frontUrl}`, { headers: { Cookie: sessionCookie } });
    assert.equal(recovered.status, 200);
    assert.deepEqual(Buffer.from(await recovered.arrayBuffer()), originalBytes);
  });

  it('revierte el intercambio de fotos si la base del ZIP tiene referencias rotas', async () => {
    const photosBefore = await api(`/api/progress-photos?clientId=${encodeURIComponent(clientId)}`);
    const frontUrl = photosBefore.data.progressPhotos[0].frontUrl;
    const before = await fetch(`${server.baseUrl}${frontUrl}`, { headers: { Cookie: sessionCookie } });
    const beforeBytes = Buffer.from(await before.arrayBuffer());

    const brokenPath = path.join(server.tempRoot, 'broken-foreign-key.db');
    fs.writeFileSync(brokenPath, backupBuffer);
    const broken = new Database(brokenPath);
    broken.pragma('foreign_keys = OFF');
    broken
      .prepare('INSERT INTO Anthropometrics (id, clientId, date) VALUES (?, ?, ?)')
      .run('broken-fk-smoke', 'client-that-does-not-exist', '2026-12-14');
    broken.close();

    const archive = Buffer.from(
      zipSync({
        'jhomofit.db': fs.readFileSync(brokenPath),
        'photos/client-smoke/replacement.jpg': Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      })
    );
    const form = new FormData();
    form.set('file', new Blob([archive], { type: 'application/zip' }), 'broken-foreign-key.zip');
    const rejected = await api('/api/restore', { method: 'POST', body: form });
    assert.equal(rejected.response.status, 400);
    assert.match(rejected.data.error, /referencias rotas/i);

    const current = await fetch(`${server.baseUrl}${frontUrl}`, { headers: { Cookie: sessionCookie } });
    assert.equal(current.status, 200);
    assert.deepEqual(Buffer.from(await current.arrayBuffer()), beforeBytes);
    assert.equal(
      fs.existsSync(path.join(server.tempRoot, 'data', 'photos', 'client-smoke', 'replacement.jpg')),
      false
    );
    const clients = await api('/api/clients');
    assert.equal(clients.data.clients.some((client) => client.id === clientId), true);
  });

  it('rechaza un ZIP con path traversal sin alterar las fotos actuales', async () => {
    const malicious = Buffer.from(
      zipSync({
        'jhomofit.db': backupBuffer,
        'photos/../outside.jpg': Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      })
    );
    const form = new FormData();
    form.set('file', new Blob([malicious], { type: 'application/zip' }), 'malicious.zip');
    const rejected = await api('/api/restore', { method: 'POST', body: form });
    assert.equal(rejected.response.status, 400);
    assert.match(rejected.data.error, /ruta de foto inválida/i);

    const photos = await api(`/api/progress-photos?clientId=${encodeURIComponent(clientId)}`);
    const frontUrl = photos.data.progressPhotos[0].frontUrl;
    const current = await fetch(`${server.baseUrl}${frontUrl}`, { headers: { Cookie: sessionCookie } });
    assert.equal(current.status, 200);
    assert.equal(fs.existsSync(path.join(server.tempRoot, 'outside.jpg')), false);
  });

  it('restaura respaldos antiguos sin Payments y verifica integridad y claves foráneas', async () => {
    const legacyPath = path.join(server.tempRoot, 'legacy-without-payments.db');
    fs.writeFileSync(legacyPath, backupBuffer);
    const legacy = new Database(legacyPath);
    legacy.exec('DROP TABLE Payments;');
    legacy.close();

    const form = new FormData();
    form.set(
      'file',
      new Blob([fs.readFileSync(legacyPath)], { type: 'application/vnd.sqlite3' }),
      'legacy-without-payments.db'
    );
    const restored = await api('/api/restore', { method: 'POST', body: form });
    assert.equal(restored.response.status, 200, restored.text);
    assert.equal(restored.data.counts.Payments, 0);
    assert.ok(fs.existsSync(path.join(server.tempRoot, 'data', 'backups', restored.data.safetyBackup.filename)));

    const isolated = new Database(server.dbPath, { readonly: true, fileMustExist: true });
    try {
      assert.equal(isolated.pragma('integrity_check', { simple: true }), 'ok');
      assert.deepEqual(isolated.pragma('foreign_key_check'), []);
      assert.equal(isolated.prepare('SELECT COUNT(*) AS n FROM Clients WHERE id = ?').get(clientId).n, 1);
    } finally {
      isolated.close();
    }
  });

  it('rechaza una restauración corrupta sin perder el alumno actual', async () => {
    const form = new FormData();
    form.set('file', new Blob([Buffer.from('SQLite inválido')]), 'invalid.db');
    const rejected = await api('/api/restore', { method: 'POST', body: form });
    assert.equal(rejected.response.status, 400);

    const clients = await api('/api/clients');
    assert.equal(clients.data.clients.some((client) => client.id === clientId), true);
  });

  it('elimina el alumno temporal y todas sus dependencias', async () => {
    const removed = await api(`/api/clients?id=${encodeURIComponent(clientId)}`, { method: 'DELETE' });
    assert.equal(removed.response.status, 200, removed.text);
    assert.equal(removed.data.deletedId, clientId);

    const [clients, anthropometrics, memberships, payments, photos, discomfort] = await Promise.all([
      api('/api/clients'),
      api(`/api/anthropometrics?clientId=${encodeURIComponent(clientId)}`),
      api(`/api/memberships?clientId=${encodeURIComponent(clientId)}`),
      api(`/api/payments?clientId=${encodeURIComponent(clientId)}`),
      api(`/api/progress-photos?clientId=${encodeURIComponent(clientId)}`),
      api(`/api/discomfort?clientId=${encodeURIComponent(clientId)}`),
    ]);
    assert.equal(clients.data.clients.some((client) => client.id === clientId), false);
    assert.deepEqual(anthropometrics.data.anthropometrics, []);
    assert.deepEqual(memberships.data.memberships, []);
    assert.deepEqual(payments.data.payments, []);
    assert.deepEqual(photos.data.progressPhotos, []);
    assert.deepEqual(discomfort.data.reports, []);
    assert.equal(fs.existsSync(path.join(server.tempRoot, 'data', 'photos', clientId)), false);
  });
});
