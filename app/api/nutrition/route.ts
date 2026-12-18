import { NextResponse } from 'next/server';
import { getDb, saveDb, type NutritionPlan } from '@/lib/db';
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

  const plans = clientId
    ? db.nutritionPlans.filter((plan) => plan.clientId === clientId)
    : db.nutritionPlans;

  return NextResponse.json({ nutritionPlans: plans });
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

  const targetCalories = toNumber(body?.targetCalories);

  if (targetCalories <= 0) {
    return NextResponse.json({ error: 'Las calorías objetivo deben ser mayores que cero' }, { status: 400 });
  }

  const plan: NutritionPlan = {
    id: '',
    clientId,
    targetCalories,
    proteinGrams: toNumber(body?.proteinGrams),
    carbGrams: toNumber(body?.carbGrams),
    fatGrams: toNumber(body?.fatGrams),
    waterLitres: toNumber(body?.waterLitres),
    notes: String(body?.notes ?? ''),
  };

  // Un plan activo por alumno: si ya existe se reemplaza.
  const existingIndex = db.nutritionPlans.findIndex((item) => item.clientId === clientId);

  if (existingIndex >= 0) {
    plan.id = db.nutritionPlans[existingIndex].id;
    db.nutritionPlans[existingIndex] = plan;
  } else {
    plan.id = `nutri-${Date.now()}`;
    db.nutritionPlans.push(plan);
  }

  saveDb(db);
  logAction('UPSERT', 'NutritionPlans', `Plan nutricional de ${client.name} (${targetCalories} kcal)`);

  return NextResponse.json({ success: true, nutritionPlan: plan });
}
