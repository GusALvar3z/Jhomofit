import { NextResponse } from 'next/server';
import { getDb, saveDb, type Payment } from '@/lib/db';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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
  const db = getDb();

  const payments = clientId
    ? db.payments.filter((item) => item.clientId === clientId)
    : db.payments;

  return NextResponse.json({ payments });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const clientId = String(body?.clientId ?? '').trim();
  const amount = toNumber(body?.amount, NaN);

  if (!clientId) {
    return NextResponse.json({ error: 'Debes seleccionar un alumno' }, { status: 400 });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'El monto del pago debe ser mayor a cero' }, { status: 400 });
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === clientId);

  if (!client) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }

  const membership = db.memberships.find((item) => item.clientId === clientId) ?? null;
  const date = normalizeDate(body?.date) ?? new Date().toISOString().slice(0, 10);

  const payment: Payment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    clientId,
    membershipId: membership?.id ?? '',
    date,
    amount,
    currency: String(body?.currency ?? membership?.currency ?? 'PEN'),
    method: String(body?.method ?? 'Efectivo'),
    concept: String(body?.concept ?? 'Mensualidad'),
    periodStart: normalizeDate(body?.periodStart) ?? '',
    periodEnd: normalizeDate(body?.periodEnd) ?? '',
    notes: String(body?.notes ?? ''),
    createdAt: new Date().toISOString(),
  };

  db.payments.push(payment);

  if (body?.markMembershipPaid && membership) {
    membership.paymentStatus = 'Pagado';
    client.paymentStatus = 'Pagado';
  }

  saveDb(db);
  logAction(
    'PAYMENT',
    'Payments',
    `Pago registrado de ${client.name}: ${amount} ${payment.currency} (${payment.concept}, ${payment.method})`
  );

  return NextResponse.json({ success: true, payment });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = String(searchParams.get('id') ?? '').trim();

  if (!id) {
    return NextResponse.json({ error: 'Falta el identificador del pago' }, { status: 400 });
  }

  const db = getDb();
  const index = db.payments.findIndex((item) => item.id === id);

  if (index === -1) {
    return NextResponse.json({ error: 'Pago no encontrado' }, { status: 404 });
  }

  const [removed] = db.payments.splice(index, 1);
  saveDb(db);

  logAction(
    'DELETE',
    'Payments',
    `Pago eliminado: ${removed.amount} ${removed.currency} (${removed.concept}, ${removed.date})`
  );

  return NextResponse.json({ success: true, deletedId: id });
}
