import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { toCsv } from '@/lib/csv';
import { financeMonthKey } from '@/lib/finance';
import { logAction } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function validMonth(value: string): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  return year >= 2000 && year <= 2100;
}

export async function GET(request: Request) {
  const month = new URL(request.url).searchParams.get('month') || financeMonthKey(new Date());
  if (!validMonth(month)) {
    return NextResponse.json({ error: 'El mes debe tener formato YYYY-MM y ser válido.' }, { status: 400 });
  }

  const db = getDb();
  const clientNames = new Map(db.clients.map((client) => [client.id, client.name]));
  const payments = db.payments
    .filter((payment) => payment.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  const rows: unknown[][] = [[
    'Fecha',
    'Alumno',
    'Concepto',
    'Método',
    'Moneda',
    'Monto',
    'Periodo inicio',
    'Periodo fin',
    'Notas',
    'Membresía ID',
    'Pago ID',
    'Creado el',
  ]];

  for (const payment of payments) {
    rows.push([
      payment.date,
      clientNames.get(payment.clientId) || 'Alumno no encontrado',
      payment.concept,
      payment.method,
      payment.currency,
      payment.amount.toFixed(2),
      payment.periodStart,
      payment.periodEnd,
      payment.notes,
      payment.membershipId,
      payment.id,
      payment.createdAt,
    ]);
  }

  logAction('EXPORT', 'Payments', `Exportación CSV de pagos ${month}: ${payments.length} registros.`);
  return new NextResponse(`\uFEFF${toCsv(rows)}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="jhomofit-pagos-${month}.csv"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
