'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useModalAccessibility } from '@/lib/use-modal-accessibility';

const METHODS = ['Efectivo', 'Yape', 'Plin', 'Transferencia', 'Tarjeta', 'Otro'];

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

interface ClientOption {
  id: string;
  name: string;
}

interface QuickPaymentDialogProps {
  open: boolean;
  clients: ClientOption[];
  onClose: () => void;
  onSaved: () => void;
}

export function QuickPaymentDialog({ open, clients, onClose, onSaved }: QuickPaymentDialogProps) {
  const [clientId, setClientId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [concept, setConcept] = useState('Mensualidad');
  const [method, setMethod] = useState('Efectivo');
  const [markPaid, setMarkPaid] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useModalAccessibility<HTMLFormElement>(open, () => {
    if (!busy) onClose();
  });

  useEffect(() => {
    if (!open) return;
    setClientId(clients[0]?.id ?? '');
    setAmount('');
    setDate(todayISO());
    setConcept('Mensualidad');
    setMethod('Efectivo');
    setMarkPaid(true);
    setError('');
  }, [open, clients]);

  if (!open) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, amount: Number(amount), date, concept, method, markMembershipPaid: markPaid }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo registrar el pago.');
      onSaved();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo registrar el pago.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <form
        ref={dialogRef}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-payment-title"
        tabIndex={-1}
        className="w-full max-w-md space-y-4 rounded-3xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="quick-payment-title" className="text-lg font-bold text-white">Registrar pago rápido</h2>
            <p className="text-xs text-zinc-400">Se guardará en el historial del alumno y en el resumen financiero.</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Cerrar pago rápido" className="p-1 text-zinc-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {clients.length === 0 ? (
          <p className="text-sm text-amber-300">Primero debes registrar un alumno.</p>
        ) : (
          <>
            <label className="block text-xs text-zinc-400 space-y-1">
              Alumno
              <select data-modal-initial-focus required value={clientId} onChange={(event) => setClientId(event.target.value)} className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-white">
                {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-zinc-400 space-y-1">
                Monto
                <input required type="number" min="0.01" step="0.01" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-white" />
              </label>
              <label className="text-xs text-zinc-400 space-y-1">
                Fecha
                <input required type="date" max={todayISO()} value={date} onChange={(event) => setDate(event.target.value)} className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-white" />
              </label>
            </div>
            <label className="block text-xs text-zinc-400 space-y-1">
              Concepto
              <input required value={concept} onChange={(event) => setConcept(event.target.value)} className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-white" />
            </label>
            <label className="block text-xs text-zinc-400 space-y-1">
              Método
              <select value={method} onChange={(event) => setMethod(event.target.value)} className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-3 py-2.5 text-white">
                {METHODS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="flex min-h-6 cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input type="checkbox" checked={markPaid} onChange={(event) => setMarkPaid(event.target.checked)} className="h-6 w-6 accent-[#FF5722]" />
              Marcar membresía como pagada
            </label>
          </>
        )}

        {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">{error}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className="flex-1 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-bold text-zinc-200">Cancelar</button>
          <button type="submit" disabled={busy || clients.length === 0} className="flex-1 rounded-xl bg-[#FF5722] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            {busy ? 'Guardando...' : 'Guardar pago'}
          </button>
        </div>
      </form>
    </div>
  );
}
