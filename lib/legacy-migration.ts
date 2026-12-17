import Database from 'better-sqlite3';

type SqliteDb = InstanceType<typeof Database>;

const DEFAULT_BRANDING = {
  brandName: 'JHOMOFIT STUDIO',
  slug: 'jhomofitapp',
  trainerName: 'Jhoel Moises',
  logoPath: '/logo-jhomofit.png',
  primaryColor: '#FF5722',
  secondaryColor: '#0F0F12',
  whatsapp: '+51999999999',
} as const;

const BRANDING_FIELDS = Object.keys(DEFAULT_BRANDING) as (keyof typeof DEFAULT_BRANDING)[];

const LEGACY_TABLE_SOURCES = [
  { table: 'Clients', key: 'clients' },
  { table: 'ExerciseCatalog', key: 'exercises' },
  { table: 'Anthropometrics', key: 'anthropometrics' },
  { table: 'NutritionPlans', key: 'nutritionPlans' },
  { table: 'WorkoutLogs', key: 'workoutLogs' },
  { table: 'ProgressPhotos', key: 'progressPhotos' },
] as const;

function countRows(db: SqliteDb, table: string): number {
  return (db.prepare(`SELECT count(*) as c FROM ${table}`).get() as { c: number }).c;
}

function brandingValues(input: Record<string, any>) {
  return {
    brandName: String(input.brandName ?? DEFAULT_BRANDING.brandName),
    slug: String(input.slug ?? DEFAULT_BRANDING.slug),
    trainerName: String(input.trainerName ?? DEFAULT_BRANDING.trainerName),
    logoPath: String(input.logoPath ?? DEFAULT_BRANDING.logoPath),
    primaryColor: String(input.primaryColor ?? DEFAULT_BRANDING.primaryColor),
    secondaryColor: String(input.secondaryColor ?? DEFAULT_BRANDING.secondaryColor),
    whatsapp: String(input.whatsapp ?? DEFAULT_BRANDING.whatsapp),
  };
}

/**
 * Solo migra el branding cuando la base conserva el valor por defecto y el JSON
 * aporta diferencias reales. Sin esto se reescribía la fila en cada arranque.
 */
export function brandingNeedsUpdate(db: SqliteDb, branding: unknown): boolean {
  if (!branding || typeof branding !== 'object') return false;
  if (countRows(db, 'BrandingConfig') !== 1) return false;

  const existing = db
    .prepare('SELECT * FROM BrandingConfig WHERE id = ?')
    .get('default') as Record<string, unknown> | undefined;

  if (!existing || existing.brandName !== DEFAULT_BRANDING.brandName) return false;

  const desired = brandingValues(branding as Record<string, any>);
  return BRANDING_FIELDS.some((field) => String(existing[field] ?? '') !== desired[field]);
}

/**
 * Comprueba primero, con lecturas, si queda algo por migrar. Así los arranques
 * posteriores no abren transacciones de escritura innecesarias.
 */
export function legacyMigrationNeeded(db: SqliteDb, legacy: Record<string, any>): boolean {
  if (!legacy || typeof legacy !== 'object') return false;
  if (brandingNeedsUpdate(db, legacy.branding)) return true;

  return LEGACY_TABLE_SOURCES.some(({ table, key }) => {
    const rows = legacy[key];
    return Array.isArray(rows) && rows.length > 0 && countRows(db, table) === 0;
  });
}

/**
 * Migra el JSON del primer prototipo. Usa una transacción IMMEDIATE para que
 * varios procesos de `next build` se serialicen en vez de fallar con SQLITE_BUSY.
 * Devuelve true únicamente cuando había trabajo pendiente.
 */
