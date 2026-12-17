/**
 * Seed de demostración JHOMOFIT (idempotente).
 *
 * Genera 8 semanas de historial para los alumnos client-1 y client-2:
 * membresías, macrociclos, días de rutina, antropometrías, entrenamientos,
 * fotos de progreso y planes nutricionales.
 *
 * Uso:  node scripts/seed-demo.mjs
 */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const Database = require('better-sqlite3');

const dbPath = fileURLToPath(new URL('../data/jhomofit_database.db', import.meta.url));
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS Anthropometrics (
    id TEXT PRIMARY KEY, clientId TEXT NOT NULL, date TEXT NOT NULL,
    weight REAL, targetWeight REAL, height REAL,
    skinfoldTriceps REAL, skinfoldBiceps REAL, skinfoldSubscapular REAL, skinfoldSuprailiac REAL,
    skinfoldAbdominal REAL, skinfoldThigh REAL, skinfoldCalf REAL, skinfoldChest REAL,
    perimNeck REAL, perimChest REAL, perimArmRelaxedL REAL, perimArmRelaxedR REAL,
    perimArmFlexedL REAL, perimArmFlexedR REAL, perimWaist REAL, perimAbdomen REAL, perimHip REAL,
    perimThighL REAL, perimThighR REAL, perimCalfL REAL, perimCalfR REAL, perimWrist REAL,
    boneHumerus REAL, boneFemur REAL, boneBistyloid REAL
  );
  CREATE TABLE IF NOT EXISTS NutritionPlans (
    id TEXT PRIMARY KEY, clientId TEXT NOT NULL, targetCalories REAL, proteinGrams REAL,
    carbGrams REAL, fatGrams REAL, waterLitres REAL, notes TEXT
  );
  CREATE TABLE IF NOT EXISTS WorkoutLogs (
    id TEXT PRIMARY KEY, clientId TEXT NOT NULL, date TEXT NOT NULL, weekNumber INTEGER,
    dayName TEXT, exerciseName TEXT, setsCompleted INTEGER, repsCompleted INTEGER,
    weightKg REAL, tonnage REAL, rpe REAL
  );
  CREATE TABLE IF NOT EXISTS ProgressPhotos (
    id TEXT PRIMARY KEY, clientId TEXT NOT NULL, date TEXT NOT NULL,
    frontUrl TEXT, backUrl TEXT, profileRightUrl TEXT, profileLeftUrl TEXT
  );
  CREATE TABLE IF NOT EXISTS Memberships (
    id TEXT PRIMARY KEY, clientId TEXT NOT NULL, modality TEXT, fee REAL, currency TEXT,
    startDate TEXT, weeks INTEGER, renewalDate TEXT, sessionsContracted INTEGER,
    sessionsUsed INTEGER, paymentStatus TEXT, adherenceRate REAL
  );
  CREATE TABLE IF NOT EXISTS Macrocycles (
    id TEXT PRIMARY KEY, clientId TEXT NOT NULL, name TEXT, startDate TEXT,
    totalWeeks INTEGER, goal TEXT, createdAt TEXT
  );
  CREATE TABLE IF NOT EXISTS WorkoutDays (
    id TEXT PRIMARY KEY, macrocycleId TEXT NOT NULL, weekNumber INTEGER NOT NULL,
    dayName TEXT NOT NULL, focus TEXT, blocks TEXT NOT NULL DEFAULT '[]', updatedAt TEXT,
    UNIQUE(macrocycleId, weekNumber, dayName)
  );
