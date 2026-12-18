import { NextResponse } from 'next/server';
import fs from 'fs';
import { mimeTypeForFile, resolvePhotoRequestPath } from '@/lib/photo-storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;

  if (!Array.isArray(segments) || segments.length === 0) {
    return NextResponse.json({ error: 'Foto no encontrada' }, { status: 404 });
  }

  const filePath = resolvePhotoRequestPath(segments);

  if (!filePath) {
    return NextResponse.json({ error: 'Foto no encontrada' }, { status: 404 });
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return NextResponse.json({ error: 'Foto no encontrada' }, { status: 404 });
  }

  if (!stat.isFile()) {
    return NextResponse.json({ error: 'Foto no encontrada' }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': mimeTypeForFile(filePath),
      'Content-Length': String(stat.size),
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
