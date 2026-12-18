import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getDb, saveDb, type DiscomfortReport } from '@/lib/db';
import { isDiscomfortZone, painSeverity } from '@/lib/discomfort';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function normalizeDate(value: unknown): string | null {
  const raw = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === raw ? raw : null;
}

export async function GET(request: Request) {
  const clientId = new URL(request.url).searchParams.get('clientId');
  const db = getDb();
  const reports = db.discomfortReports
    .filter((report) => !clientId || report.clientId === clientId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ reports });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const clientId = String(body?.clientId ?? '').trim();
  const date = normalizeDate(body?.date);
  const zone = String(body?.zone ?? '').trim();
  const painLevel = Number(body?.painLevel);

  if (!clientId || !date) {
    return NextResponse.json({ error: 'Indica el alumno y una fecha válida.' }, { status: 400 });
  }
  if (!isDiscomfortZone(zone)) {
    return NextResponse.json({ error: 'La zona corporal seleccionada no es válida.' }, { status: 400 });
  }
  if (!Number.isInteger(painLevel) || painLevel < 1 || painLevel > 10) {
    return NextResponse.json({ error: 'La molestia debe usar una escala entera de 1 a 10.' }, { status: 400 });
  }

  const db = getDb();
  const client = db.clients.find((item) => item.id === clientId);
  if (!client) return NextResponse.json({ error: 'Alumno no encontrado' }, { status: 404 });
  if (client.consent_data !== 1) {
    return NextResponse.json(
      { error: 'El alumno no ha autorizado el tratamiento de datos de salud.' },
      { status: 403 }
    );
  }

  const report: DiscomfortReport = {
    id: `discomfort-${randomUUID()}`,
    clientId,
    date,
    zone,
    painLevel,
    notes: String(body?.notes ?? '').trim().slice(0, 500),
    createdAt: new Date().toISOString(),
  };
  db.discomfortReports.push(report);
  saveDb(db);
  logAction('CREATE', 'DiscomfortReports', `Molestia de ${client.name}: ${zone}, nivel ${painLevel}/10`);

  return NextResponse.json({ success: true, report, severity: painSeverity(painLevel) });
}

export async function DELETE(request: Request) {
  const id = String(new URL(request.url).searchParams.get('id') ?? '').trim();
  if (!id) return NextResponse.json({ error: 'Falta el identificador del reporte.' }, { status: 400 });

  const db = getDb();
  const index = db.discomfortReports.findIndex((report) => report.id === id);
  if (index < 0) return NextResponse.json({ error: 'Reporte no encontrado.' }, { status: 404 });

  const [removed] = db.discomfortReports.splice(index, 1);
  saveDb(db);
  logAction('DELETE', 'DiscomfortReports', `Reporte de molestia eliminado (${removed.date}, ${removed.zone}).`);
  return NextResponse.json({ success: true, deletedId: id });
}
