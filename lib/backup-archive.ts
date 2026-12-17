import fs from 'fs';
import path from 'path';
import { unzipSync, zipSync, type Zippable } from 'fflate';
import { MAX_PHOTO_BYTES, detectImageType } from './photo-storage.ts';

export const ARCHIVE_DB_ENTRY = 'jhomofit.db';
export const MAX_ARCHIVE_BYTES = 250 * 1024 * 1024;

const MAX_DATABASE_BYTES = 50 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 300 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 2000;
const SQLITE_HEADER = 'SQLite format 3\u0000';
const ZIP_MTIME = new Date(1980, 0, 1);

export class BackupArchiveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupArchiveError';
  }
}

export interface ArchivedPhoto {
  archivePath: string;
  relativePath: string;
  data: Buffer;
}

export interface BackupArchiveContents {
  database: Buffer;
  photos: ArchivedPhoto[];
}

function parsePhotoPath(archivePath: string): string {
  if (archivePath.includes('\\') || archivePath.startsWith('/')) {
    throw new BackupArchiveError('El respaldo contiene una ruta de foto inválida.');
  }

  const segments = archivePath.split('/');
  if (
    segments.length !== 3 ||
    segments[0] !== 'photos' ||
    segments.some((segment) => !/^[A-Za-z0-9._-]+$/.test(segment) || segment === '.' || segment === '..')
  ) {
    throw new BackupArchiveError('El respaldo contiene una ruta de foto inválida.');
  }

  return `${segments[1]}/${segments[2]}`;
}

function validatePhoto(relativePath: string, data: Buffer): void {
  const image = detectImageType(data);
  if (!image) {
    throw new BackupArchiveError(`La foto ${relativePath} no es una imagen válida.`);
  }

  const extension = path.posix.extname(relativePath).toLowerCase();
  const matches =
    (image.extension === 'jpg' && (extension === '.jpg' || extension === '.jpeg')) ||
    (image.extension === 'png' && extension === '.png') ||
    (image.extension === 'webp' && extension === '.webp');
  if (!matches) {
    throw new BackupArchiveError(`La extensión de la foto ${relativePath} no coincide con su contenido.`);
  }
}

function validateDatabase(data: Buffer): void {
  if (data.length === 0 || data.length > MAX_DATABASE_BYTES) {
    throw new BackupArchiveError('La base SQLite del respaldo tiene un tamaño no válido.');
  }
  if (data.subarray(0, 16).toString('latin1') !== SQLITE_HEADER) {
    throw new BackupArchiveError('El respaldo no contiene una base SQLite válida.');
  }
}

export function createBackupArchive(
  database: Uint8Array,
  photosRoot: string
): { archive: Buffer; photoCount: number; photoBytes: number } {
  const databaseBuffer = Buffer.from(database);
  validateDatabase(databaseBuffer);

  const entries: Record<string, Zippable[string]> = Object.create(null);
  entries[ARCHIVE_DB_ENTRY] = [databaseBuffer, { level: 6 }];

  let photoCount = 0;
  let photoBytes = 0;

  if (fs.existsSync(photosRoot)) {
    const clients = fs.readdirSync(photosRoot, { withFileTypes: true });
    for (const client of clients) {
      if (!client.isDirectory()) {
        throw new BackupArchiveError('La carpeta de fotos contiene una estructura no válida.');
      }

      const clientPath = path.join(photosRoot, client.name);
      const photos = fs.readdirSync(clientPath, { withFileTypes: true });
      for (const photo of photos) {
        if (!photo.isFile()) {
          throw new BackupArchiveError('La carpeta de fotos contiene una estructura no válida.');
        }

        const archivePath = `photos/${client.name}/${photo.name}`;
        const relativePath = parsePhotoPath(archivePath);
        const data = fs.readFileSync(path.join(clientPath, photo.name));
        if (data.length > MAX_PHOTO_BYTES) {
          throw new BackupArchiveError(`La foto ${relativePath} supera el límite de 8 MB.`);
        }
        validatePhoto(relativePath, data);

        photoCount += 1;
        photoBytes += data.length;
        if (photoCount > MAX_ARCHIVE_ENTRIES - 1 || photoBytes + databaseBuffer.length > MAX_UNCOMPRESSED_BYTES) {
          throw new BackupArchiveError('El contenido del respaldo supera los límites permitidos.');
        }

        entries[archivePath] = [data, { level: 0 }];
      }
    }
  }

  const archive = Buffer.from(zipSync(entries, { level: 0, mtime: ZIP_MTIME }));
  if (archive.length > MAX_ARCHIVE_BYTES) {
    throw new BackupArchiveError('El respaldo ZIP supera el límite de 250 MB.');
  }

  return { archive, photoCount, photoBytes };
}

export function readBackupArchive(archive: Uint8Array): BackupArchiveContents {
  if (archive.length === 0 || archive.length > MAX_ARCHIVE_BYTES) {
    throw new BackupArchiveError('El respaldo ZIP tiene un tamaño no válido.');
  }

  const photoPaths = new Map<string, string>();
  const seenEntries = new Set<string>();
  let entryCount = 0;
  let totalBytes = 0;
  let hasDatabase = false;

  try {
    const files = unzipSync(archive, {
      filter(file) {
        entryCount += 1;
        if (entryCount > MAX_ARCHIVE_ENTRIES) {
          throw new BackupArchiveError('El respaldo contiene demasiados archivos.');
        }
        if (seenEntries.has(file.name)) {
          throw new BackupArchiveError('El respaldo contiene archivos duplicados.');
        }
        seenEntries.add(file.name);

        totalBytes += file.originalSize;
        if (totalBytes > MAX_UNCOMPRESSED_BYTES) {
          throw new BackupArchiveError('El contenido descomprimido supera el límite permitido.');
        }

        if (file.name === ARCHIVE_DB_ENTRY) {
          hasDatabase = true;
          if (file.originalSize > MAX_DATABASE_BYTES) {
            throw new BackupArchiveError('La base SQLite supera el límite de 50 MB.');
          }
          return true;
        }

        if (!file.name.startsWith('photos/')) {
          throw new BackupArchiveError(`El respaldo contiene el archivo no permitido ${file.name}.`);
        }

        const relativePath = parsePhotoPath(file.name);
        if (file.originalSize > MAX_PHOTO_BYTES) {
          throw new BackupArchiveError(`La foto ${relativePath} supera el límite de 8 MB.`);
        }
        photoPaths.set(file.name, relativePath);
        return true;
      },
    });

    if (!hasDatabase || !files[ARCHIVE_DB_ENTRY]) {
      throw new BackupArchiveError('El respaldo no contiene la base SQLite requerida.');
    }

    const database = Buffer.from(files[ARCHIVE_DB_ENTRY]);
    validateDatabase(database);

    const photos = Array.from(photoPaths, ([archivePath, relativePath]) => {
      const data = Buffer.from(files[archivePath]);
      validatePhoto(relativePath, data);
      return { archivePath, relativePath, data };
    });

    return { database, photos };
  } catch (error) {
    if (error instanceof BackupArchiveError) throw error;
    throw new BackupArchiveError('El archivo ZIP está dañado o no tiene un formato válido.');
  }
}
