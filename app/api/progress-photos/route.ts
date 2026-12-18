import { NextResponse } from 'next/server';
import { getDb, saveDb, type ProgressPhoto } from '@/lib/db';
import { logAction } from '@/lib/audit';
import {
  MAX_PHOTO_BYTES,
  deleteLocalPhoto,
  detectImageType,
  storeClientPhoto,
  type PhotoSlot,
} from '@/lib/photo-storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SLOT_FIELDS: Record<PhotoSlot, keyof ProgressPhoto> = {
  front: 'frontUrl',
  back: 'backUrl',
  profileRight: 'profileRightUrl',
  profileLeft: 'profileLeftUrl',
};

const SLOT_LABELS: Record<PhotoSlot, string> = {
  front: 'Frente',
  back: 'Espalda',
  profileRight: 'Perfil derecho',
  profileLeft: 'Perfil izquierdo',
};

function isPhotoSlot(value: string): value is PhotoSlot {
  return Object.prototype.hasOwnProperty.call(SLOT_FIELDS, value);
}

function normalizeDate(value: unknown): string | null {
  const raw = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;

  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toISOString().slice(0, 10) === raw ? raw : null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get('clientId');

  if (!clientId) {
    return NextResponse.json({ error: 'Falta el alumno' }, { status: 400 });
  }

  const db = getDb();
  const photos = db.progressPhotos
    .filter((photo) => photo.clientId === clientId)
    .sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({ progressPhotos: photos });
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);

  if (!form) {
    return NextResponse.json({ error: 'El formulario de la foto no es válido' }, { status: 400 });
  }

  const clientId = String(form.get('clientId') ?? '').trim();
  const date = normalizeDate(form.get('date'));
  const slot = String(form.get('slot') ?? '');
  const file = form.get('file');

  if (!clientId) {
    return NextResponse.json({ error: 'Falta el alumno' }, { status: 400 });
  }

  if (!date) {
    return NextResponse.json({ error: 'La fecha de la foto no es válida' }, { status: 400 });
  }

  if (!isPhotoSlot(slot)) {
    return NextResponse.json({ error: 'La posición de la foto no es válida' }, { status: 400 });
  }

  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'Debes adjuntar una imagen' }, { status: 400 });
  }

  if (file.size <= 0) {
    return NextResponse.json({ error: 'La imagen está vacía' }, { status: 400 });
  }

  if (file.size > MAX_PHOTO_BYTES) {
    return NextResponse.json(
      { error: `La imagen supera el límite de ${Math.round(MAX_PHOTO_BYTES / (1024 * 1024))} MB` },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const image = detectImageType(buffer);

  if (!image) {
    return NextResponse.json(
      { error: 'Formato no permitido. Usa una imagen JPG, PNG o WebP.' },
      { status: 400 }
    );
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === clientId);

  if (!client) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }
  if (client.consent_photos !== 1) {
    return NextResponse.json(
      { error: 'El alumno no ha otorgado consentimiento para almacenar fotografías.' },
      { status: 403 }
    );
  }

  const field = SLOT_FIELDS[slot];
  let photo = db.progressPhotos.find((item) => item.clientId === clientId && item.date === date);

  if (!photo) {
    photo = {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      clientId,
      date,
      frontUrl: '',
      backUrl: '',
      profileRightUrl: '',
      profileLeftUrl: '',
    };
    db.progressPhotos.push(photo);
  }

  const previousUrl = String(photo[field] ?? '');
  const stored = storeClientPhoto(clientId, slot, date, buffer, image);
  photo[field] = stored.url;

  try {
    saveDb(db);
  } catch (error) {
    deleteLocalPhoto(stored.url);
    console.error('No se pudo guardar la foto de progreso:', error);
    return NextResponse.json({ error: 'No se pudo guardar la foto' }, { status: 500 });
  }

  if (previousUrl && previousUrl !== stored.url) {
    deleteLocalPhoto(previousUrl);
  }

  logAction(
    'UPLOAD',
    'ProgressPhotos',
    `Foto ${SLOT_LABELS[slot]} de ${client.name} (${date}, ${stored.bytes} bytes, ${image.mimeType})`
  );

  return NextResponse.json({
    success: true,
    photo,
    slot,
    date,
    url: stored.url,
    bytes: stored.bytes,
    mimeType: stored.mimeType,
  });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientId = String(searchParams.get('clientId') ?? '').trim();
  const date = normalizeDate(searchParams.get('date'));
  const slot = String(searchParams.get('slot') ?? '');
  const id = String(searchParams.get('id') ?? '').trim();

  const db = getDb();

  if (id) {
    const index = db.progressPhotos.findIndex((item) => item.id === id);
    if (index === -1) {
      return NextResponse.json({ error: 'Foto no encontrada' }, { status: 404 });
    }

    const [removed] = db.progressPhotos.splice(index, 1);
    saveDb(db);

    for (const url of [removed.frontUrl, removed.backUrl, removed.profileRightUrl, removed.profileLeftUrl]) {
      if (url) deleteLocalPhoto(url);
    }

    logAction('DELETE', 'ProgressPhotos', `Registro fotográfico eliminado (${removed.date})`);

    return NextResponse.json({ success: true, removed: true, photo: removed });
  }

  if (!clientId || !date || !isPhotoSlot(slot)) {
    return NextResponse.json(
      { error: 'Indica el alumno, la fecha y la posición de la foto' },
      { status: 400 }
    );
  }

  const index = db.progressPhotos.findIndex(
    (item) => item.clientId === clientId && item.date === date
  );

  if (index === -1) {
    return NextResponse.json({ error: 'Foto no encontrada' }, { status: 404 });
  }

  const photo = db.progressPhotos[index];
  const field = SLOT_FIELDS[slot];
  const previousUrl = String(photo[field] ?? '');

  photo[field] = '';

  const isEmpty = !photo.frontUrl && !photo.backUrl && !photo.profileRightUrl && !photo.profileLeftUrl;
  if (isEmpty) {
    db.progressPhotos.splice(index, 1);
  }

  saveDb(db);

  if (previousUrl) {
    deleteLocalPhoto(previousUrl);
  }

  logAction(
    'DELETE',
    'ProgressPhotos',
    `Foto ${SLOT_LABELS[slot]} eliminada (${date})${isEmpty ? ' y registro vacío descartado' : ''}`
  );

  return NextResponse.json({
    success: true,
    removed: isEmpty,
    photo: isEmpty ? null : photo,
  });
}
