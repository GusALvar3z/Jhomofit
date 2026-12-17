'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  Search,
  Download,
  X,
  Receipt,
  CalendarDays,
  CreditCard,
  Users,
  Printer,
} from 'lucide-react';
import { SensitiveText } from '@/components/PrivacyMode';
import { QuickPaymentDialog } from '@/components/QuickPaymentDialog';
import { toCsv } from '@/lib/csv';
import {
  ALL_PAYMENT_CURRENCIES,
  ALL_PAYMENT_METHODS,
  ALL_PAYMENT_MONTHS,
  buildPaymentClosing,
  buildPaymentMonthOptions,
  filterPayments,
  paymentMonthLabel,
  sortPaymentsNewestFirst,
  summarizePayments,
  uniquePaymentCurrencies,
  uniquePaymentMethods,
} from '@/lib/payment-view';

interface PaymentItem {
  id: string;
  clientId: string;
  date: string;
  amount: number;
  currency?: string;
  method?: string;
  concept?: string;
  notes?: string;
  createdAt?: string;
}

interface ClientItem {
  id: string;
  name: string;
  phone?: string | null;
}

interface StudioData {
  clients: ClientItem[];
  payments: PaymentItem[];
  brandName: string;
}

interface PaymentRow extends PaymentItem {
  name: string;
  phone: string | null;
}

function formatMoney(value: unknown, currency = 'PEN'): string {
  const amount = Number(value) || 0;
  return `${currency === 'PEN' ? 'S/' : `${currency} `}${amount.toFixed(2)}`;
}

