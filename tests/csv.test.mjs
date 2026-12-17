import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { csvCell, toCsv } from '../lib/csv.ts';

describe('Exportación CSV', () => {
  it('escapa comas, comillas y saltos de línea', () => {
    assert.equal(csvCell('Pérez, "Ana"\nSegunda línea'), '"Pérez, ""Ana""\nSegunda línea"');
  });

  it('neutraliza fórmulas para evitar CSV injection', () => {
    for (const value of ['=1+1', '+SUM(A1:A2)', '-10+1', '@cmd', '\tformula', '\rformula']) {
      assert.equal(csvCell(value).startsWith("\"'"), true, value);
    }
  });

  it('conserva números y genera filas CRLF', () => {
    const csv = toCsv([
      ['Fecha', 'Monto'],
      ['2026-12-14', 150.5],
    ]);
    assert.equal(csv, '"Fecha","Monto"\r\n"2026-12-14","150.5"\r\n');
  });
});
