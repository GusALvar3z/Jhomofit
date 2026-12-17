import type { Client } from '@/lib/db';

export type ISAKSex = 'M' | 'F' | 'neutral';

export interface ISAKContext {
  gender?: Client['gender'] | string;
  birthDate?: string;
  date?: string;
}

export interface ISAKResult {
  ok: boolean;
  imc: number | null;
  age: number | null;
  sex: ISAKSex;
  sum4Skinfolds: number;
  sum6Skinfolds: number;
  bodyDensity: number | null;
  percentFat: number | null;
  fatKg: number | null;
  fatPct: number | null;
  boneKg: number | null;
  bonePct: number | null;
  muscleKg: number | null;
  musclePct: number | null;
  residualKg: number | null;
  residualPct: number | null;
  icc: number | null;
  boneSource: 'rocha-bistyloid' | 'rocha-humerus' | 'weight-fallback' | null;
  warnings: string[];
}

type DWCoefficients = { c: number; m: number };

// Durnin & Womersley (1974). D = c - m * log10(suma de 4 pliegues en mm).
// Pliegues: bicipital, tricipital, subescapular y suprailiaco.
const DW_MEN: DWCoefficients[] = [
  { c: 1.162, m: 0.063 }, // < 20
  { c: 1.1631, m: 0.0632 }, // 20-29
  { c: 1.1422, m: 0.0544 }, // 30-39
  { c: 1.162, m: 0.07 }, // 40-49
  { c: 1.1715, m: 0.0779 }, // 50+
];

const DW_WOMEN: DWCoefficients[] = [
  { c: 1.1549, m: 0.0678 }, // < 20
  { c: 1.1599, m: 0.0717 }, // 20-29
  { c: 1.1423, m: 0.0632 }, // 30-39
  { c: 1.1333, m: 0.0612 }, // 40-49
  { c: 1.1339, m: 0.0645 }, // 50+
];

