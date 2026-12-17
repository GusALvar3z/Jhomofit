import db from './sqlite-db';
import { EXERCISES_SEED, Exercise } from './exercises-seed';

export interface BrandingConfig {
  brandName: string;
  slug: string;
  trainerName: string;
  logoPath: string;
  primaryColor: string;
  secondaryColor: string;
  whatsapp: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  birthDate: string;
  gender: 'M' | 'F' | 'Otro';
  goal: string;
  activityLevel: string;
  healthFlags: string[];
  avatarUrl: string;
  currentWeek: number;
  totalWeeks: number;
  sessionsCompleted: number;
  sessionsTotal: number;
  paymentStatus: 'Pagado' | 'Pendiente' | 'Por vencer';
  adherenceRate: number;
  consent_data?: number;
  consent_photos?: number;
  date_accepted?: string | null;
}

export interface Anthropometric {
  id: string;
  clientId: string;
  date: string;
  weight: number;
  targetWeight: number;
  height: number;
  skinfoldTriceps: number;
  skinfoldBiceps: number;
  skinfoldSubscapular: number;
  skinfoldSuprailiac: number;
  skinfoldAbdominal: number;
  skinfoldThigh: number;
  skinfoldCalf: number;
  skinfoldChest: number;
  perimNeck: number;
  perimChest: number;
  perimArmRelaxedL: number;
  perimArmRelaxedR: number;
  perimArmFlexedL: number;
  perimArmFlexedR: number;
  perimWaist: number;
  perimAbdomen: number;
  perimHip: number;
  perimThighL: number;
  perimThighR: number;
  perimCalfL: number;
  perimCalfR: number;
  perimWrist: number;
  boneHumerus: number;
  boneFemur: number;
  boneBistyloid: number;
}

export interface NutritionPlan {
  id: string;
  clientId: string;
  targetCalories: number;
  proteinGrams: number;
  carbGrams: number;
  fatGrams: number;
  waterLitres: number;
  notes: string;
}

export interface WorkoutLog {
  id: string;
  clientId: string;
  date: string;
  weekNumber: number;
  dayName: string;
  exerciseName: string;
  setsCompleted: number;
  repsCompleted: number;
  weightKg: number;
  tonnage: number;
  rpe: number;
}

export interface ProgressPhoto {
  id: string;
  clientId: string;
  date: string;
  frontUrl: string;
  backUrl: string;
  profileRightUrl: string;
  profileLeftUrl: string;
}

export interface DiscomfortReport {
  id: string;
  clientId: string;
  date: string;
  zone: string;
  painLevel: number;
  notes: string;
  createdAt: string;
}

export interface Membership {
  id: string;
  clientId: string;
  modality: string;
  fee: number;
  currency: string;
  startDate: string;
  weeks: number;
  renewalDate: string;
  sessionsContracted: number;
  sessionsUsed: number;
  paymentStatus: string;
  adherenceRate: number;
}

export interface Payment {
  id: string;
  clientId: string;
  membershipId: string;
  date: string;
  amount: number;
  currency: string;
  method: string;
  concept: string;
  periodStart: string;
  periodEnd: string;
  notes: string;
  createdAt: string;
}

export interface Macrocycle {
  id: string;
  clientId: string;
  name: string;
  startDate: string;
  totalWeeks: number;
  goal: string;
  createdAt: string;
}

export interface RoutineBlock {
  id?: string;
  type: string;
  exerciseId?: string;
  exerciseName: string;
  sets: number;
  reps: number;
  load?: number;
  rir: number;
  rest: number;
  notes?: string;
}

export interface WorkoutDay {
  id: string;
  macrocycleId: string;
  weekNumber: number;
  dayName: string;
  focus: string;
  blocks: RoutineBlock[];
  updatedAt: string;
}

export interface DatabaseSchema {
  branding: BrandingConfig;
  clients: Client[];
  exercises: Exercise[];
  anthropometrics: Anthropometric[];
  nutritionPlans: NutritionPlan[];
  workoutLogs: WorkoutLog[];
  progressPhotos: ProgressPhoto[];
  discomfortReports: DiscomfortReport[];
  memberships: Membership[];
  payments: Payment[];
  macrocycles: Macrocycle[];
  workoutDays: WorkoutDay[];
}

const DEFAULT_BRANDING: BrandingConfig = {
  brandName: 'JHOMOFIT STUDIO',
  slug: 'jhomofitapp',
  trainerName: 'Jhoel Moises',
  logoPath: '/logo-jhomofit.png',
  primaryColor: '#FF5722',
  secondaryColor: '#0F0F12',
  whatsapp: '+51999999999',
};

