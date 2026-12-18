import { NextResponse } from 'next/server';
import { getDb, saveDb, type Membership, type Payment } from '@/lib/db';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeDate(value: unknown): string | null {
  const raw = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;

  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toISOString().slice(0, 10) === raw ? raw : null;
}

function addWeeks(date: string, weeks: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  parsed.setUTCDate(parsed.getUTCDate() + weeks * 7);
  return parsed.toISOString().slice(0, 10);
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

  const current = db.memberships.find((item) => item.clientId === clientId) ?? null;
  const weeks = clamp(Math.round(toNumber(body?.weeks, current?.weeks ?? 12)), 1, 104);
  const amount = Math.max(0, toNumber(body?.amount, current?.fee ?? 0));

  const currentRenewal = normalizeDate(current?.renewalDate);
  const startToday = today();
  // Si la membresía aún está vigente, se extiende desde su vencimiento;
  // si ya venció o no tiene fecha, el nuevo periodo arranca hoy.
  const periodStart = currentRenewal && currentRenewal >= startToday ? currentRenewal : startToday;
  const renewalDate = addWeeks(periodStart, weeks);

  const requestedSessions = toNumber(body?.sessionsContracted, current?.sessionsContracted ?? 0);
  const sessionsContracted =
    body?.sessionsContracted !== undefined
      ? Math.max(0, Math.round(requestedSessions))
      : current?.sessionsContracted ?? 0;

  const membership: Membership = {
    id: current?.id ?? `mem-${Date.now()}`,
    clientId,
    modality: String(body?.modality ?? current?.modality ?? 'Mensual'),
    fee: amount > 0 ? amount : current?.fee ?? 0,
    currency: String(body?.currency ?? current?.currency ?? 'PEN'),
    startDate: normalizeDate(body?.startDate) ?? periodStart,
    weeks,
    renewalDate,
    sessionsContracted,
    sessionsUsed: 0,
    paymentStatus: 'Pagado',
    adherenceRate: current?.adherenceRate ?? client.adherenceRate ?? 0,
  };

  if (current) {
    const index = db.memberships.findIndex((item) => item.id === current.id);
    db.memberships[index] = membership;
  } else {
    db.memberships.push(membership);
  }

  client.paymentStatus = 'Pagado';
  client.sessionsCompleted = 0;
  client.sessionsTotal = sessionsContracted;

  const payment: Payment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    clientId,
    membershipId: membership.id,
    date: startToday,
    amount,
    currency: membership.currency,
    method: String(body?.method ?? 'Efectivo'),
    concept: String(body?.concept ?? 'Renovación de membresía'),
    periodStart,
    periodEnd: renewalDate,
    notes: String(body?.notes ?? ''),
    createdAt: new Date().toISOString(),
  };

  db.payments.push(payment);
  saveDb(db);

  logAction(
    'RENEW',
    'Memberships',
    `Membresía de ${client.name} renovada: ${periodStart} → ${renewalDate} (${weeks} semanas), pago ${amount} ${membership.currency}`
  );

  return NextResponse.json({
    success: true,
    membership,
    payment,
    client,
    previousRenewalDate: currentRenewal ?? '',
  });
}
