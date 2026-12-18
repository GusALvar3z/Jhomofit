import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { logAction } from '@/lib/audit';
import type { Exercise } from '@/lib/exercises-seed';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const db = getDb();
  return NextResponse.json({ exercises: db.exercises });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const name = String(body?.name ?? '').trim();

  if (!name) {
    return NextResponse.json({ error: 'El nombre del ejercicio es obligatorio' }, { status: 400 });
  }

  const db = getDb();
  const newExercise: Exercise = {
    id: `ex-${Date.now()}`,
    name,
    primaryMuscle: String(body?.primaryMuscle ?? ''),
    secondaryMuscle: String(body?.secondaryMuscle ?? ''),
    joint: String(body?.joint ?? ''),
    category: (body?.category ?? 'Auxiliares') as Exercise['category'],
    equipment: String(body?.equipment ?? ''),
    videoUrl: String(body?.videoUrl ?? ''),
    instructions: String(body?.instructions ?? ''),
  };

  db.exercises.push(newExercise);
  saveDb(db);
  logAction('CREATE', 'ExerciseCatalog', `Ejercicio creado: ${newExercise.name}`);

  return NextResponse.json({ success: true, exercise: newExercise });
}