const ANTHRO_FIELDS: (keyof Anthropometric)[] = [
  'weight',
  'targetWeight',
  'height',
  'skinfoldTriceps',
  'skinfoldBiceps',
  'skinfoldSubscapular',
  'skinfoldSuprailiac',
  'skinfoldAbdominal',
  'skinfoldThigh',
  'skinfoldCalf',
  'skinfoldChest',
  'perimNeck',
  'perimChest',
  'perimArmRelaxedL',
  'perimArmRelaxedR',
  'perimArmFlexedL',
  'perimArmFlexedR',
  'perimWaist',
  'perimAbdomen',
  'perimHip',
  'perimThighL',
  'perimThighR',
  'perimCalfL',
  'perimCalfR',
  'perimWrist',
  'boneHumerus',
  'boneFemur',
  'boneBistyloid',
];

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseHealthFlags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string' && value.trim().length > 0) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [value];
    } catch {
      return [value];
    }
  }
  return [];
}

function mapClient(row: any): Client {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    birthDate: String(row.birthDate ?? ''),
    gender: (row.gender ?? 'Otro') as Client['gender'],
    goal: String(row.goal ?? ''),
    activityLevel: String(row.activityLevel ?? ''),
    healthFlags: parseHealthFlags(row.healthFlags),
    avatarUrl: String(row.avatarUrl ?? ''),
    currentWeek: toNumber(row.currentWeek, 1),
    totalWeeks: toNumber(row.totalWeeks, 12),
    sessionsCompleted: toNumber(row.sessionsCompleted),
    sessionsTotal: toNumber(row.sessionsTotal),
    paymentStatus: (row.paymentStatus ?? 'Pendiente') as Client['paymentStatus'],
    adherenceRate: toNumber(row.adherenceRate),
    consent_data: toNumber(row.consent_data),
    consent_photos: toNumber(row.consent_photos),
    date_accepted: row.date_accepted ? String(row.date_accepted) : null,
  };
}

function mapExercise(row: any): Exercise {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    primaryMuscle: String(row.primaryMuscle ?? ''),
    secondaryMuscle: String(row.secondaryMuscle ?? ''),
    joint: String(row.joint ?? ''),
    category: (row.category ?? 'Auxiliares') as Exercise['category'],
    equipment: String(row.equipment ?? ''),
    videoUrl: String(row.videoUrl ?? ''),
    instructions: String(row.instructions ?? ''),
  };
}

function mapAnthropometric(row: any): Anthropometric {
  const result: any = {
    id: String(row.id),
    clientId: String(row.clientId),
    date: String(row.date ?? ''),
  };
  for (const field of ANTHRO_FIELDS) {
    result[field] = toNumber(row[field]);
  }
  return result as Anthropometric;
}

function mapNutrition(row: any): NutritionPlan {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    targetCalories: toNumber(row.targetCalories),
    proteinGrams: toNumber(row.proteinGrams),
    carbGrams: toNumber(row.carbGrams),
    fatGrams: toNumber(row.fatGrams),
    waterLitres: toNumber(row.waterLitres),
    notes: String(row.notes ?? ''),
  };
}

function mapWorkoutLog(row: any): WorkoutLog {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    date: String(row.date ?? ''),
    weekNumber: toNumber(row.weekNumber, 1),
    dayName: String(row.dayName ?? ''),
    exerciseName: String(row.exerciseName ?? ''),
    setsCompleted: toNumber(row.setsCompleted),
    repsCompleted: toNumber(row.repsCompleted),
    weightKg: toNumber(row.weightKg),
    tonnage: toNumber(row.tonnage),
    rpe: toNumber(row.rpe),
  };
}

function mapProgressPhoto(row: any): ProgressPhoto {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    date: String(row.date ?? ''),
    frontUrl: String(row.frontUrl ?? ''),
    backUrl: String(row.backUrl ?? ''),
    profileRightUrl: String(row.profileRightUrl ?? ''),
    profileLeftUrl: String(row.profileLeftUrl ?? ''),
  };
}

