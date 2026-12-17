import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  MAX_PHOTO_BYTES,
  PHOTOS_ROOT,
  detectImageType,
  localPhotoPath,
  resolvePhotoRequestPath,
  storeClientPhoto,
} from '../lib/photo-storage.ts';

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);

describe('Almacenamiento local de fotos', () => {
  it('reconoce JPG, PNG y WebP por firma binaria', () => {
    assert.deepEqual(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), {
      extension: 'jpg',
      mimeType: 'image/jpeg',
    });
    assert.equal(detectImageType(png)?.extension, 'png');

    const webp = Buffer.alloc(16);
    webp.write('RIFF', 0, 'ascii');
    webp.write('WEBP', 8, 'ascii');
    assert.equal(detectImageType(webp)?.extension, 'webp');
  });

  it('rechaza formatos no permitidos aunque tengan nombre de imagen', () => {
    assert.equal(detectImageType(Buffer.from('GIF89a')), null);
    assert.equal(detectImageType(Buffer.alloc(0)), null);
    assert.equal(MAX_PHOTO_BYTES, 8 * 1024 * 1024);
  });

  it('bloquea path traversal al resolver, eliminar o guardar fotos', () => {
    assert.equal(localPhotoPath('/api/photos/..%2Foutside.jpg'), null);
    assert.equal(localPhotoPath('/api/photos/client/%E0%A4%A'), null);
    assert.equal(resolvePhotoRequestPath(['..', 'outside.jpg']), null);
    assert.equal(resolvePhotoRequestPath(['client', 'photo.jpg']), path.join(PHOTOS_ROOT, 'client', 'photo.jpg'));

    assert.throws(
      () => storeClientPhoto('../outside', 'front', '2026-12-14', png, detectImageType(png)),
      /Identificador de alumno inválido/
    );
    assert.throws(
      () => storeClientPhoto('..', 'front', '2026-12-14', png, detectImageType(png)),
      /Identificador de alumno inválido/
    );
  });
});
