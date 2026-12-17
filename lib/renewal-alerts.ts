export type RenewalStatus =
  | 'vencida'
  | 'hoy'
  | 'por_vencer'
  | 'proxima'
  | 'al_dia'
  | 'sin_fecha';

export interface RenewalMembership {
  id: string;
  clientId: string;
  renewalDate?: string | null;
}

export interface RenewalAlert<T extends RenewalMembership = RenewalMembership> {
  membership: T;
  days: number | null;
  status: RenewalStatus;
}

export interface RenewalSummary {
  /** Membresías con fecha de vencimiento anterior a hoy. */
  overdue: number;
  /** Membresías que vencen exactamente hoy. */
  today: number;
  /** Vencen dentro de los próximos `dueSoonDays` días (sin contar hoy). */
  dueSoon: number;
  /** Vencen entre `dueSoonDays + 1` y `watchDays` días. */
  upcoming: number;
  /** Vencen después de `watchDays` días. */
  healthy: number;
  /** Sin fecha válida de vencimiento. */
  withoutDate: number;
  /** Vencidas + hoy + próximas `dueSoonDays` días. */
  urgent: number;
  total: number;
}

export interface RenewalAlertOptions {
  /** Días de aviso prioritario. Por defecto 7. */
  dueSoonDays?: number;
  /** Días de aviso temprano. Por defecto 15. */
  watchDays?: number;
}

const MS_PER_DAY = 86_400_000;
const DEFAULT_DUE_SOON_DAYS = 7;
const DEFAULT_WATCH_DAYS = 15;

export function startOfLocalDay(date: Date): Date {
  const copy = new Date(date.getTime());
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/**
 * Convierte `YYYY-MM-DD` (o un ISO completo) en una fecha local a medianoche.
 * Devuelve `null` si el texto no es una fecha real, por ejemplo 2026-02-31.
 */
function parseLocalDate(value: string | null | undefined): Date | null {
  const raw = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;

  const [year, month, day] = raw.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Días completos entre la fecha indicada y el día local de referencia.
 * Negativo cuando ya venció, 0 cuando vence hoy, positivo cuando falta.
 */
export function daysUntilDate(
  value: string | null | undefined,
  reference: Date = new Date()
): number | null {
  const target = parseLocalDate(value);
  if (!target) return null;

  const start = startOfLocalDay(reference);
  return Math.round((target.getTime() - start.getTime()) / MS_PER_DAY);
}

export function renewalStatus(
  days: number | null,
  options: RenewalAlertOptions = {}
): RenewalStatus {
  if (days === null) return 'sin_fecha';
  if (days < 0) return 'vencida';
  if (days === 0) return 'hoy';

  const dueSoonDays = Math.max(0, Math.round(options.dueSoonDays ?? DEFAULT_DUE_SOON_DAYS));
  const watchDays = Math.max(
    dueSoonDays,
    Math.round(options.watchDays ?? DEFAULT_WATCH_DAYS)
  );

  if (days <= dueSoonDays) return 'por_vencer';
  if (days <= watchDays) return 'proxima';
  return 'al_dia';
}

/**
 * Construye la lista de alertas ordenada por urgencia: primero las vencidas
 * con más días de retraso, después las que vencen antes y al final las que no
 * tienen fecha válida. No modifica el arreglo original.
 */
export function buildRenewalAlerts<T extends RenewalMembership>(
  memberships: T[],
  reference: Date = new Date(),
  options: RenewalAlertOptions = {}
): RenewalAlert<T>[] {
  return memberships
    .map((membership) => {
      const days = daysUntilDate(membership.renewalDate, reference);
      return {
        membership,
        days,
        status: renewalStatus(days, options),
      };
    })
    .sort((a, b) => {
      if (a.days === null && b.days === null) return 0;
      if (a.days === null) return 1;
      if (b.days === null) return -1;
      return a.days - b.days;
    });
}

export function summarizeRenewalAlerts(alerts: RenewalAlert[]): RenewalSummary {
  const summary: RenewalSummary = {
    overdue: 0,
    today: 0,
    dueSoon: 0,
    upcoming: 0,
    healthy: 0,
    withoutDate: 0,
    urgent: 0,
    total: alerts.length,
  };

  for (const alert of alerts) {
    switch (alert.status) {
      case 'vencida':
        summary.overdue += 1;
        break;
      case 'hoy':
        summary.today += 1;
        break;
      case 'por_vencer':
        summary.dueSoon += 1;
        break;
      case 'proxima':
        summary.upcoming += 1;
        break;
      case 'al_dia':
        summary.healthy += 1;
        break;
      default:
        summary.withoutDate += 1;
        break;
    }
  }

  summary.urgent = summary.overdue + summary.today + summary.dueSoon;
  return summary;
}

export function isUrgentRenewal(alert: RenewalAlert): boolean {
  return alert.status === 'vencida' || alert.status === 'hoy' || alert.status === 'por_vencer';
}
