import { NextResponse } from 'next/server';
import { getDb, saveDb, type Client, type DatabaseSchema } from '@/lib/db';
import { logAction } from '@/lib/audit';
import { deleteClientPhotoDirectory } from '@/lib/photo-storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PAYMENT_STATUSES: Client['paymentStatus'][] = ['Pagado', 'Pendiente', 'Por vencer'];

function toNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// Elimina al alumno y todas sus dependencias en memoria. saveDb() reescribe la
// base completa con claves foráneas activas, así que los hijos deben salir antes.
function removeClientCascade(data: DatabaseSchema, clientId: string): void {
  const macrocycleIds = new Set(
    data.macrocycles.filter((item) => item.clientId === clientId).map((item) => item.id)
  );

  data.workoutDays = data.workoutDays.filter((item) => !macrocycleIds.has(item.macrocycleId));
  data.macrocycles = data.macrocycles.filter((item) => item.clientId !== clientId);
  data.payments = data.payments.filter((item) => item.clientId !== clientId);
  data.memberships = data.memberships.filter((item) => item.clientId !== clientId);
  data.anthropometrics = data.anthropometrics.filter((item) => item.clientId !== clientId);
  data.nutritionPlans = data.nutritionPlans.filter((item) => item.clientId !== clientId);
  data.workoutLogs = data.workoutLogs.filter((item) => item.clientId !== clientId);
  data.progressPhotos = data.progressPhotos.filter((item) => item.clientId !== clientId);
  data.discomfortReports = data.discomfortReports.filter((item) => item.clientId !== clientId);
  data.clients = data.clients.filter((item) => item.id !== clientId);
}

export async function GET() {
  const db = getDb();
  return NextResponse.json({ clients: db.clients });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const name = String(body?.name ?? '').trim();

  if (!name) {
    return NextResponse.json({ error: 'El nombre del alumno es obligatorio' }, { status: 400 });
  }
  if (toNumber(body?.consent_data, 0) !== 1) {
    return NextResponse.json(
      { error: 'El consentimiento para el tratamiento de datos es obligatorio.' },
      { status: 400 }
    );
  }

  const db = getDb();
  const newClient = {
    id: `client-${Date.now()}`,
    name,
    email: String(body?.email ?? ''),
    phone: String(body?.phone ?? ''),
    birthDate: String(body?.birthDate ?? ''),
    gender: (body?.gender ?? 'Otro') as 'M' | 'F' | 'Otro',
    goal: String(body?.goal ?? ''),
    activityLevel: String(body?.activityLevel ?? ''),
    healthFlags: Array.isArray(body?.healthFlags) ? body.healthFlags.map(String) : [],
    avatarUrl: String(body?.avatarUrl ?? ''),
    currentWeek: 1,
    totalWeeks: 12,
    sessionsCompleted: 0,
    sessionsTotal: 36,
    paymentStatus: 'Pagado' as const,
    adherenceRate: 100,
    consent_data: 1,
    consent_photos: toNumber(body?.consent_photos, 0) === 1 ? 1 : 0,
    date_accepted: new Date().toISOString(),
  };

  db.clients.push(newClient);
  saveDb(db);
  logAction('CREATE', 'Clients', `Alumno registrado: ${newClient.name}`);

  return NextResponse.json({ success: true, client: newClient });
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => ({}));
  const id = String(body?.id ?? '').trim();

  if (!id) {
    return NextResponse.json({ error: 'Falta el identificador del alumno' }, { status: 400 });
  }

  const db = getDb();
  const index = db.clients.findIndex((item) => item.id === id);

  if (index === -1) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }

  const current = db.clients[index];

  if (body?.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) {
      return NextResponse.json({ error: 'El nombre del alumno es obligatorio' }, { status: 400 });
    }
    current.name = name;
  }

  if (body?.email !== undefined) current.email = String(body.email ?? '');
  if (body?.phone !== undefined) current.phone = String(body.phone ?? '');
  if (body?.birthDate !== undefined) current.birthDate = String(body.birthDate ?? '');
  if (body?.goal !== undefined) current.goal = String(body.goal ?? '');
  if (body?.activityLevel !== undefined) current.activityLevel = String(body.activityLevel ?? '');
  if (body?.avatarUrl !== undefined) current.avatarUrl = String(body.avatarUrl ?? '');

  if (body?.gender !== undefined) {
    const gender = String(body.gender);
    current.gender = gender === 'M' || gender === 'F' ? gender : 'Otro';
  }

  if (body?.healthFlags !== undefined) {
    current.healthFlags = Array.isArray(body.healthFlags) ? body.healthFlags.map(String) : [];
  }

  if (body?.paymentStatus !== undefined) {
    const status = String(body.paymentStatus) as Client['paymentStatus'];
    if (PAYMENT_STATUSES.includes(status)) current.paymentStatus = status;
  }

  if (body?.currentWeek !== undefined) {
    current.currentWeek = clamp(Math.round(toNumber(body.currentWeek, current.currentWeek)), 1, 520);
  }
  if (body?.totalWeeks !== undefined) {
    current.totalWeeks = clamp(Math.round(toNumber(body.totalWeeks, current.totalWeeks)), 1, 520);
  }
  if (body?.sessionsCompleted !== undefined) {
    current.sessionsCompleted = Math.max(0, Math.round(toNumber(body.sessionsCompleted, current.sessionsCompleted)));
  }
  if (body?.sessionsTotal !== undefined) {
    current.sessionsTotal = Math.max(0, Math.round(toNumber(body.sessionsTotal, current.sessionsTotal)));
  }
  if (body?.adherenceRate !== undefined) {
    current.adherenceRate = clamp(toNumber(body.adherenceRate, current.adherenceRate), 0, 100);
  }
  if (body?.consent_data !== undefined) {
    const accepted = toNumber(body.consent_data, current.consent_data ?? 0) === 1 ? 1 : 0;
    if (accepted && current.consent_data !== 1) current.date_accepted = new Date().toISOString();
    if (!accepted) current.date_accepted = null;
    current.consent_data = accepted;
  }
  if (body?.consent_photos !== undefined) {
    current.consent_photos = toNumber(body.consent_photos, current.consent_photos ?? 0) === 1 ? 1 : 0;
  }
  if (current.consent_data !== 1) current.consent_photos = 0;

  db.clients[index] = current;
  saveDb(db);
  logAction('UPDATE', 'Clients', `Alumno actualizado: ${current.name}`);

  return NextResponse.json({ success: true, client: current });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => ({}));
  const fromQuery = new URL(request.url).searchParams.get('id') ?? '';
  const id = String(body?.id ?? fromQuery).trim();

  if (!id) {
    return NextResponse.json({ error: 'Falta el identificador del alumno' }, { status: 400 });
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === id);

  if (!client) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }

  removeClientCascade(db, id);
  saveDb(db);
  const deletedPhotos = deleteClientPhotoDirectory(id);
  logAction(
    'DELETE',
    'Clients',
    `Alumno eliminado: ${client.name}${deletedPhotos > 0 ? ` (${deletedPhotos} archivos de foto)` : ''}`
  );

  return NextResponse.json({ success: true, deletedId: id, deletedPhotos });
}
