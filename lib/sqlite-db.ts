import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { EXERCISES_SEED } from './exercises-seed';
import { applyLegacyMigration } from './legacy-migration';

export type SqliteDatabase = InstanceType<typeof Database>;

const DB_PATH = path.join(process.cwd(), 'data', 'jhomofit_database.db');
const LEGACY_JSON = path.join(process.cwd(), 'data', 'jhomofit_database.json');
const BUSY_TIMEOUT_MS = 15_000;

const globalForDb = globalThis as unknown as { __jhomofitDb?: SqliteDatabase };

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS Users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS AuditLogs (
    id TEXT PRIMARY KEY,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    action TEXT NOT NULL,
    entityAffected TEXT NOT NULL,
    details TEXT
  );

  CREATE TABLE IF NOT EXISTS BrandingConfig (
    id TEXT PRIMARY KEY,
    brandName TEXT,
    slug TEXT,
    trainerName TEXT,
    logoPath TEXT,
    primaryColor TEXT,
    secondaryColor TEXT,
    whatsapp TEXT
  );

  CREATE TABLE IF NOT EXISTS Clients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    birthDate TEXT,
    gender TEXT,
    goal TEXT,
    activityLevel TEXT,
    healthFlags TEXT,
    avatarUrl TEXT,
    currentWeek INTEGER DEFAULT 1,
    totalWeeks INTEGER DEFAULT 12,
    sessionsCompleted INTEGER DEFAULT 0,
    sessionsTotal INTEGER DEFAULT 0,
    paymentStatus TEXT DEFAULT 'Pendiente',
    adherenceRate REAL DEFAULT 0,
    consent_data INTEGER DEFAULT 0,
    consent_photos INTEGER DEFAULT 0,
    date_accepted TEXT
  );

  CREATE TABLE IF NOT EXISTS Anthropometrics (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    date TEXT NOT NULL,
    weight REAL,
    targetWeight REAL,
    height REAL,
    skinfoldTriceps REAL,
    skinfoldBiceps REAL,
    skinfoldSubscapular REAL,
    skinfoldSuprailiac REAL,
    skinfoldAbdominal REAL,
    skinfoldThigh REAL,
    skinfoldCalf REAL,
    skinfoldChest REAL,
    perimNeck REAL,
    perimChest REAL,
    perimArmRelaxedL REAL,
    perimArmRelaxedR REAL,
    perimArmFlexedL REAL,
    perimArmFlexedR REAL,
    perimWaist REAL,
    perimAbdomen REAL,
    perimHip REAL,
    perimThighL REAL,
    perimThighR REAL,
    perimCalfL REAL,
    perimCalfR REAL,
    perimWrist REAL,
    boneHumerus REAL,
    boneFemur REAL,
    boneBistyloid REAL,
    FOREIGN KEY(clientId) REFERENCES Clients(id)
  );

  CREATE TABLE IF NOT EXISTS NutritionPlans (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    targetCalories REAL,
    proteinGrams REAL,
    carbGrams REAL,
    fatGrams REAL,
    waterLitres REAL,
    notes TEXT,
    FOREIGN KEY(clientId) REFERENCES Clients(id)
  );

  CREATE TABLE IF NOT EXISTS WorkoutLogs (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    date TEXT NOT NULL,
    weekNumber INTEGER DEFAULT 1,
    dayName TEXT,
    exerciseName TEXT,
    setsCompleted INTEGER DEFAULT 0,
    repsCompleted INTEGER DEFAULT 0,
    weightKg REAL DEFAULT 0,
    tonnage REAL DEFAULT 0,
    rpe REAL DEFAULT 0,
    FOREIGN KEY(clientId) REFERENCES Clients(id)
  );

  CREATE TABLE IF NOT EXISTS ProgressPhotos (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    date TEXT NOT NULL,
    frontUrl TEXT,
    backUrl TEXT,
    profileRightUrl TEXT,
    profileLeftUrl TEXT,
    FOREIGN KEY(clientId) REFERENCES Clients(id)
  );

  CREATE TABLE IF NOT EXISTS DiscomfortReports (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    date TEXT NOT NULL,
    zone TEXT NOT NULL,
    painLevel INTEGER NOT NULL CHECK(painLevel BETWEEN 1 AND 10),
    notes TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clientId) REFERENCES Clients(id)
  );

  CREATE TABLE IF NOT EXISTS ExerciseCatalog (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    primaryMuscle TEXT,
    secondaryMuscle TEXT,
    joint TEXT,
    category TEXT,
    equipment TEXT,
    videoUrl TEXT,
    instructions TEXT
  );

  CREATE TABLE IF NOT EXISTS Memberships (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    modality TEXT,
    fee REAL DEFAULT 0,
    currency TEXT DEFAULT 'PEN',
    startDate TEXT,
    weeks INTEGER DEFAULT 12,
    renewalDate TEXT,
    sessionsContracted INTEGER DEFAULT 0,
    sessionsUsed INTEGER DEFAULT 0,
    paymentStatus TEXT DEFAULT 'Pendiente',
    adherenceRate REAL DEFAULT 0,
    FOREIGN KEY(clientId) REFERENCES Clients(id)
  );

  CREATE TABLE IF NOT EXISTS Payments (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    membershipId TEXT,
    date TEXT NOT NULL,
    amount REAL DEFAULT 0,
    currency TEXT DEFAULT 'PEN',
    method TEXT DEFAULT 'Efectivo',
    concept TEXT DEFAULT 'Mensualidad',
    periodStart TEXT,
    periodEnd TEXT,
    notes TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clientId) REFERENCES Clients(id),
    FOREIGN KEY(membershipId) REFERENCES Memberships(id)
  );

  CREATE TABLE IF NOT EXISTS Macrocycles (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    name TEXT,
    startDate TEXT,
    totalWeeks INTEGER DEFAULT 16,
    goal TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clientId) REFERENCES Clients(id)
  );

  CREATE TABLE IF NOT EXISTS WorkoutDays (
    id TEXT PRIMARY KEY,
    macrocycleId TEXT NOT NULL,
    weekNumber INTEGER NOT NULL,
    dayName TEXT NOT NULL,
    focus TEXT,
    blocks TEXT NOT NULL DEFAULT '[]',
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(macrocycleId) REFERENCES Macrocycles(id) ON DELETE CASCADE,
    UNIQUE(macrocycleId, weekNumber, dayName)
  );

  CREATE TABLE IF NOT EXISTS Templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    content TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_anthro_client ON Anthropometrics(clientId);
  CREATE INDEX IF NOT EXISTS idx_anthro_date ON Anthropometrics(date);
  CREATE INDEX IF NOT EXISTS idx_clients_payment ON Clients(paymentStatus);
  CREATE INDEX IF NOT EXISTS idx_logs_client ON WorkoutLogs(clientId);
  CREATE INDEX IF NOT EXISTS idx_discomfort_client ON DiscomfortReports(clientId);
  CREATE INDEX IF NOT EXISTS idx_discomfort_date ON DiscomfortReports(date);
  CREATE INDEX IF NOT EXISTS idx_nutrition_client ON NutritionPlans(clientId);
  CREATE INDEX IF NOT EXISTS idx_memberships_client ON Memberships(clientId);
  CREATE INDEX IF NOT EXISTS idx_payments_client ON Payments(clientId);
  CREATE INDEX IF NOT EXISTS idx_payments_date ON Payments(date);
  CREATE INDEX IF NOT EXISTS idx_macrocycles_client ON Macrocycles(clientId);
  CREATE INDEX IF NOT EXISTS idx_workoutdays_macro ON WorkoutDays(macrocycleId);
  CREATE INDEX IF NOT EXISTS idx_workoutdays_week ON WorkoutDays(weekNumber);