function parseBlocks(value: unknown): RoutineBlock[] {
  if (Array.isArray(value)) return value as RoutineBlock[];
  if (typeof value === 'string' && value.trim().length > 0) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as RoutineBlock[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapDiscomfortReport(row: any): DiscomfortReport {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    date: String(row.date ?? ''),
    zone: String(row.zone ?? ''),
    painLevel: toNumber(row.painLevel),
    notes: String(row.notes ?? ''),
    createdAt: String(row.createdAt ?? ''),
  };
}

function mapMembership(row: any): Membership {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    modality: String(row.modality ?? ''),
    fee: toNumber(row.fee),
    currency: String(row.currency ?? 'PEN'),
    startDate: String(row.startDate ?? ''),
    weeks: toNumber(row.weeks, 12),
    renewalDate: String(row.renewalDate ?? ''),
    sessionsContracted: toNumber(row.sessionsContracted),
    sessionsUsed: toNumber(row.sessionsUsed),
    paymentStatus: String(row.paymentStatus ?? 'Pendiente'),
    adherenceRate: toNumber(row.adherenceRate),
  };
}

function mapPayment(row: any): Payment {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    membershipId: String(row.membershipId ?? ''),
    date: String(row.date ?? ''),
    amount: toNumber(row.amount),
    currency: String(row.currency ?? 'PEN'),
    method: String(row.method ?? 'Efectivo'),
    concept: String(row.concept ?? 'Mensualidad'),
    periodStart: String(row.periodStart ?? ''),
    periodEnd: String(row.periodEnd ?? ''),
    notes: String(row.notes ?? ''),
    createdAt: String(row.createdAt ?? ''),
  };
}

function mapMacrocycle(row: any): Macrocycle {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    name: String(row.name ?? ''),
    startDate: String(row.startDate ?? ''),
    totalWeeks: toNumber(row.totalWeeks, 16),
    goal: String(row.goal ?? ''),
    createdAt: String(row.createdAt ?? ''),
  };
}

function mapWorkoutDay(row: any): WorkoutDay {
  return {
    id: String(row.id),
    macrocycleId: String(row.macrocycleId),
    weekNumber: toNumber(row.weekNumber, 1),
    dayName: String(row.dayName ?? ''),
    focus: String(row.focus ?? ''),
    blocks: parseBlocks(row.blocks),
    updatedAt: String(row.updatedAt ?? ''),
  };
}

export function getDb(): DatabaseSchema {
  const brandingRow = db.prepare('SELECT * FROM BrandingConfig WHERE id = ?').get('default') as any;
  const branding: BrandingConfig = brandingRow
    ? {
        brandName: String(brandingRow.brandName ?? DEFAULT_BRANDING.brandName),
        slug: String(brandingRow.slug ?? DEFAULT_BRANDING.slug),
        trainerName: String(brandingRow.trainerName ?? DEFAULT_BRANDING.trainerName),
        logoPath: String(brandingRow.logoPath ?? DEFAULT_BRANDING.logoPath),
        primaryColor: String(brandingRow.primaryColor ?? DEFAULT_BRANDING.primaryColor),
        secondaryColor: String(brandingRow.secondaryColor ?? DEFAULT_BRANDING.secondaryColor),
        whatsapp: String(brandingRow.whatsapp ?? DEFAULT_BRANDING.whatsapp),
      }
    : { ...DEFAULT_BRANDING };

  const exercises = (db.prepare('SELECT * FROM ExerciseCatalog ORDER BY rowid').all() as any[]).map(mapExercise);

  return {
    branding,
    clients: (db.prepare('SELECT * FROM Clients ORDER BY rowid').all() as any[]).map(mapClient),
    exercises: exercises.length > 0 ? exercises : EXERCISES_SEED,
    anthropometrics: (db.prepare('SELECT * FROM Anthropometrics ORDER BY date ASC').all() as any[]).map(
      mapAnthropometric
    ),
    nutritionPlans: (db.prepare('SELECT * FROM NutritionPlans ORDER BY rowid').all() as any[]).map(mapNutrition),
    workoutLogs: (db.prepare('SELECT * FROM WorkoutLogs ORDER BY date ASC').all() as any[]).map(mapWorkoutLog),
    progressPhotos: (db.prepare('SELECT * FROM ProgressPhotos ORDER BY date ASC').all() as any[]).map(
      mapProgressPhoto
    ),
    discomfortReports: (db.prepare('SELECT * FROM DiscomfortReports ORDER BY date ASC').all() as any[]).map(
      mapDiscomfortReport
    ),
    memberships: (db.prepare('SELECT * FROM Memberships ORDER BY rowid').all() as any[]).map(mapMembership),
    payments: (db.prepare('SELECT * FROM Payments ORDER BY date DESC, rowid DESC').all() as any[]).map(
      mapPayment
    ),
    macrocycles: (db.prepare('SELECT * FROM Macrocycles ORDER BY rowid').all() as any[]).map(mapMacrocycle),
    workoutDays: (db.prepare('SELECT * FROM WorkoutDays ORDER BY rowid').all() as any[]).map(mapWorkoutDay),
  };
}

