import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateISAKMetrics } from '../lib/isak-calc.ts';

const completeMeasurement = {
  date: '2026-12-14',
  weight: 82.5,
  height: 178,
  skinfoldTriceps: 12,
  skinfoldBiceps: 6,
  skinfoldSubscapular: 15,
  skinfoldSuprailiac: 18,
  skinfoldAbdominal: 22,
  skinfoldThigh: 16,
  skinfoldCalf: 10,
  perimWaist: 86,
  perimHip: 102,
  boneHumerus: 7,
  boneFemur: 9.5,
  boneBistyloid: 5.8,
};

describe('Cálculo ISAK', () => {
  it('calcula los cuatro compartimentos y cierra la suma con el peso corporal', () => {
    const result = calculateISAKMetrics(completeMeasurement, {
      gender: 'M',
      birthDate: '1990-06-15',
    });

    assert.equal(result.ok, true);
    assert.equal(result.age, 36);
    assert.equal(result.sex, 'M');
    assert.equal(result.sum4Skinfolds, 51);
    assert.equal(result.sum6Skinfolds, 93);
    assert.equal(result.imc, 26);
    assert.equal(result.icc, 0.84);
    assert.equal(result.boneSource, 'rocha-bistyloid');
    assert.ok(result.fatKg > 0);
    assert.ok(result.boneKg > 0);
    assert.ok(result.muscleKg > 0);
    assert.ok(result.residualKg >= 0);
    assert.equal(
      Number((result.fatKg + result.boneKg + result.muscleKg + result.residualKg).toFixed(1)),
      completeMeasurement.weight
    );
  });

  it('usa coeficientes específicos por sexo y promedio neutral cuando no hay sexo', () => {
    const male = calculateISAKMetrics(completeMeasurement, { gender: 'M', birthDate: '1990-06-15' });
    const female = calculateISAKMetrics(completeMeasurement, { gender: 'F', birthDate: '1990-06-15' });
    const neutral = calculateISAKMetrics(completeMeasurement, { gender: 'Otro', birthDate: '1990-06-15' });

    assert.notEqual(male.bodyDensity, female.bodyDensity);
    assert.equal(neutral.sex, 'neutral');
    assert.ok(neutral.warnings.some((warning) => warning.includes('Sexo no especificado')));
  });

  it('normaliza diámetros históricos en milímetros sin alterar la medición original', () => {
    const historical = { ...completeMeasurement, boneFemur: 95, boneBistyloid: 58 };
    const result = calculateISAKMetrics(historical, { gender: 'M', birthDate: '1990-06-15' });
    const centimeters = calculateISAKMetrics(completeMeasurement, { gender: 'M', birthDate: '1990-06-15' });

    assert.equal(result.boneKg, centimeters.boneKg);
    assert.equal(historical.boneFemur, 95);
    assert.equal(historical.boneBistyloid, 58);
    assert.ok(result.warnings.some((warning) => warning.includes('milímetros')));
  });

  it('descarta diámetros anatómicamente imposibles y usa un respaldo explícito', () => {
    const result = calculateISAKMetrics(
      { ...completeMeasurement, boneFemur: 2, boneBistyloid: 80, boneHumerus: 0 },
      { gender: 'M', birthDate: '1990-06-15' }
    );

    assert.equal(result.boneSource, 'weight-fallback');
    assert.equal(result.boneKg, 12.4);
    assert.ok(result.warnings.some((warning) => warning.includes('fuera de rango anatómico')));
    assert.ok(result.warnings.some((warning) => warning.includes('15 % del peso')));
  });

  it('usa húmero como respaldo cuando falta el diámetro biestiloideo', () => {
    const result = calculateISAKMetrics(
      { ...completeMeasurement, boneBistyloid: 0 },
      { gender: 'M', birthDate: '1990-06-15' }
    );

    assert.equal(result.boneSource, 'rocha-humerus');
    assert.ok(result.warnings.some((warning) => warning.includes('Sin biestiloideo')));
  });

  it('informa pliegues faltantes y no inventa porcentaje de grasa', () => {
    const result = calculateISAKMetrics(
      { ...completeMeasurement, skinfoldTriceps: 0, skinfoldBiceps: null },
      { gender: 'M', birthDate: '1990-06-15' }
    );

    assert.equal(result.ok, false);
    assert.equal(result.percentFat, null);
    assert.equal(result.fatKg, null);
    assert.ok(result.warnings.some((warning) => warning.includes('tricipital, bicipital')));
  });

  it('controla fechas inválidas, valores negativos y mediciones vacías', () => {
    const invalidDate = calculateISAKMetrics(completeMeasurement, {
      gender: 'M',
      birthDate: 'fecha-invalida',
    });
    const empty = calculateISAKMetrics({ weight: -10, height: 0 }, { gender: 'M' });

    assert.equal(invalidDate.age, 30);
    assert.ok(invalidDate.warnings.some((warning) => warning.includes('Sin fecha de nacimiento')));
    assert.equal(empty.ok, false);
    assert.equal(empty.imc, null);
    assert.equal(empty.boneKg, null);
    assert.equal(empty.muscleKg, null);
    assert.equal(empty.residualKg, null);
  });
});
