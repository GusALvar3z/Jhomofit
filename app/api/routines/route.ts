import { NextResponse } from 'next/server';
import { getDb, saveDb, type Macrocycle, type RoutineBlock, type WorkoutDay } from '@/lib/db';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function sanitizeBlocks(raw: unknown): RoutineBlock[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((block, index) => {
      const item = (block ?? {}) as Record<string, unknown>;
      const exerciseName = String(item.exerciseName ?? '').trim();
      if (!exerciseName) return null;

      return {
        id: String(item.id ?? `block-${Date.now()}-${index}`),
        type: String(item.type ?? 'Estándar'),
        exerciseId: item.exerciseId ? String(item.exerciseId) : undefined,
        exerciseName,
        sets: Math.max(0, toNumber(item.sets, 0)),
        reps: Math.max(0, toNumber(item.reps, 0)),
        load: Math.max(0, toNumber(item.load, 0)),
        rir: Math.max(0, toNumber(item.rir, 0)),
        rest: Math.max(0, toNumber(item.rest, 0)),
        notes: item.notes ? String(item.notes) : undefined,
      } as RoutineBlock;
    })
    .filter((block): block is RoutineBlock => block !== null);
}

function daySlug(dayName: string): string {
  return dayName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get('clientId');
  const weekParam = searchParams.get('week');

  if (!clientId) {
    return NextResponse.json({ error: 'Falta el alumno' }, { status: 400 });
  }

  const db = getDb();
  const macrocycle = db.macrocycles.find((item) => item.clientId === clientId) ?? null;

  if (!macrocycle) {
    return NextResponse.json({ macrocycle: null, days: [] });
  }

  let days = db.workoutDays.filter((item) => item.macrocycleId === macrocycle.id);

  if (weekParam) {
    const week = toNumber(weekParam, 0);
    if (week > 0) days = days.filter((item) => item.weekNumber === week);
  }

  return NextResponse.json({ macrocycle, days });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const clientId = String(body?.clientId ?? '').trim();
  const dayName = String(body?.dayName ?? '').trim();
  const weekNumber = Math.max(1, Math.round(toNumber(body?.weekNumber, 1)));

  if (!clientId) {
    return NextResponse.json({ error: 'Debes seleccionar un alumno' }, { status: 400 });
  }

  if (!dayName) {
    return NextResponse.json({ error: 'Debes indicar el día de la sesión' }, { status: 400 });
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === clientId);

  if (!client) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }

  let macrocycle: Macrocycle | undefined = db.macrocycles.find((item) => item.clientId === clientId);

  if (!macrocycle) {
    macrocycle = {
      id: `macro-${clientId}`,
      clientId,
      name: `Macrociclo ${client.totalWeeks || 12} semanas`,
      startDate: new Date().toISOString().split('T')[0],
      totalWeeks: client.totalWeeks || 12,
      goal: client.goal || 'Objetivo general',
      createdAt: new Date().toISOString(),
    };
    db.macrocycles.push(macrocycle);
  }

  const focus = String(body?.focus ?? '');
  const blocks = sanitizeBlocks(body?.blocks);

  let day: WorkoutDay | undefined = db.workoutDays.find(
    (item) =>
      item.macrocycleId === macrocycle!.id &&
      item.weekNumber === weekNumber &&
      item.dayName === dayName
  );

  if (day) {
    day.focus = focus;
    day.blocks = blocks;
    day.updatedAt = new Date().toISOString();
  } else {
    day = {
      id: `wday-${macrocycle.id}-${weekNumber}-${daySlug(dayName)}`,
      macrocycleId: macrocycle.id,
      weekNumber,
      dayName,
      focus,
      blocks,
      updatedAt: new Date().toISOString(),
    };
    db.workoutDays.push(day);
  }

  saveDb(db);
  logAction(
    'UPSERT',
    'WorkoutDays',
    `Rutina ${dayName} (semana ${weekNumber}) de ${client.name}: ${blocks.length} bloques`
  );

  return NextResponse.json({ success: true, day, macrocycle });
}
