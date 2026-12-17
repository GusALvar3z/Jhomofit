import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildRenewalAlerts,
  daysUntilDate,
  isUrgentRenewal,
  renewalStatus,
  summarizeRenewalAlerts,
} from '../lib/renewal-alerts.ts';

const REFERENCE = new Date(2026, 11, 14, 18, 45);

function membership(id, renewalDate) {
  return { id, clientId: `client-${id}`, renewalDate };
}

describe('Alertas de renovación', () => {
  it('calcula los días usando el día local, sin importar la hora', () => {
    assert.equal(daysUntilDate('2026-12-14', REFERENCE), 0);
    assert.equal(daysUntilDate('2026-12-15', REFERENCE), 1);
    assert.equal(daysUntilDate('2026-12-13', REFERENCE), -1);
    assert.equal(daysUntilDate('2026-12-21T09:30:00Z', REFERENCE), 7);
    assert.equal(daysUntilDate('2026-12-31', REFERENCE), 17);
  });

  it('descarta fechas inexistentes o vacías', () => {
    assert.equal(daysUntilDate('2026-02-31', REFERENCE), null);
    assert.equal(daysUntilDate('31/12/2026', REFERENCE), null);
    assert.equal(daysUntilDate('', REFERENCE), null);
    assert.equal(daysUntilDate(null, REFERENCE), null);
    assert.equal(daysUntilDate(undefined, REFERENCE), null);
  });

  it('clasifica los límites de 7 y 15 días por defecto', () => {
    assert.equal(renewalStatus(null), 'sin_fecha');
    assert.equal(renewalStatus(-5), 'vencida');
    assert.equal(renewalStatus(0), 'hoy');
    assert.equal(renewalStatus(1), 'por_vencer');
    assert.equal(renewalStatus(7), 'por_vencer');
    assert.equal(renewalStatus(8), 'proxima');
    assert.equal(renewalStatus(15), 'proxima');
    assert.equal(renewalStatus(16), 'al_dia');
  });

  it('acepta umbrales personalizados', () => {
    assert.equal(renewalStatus(4, { dueSoonDays: 3, watchDays: 10 }), 'proxima');
    assert.equal(renewalStatus(10, { dueSoonDays: 3, watchDays: 10 }), 'proxima');
    assert.equal(renewalStatus(11, { dueSoonDays: 3, watchDays: 10 }), 'al_dia');
    assert.equal(renewalStatus(3, { dueSoonDays: 3, watchDays: 10 }), 'por_vencer');
  });

  it('ordena por urgencia y deja las fechas desconocidas al final sin mutar la entrada', () => {
    const input = [
      membership('a', '2026-12-24'),
      membership('b', '2026-12-11'),
      membership('c', null),
      membership('d', '2026-12-14'),
    ];
    const snapshot = input.map((item) => item.id);

    const alerts = buildRenewalAlerts(input, REFERENCE);

    assert.deepEqual(
      alerts.map((alert) => alert.membership.id),
      ['b', 'd', 'a', 'c']
    );
    assert.deepEqual(
      alerts.map((alert) => alert.days),
      [-3, 0, 10, null]
    );
    assert.deepEqual(input.map((item) => item.id), snapshot);
  });

  it('resume los estados y cuenta como urgentes vencidas, hoy y próximas 7 días', () => {
    const alerts = buildRenewalAlerts(
      [
        membership('overdue', '2026-12-01'),
        membership('today', '2026-12-14'),
        membership('soon', '2026-12-20'),
        membership('watch', '2026-12-25'),
        membership('healthy', '2027-01-15'),
        membership('unknown', null),
      ],
      REFERENCE
    );

    const summary = summarizeRenewalAlerts(alerts);
    assert.equal(summary.overdue, 1);
    assert.equal(summary.today, 1);
    assert.equal(summary.dueSoon, 1);
    assert.equal(summary.upcoming, 1);
    assert.equal(summary.healthy, 1);
    assert.equal(summary.withoutDate, 1);
    assert.equal(summary.urgent, 3);
    assert.equal(summary.total, 6);
  });

  it('marca como urgentes solo las vencidas, las de hoy y las próximas 7 días', () => {
    const [overdue, today, soon, watch, healthy, unknown] = buildRenewalAlerts(
      [
        membership('overdue', '2026-12-01'),
        membership('today', '2026-12-14'),
        membership('soon', '2026-12-21'),
        membership('watch', '2026-12-22'),
        membership('healthy', '2027-01-15'),
        membership('unknown', null),
      ],
      REFERENCE
    );

    assert.equal(isUrgentRenewal(overdue), true);
    assert.equal(isUrgentRenewal(today), true);
    assert.equal(isUrgentRenewal(soon), true);
    assert.equal(isUrgentRenewal(watch), false);
    assert.equal(isUrgentRenewal(healthy), false);
    assert.equal(isUrgentRenewal(unknown), false);
  });

  it('trata una lista vacía como resumen en cero', () => {
    const summary = summarizeRenewalAlerts([]);
    assert.deepEqual(summary, {
      overdue: 0,
      today: 0,
      dueSoon: 0,
      upcoming: 0,
      healthy: 0,
      withoutDate: 0,
      urgent: 0,
      total: 0,
    });
  });
});
