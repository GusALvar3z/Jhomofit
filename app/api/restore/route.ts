import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { createHash, randomUUID } from 'crypto';
import Database from 'better-sqlite3';
import db from '@/lib/sqlite-db';
import { logAction } from '@/lib/audit';
import {
  BackupArchiveError,
  MAX_ARCHIVE_BYTES,
  readBackupArchive,
  type ArchivedPhoto,
} from '@/lib/backup-archive';
import { PHOTOS_ROOT } from '@/lib/photo-storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

const REQUIRED_TABLES = [
  'BrandingConfig',
  'ExerciseCatalog',
  'Clients',
  'Memberships',
  'Macrocycles',
  'WorkoutDays',
  'Anthropometrics',
  'NutritionPlans',
  'WorkoutLogs',
  'ProgressPhotos',
  'Templates',
  'Users',
  'AuditLogs',
] as const;

const DELETE_ORDER = [
  'WorkoutDays',
  'Payments',
  'Memberships',
  'Macrocycles',
  'Anthropometrics',
  'NutritionPlans',
  'WorkoutLogs',
  'ProgressPhotos',
  'DiscomfortReports',
  'Clients',
  'ExerciseCatalog',
  'Templates',
  'BrandingConfig',
  'Users',
  'AuditLogs',
];

const INSERT_ORDER = [
  'BrandingConfig',
  'ExerciseCatalog',
  'Clients',
  'Memberships',
  'Payments',
  'Macrocycles',
  'WorkoutDays',
  'Anthropometrics',
  'NutritionPlans',
  'WorkoutLogs',
  'ProgressPhotos',
  'DiscomfortReports',
  'Templates',
  'Users',
  'AuditLogs',
];

const MINIMUM_COLUMNS: Record<string, string[]> = {
  BrandingConfig: ['id'],
  ExerciseCatalog: ['id', 'name'],
  Clients: ['id', 'name'],
  Memberships: ['id', 'clientId'],
  Payments: ['id', 'clientId', 'date'],
  Macrocycles: ['id', 'clientId'],
  WorkoutDays: ['id', 'macrocycleId', 'weekNumber', 'dayName', 'blocks'],
  Anthropometrics: ['id', 'clientId', 'date'],
  NutritionPlans: ['id', 'clientId'],
  WorkoutLogs: ['id', 'clientId', 'date'],
  ProgressPhotos: ['id', 'clientId', 'date'],
  DiscomfortReports: ['id', 'clientId', 'date', 'zone', 'painLevel'],
  Templates: ['id', 'name', 'type', 'content'],
  Users: ['id', 'username', 'passwordHash'],
  AuditLogs: ['id', 'action', 'entityAffected'],
};

