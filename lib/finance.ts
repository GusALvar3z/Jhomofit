export interface PaymentMonthRow {
  date: string;
  amount: number;
  currency?: string;
}

export interface MonthlyRevenue {
  key: string;
  label: string;
  total: number;
}

export function financeMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function buildMonthlyRevenue(
  payments: PaymentMonthRow[],
  referenceDate: Date,
  numberOfMonths = 6,
  currency = 'PEN'
): MonthlyRevenue[] {
  const months = Math.min(Math.max(Math.round(numberOfMonths) || 6, 1), 24);

  return Array.from({ length: months }, (_, index) => {
    const date = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - (months - 1 - index), 1);
    const key = financeMonthKey(date);
    const total = payments
      .filter(
        (payment) =>
          String(payment.date).slice(0, 7) === key && (payment.currency || 'PEN') === currency
      )
      .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

    return {
      key,
      label: date.toLocaleDateString('es-PE', { month: 'short' }).replace('.', ''),
      total: Math.round(total * 100) / 100,
    };
  });
}