`);

const round1 = (value) => Math.round(value * 10) / 10;

// Lunes 12 de octubre de 2026.
const ANCHOR = new Date(Date.UTC(2026, 9, 12));
const WEEKS = 8;

function isoFor(week, dayOffset = 0) {
  const date = new Date(ANCHOR);
  date.setUTCDate(date.getUTCDate() + (week - 1) * 7 + dayOffset);
  return date.toISOString().slice(0, 10);
}

const PROFILES = {
  'client-1': {
    weight: 78.5,
    weightDelta: 0.55,
    targetWeight: 84,
    height: 176,
    folds: {
      skinfoldTriceps: [8.5, -0.10],
      skinfoldBiceps: [4.0, -0.05],
      skinfoldSubscapular: [11.0, -0.15],
      skinfoldSuprailiac: [9.5, -0.10],
      skinfoldAbdominal: [14.0, -0.20],
      skinfoldThigh: [10.5, -0.10],
      skinfoldCalf: [7.0, -0.05],
      skinfoldChest: [9.0, -0.05],
    },
    perims: {
      perimNeck: [38.0, 0.05],
      perimChest: [102.0, 0.35],
      perimArmRelaxedL: [33.0, 0.12],
      perimArmRelaxedR: [33.2, 0.12],
      perimArmFlexedL: [36.0, 0.18],
      perimArmFlexedR: [36.2, 0.18],
      perimWaist: [80.0, 0.10],
      perimAbdomen: [82.0, 0.05],
      perimHip: [98.0, 0.10],
      perimThighL: [58.0, 0.20],
      perimThighR: [58.2, 0.20],
      perimCalfL: [37.0, 0.08],
      perimCalfR: [37.1, 0.08],
      perimWrist: [17.0, 0.0],
    },
    bones: { boneHumerus: 7.2, boneFemur: 9.6, boneBistyloid: 5.6 },
    loads: {
      'ex-1': 110, 'ex-4': 140, 'ex-5': 90, 'ex-8': 60,
      'ex-11': 85, 'ex-15': 50, 'ex-12': 30, 'ex-18': 30,
      'ex-19': 0, 'ex-20': 60, 'ex-9': 45,
    },
    loadStep: 2.5,
  },
  'client-2': {
    weight: 64.0,
    weightDelta: -0.25,
    targetWeight: 62,
    height: 165,
    folds: {
      skinfoldTriceps: [18.0, -0.50],
      skinfoldBiceps: [8.0, -0.20],
      skinfoldSubscapular: [16.0, -0.40],
      skinfoldSuprailiac: [14.0, -0.35],
      skinfoldAbdominal: [22.0, -0.60],
      skinfoldThigh: [24.0, -0.50],
      skinfoldCalf: [14.0, -0.20],
      skinfoldChest: [12.0, -0.20],
    },
    perims: {
      perimNeck: [31.5, 0.0],
      perimChest: [90.0, -0.15],
      perimArmRelaxedL: [28.0, 0.05],
      perimArmRelaxedR: [28.1, 0.05],
      perimArmFlexedL: [31.0, 0.10],
      perimArmFlexedR: [31.1, 0.10],
      perimWaist: [74.0, -0.40],
      perimAbdomen: [78.0, -0.50],
      perimHip: [100.0, -0.20],
      perimThighL: [58.0, -0.10],
      perimThighR: [58.1, -0.10],
      perimCalfL: [36.0, 0.0],
      perimCalfR: [36.1, 0.0],
      perimWrist: [14.5, 0.0],
    },
    bones: { boneHumerus: 6.4, boneFemur: 8.6, boneBistyloid: 5.0 },
    loads: {
      'ex-1': 55, 'ex-4': 90, 'ex-5': 50, 'ex-8': 35,
      'ex-11': 40, 'ex-15': 25, 'ex-12': 14, 'ex-18': 15,
      'ex-19': 0, 'ex-20': 35, 'ex-9': 30,
    },
    loadStep: 1.25,
  },
};

const SESSIONS = [
  {
    dayName: 'Lunes',
    offset: 0,
    focus: 'Tren Inferior — Fuerza',
    exercises: ['ex-1', 'ex-4', 'ex-5', 'ex-8'],
  },
  {
    dayName: 'Miércoles',
    offset: 2,
    focus: 'Tren Superior — Empuje',
    exercises: ['ex-11', 'ex-15', 'ex-12', 'ex-18'],
  },
  {
    dayName: 'Viernes',
    offset: 4,
    focus: 'Tren Superior — Tirón y Glúteo',
    exercises: ['ex-19', 'ex-20', 'ex-4', 'ex-9'],
  },
];

const SETS = { 'ex-1': 4, 'ex-4': 4, 'ex-5': 4, 'ex-8': 3, 'ex-11': 4, 'ex-15': 4, 'ex-12': 3, 'ex-18': 3, 'ex-19': 4, 'ex-20': 3, 'ex-9': 3 };
const REPS = { 'ex-1': 6, 'ex-4': 8, 'ex-5': 8, 'ex-8': 12, 'ex-11': 8, 'ex-15': 8, 'ex-12': 10, 'ex-18': 12, 'ex-19': 8, 'ex-20': 10, 'ex-9': 12 };
const REST = { 'ex-1': 120, 'ex-4': 90, 'ex-5': 90, 'ex-8': 60, 'ex-11': 120, 'ex-15': 90, 'ex-12': 75, 'ex-18': 60, 'ex-19': 120, 'ex-20': 75, 'ex-9': 60 };

const ANTHRO_COLUMNS = [
  'weight', 'targetWeight', 'height',
  'skinfoldTriceps', 'skinfoldBiceps', 'skinfoldSubscapular', 'skinfoldSuprailiac',
  'skinfoldAbdominal', 'skinfoldThigh', 'skinfoldCalf', 'skinfoldChest',
  'perimNeck', 'perimChest', 'perimArmRelaxedL', 'perimArmRelaxedR',
  'perimArmFlexedL', 'perimArmFlexedR', 'perimWaist', 'perimAbdomen', 'perimHip',
  'perimThighL', 'perimThighR', 'perimCalfL', 'perimCalfR', 'perimWrist',
  'boneHumerus', 'boneFemur', 'boneBistyloid',
];

const clients = db.prepare('SELECT id, name, goal, totalWeeks FROM Clients WHERE id IN (?, ?)').all('client-1', 'client-2');
if (clients.length === 0) {
  console.log('No se encontraron client-1 ni client-2. Ejecuta la app una vez para crear el esquema.');
  db.close();
  process.exit(0);
}

const exerciseRows = db.prepare('SELECT id, name, category FROM ExerciseCatalog').all();
const exerciseById = new Map(exerciseRows.map((row) => [row.id, row]));

const MEMBERSHIPS = {
  'client-1': {
    modality: 'Presencial 3x/semana', fee: 350, currency: 'PEN',
    startDate: isoFor(1, 0), weeks: 16, renewalDate: isoFor(WEEKS, 0),
    sessionsContracted: 48, sessionsUsed: 42, paymentStatus: 'Pagado', adherenceRate: 95.8,
  },
  'client-2': {
    modality: 'Híbrido 3x/semana', fee: 300, currency: 'PEN',
    startDate: isoFor(1, 0), weeks: 12, renewalDate: isoFor(WEEKS, 0),
    sessionsContracted: 36, sessionsUsed: 28, paymentStatus: 'Por vencer', adherenceRate: 91.2,
  },
};

const NUTRITION = {
  'client-1': {
    targetCalories: 3200, proteinGrams: 175, carbGrams: 410, fatGrams: 89, waterLitres: 3.7,
    notes: 'Superávit limpio para hipertrofia. 5 comidas al día, énfasis en carbohidratos peri-entreno.',
  },
  'client-2': {
    targetCalories: 2050, proteinGrams: 140, carbGrams: 230, fatGrams: 57, waterLitres: 2.9,
    notes: 'Recomposición corporal. Déficit moderado con alta proteína y entrenamiento de fuerza.',
  },
};

const PHOTOS = {
  'client-1': [
    ['https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600&q=80', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&q=80'],
    ['https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&q=80', 'https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=600&q=80'],
  ],
  'client-2': [
    ['https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&q=80', 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=600&q=80'],
    ['https://images.unsplash.com/photo-1550345332-09e3ac987658?w=600&q=80', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600&q=80'],
  ],
};

const insertAnthro = db.prepare(`
  INSERT INTO Anthropometrics (id, clientId, date, ${ANTHRO_COLUMNS.join(', ')})
  VALUES (?, ?, ?, ${ANTHRO_COLUMNS.map(() => '?').join(', ')})
