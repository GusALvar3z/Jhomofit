import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import db from '@/lib/sqlite-db';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/session';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);

  if (!session) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const currentPassword = String(body?.currentPassword ?? '');
  const newPassword = String(body?.newPassword ?? '');

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { error: 'Debes indicar la contraseña actual y la nueva' },
      { status: 400 }
    );
  }

  if (newPassword.length < 8) {
    return NextResponse.json(
      { error: 'La nueva contraseña debe tener al menos 8 caracteres' },
      { status: 400 }
    );
  }

  if (newPassword === currentPassword) {
    return NextResponse.json(
      { error: 'La nueva contraseña debe ser diferente a la actual' },
      { status: 400 }
    );
  }

  const user = db
    .prepare('SELECT id, username, passwordHash FROM Users WHERE username = ?')
    .get(session.username) as { id: string; username: string; passwordHash: string } | undefined;

  if (!user) {
    return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
  }

  if (!bcrypt.compareSync(currentPassword, user.passwordHash)) {
    return NextResponse.json({ error: 'La contraseña actual no es correcta' }, { status: 401 });
  }

  const passwordHash = bcrypt.hashSync(newPassword, 12);
  db.prepare('UPDATE Users SET passwordHash = ? WHERE id = ?').run(passwordHash, user.id);
  logAction('UPDATE', 'Users', `Contraseña actualizada para ${user.username}`);

  return NextResponse.json({ success: true });
}