export function saveDb(data: DatabaseSchema): void {
  const branding = data.branding ?? DEFAULT_BRANDING;
  const clients = Array.isArray(data.clients) ? data.clients : [];
  const exercises = Array.isArray(data.exercises) ? data.exercises : [];
  const anthropometrics = Array.isArray(data.anthropometrics) ? data.anthropometrics : [];
  const nutritionPlans = Array.isArray(data.nutritionPlans) ? data.nutritionPlans : [];
  const workoutLogs = Array.isArray(data.workoutLogs) ? data.workoutLogs : [];
  const progressPhotos = Array.isArray(data.progressPhotos) ? data.progressPhotos : [];
  const discomfortReports = Array.isArray(data.discomfortReports) ? data.discomfortReports : [];
  const memberships = Array.isArray(data.memberships) ? data.memberships : [];
  const payments = Array.isArray(data.payments) ? data.payments : [];
  const macrocycles = Array.isArray(data.macrocycles) ? data.macrocycles : [];
  const workoutDays = Array.isArray(data.workoutDays) ? data.workoutDays : [];

  const persist = db.transaction(() => {
    // Delete children first so foreign keys stay valid.
    db.prepare('DELETE FROM WorkoutDays').run();
    db.prepare('DELETE FROM Macrocycles').run();
    db.prepare('DELETE FROM Payments').run();
    db.prepare('DELETE FROM Memberships').run();
    db.prepare('DELETE FROM Anthropometrics').run();
    db.prepare('DELETE FROM NutritionPlans').run();
    db.prepare('DELETE FROM WorkoutLogs').run();
    db.prepare('DELETE FROM ProgressPhotos').run();
    db.prepare('DELETE FROM DiscomfortReports').run();
    db.prepare('DELETE FROM Clients').run();
    db.prepare('DELETE FROM ExerciseCatalog').run();
    db.prepare('DELETE FROM BrandingConfig').run();

    db.prepare(`
      INSERT INTO BrandingConfig
        (id, brandName, slug, trainerName, logoPath, primaryColor, secondaryColor, whatsapp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'default',
      branding.brandName ?? DEFAULT_BRANDING.brandName,
      branding.slug ?? DEFAULT_BRANDING.slug,
      branding.trainerName ?? DEFAULT_BRANDING.trainerName,
      branding.logoPath ?? DEFAULT_BRANDING.logoPath,
      branding.primaryColor ?? DEFAULT_BRANDING.primaryColor,
      branding.secondaryColor ?? DEFAULT_BRANDING.secondaryColor,
      branding.whatsapp ?? DEFAULT_BRANDING.whatsapp
    );

    const insertClient = db.prepare(`
      INSERT INTO Clients
        (id, name, email, phone, birthDate, gender, goal, activityLevel, healthFlags, avatarUrl,
         currentWeek, totalWeeks, sessionsCompleted, sessionsTotal, paymentStatus, adherenceRate,
         consent_data, consent_photos, date_accepted)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const client of clients) {
      insertClient.run(
        client.id,
        client.name ?? '',
        client.email ?? '',
        client.phone ?? '',
        client.birthDate ?? '',
        client.gender ?? 'Otro',
        client.goal ?? '',
        client.activityLevel ?? '',
        JSON.stringify(Array.isArray(client.healthFlags) ? client.healthFlags : []),
        client.avatarUrl ?? '',
        toNumber(client.currentWeek, 1),
        toNumber(client.totalWeeks, 12),
        toNumber(client.sessionsCompleted),
        toNumber(client.sessionsTotal),
        client.paymentStatus ?? 'Pendiente',
        toNumber(client.adherenceRate),
        toNumber(client.consent_data),
        toNumber(client.consent_photos),
        client.date_accepted ?? null
      );
    }

    const insertExercise = db.prepare(`
      INSERT INTO ExerciseCatalog
        (id, name, primaryMuscle, secondaryMuscle, joint, category, equipment, videoUrl, instructions)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const exercise of exercises) {
      insertExercise.run(
        exercise.id,
        exercise.name ?? '',
        exercise.primaryMuscle ?? '',
        exercise.secondaryMuscle ?? '',
        exercise.joint ?? '',
        exercise.category ?? 'Auxiliares',
        exercise.equipment ?? '',
        exercise.videoUrl ?? '',
        exercise.instructions ?? ''
      );
    }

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

    for (const item of anthropometrics) {
      insertAnthro.run(
        item.id,
        item.clientId,
        item.date,
        ...ANTHRO_FIELDS.map((field) => toNumber(item[field]))
      );
    }

    const insertNutrition = db.prepare(`
      INSERT INTO NutritionPlans
        (id, clientId, targetCalories, proteinGrams, carbGrams, fatGrams, waterLitres, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const plan of nutritionPlans) {
      insertNutrition.run(
        plan.id,
        plan.clientId,
        toNumber(plan.targetCalories),
        toNumber(plan.proteinGrams),
        toNumber(plan.carbGrams),
        toNumber(plan.fatGrams),
        toNumber(plan.waterLitres),
        plan.notes ?? ''
      );
    }

    const insertLog = db.prepare(`
      INSERT INTO WorkoutLogs
        (id, clientId, date, weekNumber, dayName, exerciseName, setsCompleted, repsCompleted, weightKg, tonnage, rpe)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const log of workoutLogs) {
      insertLog.run(
        log.id,
        log.clientId,
        log.date,
        toNumber(log.weekNumber, 1),
        log.dayName ?? '',
        log.exerciseName ?? '',
        toNumber(log.setsCompleted),
        toNumber(log.repsCompleted),
        toNumber(log.weightKg),
        toNumber(log.tonnage),
        toNumber(log.rpe)
      );
    }

    const insertPhoto = db.prepare(`
      INSERT INTO ProgressPhotos
        (id, clientId, date, frontUrl, backUrl, profileRightUrl, profileLeftUrl)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const photo of progressPhotos) {
      insertPhoto.run(
        photo.id,
        photo.clientId,
        photo.date,
        photo.frontUrl ?? '',
        photo.backUrl ?? '',
        photo.profileRightUrl ?? '',
        photo.profileLeftUrl ?? ''
      );
    }

    const insertDiscomfort = db.prepare(`
      INSERT INTO DiscomfortReports (id, clientId, date, zone, painLevel, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const report of discomfortReports) {
      insertDiscomfort.run(
        report.id,
        report.clientId,
        report.date,
        report.zone,
        toNumber(report.painLevel),
        report.notes ?? '',
        report.createdAt ?? new Date().toISOString()
      );
    }

    const insertMembership = db.prepare(`
      INSERT INTO Memberships
        (id, clientId, modality, fee, currency, startDate, weeks, renewalDate,
         sessionsContracted, sessionsUsed, paymentStatus, adherenceRate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const membership of memberships) {
      insertMembership.run(
        membership.id,
        membership.clientId,
        membership.modality ?? '',
        toNumber(membership.fee),
        membership.currency ?? 'PEN',
        membership.startDate ?? '',
        toNumber(membership.weeks, 12),
        membership.renewalDate ?? '',
        toNumber(membership.sessionsContracted),
        toNumber(membership.sessionsUsed),
        membership.paymentStatus ?? 'Pendiente',
        toNumber(membership.adherenceRate)
      );
    }

    const insertPayment = db.prepare(`
      INSERT INTO Payments
        (id, clientId, membershipId, date, amount, currency, method, concept,
         periodStart, periodEnd, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const payment of payments) {
      insertPayment.run(
        payment.id,
        payment.clientId,
        payment.membershipId ? payment.membershipId : null,
        payment.date,
        toNumber(payment.amount),
        payment.currency ?? 'PEN',
        payment.method ?? 'Efectivo',
        payment.concept ?? 'Mensualidad',
        payment.periodStart ?? '',
        payment.periodEnd ?? '',
        payment.notes ?? '',
        payment.createdAt ?? new Date().toISOString()
      );
    }

    const insertMacrocycle = db.prepare(`
      INSERT INTO Macrocycles
        (id, clientId, name, startDate, totalWeeks, goal, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const macrocycle of macrocycles) {
      insertMacrocycle.run(
        macrocycle.id,
        macrocycle.clientId,
        macrocycle.name ?? '',
        macrocycle.startDate ?? '',
        toNumber(macrocycle.totalWeeks, 16),
        macrocycle.goal ?? '',
        macrocycle.createdAt ?? new Date().toISOString()
      );
    }

    const insertWorkoutDay = db.prepare(`
      INSERT INTO WorkoutDays
        (id, macrocycleId, weekNumber, dayName, focus, blocks, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const day of workoutDays) {
      insertWorkoutDay.run(
        day.id,
        day.macrocycleId,
        toNumber(day.weekNumber, 1),
        day.dayName ?? '',
        day.focus ?? '',
        JSON.stringify(Array.isArray(day.blocks) ? day.blocks : []),
        day.updatedAt ?? new Date().toISOString()
      );
    }
  });

  persist();
}
