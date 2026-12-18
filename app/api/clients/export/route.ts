import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDb } from '@/lib/db';
import { localPhotoPath, mimeTypeForFile, type PhotoSlot } from '@/lib/photo-storage';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PHOTO_SLOTS: Array<{ field: 'frontUrl' | 'backUrl' | 'profileRightUrl' | 'profileLeftUrl'; slot: PhotoSlot }> = [
  { field: 'frontUrl', slot: 'front' },
  { field: 'backUrl', slot: 'back' },
  { field: 'profileRightUrl', slot: 'profileRight' },
  { field: 'profileLeftUrl', slot: 'profileLeft' },
];

export async function GET(request: Request) {
  try {
    const clientId = String(new URL(request.url).searchParams.get('clientId') ?? '').trim();
    if (!clientId) return NextResponse.json({ error: 'Falta el identificador del alumno.' }, { status: 400 });

    const db = getDb();
    const client = db.clients.find((item) => item.id === clientId);
    if (!client) return NextResponse.json({ error: 'Alumno no encontrado.' }, { status: 404 });

    const progressPhotos = db.progressPhotos.filter((item) => item.clientId === clientId);
    const photoFiles = [];
    for (const photo of progressPhotos) {
      for (const { field, slot } of PHOTO_SLOTS) {
        const url = photo[field];
        if (!url) continue;
        const localPath = localPhotoPath(url);
        if (!localPath || !fs.existsSync(localPath)) continue;
        const data = fs.readFileSync(localPath);
        photoFiles.push({
          date: photo.date,
          slot,
          filename: path.basename(localPath),
          mimeType: mimeTypeForFile(localPath),
          dataBase64: data.toString('base64'),
        });
      }
    }

    const macrocycleIds = new Set(
      db.macrocycles.filter((item) => item.clientId === clientId).map((item) => item.id)
    );
    const payload = {
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      client,
      anthropometrics: db.anthropometrics.filter((item) => item.clientId === clientId),
      nutritionPlans: db.nutritionPlans.filter((item) => item.clientId === clientId),
      workoutLogs: db.workoutLogs.filter((item) => item.clientId === clientId),
      progressPhotos,
      memberships: db.memberships.filter((item) => item.clientId === clientId),
      payments: db.payments.filter((item) => item.clientId === clientId),
      macrocycles: db.macrocycles.filter((item) => item.clientId === clientId),
      workoutDays: db.workoutDays.filter((item) => macrocycleIds.has(item.macrocycleId)),
      discomfortReports: db.discomfortReports.filter((item) => item.clientId === clientId),
      photoFiles,
    };

    logAction('EXPORT', 'Clients', `Expediente individual exportado: ${client.name} (${photoFiles.length} fotos)`);
    return NextResponse.json(payload, {
      headers: {
        'Content-Disposition': `attachment; filename="expediente-${client.id}.json"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('No se pudo exportar el expediente del alumno:', error);
    return NextResponse.json({ error: 'No se pudo exportar el expediente del alumno.' }, { status: 500 });
  }
}
