import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_PAYMENT_CURRENCIES,
  ALL_PAYMENT_METHODS,
  ALL_PAYMENT_MONTHS,
  buildPaymentClosing,
  buildPaymentMonthOptions,
  filterPayments,
  matchesPaymentFilters,
  matchesPaymentQuery,
  normalizePaymentText,
  paymentCurrency,
  paymentMonthLabel,
  paymentMonthOf,
  previousMonthOf,
  sortPaymentsNewestFirst,
  summarizePayments,
  uniquePaymentCurrencies,
  uniquePaymentMethods,
} from '../lib/payment-view.ts';

function row(overrides) {
  return {
    date: '2026-12-10',
    amount: 100,
    currency: 'PEN',
    method: 'Efectivo',
    concept: 'Mensualidad',
    name: 'Valentina Ríos',
    phone: '+51 911223344',
    createdAt: '2026-12-10T10:00:00Z',
    ...overrides,
  };
}

const rows = [
  row({}),
  row({
    date: '2026-11-05',
    amount: 50.25,
    method: 'Yape',
    concept: 'Evaluación ISAK',
    name: 'Jhoel Moises',
    phone: '+51 988776655',
    createdAt: '2026-11-05T09:00:00Z',
  }),
  row({
    date: '2026-12-01',
    amount: 30,
    currency: 'USD',
    method: 'Transferencia',
    concept: 'Asesoría',
    name: 'Ana & Luis',
    phone: null,
    createdAt: '2026-12-01T08:00:00Z',
  }),
  row({
    date: '',
    amount: 10,
    method: 'Efectivo',
    concept: 'Ajuste',
    name: 'Sin Fecha',
    phone: null,
    createdAt: null,
  }),
  row({
    date: '2026-02-31',
    amount: 5,
    method: 'Otro',
    concept: 'Fecha heredada',
    name: 'Inválido',
    phone: '',
    createdAt: null,
  }),
];

