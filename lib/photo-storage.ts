import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

export const PHOTOS_ROOT = path.join(process.cwd(), 'data', 'photos');
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

export type PhotoSlot = 'front' | 'back' | 'profileRight' | 'profileLeft';

interface ImageType {
  extension: string;
  mimeType: string;
}

function startsWithBytes(buffer: Buffer, bytes: number[]): boolean {
  if (buffer.length < bytes.length) return false;
  return bytes.every((byte, index) => buffer[index] === byte);
}

// Detecta el formato real por firma binaria; el nombre/MIME declarado no basta.
export function detectImageType(buffer: Buffer): ImageType | null {
  if (startsWithBytes(buffer, [0xff, 0xd8, 0xff])) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }

  if (startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { extension: 'png', mimeType: 'image/png' };
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { extension: 'webp', mimeType: 'image/webp' };
  }

  return null;
}

export function mimeTypeForFile(filePath: string): string {
  switch (path.extname(filePath).toLowerCase()) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}

function safeClientSegment(clientId: string): string | null {
  if (!/^[A-Za-z0-9._-]+$/.test(clientId)) return null;
  if (clientId === '.' || clientId === '..') return null;
  return clientId;
}

function isInsideRoot(candidate: string): boolean {
  const root = path.resolve(PHOTOS_ROOT);
  const resolved = path.resolve(candidate);
  return resolved === root || resolved.startsWith(root + path.sep);
}

export interface StoredPhoto {
  url: string;
  absolutePath: string;
  bytes: number;
  mimeType: string;
  extension: string;
}

export function storeClientPhoto(
  clientId: string,
  slot: PhotoSlot,
  date: string,
  buffer: Buffer,
  image: ImageType
): StoredPhoto {
  const segment = safeClientSegment(clientId);
  if (!segment) {
    throw new Error('Identificador de alumno inválido.');
  }

  const directory = path.join(PHOTOS_ROOT, segment);
  fs.mkdirSync(directory, { recursive: true });

  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : 'sin-fecha';
  const filename = `${safeDate}-${slot}-${randomUUID().slice(0, 8)}.${image.extension}`;
  const absolutePath = path.join(directory, filename);

  if (!isInsideRoot(absolutePath)) {
    throw new Error('Ruta de foto inválida.');
  }

  fs.writeFileSync(absolutePath, buffer);

  return {
    url: `/api/photos/${encodeURIComponent(segment)}/${encodeURIComponent(filename)}`,
    absolutePath,
    bytes: buffer.length,
    mimeType: image.mimeType,
    extension: image.extension,
  };
}

export function localPhotoPath(url: string): string | null {
  if (!url.startsWith('/api/photos/')) return null;

  let relative: string;
  try {
    relative = decodeURIComponent(url.slice('/api/photos/'.length));
  } catch {
    return null;
  }

  const resolved = path.resolve(PHOTOS_ROOT, relative);
  return isInsideRoot(resolved) ? resolved : null;
}

export function deleteLocalPhoto(url: string): boolean {
  const target = localPhotoPath(url);
  if (!target) return false;

  try {
    if (fs.existsSync(target) && fs.statSync(target).isFile()) {
      fs.unlinkSync(target);

      const directory = path.dirname(target);
      if (directory !== path.resolve(PHOTOS_ROOT) && fs.readdirSync(directory).length === 0) {
        fs.rmdirSync(directory);
      }

      return true;
    }
  } catch (error) {
    console.error('No se pudo eliminar la foto local:', error);
  }

  return false;
}

export function resolvePhotoRequestPath(segments: string[]): string | null {
  const relative = segments.join(path.sep);
  const resolved = path.resolve(PHOTOS_ROOT, relative);
  return isInsideRoot(resolved) ? resolved : null;
}

export function deleteClientPhotoDirectory(clientId: string): number {
  const segment = safeClientSegment(clientId);
  if (!segment) return 0;

  const directory = path.join(PHOTOS_ROOT, segment);
  if (!isInsideRoot(directory) || !fs.existsSync(directory)) return 0;

  try {
    const files = fs.readdirSync(directory).length;
    fs.rmSync(directory, { recursive: true, force: true });
    return files;
  } catch (error) {
    console.error('No se pudieron eliminar las fotos del alumno:', error);
    return 0;
  }
}
