'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Calculator, Award, CheckCircle2, History, PlusCircle, Trash2, Upload } from 'lucide-react';
import { calculateISAKMetrics } from '@/lib/isak-calc';

type FormState = Record<string, number>;

const EMPTY_FORM: FormState = {
  weight: 0,
  targetWeight: 0,
  height: 0,
  skinfoldTriceps: 0,
  skinfoldBiceps: 0,
  skinfoldSubscapular: 0,
  skinfoldSuprailiac: 0,
  skinfoldAbdominal: 0,
  skinfoldThigh: 0,
  skinfoldCalf: 0,
  skinfoldChest: 0,
  perimNeck: 0,
  perimChest: 0,
  perimArmRelaxedL: 0,
  perimArmRelaxedR: 0,
  perimArmFlexedL: 0,
  perimArmFlexedR: 0,
  perimWaist: 0,
  perimAbdomen: 0,
  perimHip: 0,
  perimThighL: 0,
  perimThighR: 0,
  perimCalfL: 0,
  perimCalfR: 0,
  perimWrist: 0,
  boneHumerus: 0,
  boneFemur: 0,
  boneBistyloid: 0,
};

interface FieldDef {
  key: keyof typeof EMPTY_FORM;
  label: string;
  step?: number;
}

function formatEvaluationDate(value: string): string {
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

const GROUPS: { title: string; hint: string; fields: FieldDef[] }[] = [
  {
    title: 'Datos básicos',
    hint: 'Peso en kg y talla en cm',
    fields: [
      { key: 'weight', label: 'Peso (kg)', step: 0.1 },
      { key: 'targetWeight', label: 'Peso objetivo (kg)', step: 0.1 },
      { key: 'height', label: 'Talla (cm)', step: 0.1 },
    ],
  },
  {
    title: 'Pliegues cutáneos',
    hint: 'Milímetros (mm)',
    fields: [
      { key: 'skinfoldTriceps', label: 'Tricipital', step: 0.1 },
      { key: 'skinfoldBiceps', label: 'Bicipital', step: 0.1 },
      { key: 'skinfoldSubscapular', label: 'Subescapular', step: 0.1 },
      { key: 'skinfoldSuprailiac', label: 'Suprailiaco', step: 0.1 },
      { key: 'skinfoldAbdominal', label: 'Abdominal', step: 0.1 },
      { key: 'skinfoldThigh', label: 'Muslo anterior', step: 0.1 },
      { key: 'skinfoldCalf', label: 'Pantorrilla', step: 0.1 },
      { key: 'skinfoldChest', label: 'Pecho', step: 0.1 },
    ],
  },
  {
    title: 'Perímetros',
    hint: 'Centímetros (cm)',
    fields: [
      { key: 'perimNeck', label: 'Cuello', step: 0.1 },
      { key: 'perimChest', label: 'Pecho', step: 0.1 },
      { key: 'perimArmRelaxedL', label: 'Brazo relajado izq.', step: 0.1 },
      { key: 'perimArmRelaxedR', label: 'Brazo relajado der.', step: 0.1 },
      { key: 'perimArmFlexedL', label: 'Brazo flexionado izq.', step: 0.1 },
      { key: 'perimArmFlexedR', label: 'Brazo flexionado der.', step: 0.1 },
      { key: 'perimWaist', label: 'Cintura', step: 0.1 },
      { key: 'perimAbdomen', label: 'Abdomen', step: 0.1 },
      { key: 'perimHip', label: 'Cadera', step: 0.1 },
      { key: 'perimThighL', label: 'Muslo izq.', step: 0.1 },
      { key: 'perimThighR', label: 'Muslo der.', step: 0.1 },
      { key: 'perimCalfL', label: 'Pantorrilla izq.', step: 0.1 },
      { key: 'perimCalfR', label: 'Pantorrilla der.', step: 0.1 },
      { key: 'perimWrist', label: 'Muñeca', step: 0.1 },
    ],
  },
  {
    title: 'Diámetros óseos',
    hint: 'Centímetros (cm)',
    fields: [
      { key: 'boneHumerus', label: 'Húmero', step: 0.1 },
      { key: 'boneFemur', label: 'Fémur', step: 0.1 },
      { key: 'boneBistyloid', label: 'Bi-estiloideo', step: 0.1 },
    ],
  },
];

export default function AnthropometryPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/clients')
      .then((res) => res.json())
      .then((data) => {
        const list = data.clients || [];
        setClients(list);
        if (list.length > 0) setClientId((current) => current || list[0].id);
      })
      .catch(() => setError('No se pudieron cargar los alumnos.'));
  }, []);

  useEffect(() => {
    if (!clientId) return;
    setMessage('');
    fetch(`/api/anthropometrics?clientId=${clientId}`)
      .then((res) => res.json())
      .then((data) => {
        const list = data.anthropometrics || [];
        setHistory(list);
        if (list.length > 0) {
          const latest = list[list.length - 1];
          const next: FormState = { ...EMPTY_FORM };
          for (const key of Object.keys(EMPTY_FORM)) {
            next[key] = Number(latest[key]) || 0;
          }
          setForm(next);
          setDate(new Date().toISOString().slice(0, 10));
        } else {
          setForm({ ...EMPTY_FORM });
          setDate(new Date().toISOString().slice(0, 10));
        }
      })
      .catch(() => setError('No se pudo cargar el historial antropométrico.'));
  }, [clientId]);

  const update = (key: keyof typeof EMPTY_FORM, value: string) => {
    setForm((current) => ({ ...current, [key]: Number(value) || 0 }));
  };

  const valid = form.weight > 0 && form.height > 0;
  const selectedClient = clients.find((client) => client.id === clientId);

  const metrics = useMemo(() => {
    if (!valid) return null;
    return calculateISAKMetrics(form, {
      gender: selectedClient?.gender,
      birthDate: selectedClient?.birthDate,
      date,
    });
  }, [form, valid, selectedClient?.gender, selectedClient?.birthDate, date]);

  const historyRows = useMemo(
    () =>
      [...history]
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .map((record) => ({
          record,
          metrics: calculateISAKMetrics(record, {
            gender: selectedClient?.gender,
            birthDate: selectedClient?.birthDate,
            date: record.date,
          }),
        })),
    [history, selectedClient?.gender, selectedClient?.birthDate]
  );

  const editingExisting = history.some((record) => record.date === date);

  const loadEvaluation = (record: any) => {
    const next: FormState = { ...EMPTY_FORM };
    for (const key of Object.keys(EMPTY_FORM)) {
      next[key] = Number(record[key]) || 0;
    }
    setForm(next);
    setDate(String(record.date));
    setError('');
    setMessage(`Editando la evaluación del ${formatEvaluationDate(record.date)}. Guarda para actualizarla.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startNewEvaluation = () => {
    setDate(new Date().toISOString().slice(0, 10));
    setError('');
    setMessage('Nueva evaluación: ajusta las mediciones y guarda.');
  };

  const removeEvaluation = async (record: any) => {
    const confirmed = window.confirm(
      `¿Eliminar la evaluación del ${formatEvaluationDate(record.date)}? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    setDeletingId(record.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch(`/api/anthropometrics?id=${encodeURIComponent(record.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'No se pudo eliminar la evaluación.');

      const refreshed = await fetch(`/api/anthropometrics?clientId=${clientId}`).then((r) => r.json());
      setHistory(refreshed.anthropometrics || []);
      setMessage('Evaluación eliminada.');
      if (record.date === date) {
        setDate(new Date().toISOString().slice(0, 10));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar.');
    } finally {
      setDeletingId('');
    }
  };

  const save = async () => {
    setMessage('');
    setError('');

    if (!clientId) {
      setError('Selecciona un alumno antes de guardar.');
      return;
    }
    if (!valid) {
      setError('El peso y la talla deben ser mayores que cero.');
      return;
    }

    setSaving(true);
    try {
      const wasEditing = history.some((record) => record.date === date);
      const res = await fetch('/api/anthropometrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, date, ...form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'No se pudo guardar la evaluación.');

      setMessage(
        wasEditing
          ? `Evaluación del ${formatEvaluationDate(date)} actualizada.`
          : `Evaluación guardada para ${clients.find((c) => c.id === clientId)?.name ?? 'el alumno'}.`
      );
      const refreshed = await fetch(`/api/anthropometrics?clientId=${clientId}`).then((r) => r.json());
      setHistory(refreshed.anthropometrics || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      <div className="bg-gradient-to-r from-zinc-900 via-[#18181B] to-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider mb-2">
            Protocolo ISAK Nivel 2
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">Evaluación Antropométrica y 4 Compartimentos</h1>
          <p className="text-zinc-400 text-sm">Cálculo automatizado de sumas de pliegues y masa corporal fraccionada.</p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-6 py-3 rounded-2xl shadow-lg shadow-[#FF5722]/30 transition text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Award size={18} /> {saving ? 'Guardando...' : editingExisting ? 'Actualizar Evaluación' : 'Guardar Evaluación'}
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Alumno</label>
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            aria-label="Alumno"
            className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
          >
            <option value="">Selecciona un alumno</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Fecha de evaluación</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Fecha de evaluación"
            className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
          />
        </div>
        <div className="flex items-end">
          <div className="w-full bg-[#18181B] border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-zinc-400">
            Evaluaciones guardadas: <span className="text-white font-bold">{history.length}</span>
          </div>
        </div>
      </div>

      {message && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm px-4 py-3 rounded-2xl">
          <CheckCircle2 size={18} /> {message}
        </div>
      )}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-3 rounded-2xl">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-6">
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Activity size={18} className="text-[#FF5722]" /> Mediciones ISAK
          </h2>

          {GROUPS.map((group) => (
            <div key={group.title} className="space-y-3 border-t border-zinc-800 pt-4 first:border-t-0 first:pt-0">
              <div>
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">{group.title}</h3>
                <p className="text-[10px] text-zinc-400">{group.hint}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {group.fields.map((field) => (
                  <div key={field.key}>
                    <span className="text-zinc-400 block mb-1">{field.label}</span>
                    <input
                      type="number"
                      step={field.step ?? 0.1}
                      value={form[field.key] === 0 ? '' : form[field.key]}
                      placeholder="0"
                      aria-label={field.label}
                      onChange={(e) => update(field.key, e.target.value)}
                      className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-[#FF5722]"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4 gap-4">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Resultados y Fraccionamiento</h2>
              <p className="text-xs text-zinc-400">Cálculos en tiempo real con los datos ingresados.</p>
            </div>
            <div className="bg-[#FF5722]/10 text-[#FF5722] px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold text-right">
              <span className="block">Suma 4 pliegues: {metrics ? metrics.sum4Skinfolds.toFixed(1) : '—'} mm</span>
              <span className="block text-[10px] font-normal text-[#FF5722]/70">Suma 6: {metrics ? metrics.sum6Skinfolds.toFixed(1) : '—'} mm</span>
            </div>
          </div>

          {metrics ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#18181B] border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-400 uppercase font-bold">Índice de Masa Corporal</p>
                  <p className="text-3xl font-black text-white mt-2">{metrics.imc !== null ? metrics.imc.toFixed(1) : '—'}</p>
                  <p className="text-xs text-emerald-400 mt-1">IMC kg/m²</p>
                </div>
                <div className="bg-[#18181B] border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-400 uppercase font-bold">Índice Cintura-Cadera</p>
                  <p className="text-3xl font-black text-white mt-2">{metrics.icc !== null ? metrics.icc.toFixed(2) : '—'}</p>
                  <p className="text-xs text-emerald-400 mt-1">ICC</p>
                </div>
                <div className="bg-[#18181B] border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-400 uppercase font-bold">% Masa Grasa</p>
                  <p className="text-3xl font-black text-[#FF5722] mt-2">
                    {metrics.percentFat !== null ? `${metrics.percentFat.toFixed(1)}%` : '—'}
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {metrics.fatKg !== null ? `${metrics.fatKg.toFixed(1)} kg de grasa` : 'Faltan pliegues'}
                  </p>
                </div>
              </div>

              <div className="bg-[#18181B] border border-zinc-800 p-6 rounded-2xl space-y-4">
                <div>
                  <h3 className="font-bold text-white text-base">Modelo Fraccionado de 4 Compartimentos</h3>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Grasa: Durnin-Womersley + Siri · Hueso: Rocha · Músculo: Lee et al. 2000 · Residual: por diferencia.
                  </p>
                </div>

                {[
                  { label: 'Masa Muscular Esquelética', kg: metrics.muscleKg, pct: metrics.musclePct, color: 'bg-emerald-500' },
                  { label: 'Masa Grasa', kg: metrics.fatKg, pct: metrics.fatPct, color: 'bg-[#FF5722]' },
                  { label: 'Masa Ósea', kg: metrics.boneKg, pct: metrics.bonePct, color: 'bg-blue-500' },
                  { label: 'Masa Residual y Visceral', kg: metrics.residualKg, pct: metrics.residualPct, color: 'bg-purple-500' },
                ].map((item) => {
                  const percent = item.pct ?? 0;
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-zinc-300">{item.label}</span>
                        <span className="text-white">
                          {item.kg !== null ? `${item.kg.toFixed(1)} kg (${percent.toFixed(1)}%)` : '—'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                        <div className={`${item.color} h-full rounded-full`} style={{ width: `${Math.min(percent, 100)}%` }} />
                      </div>
                    </div>
                  );
                })}

                {metrics.warnings.length > 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs rounded-xl p-3 space-y-1">
                    {metrics.warnings.map((warning) => (
                      <p key={warning}>• {warning}</p>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center text-zinc-400">
              <Calculator size={40} className="mb-3 text-zinc-600" />
              <p className="text-sm">Ingresa peso y talla para ver los cálculos en tiempo real.</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <History size={18} className="text-[#FF5722]" /> Historial de evaluaciones
            </h2>
            <p className="text-xs text-zinc-400">
              Carga una evaluación para editarla o elimínala si hubo un error.
            </p>
          </div>
          <button
            onClick={startNewEvaluation}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-700 transition"
          >
            <PlusCircle size={15} /> Nueva evaluación
          </button>
        </div>

        {historyRows.length === 0 ? (
          <div className="py-10 text-center text-sm text-zinc-400">
            Sin evaluaciones registradas para este alumno.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-left text-[10px] uppercase tracking-wider text-zinc-400">
                  <th className="py-3 pr-4 font-bold">Fecha</th>
                  <th className="py-3 px-3 font-bold">Peso</th>
                  <th className="py-3 px-3 font-bold">% Grasa</th>
                  <th className="py-3 px-3 font-bold">Músculo</th>
                  <th className="py-3 px-3 font-bold">Hueso</th>
                  <th className="py-3 px-3 font-bold">Residual</th>
                  <th className="py-3 px-3 font-bold">IMC</th>
                  <th className="py-3 pl-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {historyRows.map(({ record, metrics: rowMetrics }) => {
                  const isEditing = record.date === date;
                  return (
                    <tr
                      key={record.id}
                      className={`border-b border-zinc-800/60 last:border-0 ${
                        isEditing ? 'bg-[#FF5722]/5' : ''
                      }`}
                    >
                      <td className="whitespace-nowrap py-3 pr-4 font-bold text-white">
                        {formatEvaluationDate(record.date)}
                        {isEditing && (
                          <span className="ml-2 text-[9px] uppercase tracking-wider text-[#FF5722]">
                            Editando
                          </span>
                        )}
                        {rowMetrics.warnings.length > 0 && (
                          <span
                            className="ml-2 text-amber-400"
                            title={rowMetrics.warnings.join('\n')}
                          >
                            ⚠
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-zinc-300">
                        {Number(record.weight) > 0 ? `${Number(record.weight).toFixed(1)} kg` : '—'}
                      </td>
                      <td className="py-3 px-3 font-bold text-[#FF5722]">
                        {rowMetrics.percentFat !== null ? `${rowMetrics.percentFat.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-emerald-400">
                        {rowMetrics.muscleKg !== null ? `${rowMetrics.muscleKg.toFixed(1)} kg` : '—'}
                      </td>
                      <td className="py-3 px-3 text-blue-400">
                        {rowMetrics.boneKg !== null ? `${rowMetrics.boneKg.toFixed(1)} kg` : '—'}
                      </td>
                      <td className="py-3 px-3 text-purple-400">
                        {rowMetrics.residualKg !== null ? `${rowMetrics.residualKg.toFixed(1)} kg` : '—'}
                      </td>
                      <td className="py-3 px-3 text-zinc-300">
                        {rowMetrics.imc !== null ? rowMetrics.imc.toFixed(1) : '—'}
                      </td>
                      <td className="py-3 pl-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => loadEvaluation(record)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700 transition"
                          >
                            <Upload size={14} /> Cargar
                          </button>
                          <button
                            onClick={() => removeEvaluation(record)}
                            disabled={deletingId === record.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-500/20 transition disabled:opacity-50"
                          >
                            <Trash2 size={14} /> {deletingId === record.id ? 'Eliminando...' : 'Eliminar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
