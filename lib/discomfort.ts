export const DISCOMFORT_ZONES = [
  'Cuello',
  'Hombro izquierdo',
  'Hombro derecho',
  'Codo izquierdo',
  'Codo derecho',
  'Muñeca izquierda',
  'Muñeca derecha',
  'Espalda alta',
  'Zona lumbar',
  'Cadera izquierda',
  'Cadera derecha',
  'Rodilla izquierda',
  'Rodilla derecha',
  'Tobillo izquierdo',
  'Tobillo derecho',
] as const;

export type DiscomfortZone = (typeof DISCOMFORT_ZONES)[number];
export type PainSeverity = 'low' | 'moderate' | 'high';

export function isDiscomfortZone(value: string): value is DiscomfortZone {
  return (DISCOMFORT_ZONES as readonly string[]).includes(value);
}

export function painSeverity(level: number): PainSeverity {
  if (level >= 7) return 'high';
  if (level >= 4) return 'moderate';
  return 'low';
}
