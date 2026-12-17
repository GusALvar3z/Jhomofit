import { z } from 'zod';
import bcrypt from 'bcryptjs';
import db from './sqlite-db';

// Schema for login validation
export const LoginSchema = z.object({
  username: z.string().min(1, 'Usuario requerido'),
  password: z.string().min(1, 'Contraseña requerida'),
});

export async function authenticate(credentials: z.infer<typeof LoginSchema>) {
  const validated = LoginSchema.safeParse(credentials);
  if (!validated.success) {
    throw new Error('Validación fallida');
  }

  // Fetch user from DB
  const user = db.prepare('SELECT * FROM Users WHERE username = ?').get(validated.data.username) as { passwordHash: string } | undefined;

  if (user && bcrypt.compareSync(validated.data.password, user.passwordHash)) {
    return { success: true, trainer: validated.data.username };
  }

  throw new Error('Credenciales inválidas');
}