describe('Vista de pagos', () => {
  it('normaliza acentos, mayúsculas y espacios externos', () => {
    assert.equal(normalizePaymentText('  EVALUACIÓN ISAK  '), 'evaluacion isak');
    assert.equal(normalizePaymentText('Asesoría'), 'asesoria');
    assert.equal(normalizePaymentText(null), '');
  });

  it('extrae y etiqueta meses válidos', () => {
    assert.equal(paymentMonthOf('2026-12-10'), '2026-12');
    assert.equal(paymentMonthOf('2026-12-10T15:30:00Z'), '2026-12');
    assert.equal(paymentMonthOf('2026-13-01'), null);
    assert.equal(paymentMonthOf(''), null);
    assert.equal(paymentMonthOf(null), null);

    assert.match(paymentMonthLabel('2026-12'), /2026/);
    assert.match(paymentMonthLabel('2026-12'), /diciembre/i);
    assert.equal(paymentMonthLabel(ALL_PAYMENT_MONTHS), 'Todos los meses');
    assert.equal(paymentMonthLabel('2026-13'), '2026-13');
  });

  it('normaliza la moneda y usa PEN por defecto', () => {
    assert.equal(paymentCurrency('usd'), 'USD');
    assert.equal(paymentCurrency(' pen '), 'PEN');
    assert.equal(paymentCurrency(null), 'PEN');
    assert.equal(paymentCurrency(''), 'PEN');
  });

  it('busca por alumno, concepto o dígitos del teléfono', () => {
    assert.equal(matchesPaymentQuery(rows[0], 'valentina'), true);
    assert.equal(matchesPaymentQuery(rows[0], 'RIOS'), true);
    assert.equal(matchesPaymentQuery(rows[0], 'ríos'), true);
    assert.equal(matchesPaymentQuery(rows[1], 'evaluacion'), true);
    assert.equal(matchesPaymentQuery(rows[1], 'ISAK'), true);
    assert.equal(matchesPaymentQuery(rows[1], '988 776'), true);
    assert.equal(matchesPaymentQuery(rows[1], 'jhoel'), true);
    assert.equal(matchesPaymentQuery(rows[0], '999'), false);
    assert.equal(matchesPaymentQuery(rows[0], ''), true);
    assert.equal(matchesPaymentQuery(rows[0], '   '), true);
  });

  it('filtra por mes, método y moneda por separado', () => {
    assert.deepEqual(
      filterPayments(rows, { month: '2026-12' }).map((item) => item.name),
      ['Valentina Ríos', 'Ana & Luis']
    );
    assert.deepEqual(
      filterPayments(rows, { method: 'Yape' }).map((item) => item.name),
      ['Jhoel Moises']
    );
    assert.deepEqual(
      filterPayments(rows, { currency: 'USD' }).map((item) => item.name),
      ['Ana & Luis']
    );
    assert.deepEqual(
      filterPayments(rows, { month: '2026-12', method: 'Transferencia' }).map(
        (item) => item.name
      ),
      ['Ana & Luis']
    );
  });

  it('combina filtros y búsqueda, y conserva todo con valores neutros', () => {
    assert.deepEqual(
      filterPayments(rows, { month: '2026-12', query: 'asesoria' }).map((item) => item.name),
      ['Ana & Luis']
    );
    assert.equal(
      filterPayments(rows, {
        month: ALL_PAYMENT_MONTHS,
        method: ALL_PAYMENT_METHODS,
        currency: ALL_PAYMENT_CURRENCIES,
      }).length,
      rows.length
    );
    assert.equal(matchesPaymentFilters(rows[3], { month: '2026-12' }), false);
    assert.equal(matchesPaymentFilters(rows[3], {}), true);
  });

  it('ordena de más reciente a más antiguo sin mutar la entrada', () => {
    const input = [
      row({ date: '2026-11-05', createdAt: '2026-11-05T09:00:00Z', name: 'viejo' }),
      row({ date: '2026-12-10', createdAt: '2026-12-10T10:00:00Z', name: 'nuevo' }),
      row({ date: '2026-12-01', createdAt: '2026-12-01T08:00:00Z', name: 'medio' }),
      row({ date: '2026-12-10', createdAt: '2026-12-10T12:00:00Z', name: 'nuevo-tarde' }),
      row({ date: '', createdAt: null, name: 'sin-fecha' }),
    ];
    const snapshot = input.map((item) => item.name);

    const sorted = sortPaymentsNewestFirst(input);

    assert.deepEqual(
      sorted.map((item) => item.name),
      ['nuevo-tarde', 'nuevo', 'medio', 'viejo', 'sin-fecha']
    );
    assert.deepEqual(input.map((item) => item.name), snapshot);
    assert.notEqual(sorted, input);
  });

  it('suma por moneda sin mezclar importes y redondea centavos', () => {
    const summary = summarizePayments(rows);
    assert.equal(summary.count, 5);
    assert.equal(summary.byCurrency.length, 2);

    const pen = summary.byCurrency.find((item) => item.currency === 'PEN');
    const usd = summary.byCurrency.find((item) => item.currency === 'USD');
    assert.deepEqual(pen, { currency: 'PEN', total: 165.25, count: 4 });
    assert.deepEqual(usd, { currency: 'USD', total: 30, count: 1 });

    assert.deepEqual(summarizePayments([]), { count: 0, byCurrency: [] });
    assert.deepEqual(
      summarizePayments([row({ amount: 0.1 }), row({ amount: 0.2 })]).byCurrency,
      [{ currency: 'PEN', total: 0.3, count: 2 }]
    );
  });

  it('genera opciones de mes ordenadas y sin duplicados', () => {
    const options = buildPaymentMonthOptions(rows);
    assert.deepEqual(
      options.map((item) => item.value),
      ['2026-12', '2026-11', '2026-02']
    );
    assert.ok(options.every((item) => item.label.includes('2026')));
    assert.ok(options.every((item) => !item.label.includes('Todos')));
  });

  it('lista métodos y monedas únicos y ordenados', () => {
    assert.deepEqual(uniquePaymentMethods(rows), [
      'Efectivo',
      'Otro',
      'Transferencia',
      'Yape',
    ]);
    assert.deepEqual(uniquePaymentCurrencies(rows), ['PEN', 'USD']);
    assert.deepEqual(uniquePaymentMethods([]), []);
    assert.deepEqual(uniquePaymentCurrencies([]), []);
  });

  it('calcula el mes anterior incluso al cruzar de año', () => {
    assert.equal(previousMonthOf('2026-01'), '2025-12');
    assert.equal(previousMonthOf('2026-12'), '2026-11');
    assert.equal(previousMonthOf('2025-03'), '2025-02');
    assert.equal(previousMonthOf('2026-13'), null);
    assert.equal(previousMonthOf(''), null);
  });

  it('cierra por moneda y método sin mezclar importes ni mutar los pagos', () => {
    const input = [
      row({ date: '2026-01-10', amount: 100, method: 'Efectivo' }),
      row({ date: '2026-01-11', amount: 50.25, method: 'Yape' }),
      row({ date: '2026-01-12', amount: 25.05, method: 'Efectivo' }),
      row({
        date: '2026-01-13',
        amount: 30,
        currency: 'USD',
        method: 'Transferencia',
      }),
      row({ date: '2025-12-05', amount: 190, method: 'Yape' }),
      row({ date: '2025-12-06', amount: 40, currency: 'USD', method: 'Efectivo' }),
      row({ date: '2025-11-01', amount: 500, method: 'Otro' }),
    ];
    const snapshot = JSON.stringify(input);

    const closing = buildPaymentClosing(input, '2026-01');

    assert.equal(closing.month, '2026-01');
    assert.equal(closing.previousMonth, '2025-12');
    assert.equal(closing.count, 4);
    assert.equal(closing.previousCount, 2);
    assert.deepEqual(closing.byCurrency, [
      {
        currency: 'PEN',
        total: 175.3,
        count: 3,
        byMethod: [
          { method: 'Efectivo', total: 125.05, count: 2 },
          { method: 'Yape', total: 50.25, count: 1 },
        ],
      },
      {
        currency: 'USD',
        total: 30,
        count: 1,
        byMethod: [{ method: 'Transferencia', total: 30, count: 1 }],
      },
    ]);
    assert.deepEqual(closing.previousByCurrency, [
      { currency: 'PEN', total: 190, count: 1 },
      { currency: 'USD', total: 40, count: 1 },
    ]);
    assert.equal(JSON.stringify(input), snapshot);
  });

  it('compara cada moneda con el mes anterior y redondea la variación', () => {
    const closing = buildPaymentClosing(
      [
        row({ date: '2026-01-10', amount: 175.3 }),
        row({ date: '2026-01-11', amount: 30, currency: 'USD' }),
        row({ date: '2025-12-05', amount: 190 }),
        row({ date: '2025-12-06', amount: 40, currency: 'USD' }),
      ],
      '2026-01'
    );

    assert.deepEqual(closing.comparison, [
      {
        currency: 'PEN',
        current: 175.3,
        previous: 190,
        delta: -14.7,
        percent: -7.7,
      },
      { currency: 'USD', current: 30, previous: 40, delta: -10, percent: -25 },
    ]);
  });

  it('usa porcentaje null cuando el mes anterior no tiene base en esa moneda', () => {
    const closing = buildPaymentClosing(
      [row({ date: '2026-02-01', amount: 80, currency: 'EUR', method: null })],
      '2026-02'
    );

    assert.deepEqual(closing.comparison, [
      { currency: 'EUR', current: 80, previous: 0, delta: 80, percent: null },
    ]);
    assert.deepEqual(closing.byCurrency[0].byMethod, [
      { method: 'Sin método', total: 80, count: 1 },
    ]);
  });

  it('representa meses vacíos y conserva la comparación si hubo pagos el mes anterior', () => {
    const input = [row({ date: '2026-01-15', amount: 100 })];
    const empty = buildPaymentClosing(input, '2026-03');
    assert.equal(empty.count, 0);
    assert.equal(empty.previousCount, 0);
    assert.deepEqual(empty.byCurrency, []);
    assert.deepEqual(empty.comparison, []);

    const afterPayments = buildPaymentClosing(input, '2026-02');
    assert.equal(afterPayments.count, 0);
    assert.equal(afterPayments.previousCount, 1);
    assert.deepEqual(afterPayments.byCurrency, []);
    assert.deepEqual(afterPayments.comparison, [
      { currency: 'PEN', current: 0, previous: 100, delta: -100, percent: -100 },
    ]);
  });

  it('devuelve un cierre vacío para un mes inválido', () => {
    const closing = buildPaymentClosing(rows, '2026-13');
    assert.equal(closing.month, '2026-13');
    assert.equal(closing.previousMonth, null);
    assert.equal(closing.count, 0);
    assert.deepEqual(closing.byCurrency, []);
    assert.deepEqual(closing.comparison, []);
  });
});
