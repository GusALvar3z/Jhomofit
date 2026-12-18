import { NextResponse } from 'next/server';
import db from '@/lib/sqlite-db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const logs = db.prepare('SELECT * FROM AuditLogs ORDER BY timestamp DESC').all();
    return NextResponse.json(logs);
  } catch {
    return NextResponse.json({ error: 'Error fetching logs' }, { status: 500 });
  }
}
