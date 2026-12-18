import { NextResponse } from 'next/server';
import { getDb, saveDb, type Membership } from '@/lib/db';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get('clientId');
  const db = getDb();

  const memberships = clientId
    ? db.memberships.filter((item) => item.clientId === clientId)
    : db.memberships;

  return NextResponse.json({ memberships });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const clientId = String(body?.clientId ?? '').trim();

  if (!clientId) {
    return NextResponse.json({ error: 'Debes seleccionar un alumno' }, { status: 400 });
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === clientId);

  if (!client) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }

  const membership: Membership = {
    id: '',
    clientId,
    modality: String(body?.modality ?? 'Mensual'),
    fee: toNumber(body?.fee),
    currency: String(body?.currency ?? 'PEN'),
    startDate: String(body?.startDate ?? new Date().toISOString().split('T')[0]).slice(0, 10),
    weeks: toNumber(body?.weeks) || 12,
    renewalDate: String(body?.renewalDate ?? '').slice(0, 10),
    sessionsContracted: toNumber(body?.sessionsContracted),
    sessionsUsed: toNumber(body?.sessionsUsed),
    paymentStatus: String(body?.paymentStatus ?? 'Pendiente'),
    adherenceRate: toNumber(body?.adherenceRate),
  };

  const existingIndex = db.memberships.findIndex((item) => item.clientId === clientId);

  if (existingIndex >= 0) {
    membership.id = db.memberships[existingIndex].id;
    db.memberships[existingIndex] = membership;
  } else {
    membership.id = `mem-${Date.now()}`;
    db.memberships.push(membership);
  }

  saveDb(db);
  logAction('UPSERT', 'Memberships', `Membresía de ${client.name} (${membership.fee} ${membership.currency})`);

  return NextResponse.json({ success: true, membership });
}
