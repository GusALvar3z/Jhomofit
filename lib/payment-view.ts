export const ALL_PAYMENT_MONTHS = 'todos';
export const ALL_PAYMENT_METHODS = 'todos';
export const ALL_PAYMENT_CURRENCIES = 'todas';

export interface PaymentFilters {
  query?: string;
  /** `todos` o un mes `YYYY-MM`. */
  month?: string;
  /** `todos` o el nombre exacto del método. */
  method?: string;
  /** `todas` o el código de moneda. */
  currency?: string;
}

export interface PaymentRowSource {
  date: string;
  amount: number;
  currency?: string | null;
  method?: string | null;
  concept?: string | null;
  name: string;
  phone?: string | null;
  createdAt?: string | null;
}

export interface PaymentCurrencyTotal {
  currency: string;
  total: number;
  count: number;
}

export interface PaymentSummary {
  count: number;
  /** Totales separados por moneda para no sumar importes incompatibles. */
  byCurrency: PaymentCurrencyTotal[];
}

export interface PaymentMonthOption {
  value: string;
  label: string;
}

export interface PaymentMethodClosing {
  method: string;
  total: number;
  count: number;
}

export interface PaymentCurrencyClosing {
  currency: string;
  total: number;
  count: number;
  /** Métodos del mes, de mayor a menor importe. */
  byMethod: PaymentMethodClosing[];
}

export interface PaymentComparison {
  currency: string;
  current: number;
  previous: number;
  delta: number;
  /** Variación porcentual con un decimal; null cuando el mes anterior fue 0. */
  percent: number | null;
}

export interface PaymentClosing {
  month: string;
  label: string;
  count: number;
  byCurrency: PaymentCurrencyClosing[];
  previousMonth: string | null;
  previousCount: number;
  previousByCurrency: PaymentCurrencyTotal[];
  comparison: PaymentComparison[];
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Quita acentos, mayúsculas y espacios externos para comparar texto. */
export function normalizePaymentText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Devuelve el código de moneda en mayúsculas; PEN si falta o es inválido. */
export function paymentCurrency(value: unknown): string {
  const text = String(value ?? '').trim().toUpperCase();
  return text || 'PEN';
}

/** Extrae un mes `YYYY-MM` válido de una fecha, o null si no lo es. */
export function paymentMonthOf(value: unknown): string | null {
  const raw = String(value ?? '').slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) return null;
  return raw;
}

export function paymentMonthLabel(value: string): string {
  if (!value || value === ALL_PAYMENT_MONTHS) return 'Todos los meses';

  const month = paymentMonthOf(value);
  if (!month) return String(value);

  const [year, monthNumber] = month.split('-').map(Number);
  const label = new Date(year, monthNumber - 1, 1).toLocaleDateString('es-PE', {
    month: 'long',
    year: 'numeric',
  });

  return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Busca por nombre del alumno, concepto o dígitos del teléfono.
 * Una búsqueda vacía coincide con todas las filas.
 */
export function matchesPaymentQuery(
  row: Pick<PaymentRowSource, 'name' | 'phone' | 'concept'>,
  query?: string | null
): boolean {
  const text = normalizePaymentText(query);
  if (!text) return true;

  if (normalizePaymentText(row.name).includes(text)) return true;
  if (normalizePaymentText(row.concept).includes(text)) return true;

  const digits = String(query ?? '').replace(/\D/g, '');
  if (!digits) return false;

  return String(row.phone ?? '').replace(/\D/g, '').includes(digits);
}

export function matchesPaymentFilters(
  row: PaymentRowSource,
  filters: PaymentFilters = {}
): boolean {
  const month = filters.month || ALL_PAYMENT_MONTHS;
  if (month !== ALL_PAYMENT_MONTHS && paymentMonthOf(row.date) !== month) return false;

  const method = filters.method || ALL_PAYMENT_METHODS;
  if (method !== ALL_PAYMENT_METHODS && String(row.method ?? '') !== method) return false;

  const currency = filters.currency || ALL_PAYMENT_CURRENCIES;
  if (currency !== ALL_PAYMENT_CURRENCIES && paymentCurrency(row.currency) !== currency) {
    return false;
  }

  return matchesPaymentQuery(row, filters.query);
}

export function filterPayments<T extends PaymentRowSource>(
  rows: T[],
  filters: PaymentFilters = {}
): T[] {
  return rows.filter((row) => matchesPaymentFilters(row, filters));
}

/** Ordena de más reciente a más antiguo sin mutar la entrada. */
export function sortPaymentsNewestFirst<T extends PaymentRowSource>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) =>
      String(b.date ?? '').localeCompare(String(a.date ?? '')) ||
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
  );
}

export function summarizePayments(rows: PaymentRowSource[]): PaymentSummary {
  const totals = new Map<string, PaymentCurrencyTotal>();

  for (const row of rows) {
    const currency = paymentCurrency(row.currency);
    const amount = Number(row.amount);
    const safeAmount = Number.isFinite(amount) ? amount : 0;
    const current = totals.get(currency) ?? { currency, total: 0, count: 0 };

    current.total = roundMoney(current.total + safeAmount);
    current.count += 1;
    totals.set(currency, current);
  }

  return {
    count: rows.length,
    byCurrency: [...totals.values()].sort(
      (a, b) => b.total - a.total || a.currency.localeCompare(b.currency)
    ),
  };
}