function positive(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function ageAt(birthDate: string | undefined, referenceDate: string | undefined): number | null {
  if (!birthDate) return null;
  const birth = new Date(`${birthDate.slice(0, 10)}T00:00:00`);
  const reference = referenceDate ? new Date(`${referenceDate.slice(0, 10)}T00:00:00`) : new Date();
  if (Number.isNaN(birth.getTime()) || Number.isNaN(reference.getTime())) return null;

  let age = reference.getFullYear() - birth.getFullYear();
  const monthDiff = reference.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && reference.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

function dwCoefficients(sex: ISAKSex, age: number): DWCoefficients {
  const band = age < 20 ? 0 : age < 30 ? 1 : age < 40 ? 2 : age < 50 ? 3 : 4;
  if (sex === 'M') return DW_MEN[band];
  if (sex === 'F') return DW_WOMEN[band];
  return {
    c: (DW_MEN[band].c + DW_WOMEN[band].c) / 2,
    m: (DW_MEN[band].m + DW_WOMEN[band].m) / 2,
  };
}

function genderToSex(gender: string | undefined): ISAKSex {
  if (gender === 'M') return 'M';
  if (gender === 'F') return 'F';
  return 'neutral';
}

/**
 * Los diámetros se capturan en cm, pero hay evaluaciones históricas en mm.
 * Normaliza mm → cm cuando el valor es imposible en centímetros y descarta
 * valores fuera del rango anatómico para no producir masas óseas absurdas.
 */
function boneDiameterCm(
  value: unknown,
  label: string,
  minCm: number,
  maxCm: number,
  warnings: string[]
): number {
  const raw = positive(value);
  if (raw <= 0) return 0;

  let cm = raw;
  if (cm > 20) {
    cm /= 10;
    warnings.push(`${label} parece registrado en milímetros; se convierte a centímetros.`);
  }

  if (cm < minCm || cm > maxCm) {
    warnings.push(`${label} está fuera de rango anatómico; se ignora en la masa ósea.`);
    return 0;
  }

  return cm;
}

/**
 * Fuente única de verdad para el perfil ISAK de 4 compartimentos.
 *
 * - Grasa: Durnin & Womersley (1974) + Siri.
 * - Hueso: Rocha (1975), con diámetro biestiloideo y bicondíleo femoral.
 * - Músculo: Lee et al. (2000), ecuación usada en el fracionamiento ISAK.
 * - Residual: diferencia respecto al peso corporal, para que la suma cuadre.
 *
 * El sexo "neutral" promedia los coeficientes masculino y femenino y solo se
 * usa cuando el alumno no tiene sexo registrado.
 */
export function calculateISAKMetrics(anthro: any, context: ISAKContext = {}): ISAKResult {
  const weight = positive(anthro?.weight);
  const heightCm = positive(anthro?.height);
  const heightM = heightCm / 100;

  const warnings: string[] = [];
  const hasWeightAndHeight = weight > 0 && heightCm > 0;

  const imc = hasWeightAndHeight ? weight / (heightM * heightM) : null;

  const triceps = positive(anthro?.skinfoldTriceps);
  const biceps = positive(anthro?.skinfoldBiceps);
  const subscapular = positive(anthro?.skinfoldSubscapular);
  const suprailiac = positive(anthro?.skinfoldSuprailiac);
  const abdominal = positive(anthro?.skinfoldAbdominal);
  const thigh = positive(anthro?.skinfoldThigh);
  const calf = positive(anthro?.skinfoldCalf);

  const sum4Skinfolds = round(triceps + biceps + subscapular + suprailiac, 1);
  const sum6Skinfolds = round(
    triceps + subscapular + suprailiac + abdominal + thigh + calf,
    1
  );

  const sex = genderToSex(context.gender);
  let age = ageAt(context.birthDate, context.date ?? anthro?.date);
  if (age === null) {
    age = 30;
    warnings.push('Sin fecha de nacimiento: se usan 30 años para los coeficientes por edad.');
  }

  const missingFolds: string[] = [];
  if (triceps <= 0) missingFolds.push('tricipital');
  if (biceps <= 0) missingFolds.push('bicipital');
  if (subscapular <= 0) missingFolds.push('subescapular');
  if (suprailiac <= 0) missingFolds.push('suprailiaco');

  let bodyDensity: number | null = null;
  let percentFat: number | null = null;
  let fatKg: number | null = null;

  if (hasWeightAndHeight && missingFolds.length === 0) {
    const { c, m } = dwCoefficients(sex, age);
    bodyDensity = c - m * Math.log10(sum4Skinfolds);
    if (bodyDensity > 0) {
      percentFat = (4.95 / bodyDensity - 4.5) * 100;
      if (percentFat > 0 && percentFat < 100) {
        fatKg = (percentFat / 100) * weight;
      } else {
        warnings.push('El porcentaje de grasa calculado está fuera del rango fisiológico; revisa los pliegues.');
        percentFat = null;
      }
    } else {
      warnings.push('La densidad corporal calculada no es válida; revisa los pliegues.');
    }
  } else if (missingFolds.length > 0) {
    warnings.push(`Faltan pliegues para Durnin-Womersley: ${missingFolds.join(', ')}.`);
  }

  if (sex === 'neutral') {
    warnings.push('Sexo no especificado: se promedian coeficientes masculinos y femeninos.');
  }

  // Rocha (1975): masa ósea a partir de talla y diámetros óseos.
  const femur = boneDiameterCm(anthro?.boneFemur, 'Fémur', 6, 14, warnings) / 100;
  const bistyloid = boneDiameterCm(anthro?.boneBistyloid, 'Biestiloideo', 3, 10, warnings) / 100;
  const humerus = boneDiameterCm(anthro?.boneHumerus, 'Húmero', 4, 12, warnings) / 100;

  let boneKg: number | null = null;
  let boneSource: ISAKResult['boneSource'] = null;

  if (heightM > 0 && femur > 0 && (bistyloid > 0 || humerus > 0)) {
    const wristDiameter = bistyloid > 0 ? bistyloid : humerus;
    boneSource = bistyloid > 0 ? 'rocha-bistyloid' : 'rocha-humerus';
    if (bistyloid <= 0) {
      warnings.push('Sin biestiloideo: la masa ósea usa el diámetro de húmero como respaldo.');
    }
    boneKg = 3.02 * Math.pow(heightM * heightM * wristDiameter * femur * 400, 0.712);
    if (boneKg < 1 || boneKg > 25) {
      warnings.push('La masa ósea estimada está fuera de rango; revisa los diámetros.');
    }
  } else if (weight > 0) {
    boneKg = weight * 0.15;
    boneSource = 'weight-fallback';
    warnings.push('Faltan diámetros óseos: la masa ósea se estima como 15 % del peso.');
  }

  // Lee et al. (2000), validada contra resonancia magnética en 244 adultos.
  let muscleKg: number | null = null;
  if (hasWeightAndHeight) {
    const sexTerm = sex === 'M' ? 6.6 : sex === 'F' ? 0 : 3.3;
    muscleKg = 0.244 * weight + 7.8 * heightM - 0.098 * age + sexTerm - 3.3;
    if (muscleKg <= 0) {
      warnings.push('La masa muscular estimada no es válida; revisa peso, talla y edad.');
      muscleKg = null;
    }
  }

  let residualKg: number | null = null;

  const fatFinal = fatKg !== null ? round(fatKg, 1) : null;
  const boneFinal = boneKg !== null ? round(boneKg, 1) : null;
  const muscleFinal = muscleKg !== null ? round(muscleKg, 1) : null;

  if (weight > 0 && fatFinal !== null && boneFinal !== null && muscleFinal !== null) {
    residualKg = round(weight - fatFinal - boneFinal - muscleFinal, 1);
    if (residualKg < 0) {
      warnings.push('Las estimaciones de grasa, hueso y músculo superan el peso; revisa las mediciones.');
      residualKg = 0;
    }
  }

  const waist = positive(anthro?.perimWaist);
  const hip = positive(anthro?.perimHip);
  const icc = waist > 0 && hip > 0 ? waist / hip : null;

  const asPercent = (value: number | null) =>
    value !== null && weight > 0 ? round((value / weight) * 100, 1) : null;

  const percentFatFinal = fatFinal !== null ? asPercent(fatFinal) : null;

  return {
    ok:
      imc !== null &&
      fatFinal !== null &&
      boneFinal !== null &&
      muscleFinal !== null &&
      residualKg !== null,
    imc: imc !== null ? round(imc, 1) : null,
    age,
    sex,
    sum4Skinfolds,
    sum6Skinfolds,
    bodyDensity: bodyDensity !== null ? round(bodyDensity, 4) : null,
    percentFat: percentFatFinal,
    fatKg: fatFinal,
    fatPct: percentFatFinal,
    boneKg: boneFinal,
    bonePct: asPercent(boneFinal),
    muscleKg: muscleFinal,
    musclePct: asPercent(muscleFinal),
    residualKg,
    residualPct: asPercent(residualKg),
    icc: icc !== null ? round(icc, 2) : null,
    boneSource,
    warnings,
  };
}
