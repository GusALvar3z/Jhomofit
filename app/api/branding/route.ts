import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const db = getDb();
  return NextResponse.json(db.branding);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const db = getDb();
  db.branding = { ...db.branding, ...body };
  saveDb(db);
  logAction('UPDATE', 'BrandingConfig', 'Configuración de marca actualizada');
  return NextResponse.json({ success: true, branding: db.branding });
}