function formatDate(value?: string | null): string {
  if (!value) return 'Sin fecha';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatSignedMoney(value: number, currency: string): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${formatMoney(Math.abs(value), currency)}`;
}

function formatPercent(value: number | null): string {
  if (value === null) return 'Sin base previa';
  return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
}

export default function PaymentsPage() {
  const [data, setData] = useState<StudioData | null>(null);
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState(ALL_PAYMENT_MONTHS);
  const [method, setMethod] = useState(ALL_PAYMENT_METHODS);
  const [currency, setCurrency] = useState(ALL_PAYMENT_CURRENCIES);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const loadData = () => {
    Promise.all([
      fetch('/api/clients').then((res) => res.json()),
      fetch('/api/payments').then((res) => res.json()),
      fetch('/api/branding').then((res) => res.json()),
    ])
      .then(([clientsData, paymentsData, branding]) => {
        setData({
          clients: clientsData.clients || [],
          payments: paymentsData.payments || [],
          brandName: branding?.brandName || 'JHOMOFIT STUDIO',
        });
      })
      .catch(() =>
        setData({ clients: [], payments: [], brandName: 'JHOMOFIT STUDIO' })
      );
  };

  useEffect(() => {
    loadData();
  }, []);

  const rows = useMemo<PaymentRow[]>(() => {
    if (!data) return [];

    const clients = new Map(data.clients.map((client) => [client.id, client]));

    return data.payments.map((payment) => {
      const client = clients.get(payment.clientId);
      return {
        ...payment,
        name: client?.name ?? 'Alumno',
        phone: client?.phone ?? null,
      };
    });
  }, [data]);

  const visibleRows = useMemo(
    () => sortPaymentsNewestFirst(filterPayments(rows, { query, month, method, currency })),
    [rows, query, month, method, currency]
  );
  const summary = useMemo(() => summarizePayments(visibleRows), [visibleRows]);
  const monthOptions = useMemo(
    () => buildPaymentMonthOptions(data?.payments ?? []),
    [data]
  );
  const methods = useMemo(() => uniquePaymentMethods(data?.payments ?? []), [data]);
  const currencies = useMemo(
    () => uniquePaymentCurrencies(data?.payments ?? []),
    [data]
  );
  const closingMonth =
    month === ALL_PAYMENT_MONTHS ? new Date().toISOString().slice(0, 7) : month;
  const closing = useMemo(
    () => buildPaymentClosing(rows, closingMonth),
    [rows, closingMonth]
  );

  if (!data) {
    return <div className="p-8 text-zinc-400">Cargando historial de pagos...</div>;
  }

  const hasActiveFilters =
    query.trim() !== '' ||
    month !== ALL_PAYMENT_MONTHS ||
    method !== ALL_PAYMENT_METHODS ||
    currency !== ALL_PAYMENT_CURRENCIES;

  const clearFilters = () => {
    setQuery('');
    setMonth(ALL_PAYMENT_MONTHS);
    setMethod(ALL_PAYMENT_METHODS);
    setCurrency(ALL_PAYMENT_CURRENCIES);
  };

  const exportCsv = () => {
    if (visibleRows.length === 0) return;

    const header = [
      'Fecha',
      'Alumno',
      'Concepto',
      'Método',
      'Moneda',
      'Monto',
      'Notas',
    ];
    const body = visibleRows.map((row) => [
      row.date,
      row.name,
      row.concept ?? '',
      row.method ?? '',
      row.currency ?? 'PEN',
      (Number(row.amount) || 0).toFixed(2),
      row.notes ?? '',
    ]);
    const blob = new Blob([`\uFEFF${toCsv([header, ...body])}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jhomofit-pagos-${
      month === ALL_PAYMENT_MONTHS ? 'historial' : month
    }.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportClosingCsv = () => {
    const methodRows = closing.byCurrency.flatMap((group) =>
      group.byMethod.map((item) => [
        group.currency,
        item.method,
        item.count,
        item.total.toFixed(2),
      ])
    );
    const csvRows: unknown[][] = [
      ['Cierre de caja', closing.label],
      ['Mes', closing.month],
      ['Pagos del mes', closing.count],
      ['Mes anterior', closing.previousMonth ?? ''],
      ['Pagos del mes anterior', closing.previousCount],
      [],
      ['Totales por moneda'],
      ['Moneda', 'Pagos', 'Total'],
      ...closing.byCurrency.map((item) => [
        item.currency,
        item.count,
        item.total.toFixed(2),
      ]),
      [],
      ['Ingresos por método'],
      ['Moneda', 'Método', 'Pagos', 'Total'],
      ...methodRows,
      [],
      ['Comparación con el mes anterior'],
      ['Moneda', 'Total actual', 'Total anterior', 'Variación', 'Variación %'],
      ...closing.comparison.map((item) => [
        item.currency,
        item.current.toFixed(2),
        item.previous.toFixed(2),
        item.delta.toFixed(2),
        item.percent === null ? '' : item.percent.toFixed(1),
      ]),
    ];
    const blob = new Blob([`\uFEFF${toCsv(csvRows)}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jhomofit-cierre-${closing.month}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const totalLabel =
    summary.byCurrency.length === 0
      ? '—'
      : summary.byCurrency
          .map((item) => formatMoney(item.total, item.currency))
          .join(' · ');

  const summaryCards = [
    {
      label: 'Pagos filtrados',
      value: String(summary.count),
      icon: Receipt,
      tone: 'text-white',
    },
    {
      label: 'Total filtrado',
      value: totalLabel,
      icon: CreditCard,
      tone: 'text-emerald-400',
      sensitive: true,
    },
    {
      label: 'Mes activo',
      value: paymentMonthLabel(month),
      icon: CalendarDays,
      tone: 'text-amber-300',
    },
    {
      label: 'Métodos',
      value: String(uniquePaymentMethods(visibleRows).length),
      icon: Users,
      tone: 'text-zinc-300',
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <QuickPaymentDialog
        open={paymentOpen}
        clients={data.clients}
        onClose={() => setPaymentOpen(false)}
        onSaved={loadData}
      />

      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider">
            <Wallet size={14} /> Historial de cobros
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight mt-3">Pagos</h1>
          <p className="text-zinc-400 text-sm max-w-2xl mt-1">
            Revisa los cobros de {data.brandName}, filtra por mes, método o moneda y exporta
            solo lo que ves en pantalla.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPaymentOpen(true)}
            className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-md shadow-[#FF5722]/30"
          >
            Registrar pago
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={visibleRows.length === 0}
            className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-bold px-4 py-2.5 rounded-xl text-xs transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={14} /> Exportar CSV
          </button>
        </div>
      </header>

      <section aria-label="Resumen de pagos" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(({ label, value, icon: Icon, tone, sensitive }) => (
          <div
            key={label}
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider font-bold text-zinc-400">
                {label}
              </p>
              <Icon size={18} className={tone} />
            </div>
            <p className={`text-xl lg:text-2xl font-black mt-2 break-words ${tone}`}>
              {sensitive ? <SensitiveText value={value} /> : value}
            </p>
          </div>
        ))}
      </section>

      <section
        aria-label="Filtros de pagos"
        className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="sm:col-span-2 xl:col-span-1">
            <label
              htmlFor="payment-search"
              className="block text-[11px] uppercase tracking-wider font-bold text-zinc-400 mb-1.5"
            >
              Buscar por alumno, concepto o teléfono
            </label>
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              />
              <input
                id="payment-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ej. Valentina, ISAK o 988776655"
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF5722]/60"
              />
            </div>
          </div>

          <label className="block">
            <span className="block text-[11px] uppercase tracking-wider font-bold text-zinc-400 mb-1.5">
              Mes
            </span>
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FF5722]/60"
            >
              <option value={ALL_PAYMENT_MONTHS}>Todos los meses</option>
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] uppercase tracking-wider font-bold text-zinc-400 mb-1.5">
              Método
            </span>
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value)}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FF5722]/60"
            >
              <option value={ALL_PAYMENT_METHODS}>Todos los métodos</option>
              {methods.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] uppercase tracking-wider font-bold text-zinc-400 mb-1.5">
              Moneda
            </span>
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FF5722]/60"
            >
              <option value={ALL_PAYMENT_CURRENCIES}>Todas las monedas</option>
              {currencies.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-zinc-400">
            {visibleRows.length} de {rows.length} pago{rows.length === 1 ? '' : 's'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1.5 border border-zinc-700 hover:border-zinc-500 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold px-4 py-2 rounded-xl text-xs transition"
            >
              <X size={14} /> Limpiar filtros
            </button>
          )}
        </div>
      </section>

      <section aria-label="Historial de pagos" className="space-y-3">
        {visibleRows.length === 0 ? (
          <div className="bg-zinc-900 border border-dashed border-zinc-700 rounded-3xl p-10 text-center">
            <Receipt size={28} className="mx-auto text-zinc-600" />
            <p className="text-sm font-bold text-white mt-3">
              No hay pagos que coincidan con los filtros.
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Ajusta el mes, el método o la búsqueda para ver otros cobros.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-4 py-2 rounded-xl text-xs transition"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-2">
            {visibleRows.map((row) => (
              <li
                key={row.id}
                data-testid="payment-row"
                className="bg-zinc-900 border border-zinc-800 hover:border-[#FF5722]/40 rounded-2xl px-4 py-4 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-white truncate">{row.name}</p>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                        {row.method || 'Sin método'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 truncate">
                      {row.concept || 'Pago'} · {formatDate(row.date)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 sm:shrink-0">
                    <p className="text-sm font-black text-emerald-400 whitespace-nowrap">
                      <SensitiveText value={formatMoney(row.amount, row.currency)} />
                    </p>
                    <Link
                      href={`/clients/${row.clientId}`}
                      aria-label={`Ver ficha de ${row.name}`}
                      className="border border-zinc-700 hover:border-[#FF5722]/50 bg-[#18181B] hover:bg-zinc-800 text-zinc-200 font-bold px-3 py-2 rounded-xl text-xs transition"
                    >
                      Ver ficha
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        id="payment-closing"
        aria-labelledby="payment-closing-title"
        className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <h2
              id="payment-closing-title"
              className="text-xl font-black text-white flex items-center gap-2"
            >
              <Receipt size={20} className="text-[#FF5722]" /> Cierre de caja
            </h2>
            <p className="text-sm text-zinc-300 mt-2">
              {closing.label} · {closing.count} pago{closing.count === 1 ? '' : 's'}
            </p>
            <p className="text-[11px] text-zinc-400 mt-1 max-w-2xl">
              Incluye todos los cobros del mes, sin aplicar la búsqueda ni los filtros de
              método o moneda del historial.
              {month === ALL_PAYMENT_MONTHS &&
                ' Como el historial muestra todos los meses, se cierra el mes actual.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-bold px-4 py-2.5 rounded-xl text-xs transition"
            >
              <Printer size={14} /> Imprimir cierre
            </button>
            <button
              type="button"
              onClick={exportClosingCsv}
              className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-bold px-4 py-2.5 rounded-xl text-xs transition"
            >
              <Download size={14} /> Exportar resumen
            </button>
          </div>
        </div>

        {closing.count === 0 ? (
          <div className="border border-dashed border-zinc-700 rounded-2xl p-6 text-center">
            <p className="text-sm font-bold text-white">No hay pagos registrados en este mes.</p>
            <p className="text-xs text-zinc-400 mt-1">
              El comparativo siguiente conserva los movimientos del mes anterior, si existen.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {closing.byCurrency.map((group) => (
              <article
                key={group.currency}
                data-testid="closing-currency"
                className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-bold text-zinc-400">
                      Total en {group.currency}
                    </p>
                    <p className="text-2xl font-black text-emerald-400 mt-1">
                      <SensitiveText value={formatMoney(group.total, group.currency)} />
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-zinc-300 bg-zinc-800 rounded-full px-3 py-1">
                    {group.count} pago{group.count === 1 ? '' : 's'}
                  </span>
                </div>
                <table className="w-full text-xs">
                  <caption className="sr-only">
                    Ingresos por método en {group.currency} durante {closing.label}
                  </caption>
                  <thead>
                    <tr className="text-left text-zinc-500 border-b border-zinc-800">
                      <th scope="col" className="py-2 pr-3 font-bold">Método</th>
                      <th scope="col" className="py-2 px-3 font-bold text-right">Pagos</th>
                      <th scope="col" className="py-2 pl-3 font-bold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.byMethod.map((item) => (
                      <tr key={item.method} className="border-b border-zinc-800/60 last:border-0">
                        <th scope="row" className="py-2.5 pr-3 text-left font-medium text-zinc-200">
                          {item.method}
                        </th>
                        <td className="py-2.5 px-3 text-right text-zinc-400">{item.count}</td>
                        <td className="py-2.5 pl-3 text-right font-bold text-zinc-100 whitespace-nowrap">
                          <SensitiveText value={formatMoney(item.total, group.currency)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
            ))}
          </div>
        )}

        <div className="border-t border-zinc-800 pt-5">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-white">
              Comparación con {closing.previousMonth ? paymentMonthLabel(closing.previousMonth) : 'el mes anterior'}
            </h3>
            <p className="text-[11px] text-zinc-400 mt-1">
              {closing.previousCount} pago{closing.previousCount === 1 ? '' : 's'} en el mes anterior.
              La variación se calcula por separado para cada moneda.
            </p>
          </div>

          {closing.comparison.length === 0 ? (
            <p className="text-xs text-zinc-400 border border-dashed border-zinc-700 rounded-xl p-4">
              No hay movimientos en este mes ni en el anterior para comparar.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {closing.comparison.map((item) => (
                <article
                  key={item.currency}
                  data-testid="closing-comparison"
                  className="bg-[#18181B] border border-zinc-800 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <p className="text-xs font-black text-white">{item.currency}</p>
                    <p
                      className={`text-xs font-bold ${
                        item.delta > 0
                          ? 'text-emerald-400'
                          : item.delta < 0
                            ? 'text-red-400'
                            : 'text-zinc-400'
                      }`}
                    >
                      {formatPercent(item.percent)}
                    </p>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-zinc-500">Actual</dt>
                      <dd className="font-bold text-zinc-100 mt-1 whitespace-nowrap">
                        <SensitiveText value={formatMoney(item.current, item.currency)} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Anterior</dt>
                      <dd className="font-bold text-zinc-300 mt-1 whitespace-nowrap">
                        <SensitiveText value={formatMoney(item.previous, item.currency)} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Variación</dt>
                      <dd
                        className={`font-bold mt-1 whitespace-nowrap ${
                          item.delta > 0
                            ? 'text-emerald-400'
                            : item.delta < 0
                              ? 'text-red-400'
                              : 'text-zinc-300'
                        }`}
                      >
                        <SensitiveText
                          value={formatSignedMoney(item.delta, item.currency)}
                        />
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
