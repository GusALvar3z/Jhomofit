import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { unzipSync, zipSync } from 'fflate';
import {
  ARCHIVE_DB_ENTRY,
  createBackupArchive,
  readBackupArchive,
} from '../lib/backup-archive.ts';

const database = Buffer.concat([
  Buffer.from('SQLite format 3\u0000', 'latin1'),
  Buffer.alloc(128, 1),
]);
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
let tempRoot;
let photosRoot;

function archiveWith(entries) {
  return Buffer.from(zipSync({ [ARCHIVE_DB_ENTRY]: database, ...entries }, { level: 0 }));
}

describe('Respaldo completo ZIP', () => {
  before(() => {
    const parent = path.join(process.cwd(), '.test-tmp');
    fs.mkdirSync(parent, { recursive: true });
    tempRoot = fs.mkdtempSync(path.join(parent, 'archive-unit-'));
    photosRoot = path.join(tempRoot, 'photos');
    fs.mkdirSync(path.join(photosRoot, 'client-smoke'), { recursive: true });
    fs.writeFileSync(path.join(photosRoot, 'client-smoke', 'front.jpg'), jpg);
  });

  after(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  it('empaqueta SQLite y fotos y recupera exactamente su contenido', () => {
    const created = createBackupArchive(database, photosRoot);
    const entries = unzipSync(created.archive);

    assert.equal(created.photoCount, 1);
    assert.equal(created.photoBytes, jpg.length);
    assert.deepEqual(Object.keys(entries).sort(), [ARCHIVE_DB_ENTRY, 'photos/client-smoke/front.jpg'].sort());

    const restored = readBackupArchive(created.archive);
    assert.deepEqual(restored.database, database);
    assert.equal(restored.photos.length, 1);
    assert.equal(restored.photos[0].relativePath, 'client-smoke/front.jpg');
    assert.deepEqual(restored.photos[0].data, jpg);
  });

  it('acepta un respaldo completo sin carpeta de fotos', () => {
    const restored = readBackupArchive(archiveWith({}));
    assert.deepEqual(restored.database, database);
    assert.deepEqual(restored.photos, []);
  });

  it('rechaza un ZIP sin la base SQLite requerida', () => {
    const archive = Buffer.from(zipSync({ 'photos/client/front.jpg': jpg }));
    assert.throws(() => readBackupArchive(archive), /no contiene la base SQLite/);
  });

  it('bloquea zip slip, rutas absolutas y separadores de Windows', () => {
    for (const entry of [
      'photos/../outside.jpg',
      'photos/client/../../outside.jpg',
      '/photos/client/front.jpg',
      'photos\\client\\front.jpg',
      'photos/C:/outside.jpg',
    ]) {
      const archive = archiveWith({ [entry]: jpg });
      assert.throws(() => readBackupArchive(archive), /ruta de foto inválida|archivo no permitido/i, entry);
    }
  });

  it('rechaza archivos extra que no pertenecen al formato de respaldo', () => {
    const archive = archiveWith({ 'documento.txt': Buffer.from('no permitido') });
    assert.throws(() => readBackupArchive(archive), /archivo no permitido/i);
  });

  it('valida la firma real y la extensión de cada foto', () => {
    const fake = archiveWith({ 'photos/client/fake.jpg': Buffer.from('esto no es una imagen') });
    assert.throws(() => readBackupArchive(fake), /no es una imagen válida/i);

    const mislabeled = archiveWith({ 'photos/client/mislabeled.jpg': png });
    assert.throws(() => readBackupArchive(mislabeled), /extensión.*no coincide/i);
  });

  it('rechaza fotos que superan el límite individual antes de extraerlas', () => {
    const oversized = Buffer.alloc(8 * 1024 * 1024 + 1);
    jpg.copy(oversized);
    const archive = archiveWith({ 'photos/client/large.jpg': oversized });
    assert.throws(() => readBackupArchive(archive), /supera el límite/i);
  });
});
