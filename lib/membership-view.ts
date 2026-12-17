import type { RenewalStatus } from './renewal-alerts';

export type MembershipFilter =
  | 'todas'
  | 'vencidas'
  | 'hoy'
  | 'proximos7'
  | 'proximos15'
  | 'al_dia'
  | 'sin_fecha';

export const MEMBERSHIP_FILTERS: { key: MembershipFilter; label: string }[] = [
  { key: 'todas', label: 'Todas' },
  { key: 'vencidas', label: 'Vencidas' },
  { key: 'hoy', label: 'Vence hoy' },
  { key: 'proximos7', label: 'Próximos 7 días' },
  { key: 'proximos15', label: 'Próximos 15 días' },
  { key: 'al_dia', label: 'Al día' },
  { key: 'sin_fecha', label: 'Sin fecha' },
];

export interface MembershipRowSource {
  days: number | null;
  status: RenewalStatus;
  name: string;
  phone?: string | null;
}

/** Quita acentos, mayúsculas y espacios externos para comparar texto. */
export function normalizeSearchText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Busca por nombre (sin distinguir acentos ni mayúsculas) o por dígitos del
 * teléfono. Una búsqueda vacía coincide con todo.
 */
export function matchesMembershipQuery(
  name: string,
  phone: string | null | undefined,
  query: string
): boolean {
  const text = normalizeSearchText(query);
  if (!text) return true;

  if (normalizeSearchText(name).includes(text)) return true;

  const queryDigits = String(query ?? '').replace(/\D/g, '');
  if (!queryDigits) return false;

  return String(phone ?? '').replace(/\D/g, '').includes(queryDigits);
}

export function matchesMembershipFilter(
  days: number | null,
  status: RenewalStatus,
  filter: MembershipFilter
): boolean {
  switch (filter) {
    case 'vencidas':
      return status === 'vencida';
    case 'hoy':
      return status === 'hoy';
    case 'proximos7':
      return days !== null && days >= 0 && days <= 7;
    case 'proximos15':
      return days !== null && days >= 0 && days <= 15;
    case 'al_dia':
      return status === 'al_dia';
    case 'sin_fecha':
      return status === 'sin_fecha';
    default:
      return true;
  }
}

export function filterMembershipRows<T extends MembershipRowSource>(
  rows: T[],
  filter: MembershipFilter,
  query = ''
): T[] {
  return rows.filter(
    (row) =>
      matchesMembershipFilter(row.days, row.status, filter) &&
      matchesMembershipQuery(row.name, row.phone, query)
  );
}

/**
 * Conteo por filtro. `proximos7` y `proximos15` incluyen las de hoy; por eso
 * la suma de los filtros puede superar el total de membresías.
 */
export function membershipFilterCounts<T extends MembershipRowSource>(
  rows: T[]
): Record<MembershipFilter, number> {
  const counts: Record<MembershipFilter, number> = {
    todas: rows.length,
    vencidas: 0,
    hoy: 0,
    proximos7: 0,
    proximos15: 0,
    al_dia: 0,
    sin_fecha: 0,
  };

  for (const row of rows) {
    for (const { key } of MEMBERSHIP_FILTERS) {
      if (key === 'todas') continue;
      if (matchesMembershipFilter(row.days, row.status, key)) {
        counts[key] += 1;
      }
    }
  }

  return counts;
}
