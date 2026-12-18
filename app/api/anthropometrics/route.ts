import { NextResponse } from 'next/server';
import { getDb, saveDb, type Anthropometric } from '@/lib/db';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NUMERIC_FIELDS: (keyof Anthropometric)[] = [
  'weight',
  'targetWeight',
  'height',
  'skinfoldTriceps',
  'skinfoldBiceps',
  'skinfoldSubscapular',
  'skinfoldSuprailiac',
  'skinfoldAbdominal',
  'skinfoldThigh',
  'skinfoldCalf',
  'skinfoldChest',
  'perimNeck',
  'perimChest',
  'perimArmRelaxedL',
  'perimArmRelaxedR',
  'perimArmFlexedL',
  'perimArmFlexedR',
  'perimWaist',
  'perimAbdomen',
  'perimHip',
  'perimThighL',
  'perimThighR',
  'perimCalfL',
  'perimCalfR',
  'perimWrist',
  'boneHumerus',
  'boneFemur',
  'boneBistyloid',
];

function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get('clientId');
  const db = getDb();

  const clientAnthro = clientId
    ? db.anthropometrics.filter((a) => a.clientId === clientId)
    : db.anthropometrics;

  return NextResponse.json({ anthropometrics: clientAnthro });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const clientId = String(body?.clientId ?? '').trim();
  const date = String(body?.date ?? new Date().toISOString().split('T')[0]).slice(0, 10);

  if (!clientId) {
    return NextResponse.json({ error: 'Debes seleccionar un alumno' }, { status: 400 });
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === clientId);

  if (!client) {
    return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  }

  const values: Record<string, number> = {};
  for (const field of NUMERIC_FIELDS) {
    values[field] = toNumber(body?.[field]);
  }

  if (values.weight <= 0 || values.height <= 0) {
    return NextResponse.json({ error: 'El peso y la talla deben ser mayores que cero' }, { status: 400 });
  }

  const record: Anthropometric = {
    id: '',
    clientId,
    date,
    ...(values as Omit<Anthropometric, 'id' | 'clientId' | 'date'>),
  };

  // Una evaluación por alumno y fecha: si ya existe se actualiza.
  const existingIndex = db.anthropometrics.findIndex(
    (item) => item.clientId === clientId && item.date === date
  );

  if (existingIndex >= 0) {
    record.id = db.anthropometrics[existingIndex].id;
    db.anthropometrics[existingIndex] = record;
  } else {
    record.id = `anthro-${Date.now()}`;
    db.anthropometrics.push(record);
  }

  saveDb(db);
  logAction('UPSERT', 'Anthropometrics', `Evaluación ISAK de ${client.name} (${date})`);

  return NextResponse.json({ success: true, anthropometric: record });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  let id = String(searchParams.get('id') ?? '').trim();

  if (!id) {
    const body = await request.json().catch(() => ({}));
    id = String(body?.id ?? '').trim();
  }

  if (!id) {
    return NextResponse.json({ error: 'Falta el identificador de la evaluación' }, { status: 400 });
  }

  const db = getDb();
  const index = db.anthropometrics.findIndex((item) => item.id === id);

  if (index < 0) {
    return NextResponse.json({ error: 'Evaluación no encontrada' }, { status: 404 });
  }

  const removed = db.anthropometrics[index];
  const client = db.clients.find((item) => item.id === removed.clientId);
  db.anthropometrics.splice(index, 1);

  saveDb(db);
  logAction(
    'DELETE',
    'Anthropometrics',
    `Evaluación ISAK eliminada de ${client?.name ?? removed.clientId} (${removed.date})`
  );

  return NextResponse.json({ success: true, deletedId: id });
}