export function applyLegacyMigration(db: SqliteDb, legacy: Record<string, any>): boolean {
  if (!legacyMigrationNeeded(db, legacy)) return false;

  const insertLegacy = db.transaction(() => {
    if (brandingNeedsUpdate(db, legacy.branding)) {
      const values = brandingValues(legacy.branding);
      db.prepare(`
        UPDATE BrandingConfig
        SET brandName = ?, slug = ?, trainerName = ?, logoPath = ?, primaryColor = ?, secondaryColor = ?, whatsapp = ?
        WHERE id = 'default'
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

    if (countRows(db, 'Clients') === 0 && Array.isArray(legacy.clients)) {
      const insertClient = db.prepare(`
        INSERT INTO Clients
          (id, name, email, phone, birthDate, gender, goal, activityLevel, healthFlags, avatarUrl,
           currentWeek, totalWeeks, sessionsCompleted, sessionsTotal, paymentStatus, adherenceRate,
           consent_data, consent_photos, date_accepted)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of legacy.clients) {
        insertClient.run(
          c.id ?? `client-${Date.now()}`,
          c.name ?? 'Sin nombre',
          c.email ?? '',
          c.phone ?? '',
          c.birthDate ?? '',
          c.gender ?? 'Otro',
          c.goal ?? '',
          c.activityLevel ?? '',
          JSON.stringify(c.healthFlags ?? []),
          c.avatarUrl ?? '',
          c.currentWeek ?? 1,
          c.totalWeeks ?? 12,
          c.sessionsCompleted ?? 0,
          c.sessionsTotal ?? 0,
          c.paymentStatus ?? 'Pendiente',
          c.adherenceRate ?? 0,
          c.consent_data ?? 0,
          c.consent_photos ?? 0,
          c.date_accepted ?? null
        );
      }
    }

    if (countRows(db, 'ExerciseCatalog') === 0 && Array.isArray(legacy.exercises)) {
      const insertExercise = db.prepare(`
        INSERT INTO ExerciseCatalog
          (id, name, primaryMuscle, secondaryMuscle, joint, category, equipment, videoUrl, instructions)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const ex of legacy.exercises) {
        insertExercise.run(
          ex.id ?? `ex-${Date.now()}-${Math.random()}`,
          ex.name ?? 'Ejercicio',
          ex.primaryMuscle ?? '',
          ex.secondaryMuscle ?? '',
          ex.joint ?? '',
          ex.category ?? 'Auxiliares',
          ex.equipment ?? '',
          ex.videoUrl ?? '',
          ex.instructions ?? ''
        );
      }
    }

    if (countRows(db, 'Anthropometrics') === 0 && Array.isArray(legacy.anthropometrics)) {
      const insertAnthro = db.prepare(`
        INSERT INTO Anthropometrics
          (id, clientId, date, weight, targetWeight, height,
           skinfoldTriceps, skinfoldBiceps, skinfoldSubscapular, skinfoldSuprailiac,
           skinfoldAbdominal, skinfoldThigh, skinfoldCalf, skinfoldChest,
           perimNeck, perimChest, perimArmRelaxedL, perimArmRelaxedR, perimArmFlexedL, perimArmFlexedR,
           perimWaist, perimAbdomen, perimHip, perimThighL, perimThighR, perimCalfL, perimCalfR, perimWrist,
           boneHumerus, boneFemur, boneBistyloid)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const a of legacy.anthropometrics) {
        insertAnthro.run(
          a.id ?? `anthro-${Date.now()}-${Math.random()}`,
          a.clientId,
          a.date ?? new Date().toISOString().split('T')[0],
          a.weight ?? 0,
          a.targetWeight ?? 0,
          a.height ?? 0,
          a.skinfoldTriceps ?? 0,
          a.skinfoldBiceps ?? 0,
          a.skinfoldSubscapular ?? 0,
          a.skinfoldSuprailiac ?? 0,
          a.skinfoldAbdominal ?? 0,
          a.skinfoldThigh ?? 0,
          a.skinfoldCalf ?? 0,
          a.skinfoldChest ?? 0,
          a.perimNeck ?? 0,
          a.perimChest ?? 0,
          a.perimArmRelaxedL ?? 0,
          a.perimArmRelaxedR ?? 0,
          a.perimArmFlexedL ?? 0,
          a.perimArmFlexedR ?? 0,
          a.perimWaist ?? 0,
          a.perimAbdomen ?? 0,
          a.perimHip ?? 0,
          a.perimThighL ?? 0,
          a.perimThighR ?? 0,
          a.perimCalfL ?? 0,
          a.perimCalfR ?? 0,
          a.perimWrist ?? 0,
          a.boneHumerus ?? 0,
          a.boneFemur ?? 0,
          a.boneBistyloid ?? 0
        );
      }
    }

    if (countRows(db, 'NutritionPlans') === 0 && Array.isArray(legacy.nutritionPlans)) {
      const insertPlan = db.prepare(`
        INSERT INTO NutritionPlans
          (id, clientId, targetCalories, proteinGrams, carbGrams, fatGrams, waterLitres, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of legacy.nutritionPlans) {
        insertPlan.run(
          p.id ?? `nutri-${Date.now()}-${Math.random()}`,
          p.clientId,
          p.targetCalories ?? 0,
          p.proteinGrams ?? 0,
          p.carbGrams ?? 0,
          p.fatGrams ?? 0,
          p.waterLitres ?? 0,
          p.notes ?? ''
        );
      }
    }

    if (countRows(db, 'WorkoutLogs') === 0 && Array.isArray(legacy.workoutLogs)) {
      const insertLog = db.prepare(`
        INSERT INTO WorkoutLogs
          (id, clientId, date, weekNumber, dayName, exerciseName, setsCompleted, repsCompleted, weightKg, tonnage, rpe)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const l of legacy.workoutLogs) {
        insertLog.run(
          l.id ?? `wlog-${Date.now()}-${Math.random()}`,
          l.clientId,
          l.date ?? new Date().toISOString().split('T')[0],
          l.weekNumber ?? 1,
          l.dayName ?? '',
          l.exerciseName ?? '',
          l.setsCompleted ?? 0,
          l.repsCompleted ?? 0,
          l.weightKg ?? 0,
          l.tonnage ?? 0,
          l.rpe ?? 0
        );
      }
    }

    if (countRows(db, 'ProgressPhotos') === 0 && Array.isArray(legacy.progressPhotos)) {
      const insertPhoto = db.prepare(`
        INSERT INTO ProgressPhotos
          (id, clientId, date, frontUrl, backUrl, profileRightUrl, profileLeftUrl)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of legacy.progressPhotos) {
        insertPhoto.run(
          p.id ?? `photo-${Date.now()}-${Math.random()}`,
          p.clientId,
          p.date ?? new Date().toISOString().split('T')[0],
          p.frontUrl ?? '',
          p.backUrl ?? '',
          p.profileRightUrl ?? '',
          p.profileLeftUrl ?? ''
        );
      }
    }
  });

  insertLegacy.immediate();
  return true;
}
