import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { maskSensitiveValue } from '../lib/privacy.ts';

describe('Modo privacidad', () => {
  it('sustituye montos y teléfonos cuando está activo', () => {
    assert.equal(maskSensitiveValue('S/150.00', true), '••••••');
    assert.equal(maskSensitiveValue('+51 999 999 999', true), '••••••');
  });

  it('mantiene los valores visibles cuando está desactivado', () => {
    assert.equal(maskSensitiveValue('S/150.00', false), 'S/150.00');
    assert.equal(maskSensitiveValue('+51 999 999 999', false), '+51 999 999 999');
  });

  it('no convierte valores ausentes en información inventada', () => {
    assert.equal(maskSensitiveValue('', false), '');
    assert.equal(maskSensitiveValue(null, false), '');
    assert.equal(maskSensitiveValue(undefined, true), '••••••');
  });
});
