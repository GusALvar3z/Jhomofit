import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MEMBERSHIP_FILTERS,
  filterMembershipRows,
  matchesMembershipFilter,
  matchesMembershipQuery,
  membershipFilterCounts,
  normalizeSearchText,
} from '../lib/membership-view.ts';

function row(id, days, status, name, phone = null) {
  return { id, days, status, name, phone };
}

const rows = [
  row('vencida', -15, 'vencida', 'Jhoel Moises', '+51 988776655'),
  row('hoy', 0, 'hoy', 'Valentina Ríos', '+51 911223344'),
  row('semana', 7, 'por_vencer', 'Ana & Luis', null),
  row('quincena', 15, 'proxima', 'Sofía Núñez', '+51 900112233'),
  row('mes', 30, 'al_dia', 'Carlos Pérez', '+51 955667788'),
  row('sinfecha', null, 'sin_fecha', 'Alumno Sin Fecha', null),
];

describe('Vista de membresías', () => {
  it('normaliza acentos, mayúsculas y espacios externos', () => {
    assert.equal(normalizeSearchText('  VALENTINA RÍOS  '), 'valentina rios');
    assert.equal(normalizeSearchText('Sofía Núñez'), 'sofia nunez');
    assert.equal(normalizeSearchText(null), '');
  });

  it('busca por nombre sin distinguir acentos ni mayúsculas', () => {
    assert.equal(matchesMembershipQuery('Valentina Ríos', null, 'valentina'), true);
    assert.equal(matchesMembershipQuery('Valentina Ríos', null, 'RIOS'), true);
    assert.equal(matchesMembershipQuery('Valentina Ríos', null, 'ríos'), true);
    assert.equal(matchesMembershipQuery('Valentina Ríos', null, 'jhoel'), false);
  });

  it('busca por dígitos del teléfono ignorando espacios y símbolos', () => {
    assert.equal(matchesMembershipQuery('Jhoel Moises', '+51 988776655', '988'), true);
    assert.equal(matchesMembershipQuery('Jhoel Moises', '+51 988776655', '988 776'), true);
    assert.equal(matchesMembershipQuery('Jhoel Moises', '+51 988776655', '+51 988'), true);
    assert.equal(matchesMembershipQuery('Jhoel Moises', '+51 988776655', '999'), false);
    assert.equal(matchesMembershipQuery('Sin teléfono', null, '988'), false);
  });

  it('una búsqueda vacía coincide con todas las filas', () => {
    assert.equal(matchesMembershipQuery('Jhoel Moises', '+51 988776655', ''), true);
    assert.equal(matchesMembershipQuery('Jhoel Moises', null, '   '), true);
  });

  it('aplica cada filtro en sus límites exactos', () => {
    assert.equal(matchesMembershipFilter(-1, 'vencida', 'vencidas'), true);
    assert.equal(matchesMembershipFilter(0, 'hoy', 'hoy'), true);
    assert.equal(matchesMembershipFilter(7, 'por_vencer', 'proximos7'), true);
    assert.equal(matchesMembershipFilter(8, 'proxima', 'proximos7'), false);
    assert.equal(matchesMembershipFilter(8, 'proxima', 'proximos15'), true);
    assert.equal(matchesMembershipFilter(15, 'proxima', 'proximos15'), true);
    assert.equal(matchesMembershipFilter(16, 'al_dia', 'proximos15'), false);
    assert.equal(matchesMembershipFilter(30, 'al_dia', 'al_dia'), true);
    assert.equal(matchesMembershipFilter(null, 'sin_fecha', 'sin_fecha'), true);
    assert.equal(matchesMembershipFilter(-1, 'vencida', 'todas'), true);
  });

  it('filtra la lista completa y por estado', () => {
    assert.deepEqual(
      filterMembershipRows(rows, 'todas').map((item) => item.id),
      ['vencida', 'hoy', 'semana', 'quincena', 'mes', 'sinfecha']
    );
    assert.deepEqual(
      filterMembershipRows(rows, 'vencidas').map((item) => item.id),
      ['vencida']
    );
    assert.deepEqual(
      filterMembershipRows(rows, 'hoy').map((item) => item.id),
      ['hoy']
    );
    assert.deepEqual(
      filterMembershipRows(rows, 'proximos7').map((item) => item.id),
      ['hoy', 'semana']
    );
    assert.deepEqual(
      filterMembershipRows(rows, 'proximos15').map((item) => item.id),
      ['hoy', 'semana', 'quincena']
    );
    assert.deepEqual(
      filterMembershipRows(rows, 'al_dia').map((item) => item.id),
      ['mes']
    );
    assert.deepEqual(
      filterMembershipRows(rows, 'sin_fecha').map((item) => item.id),
      ['sinfecha']
    );
  });

  it('combina filtro y búsqueda', () => {
    assert.deepEqual(
      filterMembershipRows(rows, 'proximos15', 'sofia').map((item) => item.id),
      ['quincena']
    );
    assert.deepEqual(filterMembershipRows(rows, 'proximos15', 'jhoel'), []);
    assert.deepEqual(
      filterMembershipRows(rows, 'todas', '988').map((item) => item.id),
      ['vencida']
    );
  });

  it('cuenta cada filtro y detecta los solapamientos de hoy y próximos días', () => {
    const counts = membershipFilterCounts(rows);

    assert.equal(counts.todas, 6);
    assert.equal(counts.vencidas, 1);
    assert.equal(counts.hoy, 1);
    assert.equal(counts.proximos7, 2);
    assert.equal(counts.proximos15, 3);
    assert.equal(counts.al_dia, 1);
    assert.equal(counts.sin_fecha, 1);

    // Hoy y la fila de 7 días se cuentan en 7 y en 15; los filtros se solapan.
    const sum = MEMBERSHIP_FILTERS.filter(({ key }) => key !== 'todas').reduce(
      (total, { key }) => total + counts[key],
      0
    );
    assert.ok(sum > counts.todas);
  });

  it('devuelve un arreglo nuevo sin mutar las filas originales', () => {
    const snapshot = rows.map((item) => ({ ...item }));
    const filtered = filterMembershipRows(rows, 'proximos15', 'a');

    assert.notEqual(filtered, rows);
    assert.deepEqual(rows, snapshot);
    assert.ok(filtered.every((item) => rows.includes(item)));
  });

  it('trata una lista vacía como conteo en cero', () => {
    const counts = membershipFilterCounts([]);
    assert.deepEqual(counts, {
      todas: 0,
      vencidas: 0,
      hoy: 0,
      proximos7: 0,
      proximos15: 0,
      al_dia: 0,
      sin_fecha: 0,
    });
    assert.deepEqual(filterMembershipRows([], 'todas', 'x'), []);
  });
});
