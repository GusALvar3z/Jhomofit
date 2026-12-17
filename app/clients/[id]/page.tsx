'use client';

import React, { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import {
  ArrowUpRight,
  CheckCircle2,
  Share2,
  FileText,
  AlertTriangle,
  Sparkles,
  Trash2,
  Image as ImageIcon,
  CreditCard,
  CalendarClock,
  X,
  RefreshCw,
  Download,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { calculateISAKMetrics } from '@/lib/isak-calc';
import { getCoachingSuggestion } from '@/lib/coach-algo';
import { useModalAccessibility } from '@/lib/use-modal-accessibility';
import { DiscomfortPanel } from '@/components/DiscomfortPanel';
import { SensitivePhoto, SensitiveText } from '@/components/PrivacyMode';

const PHOTO_SLOTS = [
  { key: 'front', label: 'Frente', field: 'frontUrl' },
  { key: 'back', label: 'Espalda', field: 'backUrl' },
  { key: 'profileRight', label: 'Perfil derecho', field: 'profileRightUrl' },
  { key: 'profileLeft', label: 'Perfil izquierdo', field: 'profileLeftUrl' },
] as const;

const PAYMENT_METHODS = ['Efectivo', 'Yape', 'Plin', 'Transferencia', 'Tarjeta', 'Otro'];

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatMoney(value: unknown, currency = 'PEN'): string {
  const amount = Number(value) || 0;
  const prefix = currency === 'PEN' ? 'S/' : `${currency} `;
  return `${prefix}${amount.toFixed(2)}`;
}

function formatDateLabel(value?: string | null): string {
  if (!value) return 'Sin fecha';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ClientDashboardPage() {
  const params = useParams();
  const clientId = params?.id as string;
  const [clientData, setClientData] = useState<any>(null);
  const [anthroHistory, setAnthroHistory] = useState<any[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<any[]>([]);
  const [photos, setPhotos] = useState<any[]>([]);
  const [membership, setMembership] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [importToken, setImportToken] = useState('');

  const [photoDate, setPhotoDate] = useState(() => todayISO());
  const [photoBusy, setPhotoBusy] = useState('');
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [photoError, setPhotoError] = useState('');
  const [photoNotice, setPhotoNotice] = useState('');

  const [paymentForm, setPaymentForm] = useState({
    date: todayISO(),
    amount: '',
    method: 'Efectivo',
    concept: 'Mensualidad',
    notes: '',
    markPaid: true,
  });
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentNotice, setPaymentNotice] = useState('');

  const [renewOpen, setRenewOpen] = useState(false);
  const [renewAutoOpened, setRenewAutoOpened] = useState(false);
  const [renewForm, setRenewForm] = useState({
    weeks: '12',
    amount: '',
    method: 'Efectivo',
    sessionsContracted: '',
    notes: '',
  });
  const [renewBusy, setRenewBusy] = useState(false);
  const [renewError, setRenewError] = useState('');
  const renewDialogRef = useModalAccessibility<HTMLFormElement>(renewOpen, () => {
    if (!renewBusy) setRenewOpen(false);
  });

  useEffect(() => {
    fetch('/api/clients')
      .then((res) => res.json())
      .then((data) => {
        const found = (data.clients || []).find((c: any) => c.id === clientId) || (data.clients || [])[0];
        setClientData(found);
      });

    fetch(`/api/anthropometrics?clientId=${clientId}`)
      .then((res) => res.json())
      .then((data) => setAnthroHistory(data.anthropometrics || []));

    fetch(`/api/workout-logs?clientId=${clientId}`)
      .then((res) => res.json())
      .then((data) => setWorkoutLogs(data.workoutLogs || []))
      .catch(() => setWorkoutLogs([]));

    fetch(`/api/progress-photos?clientId=${clientId}`)
      .then((res) => res.json())
      .then((data) => {
        const list = data.progressPhotos || [];
        setPhotos(list);
        if (list.length > 0) {
          setPhotoDate(list[list.length - 1].date);
        }
      })
      .catch(() => setPhotos([]));

    fetch(`/api/memberships?clientId=${clientId}`)
      .then((res) => res.json())
      .then((data) => setMembership((data.memberships || [])[0] || null))
      .catch(() => setMembership(null));

    fetch(`/api/payments?clientId=${clientId}`)
      .then((res) => res.json())
      .then((data) => setPayments(data.payments || []))
      .catch(() => setPayments([]));
  }, [clientId]);

  async function refreshPhotos() {
    const data = await fetch(`/api/progress-photos?clientId=${clientId}`)
      .then((res) => res.json())
      .catch(() => ({}));
    setPhotos(data.progressPhotos || []);
  }

  async function refreshMembership() {
    const data = await fetch(`/api/memberships?clientId=${clientId}`)
      .then((res) => res.json())
      .catch(() => ({}));
    setMembership((data.memberships || [])[0] || null);
  }

  async function refreshPayments() {
    const data = await fetch(`/api/payments?clientId=${clientId}`)
      .then((res) => res.json())
      .catch(() => ({}));
    setPayments(data.payments || []);
  }

  async function refreshClient() {
    const data = await fetch('/api/clients')
      .then((res) => res.json())
      .catch(() => ({}));
    const found = (data.clients || []).find((item: any) => item.id === clientId);
    if (found) setClientData(found);
  }

  const handlePhotoUpload = async (slot: string, file: File | null) => {
    if (!file) return;

    setPhotoError('');
    setPhotoNotice('');
    setPhotoBusy(slot);

    try {
      const form = new FormData();
      form.append('clientId', clientId);
      form.append('date', photoDate);
      form.append('slot', slot);
      form.append('file', file);

      const res = await fetch('/api/progress-photos', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo subir la foto');
      }

      await refreshPhotos();
      setPhotoInputKey((value) => value + 1);
      setPhotoNotice(`Foto actualizada para el ${formatDateLabel(photoDate)}.`);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'No se pudo subir la foto');
    } finally {
      setPhotoBusy('');
    }
  };

  const handlePhotoDelete = async (slot: string) => {
    if (!window.confirm('¿Eliminar esta foto de progreso?')) return;

    setPhotoError('');
    setPhotoNotice('');
    setPhotoBusy(slot);

    try {
      const params = new URLSearchParams({ clientId, date: photoDate, slot });
      const res = await fetch(`/api/progress-photos?${params.toString()}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo eliminar la foto');
      }

      await refreshPhotos();
      setPhotoNotice('Foto eliminada.');
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'No se pudo eliminar la foto');
    } finally {
      setPhotoBusy('');
    }
  };

  const registerPayment = async (event: FormEvent) => {
    event.preventDefault();
    setPaymentError('');
    setPaymentNotice('');

    const amount = Number(paymentForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError('Ingresa un monto mayor a cero.');
      return;
    }

    setPaymentBusy(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          date: paymentForm.date,
          amount,
          method: paymentForm.method,
          concept: paymentForm.concept,
          notes: paymentForm.notes,
          markMembershipPaid: paymentForm.markPaid,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo registrar el pago');
      }

      await Promise.all([refreshPayments(), refreshMembership(), refreshClient()]);
      setPaymentForm((current) => ({ ...current, amount: '', notes: '', date: todayISO() }));
      setPaymentNotice('Pago registrado correctamente.');
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'No se pudo registrar el pago');
    } finally {
      setPaymentBusy(false);
    }
  };

  const openRenewal = useCallback(() => {
    setRenewForm({
      weeks: String(membership?.weeks || 12),
      amount: String(membership?.fee ?? ''),
      method: 'Efectivo',
      sessionsContracted: String(membership?.sessionsContracted ?? clientData?.sessionsTotal ?? ''),
      notes: '',
    });
    setRenewError('');
    setRenewOpen(true);
  }, [membership, clientData]);

  // El panel de alertas del dashboard enlaza con ?renew=1 para abrir el
  // formulario directamente. Se limpia el parámetro al abrirlo para que
  // recargar o cerrar el diálogo no lo vuelva a mostrar.
  useEffect(() => {
    if (renewAutoOpened || !membership) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('renew') !== '1') return;

    openRenewal();
    setRenewAutoOpened(true);

    params.delete('renew');
    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}`
    );
  }, [membership, renewAutoOpened, openRenewal]);

  const renewMembership = async (event: FormEvent) => {
    event.preventDefault();
    setRenewError('');
    setPaymentNotice('');

    const weeks = Number(renewForm.weeks);
    if (!Number.isFinite(weeks) || weeks <= 0) {
      setRenewError('Indica un número de semanas válido.');
      return;
    }

    const amount = Number(renewForm.amount) || 0;
    if (amount < 0) {
      setRenewError('El monto no puede ser negativo.');
      return;
    }

    setRenewBusy(true);
    try {
      const res = await fetch('/api/memberships/renew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          weeks,
          amount,
          method: renewForm.method,
          sessionsContracted:
            renewForm.sessionsContracted === '' ? undefined : Number(renewForm.sessionsContracted),
          notes: renewForm.notes,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo renovar la membresía');
      }

      setRenewOpen(false);
      await Promise.all([refreshMembership(), refreshPayments(), refreshClient()]);
      setPaymentNotice(
        `Membresía renovada hasta el ${formatDateLabel(data.membership?.renewalDate)}.`
      );
    } catch (error) {
      setRenewError(error instanceof Error ? error.message : 'No se pudo renovar la membresía');
    } finally {
      setRenewBusy(false);
    }
  };

  const latestAnthro = anthroHistory.length > 0 ? anthroHistory[anthroHistory.length - 1] : null;
  const isak = latestAnthro
    ? calculateISAKMetrics(latestAnthro, {
        gender: clientData?.gender,
        birthDate: clientData?.birthDate,
        date: latestAnthro.date,
      })
    : null;
  const selectedPhoto = photos.find((photo) => photo.date === photoDate) ?? null;
  const photoDates = Array.from(new Set(photos.map((photo) => photo.date))).sort().reverse();
  const totalPaid = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

  const chartData = anthroHistory.map((a) => {
    const metrics = calculateISAKMetrics(a, {
      gender: clientData?.gender,
      birthDate: clientData?.birthDate,
      date: a.date,
    });
    return {
      date: new Date(a.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
      peso: a.weight,
      grasa: metrics.fatKg,
      musculo: metrics.muscleKg,
      hueso: metrics.boneKg,
      residual: metrics.residualKg,
    };
  });

  const strength = useMemo(() => {
    const groups: Record<string, { name: string; max: number; first: number; last: number; count: number }> = {};
    for (const log of workoutLogs) {
      const name = String(log.exerciseName || '').trim();
      if (!name) continue;
      if (!groups[name]) {
        groups[name] = { name, max: 0, first: Number(log.weightKg) || 0, last: Number(log.weightKg) || 0, count: 0 };
      }
      groups[name].max = Math.max(groups[name].max, Number(log.weightKg) || 0);
      groups[name].last = Number(log.weightKg) || 0;
      groups[name].count += 1;
    }
    return Object.values(groups).sort((a, b) => b.max - a.max);
  }, [workoutLogs]);

  const topStrength = strength.slice(0, 3);

  const coachAdvice = useMemo(
    () =>
      strength
        .slice(0, 2)
        .map((item) => getCoachingSuggestion(workoutLogs, item.name))
        .filter((s) => !s.includes('insuficientes')),
    [strength, workoutLogs]
  );

  if (!clientData) {
    return <div className="p-8 text-zinc-400">Cargando perfil del atleta...</div>;
  }

  const healthFlags: string[] = Array.isArray(clientData.healthFlags) ? clientData.healthFlags : [];
  const contracted = Number(membership?.sessionsContracted) || Number(clientData.sessionsTotal) || 0;
  const used = Number(membership?.sessionsUsed) || Number(clientData.sessionsCompleted) || 0;
  const remaining = Math.max(contracted - used, 0);
  const bonoPercent = contracted > 0 ? Math.min((used / contracted) * 100, 100) : 0;

  const exportHtml = async () => {
    const res = await fetch('/api/export-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: clientData.id, dayName: 'Lunes - Tren Inferior y Fuerza' }),
    });
    const htmlBlob = await res.blob();
    const url = URL.createObjectURL(htmlBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rutina_${clientData.name.replace(/\s+/g, '_')}_WhatsApp.html`;
    a.click();
  };

  const exportClientRecord = async () => {
    const response = await fetch(`/api/clients/export?clientId=${encodeURIComponent(clientData.id)}`);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      alert(data.error || 'No se pudo exportar el expediente');
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `Expediente_${clientData.name.replace(/\s+/g, '_')}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const importData = async () => {
    const res = await fetch('/api/import-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: clientData.id, token: importToken }),
    });
    if (res.ok) {
      alert('Datos importados correctamente');
      setImportToken('');
      const refreshed = await fetch(`/api/workout-logs?clientId=${clientId}`).then((r) => r.json());
      setWorkoutLogs(refreshed.workoutLogs || []);
    } else {
      alert('Error al importar');
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Import Section */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
        <h3 className="text-sm font-bold text-white mb-4">Importar resultados de WhatsApp</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={importToken}
            onChange={(e) => setImportToken(e.target.value)}
            placeholder="Pega aquí el TOKEN_DATOS..."
            aria-label="Token de datos de WhatsApp"
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-sm text-white"
          />
          <button onClick={importData} className="bg-[#FF5722] text-white font-bold px-4 py-2 rounded-xl text-sm">
            Importar
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-r from-zinc-900 via-[#18181B] to-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <SensitivePhoto
            src={clientData.avatarUrl}
            alt={clientData.name}
            className="w-24 h-24 rounded-3xl object-cover border-4 border-[#FF5722] shadow-2xl shadow-[#FF5722]/30"
          />
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider">
              Atleta Activo • Semana {clientData.currentWeek} de {clientData.totalWeeks}
            </div>
            <h1 className="text-3xl font-black text-white">{clientData.name}</h1>
            <p className="text-zinc-400 text-sm font-medium">
              Objetivo: <span className="text-white">{clientData.goal}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={exportHtml}
            className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-5 py-3 rounded-2xl shadow-lg shadow-[#FF5722]/30 transition flex items-center gap-2 text-sm"
          >
            <Share2 size={16} /> Exportar Rutina WhatsApp (.html)
          </button>
          <button
            onClick={exportClientRecord}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold px-5 py-3 rounded-2xl border border-zinc-700 transition flex items-center gap-2 text-sm"
          >
            <Download size={16} /> Expediente JSON
          </button>
          <button
            onClick={() => window.print()}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold px-5 py-3 rounded-2xl border border-zinc-700 transition flex items-center gap-2 text-sm"
          >
            <FileText size={16} /> Reporte PDF Mensual
          </button>
        </div>
      </div>

      {/* Health & Adherence Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Banderas de Salud & Lesiones</h3>
          {healthFlags.length > 0 ? (
            <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl text-xs text-amber-300 flex items-start gap-3">
              <AlertTriangle size={18} className="shrink-0 text-amber-400 mt-0.5" />
              <div className="space-y-1">
                {healthFlags.map((flag) => (
                  <p key={flag}>{flag}</p>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-xs text-emerald-300 flex items-center gap-3">
              <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
              Sin banderas de salud registradas.
            </div>
          )}
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Adherencia al Programa</h3>
          <div className="flex items-end justify-between my-2">
            <span className="text-3xl font-black text-white">{clientData.adherenceRate}%</span>
            <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
              <ArrowUpRight size={14} /> {membership?.paymentStatus || 'Seguimiento activo'}
            </span>
          </div>
          <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
            <div className="bg-[#FF5722] h-full rounded-full" style={{ width: `${clientData.adherenceRate}%` }} />
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Bono de Sesiones</h3>
          <div className="flex items-end justify-between my-2">
            <span className="text-3xl font-black text-white">
              {used} / {contracted}
            </span>
            <span className="text-xs text-[#FF5722] font-bold">{remaining} sesiones restantes</span>
          </div>
          <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
            <div className="bg-[#FF5722] h-full rounded-full" style={{ width: `${bonoPercent}%` }} />
          </div>
        </div>
      </div>

      <DiscomfortPanel clientId={clientId} consentData={clientData.consent_data} />

      {/* Coaching Smart Suggestions */}
      {coachAdvice.length > 0 && (
        <div className="bg-gradient-to-br from-indigo-900/40 to-zinc-900 border border-indigo-500/30 p-6 rounded-3xl shadow-2xl">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="text-indigo-400" size={20} />
            <h2 className="text-lg font-bold text-white tracking-tight">Coaching Inteligente JHOMOFIT</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coachAdvice.map((advice, i) => (
              <div
                key={i}
                className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl text-sm text-indigo-100 flex items-center gap-3"
              >
                <CheckCircle2 size={18} className="text-indigo-400 shrink-0" />
                {advice}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual Measurements & ISAK Evolution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Evolución de Composición Corporal</h2>
              <p className="text-xs text-zinc-400">Peso y compartimentos corporales calculados con ISAK (kg).</p>
            </div>
          </div>
          <div className="h-64 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorPeso" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f4f4f5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#f4f4f5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis dataKey="date" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="peso" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="compartimentos" orientation="right" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '12px' }}
                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    formatter={(value: any) => (value !== null && value !== undefined ? `${value} kg` : '—')}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area
                    yAxisId="peso"
                    type="monotone"
                    dataKey="peso"
                    name="Peso"
                    stroke="#f4f4f5"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorPeso)"
                  />
                  <Area
                    yAxisId="compartimentos"
                    type="monotone"
                    dataKey="musculo"
                    name="Músculo"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                  <Area
                    yAxisId="compartimentos"
                    type="monotone"
                    dataKey="grasa"
                    name="Grasa"
                    stroke="#FF5722"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                  <Area
                    yAxisId="compartimentos"
                    type="monotone"
                    dataKey="hueso"
                    name="Hueso"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                  <Area
                    yAxisId="compartimentos"
                    type="monotone"
                    dataKey="residual"
                    name="Residual"
                    stroke="#a855f7"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-400 text-sm italic">
                Sin evaluaciones antropométricas registradas.
              </div>
            )}
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between">
          <h2 className="text-lg font-bold text-white mb-4">Métricas ISAK Actuales</h2>
          {isak ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 bg-[#18181B] p-4 rounded-2xl border border-zinc-800">
                  <p className="text-xs text-zinc-400 uppercase font-bold mb-1">Masa Muscular Esquelética</p>
                  <p className="text-2xl font-black text-white">
                    {isak.muscleKg !== null ? `${isak.muscleKg.toFixed(1)} kg` : '—'}
                    {isak.musclePct !== null && (
                      <span className="text-sm font-normal text-zinc-400"> ({isak.musclePct.toFixed(1)}%)</span>
                    )}
                  </p>
                </div>
                <div className="bg-[#18181B] p-4 rounded-2xl border border-zinc-800">
                  <p className="text-xs text-zinc-400 uppercase font-bold mb-1">Masa Grasa</p>
                  <p className="text-xl font-black text-blue-400">
                    {isak.percentFat !== null ? `${isak.percentFat.toFixed(1)}%` : '—'}
                    <span className="text-sm font-normal text-zinc-400">
                      {isak.fatKg !== null ? ` (${isak.fatKg.toFixed(1)} kg)` : ''}
                    </span>
                  </p>
                </div>
                <div className="bg-[#18181B] p-4 rounded-2xl border border-zinc-800">
                  <p className="text-xs text-zinc-400 uppercase font-bold mb-1">Masa Ósea</p>
                  <p className="text-xl font-black text-violet-400">
                    {isak.boneKg !== null ? `${isak.boneKg.toFixed(1)} kg` : '—'}
                  </p>
                </div>
                <div className="bg-[#18181B] p-4 rounded-2xl border border-zinc-800">
                  <p className="text-xs text-zinc-400 uppercase font-bold mb-1">Masa Residual</p>
                  <p className="text-xl font-black text-purple-400">
                    {isak.residualKg !== null ? `${isak.residualKg.toFixed(1)} kg` : '—'}
                  </p>
                </div>
                <div className="bg-[#18181B] p-4 rounded-2xl border border-zinc-800">
                  <p className="text-xs text-zinc-400 uppercase font-bold mb-1">IMC</p>
                  <p className="text-xl font-black text-emerald-400">{isak.imc !== null ? isak.imc.toFixed(1) : '—'}</p>
                </div>
              </div>
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                Durnin-Womersley + Siri · Rocha · Lee et al. 2000 · residual por diferencia.
              </p>
              {isak.warnings.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10px] rounded-xl p-2.5 space-y-1">
                  {isak.warnings.map((warning) => (
                    <p key={warning}>• {warning}</p>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-zinc-400 text-sm italic">
              No hay datos antropométricos registrados.
            </div>
          )}
        </div>
      </div>

      {/* Progress Photos & Strength Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3 mb-1">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Fotos de Progreso</h2>
              <p className="text-xs text-zinc-400">
                Frente, espalda y perfiles. JPG, PNG o WebP hasta 8 MB.
              </p>
            </div>
            <ImageIcon className="text-[#FF5722] shrink-0" size={20} />
          </div>

          <div className="flex flex-wrap items-end gap-3 my-4">
            <label className="text-xs text-zinc-400 space-y-1">
              Fecha
              <input
                type="date"
                value={photoDate}
                max={todayISO()}
                onChange={(event) => {
                  setPhotoDate(event.target.value || todayISO());
                  setPhotoError('');
                  setPhotoNotice('');
                }}
                className="block bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
              />
            </label>
            <button
              type="button"
              onClick={() => setPhotoDate(todayISO())}
              className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"
            >
              <RefreshCw size={13} /> Hoy
            </button>
            {photoDates.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {photoDates.slice(0, 6).map((date) => (
                  <button
                    key={date}
                    type="button"
                    onClick={() => setPhotoDate(date)}
                    className={`text-[11px] font-bold px-2 py-1 rounded-lg border transition ${
                      date === photoDate
                        ? 'bg-[#FF5722]/20 border-[#FF5722] text-[#FF5722]'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    {date}
                  </button>
                ))}
              </div>
            )}
          </div>

          {photoError && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 mb-3">
              {photoError}
            </p>
          )}
          {photoNotice && (
            <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2 mb-3">
              {photoNotice}
            </p>
          )}

          <div className="grid grid-cols-2 gap-4">
            {PHOTO_SLOTS.map((slot) => {
              const url = selectedPhoto?.[slot.field] || '';

              return (
                <div
                  key={slot.key}
                  className="rounded-2xl border border-zinc-800 overflow-hidden bg-[#18181B]"
                >
                  <div className="relative h-40 bg-zinc-950">
                    {url ? (
                      <SensitivePhoto
                        src={url}
                        alt={`${slot.label} ${photoDate}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 gap-1">
                        <ImageIcon size={24} />
                        <span className="text-[11px]">Sin foto</span>
                      </div>
                    )}
                    <span className="absolute bottom-2 left-2 text-[11px] font-bold text-white bg-black/60 px-2 py-1 rounded-lg">
                      {slot.label}
                    </span>
                    {photoBusy === slot.key && (
                      <span className="absolute inset-0 bg-black/70 flex items-center justify-center text-xs font-bold text-white">
                        Subiendo...
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 p-2">
                    <label className="flex-1 cursor-pointer text-center text-[11px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg px-2 py-2 focus-within:ring-2 focus-within:ring-[#FF5722]">
                      {url ? 'Reemplazar' : 'Subir'}
                      <input
                        key={`${slot.key}-${photoInputKey}`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={Boolean(photoBusy) || clientData.consent_photos !== 1}
                        onChange={(event) => {
                          const file = event.target.files?.[0] ?? null;
                          void handlePhotoUpload(slot.key, file);
                        }}
                      />
                    </label>
                    {url && (
                      <button
                        type="button"
                        onClick={() => void handlePhotoDelete(slot.key)}
                        disabled={Boolean(photoBusy)}
                        className="text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-lg px-2 py-2 disabled:opacity-40"
                        title="Eliminar foto"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {clientData.consent_photos !== 1 && (
            <p className="text-[11px] text-amber-300 mt-4">
              El almacenamiento de fotos está deshabilitado hasta registrar el consentimiento fotográfico en la edición del alumno.
            </p>
          )}
          <p className="text-[11px] text-zinc-400 mt-4">
            Las fotos se guardan localmente y se incluyen en el “Respaldo completo (.zip)” de Seguridad ISO.
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl">
          <h2 className="text-xl font-bold text-white tracking-tight mb-2">Evolución de Fuerza</h2>
          <p className="text-xs text-zinc-400 mb-6">Carga máxima levantada (kg) por ejercicio.</p>
          {topStrength.length > 0 ? (
            <div className="space-y-4">
              {topStrength.map((item) => {
                const topMax = topStrength[0].max || 1;
                const progress = item.last - item.first;
                return (
                  <div key={item.name}>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-white">{item.name}</span>
                      <span className="text-[#FF5722]">
                        {item.max} kg {progress >= 0 ? '+' : ''}
                        {progress} kg
                      </span>
                    </div>
                    <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#FF5722] h-full rounded-full"
                        style={{ width: `${Math.min((item.max / topMax) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-zinc-400 text-sm italic border border-dashed border-zinc-800 rounded-2xl">
              Sin registros de entrenamiento todavía.
            </div>
          )}
        </div>
      </div>

      {/* Membership & Payments */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <CreditCard size={20} className="text-[#FF5722]" /> Membresía y Pagos
            </h2>
            <p className="text-xs text-zinc-400">
              Estado de la membresía, historial de cobros y renovación.
            </p>
          </div>
          <button
            type="button"
            onClick={openRenewal}
            className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-5 py-3 rounded-2xl shadow-lg shadow-[#FF5722]/30 transition flex items-center gap-2 text-sm"
          >
            <CalendarClock size={16} /> Renovar membresía
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold mb-1">Estado</p>
            <p
              className={`text-lg font-black ${
                membership?.paymentStatus === 'Pagado' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {membership?.paymentStatus || clientData.paymentStatus || 'Pendiente'}
            </p>
          </div>
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold mb-1">Vence</p>
            <p className="text-lg font-black text-white">
              {formatDateLabel(membership?.renewalDate)}
            </p>
          </div>
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold mb-1">Cuota</p>
            <p className="text-lg font-black text-[#FF5722]">
              <SensitiveText value={formatMoney(membership?.fee, membership?.currency || 'PEN')} />
            </p>
          </div>
          <div className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold mb-1">Sesiones</p>
            <p className="text-lg font-black text-white">
              {used} / {contracted}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold text-white mb-3">Historial de pagos</h3>
            {payments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-zinc-400">
                      <th className="text-left font-bold py-2 pr-3">Fecha</th>
                      <th className="text-left font-bold py-2 pr-3">Concepto</th>
                      <th className="text-left font-bold py-2 pr-3">Método</th>
                      <th className="text-left font-bold py-2 pr-3">Periodo</th>
                      <th className="text-right font-bold py-2">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment.id} className="border-t border-zinc-800">
                        <td className="py-2 pr-3 text-zinc-300 whitespace-nowrap">{payment.date}</td>
                        <td className="py-2 pr-3 text-white">{payment.concept}</td>
                        <td className="py-2 pr-3 text-zinc-400">{payment.method}</td>
                        <td className="py-2 pr-3 text-zinc-400 text-xs whitespace-nowrap">
                          {payment.periodStart && payment.periodEnd
                            ? `${payment.periodStart} → ${payment.periodEnd}`
                            : '—'}
                        </td>
                        <td className="py-2 text-right font-bold text-[#FF5722] whitespace-nowrap">
                          <SensitiveText value={formatMoney(payment.amount, payment.currency)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-zinc-400 text-sm italic border border-dashed border-zinc-800 rounded-2xl">
                Sin pagos registrados todavía.
              </div>
            )}
            <p className="text-xs text-zinc-400 mt-3">
              Total registrado: <SensitiveText className="text-zinc-300 font-bold" value={formatMoney(totalPaid, membership?.currency || 'PEN')} />
            </p>
          </div>

          <form onSubmit={registerPayment} className="bg-[#18181B] border border-zinc-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Registrar pago</h3>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-zinc-400 space-y-1">
                Fecha
                <input
                  type="date"
                  value={paymentForm.date}
                  max={todayISO()}
                  onChange={(event) =>
                    setPaymentForm((current) => ({ ...current, date: event.target.value }))
                  }
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
                />
              </label>
              <label className="text-[11px] text-zinc-400 space-y-1">
                Monto
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(event) =>
                    setPaymentForm((current) => ({ ...current, amount: event.target.value }))
                  }
                  placeholder="0.00"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
                />
              </label>
            </div>

            <label className="text-[11px] text-zinc-400 space-y-1 block">
              Método
              <select
                value={paymentForm.method}
                onChange={(event) =>
                  setPaymentForm((current) => ({ ...current, method: event.target.value }))
                }
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-[11px] text-zinc-400 space-y-1 block">
              Concepto
              <input
                value={paymentForm.concept}
                onChange={(event) =>
                  setPaymentForm((current) => ({ ...current, concept: event.target.value }))
                }
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
              />
            </label>

            <label className="text-[11px] text-zinc-400 space-y-1 block">
              Notas
              <input
                value={paymentForm.notes}
                onChange={(event) =>
                  setPaymentForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Opcional"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
              />
            </label>

            <label className="flex min-h-6 cursor-pointer items-center gap-2 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={paymentForm.markPaid}
                onChange={(event) =>
                  setPaymentForm((current) => ({ ...current, markPaid: event.target.checked }))
                }
                className="h-6 w-6 shrink-0 cursor-pointer accent-[#FF5722]"
              />
              Marcar membresía como pagada
            </label>

            {paymentError && (
              <p className="text-[11px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                {paymentError}
              </p>
            )}
            {paymentNotice && (
              <p className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
                {paymentNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={paymentBusy}
              className="w-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-bold px-4 py-2 rounded-xl text-sm disabled:opacity-50"
            >
              {paymentBusy ? 'Registrando...' : 'Guardar pago'}
            </button>
          </form>
        </div>
      </div>

      {/* Renewal modal */}
      {renewOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            ref={renewDialogRef}
            onSubmit={renewMembership}
            role="dialog"
            aria-modal="true"
            aria-labelledby="renew-membership-title"
            tabIndex={-1}
            className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-3xl p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 id="renew-membership-title" className="text-lg font-bold text-white">Renovar membresía</h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Vence actualmente el {formatDateLabel(membership?.renewalDate)}. Si sigue vigente,
                  el nuevo periodo se extiende desde esa fecha.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRenewOpen(false)}
                disabled={renewBusy}
                aria-label="Cerrar renovación de membresía"
                className="p-1 text-zinc-400 hover:text-white disabled:opacity-40"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-zinc-400 space-y-1">
                Semanas
                <input
                  data-modal-initial-focus
                  type="number"
                  min="1"
                  max="104"
                  value={renewForm.weeks}
                  onChange={(event) =>
                    setRenewForm((current) => ({ ...current, weeks: event.target.value }))
                  }
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
                />
              </label>
              <label className="text-[11px] text-zinc-400 space-y-1">
                Monto
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={renewForm.amount}
                  onChange={(event) =>
                    setRenewForm((current) => ({ ...current, amount: event.target.value }))
                  }
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
                />
              </label>
              <label className="text-[11px] text-zinc-400 space-y-1">
                Método
                <select
                  value={renewForm.method}
                  onChange={(event) =>
                    setRenewForm((current) => ({ ...current, method: event.target.value }))
                  }
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[11px] text-zinc-400 space-y-1">
                Sesiones contratadas
                <input
                  type="number"
                  min="0"
                  value={renewForm.sessionsContracted}
                  onChange={(event) =>
                    setRenewForm((current) => ({
                      ...current,
                      sessionsContracted: event.target.value,
                    }))
                  }
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
                />
              </label>
            </div>

            <label className="text-[11px] text-zinc-400 space-y-1 block mt-3">
              Notas
              <input
                value={renewForm.notes}
                onChange={(event) =>
                  setRenewForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Opcional"
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
              />
            </label>

            {renewError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 mt-3">
                {renewError}
              </p>
            )}

            <div className="flex gap-3 mt-5">
              <button
                type="button"
                onClick={() => setRenewOpen(false)}
                disabled={renewBusy}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-bold px-4 py-2 rounded-xl text-sm disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={renewBusy}
                className="flex-1 bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-4 py-2 rounded-xl text-sm disabled:opacity-50"
              >
                {renewBusy ? 'Renovando...' : 'Confirmar renovación'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
