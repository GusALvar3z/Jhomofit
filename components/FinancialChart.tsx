'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { buildMonthlyRevenue, type PaymentMonthRow } from '@/lib/finance';
import { maskSensitiveValue } from '@/lib/privacy';
import { usePrivacyMode } from './PrivacyMode';

export function FinancialChart({ payments }: { payments: PaymentMonthRow[] }) {
  const { enabled } = usePrivacyMode();
  const data = buildMonthlyRevenue(payments, new Date(), 6, 'PEN');
  const money = (value: unknown) => maskSensitiveValue(`S/${(Number(value) || 0).toFixed(2)}`, enabled);

  return (
    <section aria-labelledby="monthly-revenue-title" className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
      <h3 id="monthly-revenue-title" className="text-sm font-bold text-white mb-4">
        Ingresos de los últimos 6 meses (PEN)
      </h3>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} accessibilityLayer margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
            <XAxis dataKey="label" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis
              stroke="#a1a1aa"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => (enabled ? '•••' : String(value))}
              width={48}
            />
            <Tooltip
              cursor={{ fill: '#27272a', fillOpacity: 0.45 }}
              contentStyle={{ backgroundColor: '#0F0F12', border: '1px solid #3f3f46', borderRadius: '12px' }}
              labelStyle={{ color: '#f4f4f5', fontWeight: 700 }}
              formatter={(value) => [money(value), 'Ingresos']}
            />
            <Bar dataKey="total" name="Ingresos" fill="#FF5722" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Ingresos mensuales en soles</caption>
        <thead><tr><th>Mes</th><th>Total</th></tr></thead>
        <tbody>
          {data.map((month) => (
            <tr key={month.key}><td>{month.key}</td><td>{money(month.total)}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
