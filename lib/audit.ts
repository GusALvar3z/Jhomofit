import { randomUUID } from 'crypto';
import db from './sqlite-db';

export const logAction = (action: string, entityAffected: string, details: string) => {
  try {
    const stmt = db.prepare(
      'INSERT INTO AuditLogs (id, action, entityAffected, details) VALUES (?, ?, ?, ?)'
    );
    stmt.run(randomUUID(), action, entityAffected, details);
  } catch (error) {
    // La auditoría nunca debe bloquear la operación principal del entrenador.
    console.error('No se pudo registrar la acción de auditoría:', error);
  }
};
