import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { logAction } from '@/lib/audit';
import type { WorkoutLog } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const clientId = String(body?.clientId ?? '');
  const rawToken = String(body?.token ?? '')
    .replace('TOKEN_DATOS:', '')
    .trim();

  if (!clientId || !rawToken) {
    return NextResponse.json({ error: 'Faltan el alumno o el token de datos' }, { status: 400 });
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === clientId);

  if (!client) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(atob(rawToken));
  } catch {
    return NextResponse.json({ error: 'El token de datos no es válido' }, { status: 400 });
  }

  if (!Array.isArray(decoded)) {
    return NextResponse.json({ error: 'El token de datos no contiene una lista de ejercicios' }, { status: 400 });
  }

  const date = new Date().toISOString().split('T')[0];
  const newLogs: WorkoutLog[] = [];

  for (const entry of decoded) {
    const name = String((entry as any)?.name ?? '').trim();
    const weight = Number((entry as any)?.weight);

    if (!name || !Number.isFinite(weight) || weight < 0 || weight > 1000) continue;

    newLogs.push({
      id: `wlog-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      clientId,
      date,
      weekNumber: client.currentWeek || 1,
      dayName: 'Importado vía WhatsApp',
      exerciseName: name,
      setsCompleted: 0,
      repsCompleted: 0,
      weightKg: weight,
      tonnage: 0,
      rpe: 0,
    });
  }

  if (newLogs.length === 0) {
    return NextResponse.json({ error: 'No se encontraron cargas válidas para importar' }, { status: 400 });
  }

  db.workoutLogs.push(...newLogs);
  saveDb(db);
  logAction('CREATE', 'WorkoutLogs', `Importadas ${newLogs.length} cargas de ${client.name} vía WhatsApp`);

  return NextResponse.json({ success: true, count: newLogs.length });
}