class RestoreError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function quoteIdentifier(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function fileStamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function tableColumns(connection: InstanceType<typeof Database>, table: string): string[] {
  const rows = connection
    .prepare(`PRAGMA table_info(${quoteIdentifier(table)})`)
    .all() as Array<{ name: string }>;
  return rows.map((row) => row.name);
}

function validateBackup(connection: InstanceType<typeof Database>): void {
  const integrityRows = connection.pragma('integrity_check') as Array<{ integrity_check: string }>;
  const integrity = integrityRows[0]?.integrity_check;
  if (integrity !== 'ok') {
    throw new RestoreError(`El archivo no pasó la verificación de integridad: ${integrity || 'desconocido'}.`);
  }

  const presentTables = new Set(
    (
      connection
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as Array<{ name: string }>
    ).map((row) => row.name)
  );

  const missingTables = REQUIRED_TABLES.filter((table) => !presentTables.has(table));
  if (missingTables.length > 0) {
    throw new RestoreError(
      `El archivo no parece un respaldo de JHOMOFIT. Faltan tablas: ${missingTables.join(', ')}.`
    );
  }

  for (const [table, requiredColumns] of Object.entries(MINIMUM_COLUMNS)) {
    // Las tablas opcionales (p. ej. Payments en respaldos previos a P3) se omiten si no existen.
    if (!presentTables.has(table)) continue;

    const columns = new Set(tableColumns(connection, table));
    const missingColumns = requiredColumns.filter((column) => !columns.has(column));
    if (missingColumns.length > 0) {
      throw new RestoreError(
        `La tabla ${table} del respaldo no tiene las columnas requeridas: ${missingColumns.join(', ')}.`
      );
    }
  }

  const userCount = (connection.prepare('SELECT COUNT(*) AS n FROM Users').get() as { n: number }).n;
  if (userCount === 0) {
    throw new RestoreError('El respaldo no contiene ningún usuario; se rechazó para no bloquear el acceso.');
  }
}

function stagePhotos(photos: ArchivedPhoto[]): string {
  const stagingDir = path.join(process.cwd(), 'data', `restore-photos-${randomUUID()}`);
  const root = path.resolve(stagingDir);
  fs.mkdirSync(root, { recursive: true });

  try {
    for (const photo of photos) {
      const destination = path.resolve(root, photo.relativePath);
      if (!destination.startsWith(root + path.sep)) {
        throw new BackupArchiveError('El respaldo contiene una ruta de foto inválida.');
      }
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, photo.data, { flag: 'wx' });
    }
    return stagingDir;
  } catch (error) {
    fs.rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

export async function POST(request: Request) {
  let tempPath = '';
  let stagingDir = '';
  let previousPhotosDir = '';
  let newPhotosInstalled = false;
  let restoreCompleted = false;
  let isZip = false;

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      throw new RestoreError('Debes adjuntar un archivo de respaldo .db o .zip.');
    }

    const filename = file.name.toLowerCase();
    const isDb = filename.endsWith('.db');
    isZip = filename.endsWith('.zip');
    if (!isDb && !isZip) {
      throw new RestoreError('El respaldo debe ser un archivo .db de SQLite o .zip de JHOMOFIT.');
    }

    if (file.size <= 0) {
      throw new RestoreError('El archivo de respaldo está vacío.');
    }

    const maximumBytes = isZip ? MAX_ARCHIVE_BYTES : MAX_BACKUP_BYTES;
    if (file.size > maximumBytes) {
      throw new RestoreError(
        `El respaldo supera el límite de ${Math.round(maximumBytes / (1024 * 1024))} MB.`
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let databaseBuffer: Buffer = buffer;
    let archivedPhotos: ArchivedPhoto[] = [];

    if (isZip) {
      const contents = readBackupArchive(buffer);
      databaseBuffer = contents.database;
      archivedPhotos = contents.photos;
    } else {
      const sqliteHeader = buffer.subarray(0, 16).toString('latin1');
      if (sqliteHeader !== 'SQLite format 3\u0000') {
        throw new RestoreError('El archivo no es una base SQLite válida.');
      }
    }

    const sourceHash = createHash('sha256').update(buffer).digest('hex');
    tempPath = path.join(process.cwd(), 'data', `restore-${randomUUID()}.db`);
    fs.writeFileSync(tempPath, databaseBuffer);

    // 1) Validar el respaldo antes de tocar la base o las fotos actuales.
    const validationConnection = new Database(tempPath, { readonly: true, fileMustExist: true });
    try {
      validateBackup(validationConnection);
    } finally {
      validationConnection.close();
    }

    // 2) Respaldo de seguridad automático antes de sobrescribir.
    const safetyDir = path.join(process.cwd(), 'data', 'backups');
    fs.mkdirSync(safetyDir, { recursive: true });
    const safetyFilename = `pre-restore-${fileStamp(new Date())}.db`;
    const safetyBuffer = Buffer.from(db.serialize());
    const safetyHash = createHash('sha256').update(safetyBuffer).digest('hex');
    fs.writeFileSync(path.join(safetyDir, safetyFilename), safetyBuffer);

    // 3) Preparar e intercambiar fotos. Si SQLite falla, el catch restaura la carpeta previa.
    if (isZip) {
      stagingDir = stagePhotos(archivedPhotos);
      if (fs.existsSync(PHOTOS_ROOT)) {
        previousPhotosDir = path.join(
          safetyDir,
          `photos-pre-restore-${fileStamp(new Date())}-${randomUUID().slice(0, 8)}`
        );
        fs.renameSync(PHOTOS_ROOT, previousPhotosDir);
      }
      fs.renameSync(stagingDir, PHOTOS_ROOT);
      newPhotosInstalled = true;
      stagingDir = '';
    }

    // 4) Restaurar en una sola transacción sobre la base viva.
    const source = new Database(tempPath, { readonly: true, fileMustExist: true });
    try {
      db.pragma('foreign_keys = OFF');
      try {
        const restore = db.transaction(() => {
          for (const table of DELETE_ORDER) {
            db.prepare(`DELETE FROM ${quoteIdentifier(table)}`).run();
          }

          for (const table of INSERT_ORDER) {
            const targetColumns = tableColumns(db, table);
            const sourceColumns = new Set(tableColumns(source, table));
            const columns = targetColumns.filter((column) => sourceColumns.has(column));

            if (columns.length === 0) continue;

            const columnSql = columns.map(quoteIdentifier).join(', ');
            const placeholders = columns.map(() => '?').join(', ');
            const insert = db.prepare(
              `INSERT INTO ${quoteIdentifier(table)} (${columnSql}) VALUES (${placeholders})`
            );

            const rows = source
              .prepare(`SELECT ${columnSql} FROM ${quoteIdentifier(table)}`)
              .all() as Array<Record<string, unknown>>;

            for (const row of rows) {
              insert.run(...columns.map((column) => row[column]));
            }
          }

          const violations = db.pragma('foreign_key_check') as unknown[];
          if (violations.length > 0) {
            throw new RestoreError(
              'El respaldo tiene referencias rotas entre tablas. La base actual no fue modificada.'
            );
          }
        });

        restore();
        restoreCompleted = true;
      } finally {
        db.pragma('foreign_keys = ON');
      }
    } finally {
      source.close();
    }

    const photoBytes = archivedPhotos.reduce((total, photo) => total + photo.data.length, 0);
    logAction(
      'RESTORE',
      'Database',
      `Base restaurada desde ${file.name} (${buffer.length} bytes, SHA-256 ${sourceHash}, formato ${
        isZip ? 'ZIP' : 'DB'
      }${isZip ? `, ${archivedPhotos.length} fotos` : ''}). Respaldo previo: ${safetyFilename}`
    );

    const counts = Object.fromEntries(
      REQUIRED_TABLES.map((table) => [
        table,
        (db.prepare(`SELECT COUNT(*) AS n FROM ${quoteIdentifier(table)}`).get() as { n: number }).n,
      ])
    );
    // Payments es opcional para poder restaurar respaldos creados antes de P3.
    counts.Payments = (
      db.prepare('SELECT COUNT(*) AS n FROM Payments').get() as { n: number }
    ).n;
    counts.DiscomfortReports = (
      db.prepare('SELECT COUNT(*) AS n FROM DiscomfortReports').get() as { n: number }
    ).n;

    return NextResponse.json({
      success: true,
      restored: {
        filename: file.name,
        bytes: buffer.length,
        sha256: sourceHash,
        format: isZip ? 'zip' : 'db',
        photos: archivedPhotos.length,
        photoBytes,
      },
      safetyBackup: {
        filename: safetyFilename,
        path: `data/backups/${safetyFilename}`,
        bytes: safetyBuffer.length,
        sha256: safetyHash,
        photosPath: previousPhotosDir
          ? path.relative(process.cwd(), previousPhotosDir).split(path.sep).join('/')
          : null,
      },
      counts,
    });
  } catch (error) {
    if (isZip && !restoreCompleted) {
      try {
        if (newPhotosInstalled && fs.existsSync(PHOTOS_ROOT)) {
          fs.rmSync(PHOTOS_ROOT, { recursive: true, force: true });
        }
        if (previousPhotosDir && fs.existsSync(previousPhotosDir)) {
          fs.renameSync(previousPhotosDir, PHOTOS_ROOT);
        }
      } catch (rollbackError) {
        console.error('No se pudo revertir la carpeta de fotos:', rollbackError);
      }
    }

    if (error instanceof RestoreError || error instanceof BackupArchiveError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error('No se pudo restaurar el respaldo:', error);
    return NextResponse.json(
      {
        error:
          'No se pudo aplicar el respaldo. La base actual quedó intacta y el respaldo de seguridad se conservó.',
      },
      { status: 500 }
    );
  } finally {
    if (stagingDir) {
      fs.rmSync(stagingDir, { recursive: true, force: true });
    }
    if (tempPath) {
      for (const suffix of ['', '-shm', '-wal', '-journal']) {
        try {
          fs.unlinkSync(`${tempPath}${suffix}`);
        } catch {
          // El archivo temporal se limpia en el siguiente intento si el sistema lo bloquea.
        }
      }
    }
  }
}
