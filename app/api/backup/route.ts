import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import db from '@/lib/sqlite-db';
import { logAction } from '@/lib/audit';
import { createBackupArchive } from '@/lib/backup-archive';
import { PHOTOS_ROOT } from '@/lib/photo-storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function fileStamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
  ].join('');
}

export async function GET(request: Request) {
  try {
    const format = new URL(request.url).searchParams.get('format') ?? 'db';
    if (format !== 'db' && format !== 'zip') {
      return NextResponse.json({ error: 'Formato de respaldo no válido. Usa db o zip.' }, { status: 400 });
    }

    // serialize() entrega un snapshot consistente de la base, incluyendo WAL.
    const snapshot = db.serialize();
    const databaseBuffer = Buffer.from(snapshot);
    const complete = format === 'zip' ? createBackupArchive(databaseBuffer, PHOTOS_ROOT) : null;
    const buffer = complete?.archive ?? databaseBuffer;
    const sha256 = createHash('sha256').update(buffer).digest('hex');
    const filename = `jhomofit-backup-${fileStamp(new Date())}.${format}`;

    logAction(
      'BACKUP',
      'Database',
      `Respaldo ${format.toUpperCase()} descargado: ${buffer.length} bytes, SHA-256 ${sha256}${
        complete ? `, ${complete.photoCount} fotos (${complete.photoBytes} bytes)` : ''
      }`
    );

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': complete ? 'application/zip' : 'application/vnd.sqlite3',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(buffer.length),
        'X-Backup-SHA256': sha256,
        'X-Backup-Filename': filename,
        'X-Backup-Photos': String(complete?.photoCount ?? 0),
        'X-Backup-Photo-Bytes': String(complete?.photoBytes ?? 0),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('No se pudo generar el respaldo:', error);
    return NextResponse.json(
      { error: 'No se pudo generar el respaldo de la base de datos' },
      { status: 500 }
    );
  }
}
