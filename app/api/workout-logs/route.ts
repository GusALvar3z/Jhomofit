import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get('clientId');
  const exercise = searchParams.get('exercise');

  if (!clientId) {
    return NextResponse.json({ error: 'Falta el alumno' }, { status: 400 });
  }

  const db = getDb();
  let logs = db.workoutLogs.filter((log) => log.clientId === clientId);

  if (exercise) {
    logs = logs.filter((log) => log.exerciseName === exercise);
  }

  logs = logs.sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({ workoutLogs: logs });
}