`);
const anthroExists = db.prepare('SELECT 1 FROM Anthropometrics WHERE clientId = ? AND date = ? LIMIT 1');

const insertMembership = db.prepare(`
  INSERT OR IGNORE INTO Memberships
    (id, clientId, modality, fee, currency, startDate, weeks, renewalDate,
     sessionsContracted, sessionsUsed, paymentStatus, adherenceRate)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const membershipExists = db.prepare('SELECT 1 FROM Memberships WHERE clientId = ? LIMIT 1');

const insertMacro = db.prepare(`
  INSERT OR IGNORE INTO Macrocycles (id, clientId, name, startDate, totalWeeks, goal, createdAt)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const findMacro = db.prepare('SELECT id FROM Macrocycles WHERE clientId = ? LIMIT 1');

const insertDay = db.prepare(`
  INSERT OR IGNORE INTO WorkoutDays (id, macrocycleId, weekNumber, dayName, focus, blocks, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const insertLog = db.prepare(`
  INSERT OR IGNORE INTO WorkoutLogs
    (id, clientId, date, weekNumber, dayName, exerciseName, setsCompleted, repsCompleted, weightKg, tonnage, rpe)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertPlan = db.prepare(`
  INSERT INTO NutritionPlans (id, clientId, targetCalories, proteinGrams, carbGrams, fatGrams, waterLitres, notes)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);
const planExists = db.prepare('SELECT 1 FROM NutritionPlans WHERE clientId = ? LIMIT 1');

const insertPhoto = db.prepare(`
  INSERT OR IGNORE INTO ProgressPhotos (id, clientId, date, frontUrl, backUrl, profileRightUrl, profileLeftUrl)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const photoCount = db.prepare('SELECT count(*) AS c FROM ProgressPhotos WHERE clientId = ?');

const seed = db.transaction(() => {
  const summary = { anthropometrics: 0, logs: 0, days: 0, memberships: 0, photos: 0, plans: 0 };

  for (const client of clients) {
    const profile = PROFILES[client.id];
    if (!profile) continue;

    // Membresía (solo si el alumno no tiene una).
    if (!membershipExists.get(client.id)) {
      const m = MEMBERSHIPS[client.id];
      insertMembership.run(
        `mem-demo-${client.id}`, client.id, m.modality, m.fee, m.currency, m.startDate,
        m.weeks, m.renewalDate, m.sessionsContracted, m.sessionsUsed, m.paymentStatus, m.adherenceRate
      );
      summary.memberships += 1;
    }

    // Macrociclo.
    let macroId = findMacro.get(client.id)?.id;
    if (!macroId) {
      macroId = `macro-${client.id}`;
      const totalWeeks = Number(client.totalWeeks) || 12;
      insertMacro.run(
        macroId, client.id, `Macrociclo ${totalWeeks} semanas`, isoFor(1, 0),
        totalWeeks, client.goal || 'Objetivo general', new Date().toISOString()
      );
    }

    // 8 semanas de antropometrías, rutinas y logs.
    for (let week = 1; week <= WEEKS; week += 1) {
      const factor = week - 1;
      const date = isoFor(week, 0);

      if (!anthroExists.get(client.id, date)) {
        const values = ANTHRO_COLUMNS.map((column) => {
          if (column === 'weight') return round1(profile.weight + profile.weightDelta * factor);
          if (column === 'targetWeight') return profile.targetWeight;
          if (column === 'height') return profile.height;
          if (profile.folds[column]) return round1(profile.folds[column][0] + profile.folds[column][1] * factor);
          if (profile.perims[column]) return round1(profile.perims[column][0] + profile.perims[column][1] * factor);
          if (profile.bones[column]) return profile.bones[column];
          return 0;
        });
        insertAnthro.run(`anthro-demo-${client.id}-w${week}`, client.id, date, ...values);
        summary.anthropometrics += 1;
      }

      for (const session of SESSIONS) {
        const blocks = session.exercises.map((exId, index) => {
          const exercise = exerciseById.get(exId);
          const base = profile.loads[exId] || 0;
          const load = base > 0 ? round1(base + profile.loadStep * factor) : 0;
          return {
            id: `blk-${week}-${index}-${exId}`,
            type: 'Estándar',
            exerciseId: exId,
            exerciseName: exercise?.name || exId,
            sets: SETS[exId] || 3,
            reps: REPS[exId] || 10,
            load,
            rir: 2,
            rest: REST[exId] || 60,
          };
        });

        const dayId = `wday-${client.id}-w${week}-${session.dayName.toLowerCase()}`;
        const result = insertDay.run(
          dayId, macroId, week, session.dayName, session.focus,
          JSON.stringify(blocks), new Date().toISOString()
        );
        if (result.changes > 0) summary.days += 1;

        const logDate = isoFor(week, session.offset);
        for (const block of blocks) {
          if (!block.load) continue; // Los ejercicios a peso corporal no aportan carga externa.
          const tonnage = round1(block.sets * block.reps * block.load);
          const rpe = round1(7 + (week % 3) * 0.5);
          const logId = `wlog-demo-${client.id}-w${week}-${session.dayName.toLowerCase()}-${block.exerciseId}`;
          const inserted = insertLog.run(
            logId, client.id, logDate, week, session.dayName, block.exerciseName,
            block.sets, block.reps, block.load, tonnage, rpe
          );
          if (inserted.changes > 0) summary.logs += 1;
        }
      }
    }

    // Plan nutricional.
    if (!planExists.get(client.id)) {
      const plan = NUTRITION[client.id];
      insertPlan.run(
        `nutri-demo-${client.id}`, client.id, plan.targetCalories, plan.proteinGrams,
        plan.carbGrams, plan.fatGrams, plan.waterLitres, plan.notes
      );
      summary.plans += 1;
    }

    // Fotos de progreso (si tiene menos de 2).
    if (photoCount.get(client.id).c < 2) {
      const dates = [isoFor(1, 0), isoFor(WEEKS, 0)];
      PHOTOS[client.id].forEach((urls, index) => {
        const inserted = insertPhoto.run(
          `photo-demo-${client.id}-${index + 1}`, client.id, dates[index],
          urls[0], urls[1], '', ''
        );
        if (inserted.changes > 0) summary.photos += 1;
      });
    }
  }

  return summary;
});

const summary = seed();

const counts = {};
for (const table of ['Memberships', 'Macrocycles', 'WorkoutDays', 'Anthropometrics', 'WorkoutLogs', 'ProgressPhotos', 'NutritionPlans']) {
  counts[table] = db.prepare(`SELECT count(*) AS c FROM ${table}`).get().c;
}

console.log('Seed JHOMOFIT aplicado:', summary);
console.log('Totales actuales:', counts);
db.close();