/** Meses presentes en los pagos, del más reciente al más antiguo. */
export function buildPaymentMonthOptions(
  rows: Pick<PaymentRowSource, 'date'>[]
): PaymentMonthOption[] {
  const months = new Set<string>();

  for (const row of rows) {
    const month = paymentMonthOf(row.date);
    if (month) months.add(month);
  }

  return [...months]
    .sort((a, b) => b.localeCompare(a))
    .map((value) => ({ value, label: paymentMonthLabel(value) }));
}

export function uniquePaymentMethods(
  rows: Pick<PaymentRowSource, 'method'>[]
): string[] {
  const methods = new Set<string>();

  for (const row of rows) {
    const method = String(row.method ?? '').trim();
    if (method) methods.add(method);
  }

  return [...methods].sort((a, b) => a.localeCompare(b, 'es'));
}

export function uniquePaymentCurrencies(
  rows: Pick<PaymentRowSource, 'currency'>[]
): string[] {
  const currencies = new Set<string>();

  for (const row of rows) {
    currencies.add(paymentCurrency(row.currency));
  }

  return [...currencies].sort((a, b) => a.localeCompare(b));
}

/** Mes anterior a un `YYYY-MM`; null si el mes no es válido. */
export function previousMonthOf(value: string): string | null {
  const month = paymentMonthOf(value);
  if (!month) return null;

  const [year, monthNumber] = month.split('-').map(Number);
  const index = year * 12 + (monthNumber - 1) - 1;
  const previousYear = Math.floor(index / 12);
  const previousMonth = (index % 12) + 1;

  return `${previousYear}-${String(previousMonth).padStart(2, '0')}`;
}

function buildCurrencyClosing(rows: PaymentRowSource[]): PaymentCurrencyClosing[] {
  const currencies = new Map<
    string,
    { total: number; count: number; methods: Map<string, PaymentMethodClosing> }
  >();

  for (const row of rows) {
    const currency = paymentCurrency(row.currency);
    const method = String(row.method ?? '').trim() || 'Sin método';
    const amount = Number(row.amount);
    const safeAmount = Number.isFinite(amount) ? amount : 0;

    const group = currencies.get(currency) ?? { total: 0, count: 0, methods: new Map() };
    group.total = roundMoney(group.total + safeAmount);
    group.count += 1;

    const methodGroup = group.methods.get(method) ?? { method, total: 0, count: 0 };
    methodGroup.total = roundMoney(methodGroup.total + safeAmount);
    methodGroup.count += 1;
    group.methods.set(method, methodGroup);
    currencies.set(currency, group);
  }

  return [...currencies.entries()]
    .map(([currency, group]) => ({
      currency,
      total: group.total,
      count: group.count,
      byMethod: [...group.methods.values()].sort(
        (a, b) => b.total - a.total || a.method.localeCompare(b.method, 'es')
      ),
    }))
    .sort((a, b) => b.total - a.total || a.currency.localeCompare(b.currency));
}

/**
 * Cierre de caja de un mes: totales completos por moneda y método, más la
 * comparación con el mes anterior. No aplica búsqueda ni filtros del historial.
 */
export function buildPaymentClosing(
  rows: PaymentRowSource[],
  month: string
): PaymentClosing {
  const target = paymentMonthOf(month);

  if (!target) {
    return {
      month: String(month ?? ''),
      label: paymentMonthLabel(String(month ?? '')),
      count: 0,
      byCurrency: [],
      previousMonth: null,
      previousCount: 0,
      previousByCurrency: [],
      comparison: [],
    };
  }

  const currentRows = rows.filter((row) => paymentMonthOf(row.date) === target);
  const previousMonth = previousMonthOf(target);
  const previousRows = previousMonth
    ? rows.filter((row) => paymentMonthOf(row.date) === previousMonth)
    : [];

  const byCurrency = buildCurrencyClosing(currentRows);
  const previousByCurrency = summarizePayments(previousRows).byCurrency;

  const currentTotals = new Map(byCurrency.map((item) => [item.currency, item.total]));
  const previousTotals = new Map(
    previousByCurrency.map((item) => [item.currency, item.total])
  );
  const currencies = new Set([...currentTotals.keys(), ...previousTotals.keys()]);

  const comparison: PaymentComparison[] = [...currencies]
    .map((currency) => {
      const current = roundMoney(currentTotals.get(currency) ?? 0);
      const previous = roundMoney(previousTotals.get(currency) ?? 0);
      const delta = roundMoney(current - previous);
      const percent =
        previous === 0 ? null : Math.round((delta / previous) * 1000) / 10;

      return { currency, current, previous, delta, percent };
    })
    .sort((a, b) => b.current - a.current || a.currency.localeCompare(b.currency));

  return {
    month: target,
    label: paymentMonthLabel(target),
    count: currentRows.length,
    byCurrency,
    previousMonth,
    previousCount: previousRows.length,
    previousByCurrency,
    comparison,
  };
}
