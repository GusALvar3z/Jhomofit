'use client';

import React, { useEffect, useState } from 'react';
import { Users, DollarSign, Activity, Award, TrendingUp, AlertTriangle, ChevronRight, Phone, PlusCircle, X, Pencil, Trash2, CreditCard, CalendarClock, Download, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useModalAccessibility } from '@/lib/use-modal-accessibility';
import { SensitivePhoto, SensitiveText } from '@/components/PrivacyMode';
import { FinancialChart } from '@/components/FinancialChart';
import { QuickPaymentDialog } from '@/components/QuickPaymentDialog';
import {
  buildRenewalAlerts,
  isUrgentRenewal,
  summarizeRenewalAlerts,
} from '@/lib/renewal-alerts';
import { buildWhatsAppReminder } from '@/lib/whatsapp';
import { RenewalStatusBadge } from '@/components/RenewalStatusBadge';

function formatMoney(value: unknown, currency = 'PEN'): string {
  const amount = Number(value) || 0;
  return `${currency === 'PEN' ? 'S/' : `${currency} `}${amount.toFixed(2)}`;
}

function formatShortDate(value?: string | null): string {
  if (!value) return 'Sin fecha';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

interface DashboardMembership {
  id: string;
  clientId: string;
  renewalDate?: string | null;
  fee?: number;
  currency?: string;
}

export default function DashboardPage() {
  const [db, setDb] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quickPaymentOpen, setQuickPaymentOpen] = useState(false);
  const [newClient, setNewClient] = useState({
    name: '',
    email: '',
    phone: '',
    goal: '',
    consent_data: 0,
    consent_photos: 0,
  });
  const [editingClient, setEditingClient] = useState<any>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const registerDialogRef = useModalAccessibility<HTMLDivElement>(isModalOpen, () => setIsModalOpen(false));
  const editDialogRef = useModalAccessibility<HTMLDivElement>(Boolean(editingClient), () => {
    if (!savingEdit) setEditingClient(null);
  });

  const loadData = () => {
    Promise.all([
      fetch('/api/clients').then((res) => res.json()),
      fetch('/api/branding').then((res) => res.json()),
      fetch('/api/memberships').then((res) => res.json()),
      fetch('/api/payments').then((res) => res.json()),
    ])
      .then(([clientsData, branding, membershipsData, paymentsData]) => {
        setDb({
          clients: clientsData.clients || [],
          branding,
          memberships: membershipsData.memberships || [],
          payments: paymentsData.payments || [],
        });
      })
      .catch(() => setDb({ clients: [], branding: null, memberships: [], payments: [] }));
  }

  useEffect(() => {
    loadData();
  }, []);

  const registerClient = async () => {
    if (!newClient.name.trim()) {
      alert('El nombre del alumno es obligatorio');
      return;
    }
    if (newClient.consent_data !== 1) {
      alert('Debes registrar el consentimiento para el tratamiento de datos');
      return;
    }

    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newClient)
    });
    if (res.ok) {
      setIsModalOpen(false);
      setNewClient({ name: '', email: '', phone: '', goal: '', consent_data: 0, consent_photos: 0 });
      loadData();
    }
  };

  const openEditClient = (client: any) => {
    setEditingClient({
      ...client,
      healthFlagsText: Array.isArray(client.healthFlags) ? client.healthFlags.join(', ') : '',
    });
  };

  const saveClientEdit = async () => {
    if (!editingClient?.name?.trim()) {
      alert('El nombre del alumno es obligatorio');
      return;
    }
    setSavingEdit(true);
    const res = await fetch('/api/clients', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...editingClient,
        healthFlags: String(editingClient.healthFlagsText || '')
          .split(',')
          .map((flag) => flag.trim())
          .filter(Boolean),
      }),
    });
    setSavingEdit(false);
    if (res.ok) {
      setEditingClient(null);
      loadData();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'No se pudo actualizar el alumno');
    }
  };

  const deleteClient = async (client: any) => {
    const confirmed = window.confirm(
      `¿Eliminar a ${client.name}? Se borrarán también su antropometría, rutinas, membresía y registros. Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    const res = await fetch('/api/clients', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: client.id }),
    });
    if (res.ok) {
      loadData();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'No se pudo eliminar el alumno');
    }
  };

  if (!db) {
    return <div className="p-8 text-zinc-400">Cargando JHOMOFIT STUDIO...</div>;
  }

  const clients = db.clients || [];
  const memberships = db.memberships || [];
  const sessionsCompleted = clients.reduce((sum: number, c: any) => sum + (Number(c.sessionsCompleted) || 0), 0);
  const sessionsTotal = clients.reduce((sum: number, c: any) => sum + (Number(c.sessionsTotal) || 0), 0);
  const adherenceAvg =
    clients.length > 0
      ? (
          clients.reduce((sum: number, c: any) => sum + (Number(c.adherenceRate) || 0), 0) / clients.length
        ).toFixed(1)
      : '0.0';
  const paidMemberships = memberships.filter(
    (m: any) => String(m.paymentStatus).toLowerCase() === 'pagado'
  ).length;
  const membershipRate =
    memberships.length > 0 ? Math.round((paidMemberships / memberships.length) * 100) : 0;

  const payments = db.payments || [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const monthPayments = payments.filter((payment: any) => String(payment.date).startsWith(monthKey));
  const monthRevenue = monthPayments.reduce((sum: number, payment: any) => sum + (Number(payment.amount) || 0), 0);
  const totalRevenue = payments.reduce((sum: number, payment: any) => sum + (Number(payment.amount) || 0), 0);
  const pendingMemberships = memberships.filter(
    (m: any) => String(m.paymentStatus).toLowerCase() !== 'pagado'
  );
  const pendingAmount = pendingMemberships.reduce((sum: number, m: any) => sum + (Number(m.fee) || 0), 0);
  const clientName = (clientId: string) =>
    clients.find((client: any) => client.id === clientId)?.name ?? 'Alumno';

  const renewalAlerts = buildRenewalAlerts<DashboardMembership>(memberships, today);
  const renewalSummary = summarizeRenewalAlerts(renewalAlerts);
  const urgentRenewals = renewalAlerts.filter(isUrgentRenewal);

  const recentPayments = [...payments]
    .sort(
      (a: any, b: any) =>
        String(b.date).localeCompare(String(a.date)) ||
        String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    )
    .slice(0, 5);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <QuickPaymentDialog
        open={quickPaymentOpen}
        clients={clients}
        onClose={() => setQuickPaymentOpen(false)}
        onSaved={loadData}
      />

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div
            ref={registerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="register-client-title"
            tabIndex={-1}
            className="bg-zinc-900 border border-zinc-700 p-8 rounded-3xl w-full max-w-md space-y-4"
          >
            <div className="flex justify-between items-center">
              <h2 id="register-client-title" className="text-white font-bold text-xl">Registrar Alumno</h2>
              <button onClick={() => setIsModalOpen(false)} aria-label="Cerrar registro de alumno"><X className="text-white" /></button>
            </div>
            <input data-modal-initial-focus placeholder="Nombre" aria-label="Nombre del alumno" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewClient({...newClient, name: e.target.value})} />
            <input placeholder="Email" aria-label="Email del alumno" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewClient({...newClient, email: e.target.value})} />
            <input placeholder="Teléfono" aria-label="Teléfono del alumno" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewClient({...newClient, phone: e.target.value})} />
            <input placeholder="Objetivo" aria-label="Objetivo del alumno" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewClient({...newClient, goal: e.target.value})} />
            <fieldset className="space-y-3 rounded-xl border border-zinc-700 p-3">
              <legend className="px-1 text-xs font-bold text-zinc-300">Consentimiento informado</legend>
              <label className="flex min-h-6 cursor-pointer items-start gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={newClient.consent_data === 1}
                  onChange={(e) => setNewClient({ ...newClient, consent_data: e.target.checked ? 1 : 0 })}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#FF5722]"
                />
                <span>Autoriza el tratamiento de datos personales, antropométricos y de salud. Obligatorio.</span>
              </label>
              <label className="flex min-h-6 cursor-pointer items-start gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={newClient.consent_photos === 1}
                  onChange={(e) => setNewClient({ ...newClient, consent_photos: e.target.checked ? 1 : 0 })}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#FF5722]"
                />
                <span>Autoriza el almacenamiento local de fotografías de progreso. Opcional.</span>
              </label>
            </fieldset>
            <button onClick={registerClient} className="w-full bg-[#FF5722] text-white font-bold py-3 rounded-xl">Registrar</button>
          </div>
        </div>
      )}

      {editingClient && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div
            ref={editDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-client-title"
            tabIndex={-1}
            className="bg-zinc-900 border border-zinc-700 p-8 rounded-3xl w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center">
              <h2 id="edit-client-title" className="text-white font-bold text-xl">Editar Alumno</h2>
              <button onClick={() => setEditingClient(null)} aria-label="Cerrar edición"><X className="text-white" /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                data-modal-initial-focus
                placeholder="Nombre"
                aria-label="Nombre del alumno"
                value={editingClient.name || ''}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
              />
              <input
                placeholder="Email"
                value={editingClient.email || ''}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
              />
              <input
                placeholder="Teléfono"
                value={editingClient.phone || ''}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })}
              />
              <input
                placeholder="Objetivo"
                value={editingClient.goal || ''}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                onChange={(e) => setEditingClient({ ...editingClient, goal: e.target.value })}
              />
              <input
                placeholder="Nivel de actividad"
                value={editingClient.activityLevel || ''}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                onChange={(e) => setEditingClient({ ...editingClient, activityLevel: e.target.value })}
              />
              <input
                placeholder="Avatar (URL)"
                value={editingClient.avatarUrl || ''}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                onChange={(e) => setEditingClient({ ...editingClient, avatarUrl: e.target.value })}
              />
              <label className="text-xs text-zinc-400 space-y-1">
                Semana actual
                <input
                  type="number"
                  min={1}
                  value={editingClient.currentWeek ?? 1}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                  onChange={(e) => setEditingClient({ ...editingClient, currentWeek: e.target.value })}
                />
              </label>
              <label className="text-xs text-zinc-400 space-y-1">
                Total de semanas
                <input
                  type="number"
                  min={1}
                  value={editingClient.totalWeeks ?? 12}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                  onChange={(e) => setEditingClient({ ...editingClient, totalWeeks: e.target.value })}
                />
              </label>
              <label className="text-xs text-zinc-400 space-y-1">
                Estado de pago
                <select
                  value={editingClient.paymentStatus || 'Pendiente'}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                  onChange={(e) => setEditingClient({ ...editingClient, paymentStatus: e.target.value })}
                >
                  <option value="Pagado">Pagado</option>
                  <option value="Por vencer">Por vencer</option>
                  <option value="Pendiente">Pendiente</option>
                </select>
              </label>
              <label className="text-xs text-zinc-400 space-y-1">
                Adherencia (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingClient.adherenceRate ?? 0}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
                  onChange={(e) => setEditingClient({ ...editingClient, adherenceRate: e.target.value })}
                />
              </label>
            </div>

            <input
              placeholder="Banderas de salud separadas por coma"
              aria-label="Banderas de salud separadas por coma"
              value={editingClient.healthFlagsText || ''}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
              onChange={(e) => setEditingClient({ ...editingClient, healthFlagsText: e.target.value })}
            />

            <fieldset className="space-y-3 rounded-xl border border-zinc-700 p-3">
              <legend className="px-1 text-xs font-bold text-zinc-300">Consentimiento informado</legend>
              <label className="flex min-h-6 cursor-pointer items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={editingClient.consent_data === 1}
                  onChange={(e) => setEditingClient({ ...editingClient, consent_data: e.target.checked ? 1 : 0 })}
                  className="h-5 w-5 shrink-0 accent-[#FF5722]"
                />
                Tratamiento de datos personales y de salud
              </label>
              <label className="flex min-h-6 cursor-pointer items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={editingClient.consent_photos === 1}
                  onChange={(e) => setEditingClient({ ...editingClient, consent_photos: e.target.checked ? 1 : 0 })}
                  className="h-5 w-5 shrink-0 accent-[#FF5722]"
                />
                Almacenamiento de fotografías de progreso
              </label>
              {editingClient.date_accepted && (
                <p className="text-[11px] text-zinc-400">
                  Registrado: {new Date(editingClient.date_accepted).toLocaleString('es-PE')}
                </p>
              )}
            </fieldset>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setEditingClient(null)}
                className="flex-1 bg-zinc-800 text-zinc-200 font-bold py-3 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={saveClientEdit}
                disabled={savingEdit}
                className="flex-1 bg-[#FF5722] text-white font-bold py-3 rounded-xl disabled:opacity-60"
              >
                {savingEdit ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-zinc-900 via-[#18181B] to-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-[#FF5722]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider">
            <Activity size={14} /> Local-First Studio Ready
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            Bienvenido, Entrenador <span className="text-[#FF5722]">{db.branding?.trainerName || 'Jhoel Moises'}</span>
          </h1>
          <p className="text-zinc-400 text-sm max-w-xl">
            Panel ejecutivo de seguimiento antropométrico ISAK, periodización y control de atletas para <strong className="text-white">{db.branding?.brandName}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/builder"
            className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-6 py-3 rounded-2xl shadow-lg shadow-[#FF5722]/30 transition flex items-center gap-2 text-sm"
          >
            Nuevo Bloque / Rutina
          </Link>
          <Link
            href="/anthropometry"
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold px-6 py-3 rounded-2xl transition flex items-center gap-2 text-sm border border-zinc-700"
          >
            Evaluar ISAK
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Atletas Activos</p>
            <p className="text-3xl font-black text-white mt-1">{clients.length}</p>
            <p className="text-xs text-emerald-400 mt-1 font-medium">{adherenceAvg}% adherencia promedio</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#FF5722]/20 flex items-center justify-center text-[#FF5722]">
            <Users size={24} />
          </div>
        </div>

        <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Sesiones Cumplidas</p>
            <p className="text-3xl font-black text-white mt-1">{sessionsCompleted} / {sessionsTotal}</p>
            <p className="text-xs text-[#FF5722] mt-1 font-medium">Alta eficiencia semanal</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#FF5722]/20 flex items-center justify-center text-[#FF5722]">
            <Award size={24} />
          </div>
        </div>

        <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Membresías Al Día</p>
            <p className="text-3xl font-black text-white mt-1">{membershipRate}%</p>
            <p className="text-xs text-emerald-400 mt-1 font-medium">{paidMemberships} de {memberships.length} pagadas</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#FF5722]/20 flex items-center justify-center text-[#FF5722]">
            <DollarSign size={24} />
          </div>
        </div>

        <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Base de Datos</p>
            <p className="text-3xl font-black text-emerald-400 mt-1">Local</p>
            <p className="text-xs text-zinc-400 mt-1 font-medium">SQLite / JSON Seguro</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
            <TrendingUp size={24} />
          </div>
        </div>
      </div>

      {/* Renewal alerts */}
      {renewalSummary.urgent > 0 && (
        <section
          aria-labelledby="renewal-alerts-title"
          className="rounded-3xl border border-red-500/30 bg-red-500/5 p-6 shadow-2xl"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <h2
                id="renewal-alerts-title"
                className="text-xl font-bold text-white tracking-tight flex items-center gap-2"
              >
                <AlertTriangle size={20} className="text-red-400" /> Renovaciones pendientes
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Membresías vencidas o que vencen en los próximos 7 días. Renueva sin salir del panel.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              {renewalSummary.overdue > 0 && (
                <span className="px-3 py-1 rounded-full bg-red-500/15 text-red-400">
                  {renewalSummary.overdue} vencida{renewalSummary.overdue === 1 ? '' : 's'}
                </span>
              )}
              {renewalSummary.today > 0 && (
                <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-400">
                  {renewalSummary.today} vence{renewalSummary.today === 1 ? '' : 'n'} hoy
                </span>
              )}
              {renewalSummary.dueSoon > 0 && (
                <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-400">
                  {renewalSummary.dueSoon} en 7 días
                </span>
              )}
            </div>
          </div>

          <ul className="mt-4 space-y-2">
            {urgentRenewals.slice(0, 4).map(({ membership, days, status }) => {
              const name = clientName(membership.clientId);
              const reminder = buildWhatsAppReminder({
                phone: clients.find((client: any) => client.id === membership.clientId)?.phone,
                clientName: name,
                renewalDate: membership.renewalDate,
                days,
                amount: membership.fee,
                currency: membership.currency,
                brandName: db.branding?.brandName,
              });

              return (
                <li
                  key={membership.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#18181B] border border-zinc-800 rounded-xl px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{name}</p>
                    <p className="text-[11px] text-zinc-400">
                      {formatShortDate(membership.renewalDate)} ·{' '}
                      <SensitiveText value={formatMoney(membership.fee, membership.currency)} /> ·{' '}
                      <RenewalStatusBadge days={days} status={status} className="px-2 py-0.5" />
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-zinc-400">
              {urgentRenewals.length > 4
                ? `y ${urgentRenewals.length - 4} más pendientes.`
                : 'Gestiona filtros y búsqueda en la vista de membresías.'}
            </p>
            <Link href="/memberships" className="text-[11px] font-bold text-[#FF5722] hover:underline">
              Ver todas las membresías
            </Link>
          </div>
        </section>
      )}

      {/* Financial Summary */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <CreditCard size={20} className="text-[#FF5722]" /> Resumen Financiero
            </h2>
            <p className="text-xs text-zinc-400">Cobros registrados y vencimientos de membresías.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-[#FF5722]/10 text-[#FF5722] px-4 py-2 rounded-xl text-sm font-black">
              <SensitiveText value={formatMoney(monthRevenue)} /> este mes
            </div>
            <button
              type="button"
              onClick={() => setQuickPaymentOpen(true)}
              className="bg-[#FF5722] hover:bg-[#F4511E] text-white px-4 py-2 rounded-xl text-xs font-bold"
            >
              Registrar pago
            </button>
            <a
              href={`/api/payments/export?month=${monthKey}`}
              download
              className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 px-4 py-2 rounded-xl text-xs font-bold"
            >
              <Download size={14} /> Exportar CSV
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
            <p className="text-[10px] uppercase font-bold text-zinc-400">Ingresos del mes</p>
            <p className="text-2xl font-black text-emerald-400 mt-1"><SensitiveText value={formatMoney(monthRevenue)} /></p>
            <p className="text-[11px] text-zinc-400 mt-1">{monthPayments.length} pago(s) registrados</p>
          </div>
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
            <p className="text-[10px] uppercase font-bold text-zinc-400">Cobrado total</p>
            <p className="text-2xl font-black text-white mt-1"><SensitiveText value={formatMoney(totalRevenue)} /></p>
            <p className="text-[11px] text-zinc-400 mt-1">{payments.length} pago(s) históricos</p>
          </div>
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
            <p className="text-[10px] uppercase font-bold text-zinc-400">Por cobrar</p>
            <p className="text-2xl font-black text-amber-400 mt-1"><SensitiveText value={formatMoney(pendingAmount)} /></p>
            <p className="text-[11px] text-zinc-400 mt-1">{pendingMemberships.length} membresía(s) pendientes</p>
          </div>
        </div>

        <FinancialChart payments={payments} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <CalendarClock size={16} className="text-[#FF5722]" /> Vencimientos
            </h3>
            {renewalAlerts.length === 0 ? (
              <p className="text-xs text-zinc-400">Sin membresías registradas.</p>
            ) : (
              <div className="space-y-2">
                {renewalAlerts.slice(0, 5).map(({ membership, days, status }) => (
                  <Link
                    key={membership.id}
                    href={`/clients/${membership.clientId}`}
                    className="flex items-center justify-between gap-3 bg-[#18181B] border border-zinc-800 hover:border-[#FF5722]/40 rounded-xl px-4 py-3 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{clientName(membership.clientId)}</p>
                      <p className="text-[11px] text-zinc-400">
                        {formatShortDate(membership.renewalDate)} · <SensitiveText value={formatMoney(membership.fee, membership.currency)} />
                      </p>
                    </div>
                    <RenewalStatusBadge
                      days={days}
                      status={status}
                      className="text-[10px] uppercase px-2.5 py-1"
                    />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign size={16} className="text-[#FF5722]" /> Pagos recientes
              </h3>
              <Link href="/payments" className="text-[11px] font-bold text-[#FF5722] hover:underline">
                Ver historial
              </Link>
            </div>
            {recentPayments.length === 0 ? (
              <div className="bg-[#18181B] border border-dashed border-zinc-800 rounded-xl p-5 text-xs text-zinc-400">
                Aún no hay pagos registrados. Regístralos desde el detalle de cada alumno.
              </div>
            ) : (
              <div className="space-y-2">
                {recentPayments.map((payment: any) => (
                  <Link
                    key={payment.id}
                    href={`/clients/${payment.clientId}`}
                    className="flex items-center justify-between gap-3 bg-[#18181B] border border-zinc-800 hover:border-[#FF5722]/40 rounded-xl px-4 py-3 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{clientName(payment.clientId)}</p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {payment.concept} · {payment.method} · {formatShortDate(payment.date)}
                      </p>
                    </div>
                    <span className="text-sm font-black text-emerald-400 whitespace-nowrap">
                      <SensitiveText value={formatMoney(payment.amount, payment.currency)} />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Client List Section */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Atletas y Alumnos Registrados</h2>
            <p className="text-xs text-zinc-400">Selecciona un alumno para ver su dashboard ejecutivo, antropometría y exportar rutinas para WhatsApp.</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-bold px-4 py-2 rounded-xl border border-zinc-700 transition flex items-center gap-2"
          >
            <PlusCircle size={16} /> Registrar Nuevo Alumno
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {clients.map((client: any) => (
            <div
              key={client.id}
              className="bg-[#18181B] border border-zinc-800 hover:border-[#FF5722]/50 p-6 rounded-2xl shadow-lg transition duration-200 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <SensitivePhoto
                      src={client.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80'}
                      alt={client.name}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#FF5722]"
                    />
                    <div>
                      <h3 className="font-extrabold text-lg text-white group-hover:text-[#FF5722] transition">
                        {client.name}
                      </h3>
                      <p className="text-xs text-zinc-400">{client.goal}</p>
                    </div>
                  </div>
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
                      client.paymentStatus === 'Pagado'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-amber-500/20 text-amber-400'
                    }`}
                  >
                    {client.paymentStatus}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 my-4 bg-zinc-900/60 p-3.5 rounded-xl border border-zinc-800/80 text-center">
                  <div>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold">Semana</p>
                    <p className="text-sm font-black text-white">{client.currentWeek} / {client.totalWeeks}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold">Adherencia</p>
                    <p className="text-sm font-black text-[#FF5722]">{client.adherenceRate}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold">Sesiones</p>
                    <p className="text-sm font-black text-white">{client.sessionsCompleted} / {client.sessionsTotal}</p>
                  </div>
                </div>

                {client.healthFlags && client.healthFlags.length > 0 && (
                  <div className="flex items-start gap-2 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl text-xs text-amber-300 mb-4">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-400" />
                    <span>{client.healthFlags[0]}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-800/80">
                <div className="flex items-center gap-2 text-xs text-zinc-400 min-w-0">
                  <span className="flex items-center gap-1 truncate"><Phone size={14} /> <SensitiveText value={client.phone || 'Sin teléfono'} /></span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => openEditClient(client)}
                    className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition"
                    title="Editar alumno"
                    aria-label={`Editar ${client.name}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => deleteClient(client)}
                    className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition"
                    title="Eliminar alumno"
                    aria-label={`Eliminar ${client.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                  <Link
                    href={`/clients/${client.id}`}
                    className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-md shadow-[#FF5722]/30"
                  >
                    Ver Dashboard <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
