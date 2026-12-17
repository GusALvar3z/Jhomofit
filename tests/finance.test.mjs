import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildMonthlyRevenue, financeMonthKey } from '../lib/finance.ts';

describe('Resumen financiero mensual', () => {
  it('agrupa ingresos PEN por mes y completa meses sin movimientos con cero', () => {
    const series = buildMonthlyRevenue(
      [
        { date: '2026-12-01', amount: 100, currency: 'PEN' },
        { date: '2026-12-20', amount: 50.5, currency: 'PEN' },
        { date: '2026-10-10', amount: 80, currency: 'PEN' },
        { date: '2026-12-20', amount: 999, currency: 'USD' },
      ],
      new Date(2026, 11, 14),
      3
    );

    assert.equal(series.length, 3);
    assert.deepEqual(series.map((month) => month.key), ['2026-10', '2026-11', '2026-12']);
    assert.deepEqual(series.map((month) => month.total), [80, 0, 150.5]);
  });

  it('cruza correctamente el cambio de año', () => {
    const series = buildMonthlyRevenue([], new Date(2027, 0, 1), 3);
    assert.deepEqual(series.map((month) => month.key), ['2026-11', '2026-12', '2027-01']);
  });

  it('genera la clave YYYY-MM usada por la exportación', () => {
    assert.equal(financeMonthKey(new Date(2026, 0, 5)), '2026-01');
    assert.equal(financeMonthKey(new Date(2026, 11, 5)), '2026-12');
  });
});
