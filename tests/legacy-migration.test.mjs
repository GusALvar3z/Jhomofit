import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, beforeEach, describe, it } from 'node:test';
import Database from 'better-sqlite3';
import {
  applyLegacyMigration,
  brandingNeedsUpdate,
  legacyMigrationNeeded,
} from '../lib/legacy-migration.ts';

const SCHEMA = `
  CREATE TABLE BrandingConfig (
    id TEXT PRIMARY KEY,
    brandName TEXT,
    slug TEXT,
    trainerName TEXT,
    logoPath TEXT,
    primaryColor TEXT,
    secondaryColor TEXT,
    whatsapp TEXT
  );

  CREATE TABLE Clients (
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

  CREATE TABLE ExerciseCatalog (
    id TEXT PRIMARY KEY,
    name TEXT,
    primaryMuscle TEXT,
    secondaryMuscle TEXT,
    joint TEXT,
    category TEXT,
    equipment TEXT,
    videoUrl TEXT,
    instructions TEXT
  );

  CREATE TABLE Anthropometrics (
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
    boneBistyloid REAL
  );

  CREATE TABLE NutritionPlans (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    targetCalories REAL,
    proteinGrams REAL,
    carbGrams REAL,
    fatGrams REAL,
    waterLitres REAL,
    notes TEXT
  );

  CREATE TABLE WorkoutLogs (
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
    rpe REAL DEFAULT 0
  );

  CREATE TABLE ProgressPhotos (
    id TEXT PRIMARY KEY,
    clientId TEXT NOT NULL,
    date TEXT NOT NULL,
    frontUrl TEXT,
    backUrl TEXT,
    profileRightUrl TEXT,
    profileLeftUrl TEXT
  );
`;

const DEFAULT_BRANDING = {
  brandName: 'JHOMOFIT STUDIO',
  slug: 'jhomofitapp',
  trainerName: 'Jhoel Moises',
  logoPath: '/logo-jhomofit.png',
  primaryColor: '#FF5722',
  secondaryColor: '#0F0F12',
  whatsapp: '+51999999999',
};

const LEGACY_JSON = {
  branding: { ...DEFAULT_BRANDING, trainerName: 'Jhoel Huaman' },
  clients: [{ id: 'client-1', name: 'Alumno Heredado' }],
  exercises: [{ id: 'ex-1', name: 'Sentadilla' }],
  anthropometrics: [],
  nutritionPlans: [],
  workoutLogs: [],
  progressPhotos: [],
};

let tempRoot;
const tempDirs = [];

function openDb(name = 'legacy.db') {
  const file = path.join(tempRoot, name);
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.exec(SCHEMA);
  return db;
}

function rowCount(db, table) {
  return db.prepare(`SELECT count(*) as c FROM ${table}`).get().c;
}

function insertDefaultBranding(db, overrides = {}) {
  const values = { ...DEFAULT_BRANDING, ...overrides };
  db.prepare(`
    INSERT INTO BrandingConfig
      (id, brandName, slug, trainerName, logoPath, primaryColor, secondaryColor, whatsapp)
    VALUES ('default', ?, ?, ?, ?, ?, ?, ?)
  `).run(
    values.brandName,
    values.slug,
    values.trainerName,
    values.logoPath,
    values.primaryColor,
    values.secondaryColor,
    values.whatsapp
  );
}

/** Deja la base exactamente como la esperaría el JSON heredado. */
function seedMigratedDb(db) {
  insertDefaultBranding(db, { trainerName: 'Jhoel Huaman' });
  db.prepare('INSERT INTO Clients (id, name) VALUES (?, ?)').run('client-1', 'Alumno Heredado');
  db.prepare('INSERT INTO ExerciseCatalog (id, name) VALUES (?, ?)').run('ex-1', 'Sentadilla');
}

describe('Migración del JSON heredado', () => {
  let counter = 0;

  beforeEach(() => {
    counter += 1;
    tempRoot = path.join(process.cwd(), '.test-tmp', `legacy-migration-${process.pid}-${counter}`);
    fs.mkdirSync(tempRoot, { recursive: true });
    tempDirs.push(tempRoot);
  });

  after(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('no hace nada cuando la base ya coincide con el JSON', () => {
    const db = openDb();
    seedMigratedDb(db);

    assert.equal(legacyMigrationNeeded(db, LEGACY_JSON), false);
    assert.equal(applyLegacyMigration(db, LEGACY_JSON), false);
    db.close();
  });

  it('no escribe ni bloquea la base cuando no hay nada que migrar', () => {
    const db = openDb();
    seedMigratedDb(db);

    // Otra conexión retiene el bloqueo de escritura: si la migración intentara
    // escribir, fallaría con SQLITE_BUSY. Debe terminar sin tocar la base.
    const holder = new Database(path.join(tempRoot, 'legacy.db'));
    holder.pragma('busy_timeout = 0');
    holder.exec('BEGIN IMMEDIATE');

    const reader = new Database(path.join(tempRoot, 'legacy.db'));
    reader.pragma('busy_timeout = 0');

    assert.doesNotThrow(() => applyLegacyMigration(reader, LEGACY_JSON));
    assert.equal(applyLegacyMigration(reader, LEGACY_JSON), false);

    reader.close();
    holder.exec('ROLLBACK');
    holder.close();
    db.close();
  });

  it('migra el branding una sola vez y deja de escribir después', () => {
    const db = openDb();
    insertDefaultBranding(db);
    db.prepare('INSERT INTO ExerciseCatalog (id, name) VALUES (?, ?)').run('ex-1', 'Sentadilla');
    db.prepare('INSERT INTO Clients (id, name) VALUES (?, ?)').run('client-1', 'Alumno Heredado');

    assert.equal(brandingNeedsUpdate(db, LEGACY_JSON.branding), true);
    assert.equal(applyLegacyMigration(db, LEGACY_JSON), true);

    const branding = db.prepare('SELECT * FROM BrandingConfig WHERE id = ?').get('default');
    assert.equal(branding.trainerName, 'Jhoel Huaman');

    assert.equal(legacyMigrationNeeded(db, LEGACY_JSON), false);
    assert.equal(applyLegacyMigration(db, LEGACY_JSON), false);
    db.close();
  });

  it('inserta los ejercicios cuando la tabla está vacía y no los duplica', () => {
    const db = openDb();
    insertDefaultBranding(db, { trainerName: 'Jhoel Huaman' });

    assert.equal(applyLegacyMigration(db, LEGACY_JSON), true);
    assert.equal(rowCount(db, 'ExerciseCatalog'), 1);
    assert.equal(rowCount(db, 'Clients'), 1);

    assert.equal(applyLegacyMigration(db, LEGACY_JSON), false);
    assert.equal(rowCount(db, 'ExerciseCatalog'), 1);
    db.close();
  });

  it('respeta un nombre de marca personalizado', () => {
    const db = openDb();
    insertDefaultBranding(db, { brandName: 'MI MARCA', trainerName: 'Otra Persona' });

    assert.equal(brandingNeedsUpdate(db, LEGACY_JSON.branding), false);
    applyLegacyMigration(db, LEGACY_JSON);

    const branding = db.prepare('SELECT * FROM BrandingConfig WHERE id = ?').get('default');
    assert.equal(branding.brandName, 'MI MARCA');
    assert.equal(branding.trainerName, 'Otra Persona');
    db.close();
  });
});