`;

function ensureColumn(instance: SqliteDatabase, table: string, column: string, definition: string) {
  const columns = instance.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!columns.some((c) => c.name === column)) {
    instance.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function countRows(instance: SqliteDatabase, table: string): number {
  return (instance.prepare(`SELECT count(*) as c FROM ${table}`).get() as { c: number }).c;
}

function enableWalWithRetry(instance: SqliteDatabase): void {
  const currentMode = String(instance.pragma('journal_mode', { simple: true }) ?? '').toLowerCase();
  if (currentMode === 'wal') return;

  const deadline = Date.now() + BUSY_TIMEOUT_MS;
  while (true) {
    try {
      instance.pragma('journal_mode = WAL');
      return;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'SQLITE_BUSY' || Date.now() >= deadline) {
        throw error;
      }
      // Espera breve síncrona sin tocar el event loop si otro proceso cambia el journal a la vez.
      const waitUntil = Date.now() + 50;
      while (Date.now() < waitUntil) {
        // spin breve
      }
    }
  }
}

function initializeSchemaAndSeed(instance: SqliteDatabase): void {
  const bootstrap = instance.transaction(() => {
    instance.exec(SCHEMA_SQL);

    // Databases created by the first prototype were missing these columns.
    ensureColumn(instance, 'Clients', 'healthFlags', 'TEXT');
    ensureColumn(instance, 'Clients', 'avatarUrl', 'TEXT');
    ensureColumn(instance, 'Clients', 'adherenceRate', 'REAL DEFAULT 0');
    ensureColumn(instance, 'Clients', 'consent_data', 'INTEGER DEFAULT 0');
    ensureColumn(instance, 'Clients', 'consent_photos', 'INTEGER DEFAULT 0');
    ensureColumn(instance, 'Clients', 'date_accepted', 'TEXT');

    // Seed the local trainer account if the Users table is empty.
    if (countRows(instance, 'Users') === 0) {
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync('Jhomofit2026!', salt);
      instance.prepare('INSERT INTO Users (id, username, passwordHash) VALUES (?, ?, ?)').run(
        'user-1',
        'jhoelmoises',
        hash
      );
    }

    // Seed the exercise catalog if this is a fresh database.
    if (countRows(instance, 'ExerciseCatalog') === 0) {
      const insertExercise = instance.prepare(`
        INSERT INTO ExerciseCatalog
          (id, name, primaryMuscle, secondaryMuscle, joint, category, equipment, videoUrl, instructions)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const ex of EXERCISES_SEED) {
        insertExercise.run(
          ex.id,
          ex.name,
          ex.primaryMuscle,
          ex.secondaryMuscle,
          ex.joint,
          ex.category,
          ex.equipment,
          ex.videoUrl,
          ex.instructions
        );
      }
    }

    // Seed default branding if missing.
    if (countRows(instance, 'BrandingConfig') === 0) {
      instance.prepare(`
        INSERT INTO BrandingConfig
          (id, brandName, slug, trainerName, logoPath, primaryColor, secondaryColor, whatsapp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'default',
        'JHOMOFIT STUDIO',
        'jhomofitapp',
        'Jhoel Moises',
        '/logo-jhomofit.png',
        '#FF5722',
        '#0F0F12',
        '+51999999999'
      );
    }
  });

  // La transacción IMMEDIATE serializa procesos concurrentes al iniciar sobre una base nueva.
  bootstrap.immediate();

  // Migración única desde el JSON del primer prototipo. `applyLegacyMigration`
  // solo escribe si hay diferencias, evitando bloqueos en cada arranque.
  if (fs.existsSync(LEGACY_JSON)) {
    try {
      const legacy = JSON.parse(fs.readFileSync(LEGACY_JSON, 'utf-8')) as Record<string, any>;
      applyLegacyMigration(instance, legacy);
    } catch (error) {
      console.error('No se pudo migrar el JSON heredado:', error);
    }
  }
}

/**
 * Abre e inicializa SQLite de forma diferida (solo en runtime) para evitar
 * bloqueos `SQLITE_BUSY` durante la fase `Collecting page data` de `next build`.
 */
export function getSqliteDb(): SqliteDatabase {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    throw new Error('SQLite no debe abrirse ni inicializarse durante next build.');
  }

  if (globalForDb.__jhomofitDb) {
    return globalForDb.__jhomofitDb;
  }

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const instance = new Database(DB_PATH, { timeout: BUSY_TIMEOUT_MS });

  try {
    instance.pragma(`busy_timeout = ${BUSY_TIMEOUT_MS}`);
    enableWalWithRetry(instance);
    instance.pragma('foreign_keys = ON');
    initializeSchemaAndSeed(instance);
  } catch (error) {
    try {
      instance.close();
    } catch {
      // ignore close failure
    }
    throw error;
  }

  globalForDb.__jhomofitDb = instance;
  return instance;
}

const db = new Proxy({} as SqliteDatabase, {
  get(_target, prop) {
    const instance = getSqliteDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export default db;
