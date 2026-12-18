import { NextResponse } from 'next/server';
import db from '@/lib/sqlite-db';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const templates = db.prepare('SELECT * FROM Templates ORDER BY rowid DESC').all();
  return NextResponse.json(templates);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const name = String(body?.name ?? '').trim();
  const type = body?.type === 'Nutrition' ? 'Nutrition' : 'Workout';

  if (!name) {
    return NextResponse.json({ error: 'El nombre de la plantilla es obligatorio' }, { status: 400 });
  }

  const id = crypto.randomUUID();

  db.prepare('INSERT INTO Templates (id, name, type, content) VALUES (?, ?, ?, ?)').run(
    id,
    name,
    type,
    JSON.stringify(body?.content ?? {})
  );

  logAction('CREATE', 'Templates', `Plantilla creada: ${name}`);

  return NextResponse.json({ id, name, type });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => ({}));
  const fromQuery = new URL(request.url).searchParams.get('id') ?? '';
  const id = String(body?.id ?? fromQuery).trim();

  if (!id) {
    return NextResponse.json({ error: 'Falta el identificador de la plantilla' }, { status: 400 });
  }

  const template = db.prepare('SELECT id, name FROM Templates WHERE id = ?').get(id) as
    | { id: string; name: string }
    | undefined;

  if (!template) {
    return NextResponse.json({ error: 'Plantilla no encontrada' }, { status: 404 });
  }

  db.prepare('DELETE FROM Templates WHERE id = ?').run(id);
  logAction('DELETE', 'Templates', `Plantilla eliminada: ${template.name}`);

  return NextResponse.json({ success: true, deletedId: id });
}
