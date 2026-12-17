'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Search,
  MessageCircle,
  CalendarClock,
  AlertTriangle,
  CheckCircle2,
  Users,
  X,
} from 'lucide-react';
import { SensitiveText } from '@/components/PrivacyMode';
import { RenewalStatusBadge } from '@/components/RenewalStatusBadge';
import { buildRenewalAlerts } from '@/lib/renewal-alerts';
import { buildWhatsAppReminder } from '@/lib/whatsapp';
import {
  MEMBERSHIP_FILTERS,
  filterMembershipRows,
  matchesMembershipQuery,
  membershipFilterCounts,
  type MembershipFilter,
} from '@/lib/membership-view';

interface MembershipItem {
  id: string;
  clientId: string;
  modality?: string;
  fee?: number;
  currency?: string;
  startDate?: string;
  weeks?: number;
  renewalDate?: string | null;
  paymentStatus?: string;
}

interface ClientItem {
  id: string;
  name: string;
  phone?: string | null;
}

interface StudioData {
  clients: ClientItem[];
  memberships: MembershipItem[];
  brandName: string;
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

export default function MembershipsPage() {
  const [data, setData] = useState<StudioData | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MembershipFilter>('todas');

  useEffect(() => {
    Promise.all([
      fetch('/api/clients').then((res) => res.json()),
      fetch('/api/memberships').then((res) => res.json()),
      fetch('/api/branding').then((res) => res.json()),
    ])
      .then(([clientsData, membershipsData, branding]) => {
        setData({
          clients: clientsData.clients || [],
          memberships: membershipsData.memberships || [],
          brandName: branding?.brandName || 'JHOMOFIT STUDIO',
        });
      })
      .catch(() =>
        setData({ clients: [], memberships: [], brandName: 'JHOMOFIT STUDIO' })
      );
  }, []);

  const today = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];

    const clientMap = new Map(data.clients.map((client) => [client.id, client]));

    return buildRenewalAlerts(data.memberships, today).map(
      ({ membership, days, status }) => {
        const client = clientMap.get(membership.clientId);
        return {
          membership,
          days,
          status,
          name: client?.name ?? 'Alumno',
          phone: client?.phone ?? null,
        };
      }
    );
  }, [data, today]);

  const searchedRows = useMemo(
    () => rows.filter((row) => matchesMembershipQuery(row.name, row.phone, query)),
    [rows, query]
  );
  const counts = useMemo(() => membershipFilterCounts(searchedRows), [searchedRows]);
  const visibleRows = useMemo(
    () => filterMembershipRows(searchedRows, filter),
    [searchedRows, filter]
  );

  if (!data) {
    return <div className="p-8 text-zinc-400">Cargando membresías...</div>;
  }

  const hasActiveFilters = filter !== 'todas' || query.trim() !== '';
  const clearFilters = () => {
    setFilter('todas');
    setQuery('');
  };

  const summaryCards = [
    { label: 'Total', value: counts.todas, icon: Users, tone: 'text-zinc-300' },
    { label: 'Vencidas', value: counts.vencidas, icon: AlertTriangle, tone: 'text-red-400' },
    {
      label: 'Próximos 7 días',
      value: counts.proximos7,
      icon: CalendarClock,
      tone: 'text-amber-400',
    },
    { label: 'Al día', value: counts.al_dia, icon: CheckCircle2, tone: 'text-emerald-400' },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider">
            <CreditCard size={14} /> Control de membresías
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight mt-3">Membresías</h1>
          <p className="text-zinc-400 text-sm max-w-2xl mt-1">
            Revisa vencimientos de {data.brandName}, filtra por estado y renueva o recuerda el
            pago sin salir de la lista.
          </p>
        </div>
        <p className="text-xs text-zinc-400">
          {visibleRows.length} de {rows.length} membresía{rows.length === 1 ? '' : 's'}
        </p>
      </header>

      <section aria-label="Resumen de membresías" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(({ label, value, icon: Icon, tone }) => (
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
            <p className={`text-3xl font-black mt-2 ${tone}`}>{value}</p>
          </div>
        ))}
      </section>

      <section
        aria-label="Filtros de membresías"
        className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="membership-search"
              className="block text-[11px] uppercase tracking-wider font-bold text-zinc-400 mb-1.5"
            >
              Buscar por nombre o teléfono
            </label>
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              />
              <input
                id="membership-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ej. Valentina o 988776655"
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF5722]/60"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center justify-center gap-1.5 border border-zinc-700 hover:border-zinc-500 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold px-4 py-2.5 rounded-xl text-xs transition"
            >
              <X size={14} /> Limpiar filtros
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Filtrar por estado de membresía"
          className="flex flex-wrap gap-2"
        >
          {MEMBERSHIP_FILTERS.map(({ key, label }) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={active}
                aria-label={`${label} (${counts[key]})`}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-[#FF5722] border-[#FF5722] text-white shadow-md shadow-[#FF5722]/30'
                    : 'bg-[#18181B] border-zinc-700 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-black/20 text-white' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {counts[key]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Lista de membresías" className="space-y-3">
        {visibleRows.length === 0 ? (
          <div className="bg-zinc-900 border border-dashed border-zinc-700 rounded-3xl p-10 text-center">
            <CreditCard size={28} className="mx-auto text-zinc-600" />
            <p className="text-sm font-bold text-white mt-3">
              No hay membresías que coincidan con los filtros.
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Prueba otro estado o limpia la búsqueda para ver toda la lista.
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
            {visibleRows.map(({ membership, name, phone, days, status }) => {
              const reminder = buildWhatsAppReminder({
                phone,
                clientName: name,
                renewalDate: membership.renewalDate,
                days,
                amount: membership.fee,
                currency: membership.currency,
                brandName: data.brandName,
              });

              return (
                <li
                  key={membership.id}
                  data-testid="membership-row"
                  className="bg-zinc-900 border border-zinc-800 hover:border-[#FF5722]/40 rounded-2xl px-4 py-4 transition"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-white truncate">{name}</p>
                        <RenewalStatusBadge
                          days={days}
                          status={status}
                          className="text-[10px] uppercase px-2.5 py-1"
                        />
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        {membership.modality || 'Membresía'} · Vence:{' '}
                        {formatDate(membership.renewalDate)} · Cuota:{' '}
                        <SensitiveText value={formatMoney(membership.fee, membership.currency)} />
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Teléfono: <SensitiveText value={phone || 'Sin registro'} />
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                      {reminder && (
                        <a
                          href={reminder}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Recordar renovación de ${name} por WhatsApp`}
                          className="flex items-center gap-1.5 border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold px-3 py-2 rounded-xl text-xs transition"
                        >
                          <MessageCircle size={14} /> Recordar
                        </a>
                      )}
                      <Link
                        href={`/clients/${membership.clientId}?renew=1`}
                        aria-label={`Renovar membresía de ${name}`}
                        className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-4 py-2 rounded-xl text-xs transition shadow-md shadow-[#FF5722]/30"
                      >
                        Renovar
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
