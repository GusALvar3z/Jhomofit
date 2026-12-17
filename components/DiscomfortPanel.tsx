'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, HeartPulse, Trash2 } from 'lucide-react';
import { DISCOMFORT_ZONES, painSeverity, type PainSeverity } from '@/lib/discomfort';

interface DiscomfortReport {
  id: string;
  date: string;
  zone: string;
  painLevel: number;
  notes: string;
}

const SEVERITY_STYLES: Record<PainSeverity, string> = {
  low: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
  moderate: 'border-amber-500/20 bg-amber-500/10 text-amber-300',
  high: 'border-red-500/30 bg-red-500/10 text-red-300',
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function DiscomfortPanel({ clientId, consentData }: { clientId: string; consentData?: number }) {
  const [reports, setReports] = useState<DiscomfortReport[]>([]);
  const [zone, setZone] = useState<(typeof DISCOMFORT_ZONES)[number]>('Cuello');
  const [painLevel, setPainLevel] = useState(5);
  const [date, setDate] = useState(todayISO);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setReports([]);
    fetch(`/api/discomfort?clientId=${encodeURIComponent(clientId)}`)
      .then((response) => response.json())
      .then((data) => setReports(Array.isArray(data.reports) ? data.reports : []))
      .catch(() => setError('No se pudo cargar el historial de molestias.'));
  }, [clientId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/discomfort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, zone, painLevel, date, notes }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo registrar la molestia.');
      setReports((current) => [data.report as DiscomfortReport, ...current]);
      setNotes('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo registrar la molestia.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('¿Eliminar este reporte de molestia?')) return;
    const response = await fetch(`/api/discomfort?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (response.ok) setReports((current) => current.filter((report) => report.id !== id));
  };

  return (
    <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl" aria-labelledby="discomfort-title">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 id="discomfort-title" className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <HeartPulse className="text-[#FF5722]" size={20} /> Mapa de Molestias y Readaptación
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Registro preventivo por zona y escala subjetiva. No constituye un diagnóstico médico.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <form onSubmit={submit} className="space-y-4" aria-label="Registrar molestia">
          <fieldset disabled={consentData !== 1 || busy}>
            <legend className="text-xs font-bold text-zinc-300 mb-2">Zona corporal</legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DISCOMFORT_ZONES.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={zone === item}
                  onClick={() => setZone(item)}
                  className={`min-h-9 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                    zone === item
                      ? 'border-[#FF5722] bg-[#FF5722]/15 text-[#FF5722]'
                      : 'border-zinc-700 bg-[#18181B] text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <label className="text-xs text-zinc-400 space-y-1">
                Fecha
                <input
                  type="date"
                  value={date}
                  max={todayISO()}
                  onChange={(event) => setDate(event.target.value)}
                  className="block w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </label>
              <label className="text-xs text-zinc-400 space-y-1">
                Nivel de molestia: <output className="font-black text-white">{painLevel}/10</output>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={painLevel}
                  onChange={(event) => setPainLevel(Number(event.target.value))}
                  className="block w-full accent-[#FF5722]"
                />
              </label>
            </div>

            <label className="text-xs text-zinc-400 space-y-1 block mt-4">
              Notas (opcional)
              <textarea
                value={notes}
                maxLength={500}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Duración, actividad relacionada y evolución. Evita registrar diagnósticos no confirmados."
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm"
                rows={3}
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="mt-4 w-full bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-4 py-2.5 rounded-xl text-sm disabled:opacity-50"
            >
              {busy ? 'Guardando...' : 'Registrar molestia'}
            </button>
          </fieldset>
          {consentData !== 1 && (
            <p className="text-xs text-amber-300">Debes registrar el consentimiento de datos para añadir reportes.</p>
          )}
          {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
        </form>

        <div>
          <h3 className="text-sm font-bold text-white mb-3">Historial y alertas preventivas</h3>
          {reports.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-zinc-400 text-sm italic border border-dashed border-zinc-800 rounded-2xl">
              Sin molestias registradas.
            </div>
          ) : (
            <ul className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {reports.slice(0, 12).map((report) => {
                const severity = painSeverity(report.painLevel);
                return (
                  <li key={report.id} className={`border rounded-xl p-3 ${SEVERITY_STYLES[severity]}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-white">{report.zone} · {report.painLevel}/10</p>
                        <p className="text-[11px] mt-0.5">{report.date} · {severity === 'high' ? 'Priorizar valoración profesional' : severity === 'moderate' ? 'Vigilar evolución y ajustar carga' : 'Seguimiento preventivo'}</p>
                        {report.notes && <p className="text-xs text-zinc-300 mt-2">{report.notes}</p>}
                      </div>
                      {severity === 'high' && <AlertTriangle className="shrink-0" size={18} aria-label="Alerta alta" />}
                      <button
                        type="button"
                        onClick={() => void remove(report.id)}
                        aria-label={`Eliminar reporte de ${report.zone} del ${report.date}`}
                        className="p-1 text-zinc-400 hover:text-red-300"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
