'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Flame, CheckCircle2, Utensils } from 'lucide-react';

type Mode = 'sugerido' | 'manual';

interface MacroPlan {
  targetCalories: number;
  proteinGrams: number;
  carbGrams: number;
  fatGrams: number;
  waterLitres: number;
}

const EMPTY_PLAN: MacroPlan = {
  targetCalories: 0,
  proteinGrams: 0,
  carbGrams: 0,
  fatGrams: 0,
  waterLitres: 0,
};

function calculateAge(birthDate: string): number {
  if (!birthDate) return 30;
  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return 30;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
  return Math.min(Math.max(age, 14), 90);
}

export default function NutritionPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [clientId, setClientId] = useState('');

  const [weight, setWeight] = useState(0);
  const [height, setHeight] = useState(0);
  const [age, setAge] = useState(30);
  const [gender, setGender] = useState<'M' | 'F'>('M');
  const [activityMultiplier, setActivityMultiplier] = useState(1.55);
  const [goalSurplus, setGoalSurplus] = useState(350);

  const [mode, setMode] = useState<Mode>('sugerido');
  const [manual, setManual] = useState<MacroPlan>({ ...EMPTY_PLAN });

  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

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
    const client = clients.find((c) => c.id === clientId);

    if (client) {
      setAge(calculateAge(client.birthDate));
      setGender(client.gender === 'F' ? 'F' : 'M');
    }

    Promise.all([
      fetch(`/api/anthropometrics?clientId=${clientId}`).then((r) => r.json()),
      fetch(`/api/nutrition?clientId=${clientId}`).then((r) => r.json()),
    ])
      .then(([anthroData, nutritionData]) => {
        const anthro = anthroData.anthropometrics || [];
        const latest = anthro.length > 0 ? anthro[anthro.length - 1] : null;
        if (latest) {
          if (Number(latest.weight) > 0) setWeight(Number(latest.weight));
          if (Number(latest.height) > 0) setHeight(Number(latest.height));
        }

        const plans = nutritionData.nutritionPlans || [];
        const plan = plans.length > 0 ? plans[plans.length - 1] : null;
        if (plan) {
          setMode('manual');
          setManual({
            targetCalories: Number(plan.targetCalories) || 0,
            proteinGrams: Number(plan.proteinGrams) || 0,
            carbGrams: Number(plan.carbGrams) || 0,
            fatGrams: Number(plan.fatGrams) || 0,
            waterLitres: Number(plan.waterLitres) || 0,
          });
          setNotes(plan.notes || '');
        } else {
          setMode('sugerido');
          setManual({ ...EMPTY_PLAN });
          setNotes('');
        }
      })
      .catch(() => setError('No se pudieron cargar los datos del alumno.'));
  }, [clientId, clients]);

  const suggested = useMemo(() => {
    const safeWeight = weight > 0 ? weight : 0;
    const safeHeight = height > 0 ? height : 0;
    const bmr =
      gender === 'M'
        ? 10 * safeWeight + 6.25 * safeHeight - 5 * age + 5
        : 10 * safeWeight + 6.25 * safeHeight - 5 * age - 161;
    const tdee = bmr * activityMultiplier;
    const targetCalories = Math.max(Math.round(tdee + goalSurplus), 0);
    const proteinGrams = Math.round(safeWeight * 2.2);
    const fatGrams = Math.round((targetCalories * 0.25) / 9);
    const carbGrams = Math.max(
      Math.round((targetCalories - proteinGrams * 4 - fatGrams * 9) / 4),
      0
    );
    const waterLitres = Number((safeWeight * 0.045).toFixed(1));
    return { targetCalories, proteinGrams, carbGrams, fatGrams, waterLitres };
  }, [weight, height, age, gender, activityMultiplier, goalSurplus]);

  const plan: MacroPlan = mode === 'manual' ? manual : suggested;

  const switchMode = (next: Mode) => {
    setMode(next);
    if (next === 'manual' && manual.targetCalories === 0) {
      setManual({ ...suggested });
    }
  };

  const updateManual = (key: keyof MacroPlan, value: string) => {
    setManual((current) => ({ ...current, [key]: Number(value) || 0 }));
  };

  const save = async () => {
    setMessage('');
    setError('');

    if (!clientId) {
      setError('Selecciona un alumno antes de guardar.');
      return;
    }
    if (weight <= 0 || height <= 0) {
      setError('Registra primero el peso y la talla del alumno.');
      return;
    }
    if (plan.targetCalories <= 0) {
      setError('Las calorías objetivo deben ser mayores que cero.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, ...plan, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'No se pudo guardar el plan.');
      setMessage(`Plan nutricional guardado para ${clients.find((c) => c.id === clientId)?.name ?? 'el alumno'}.`);
      if (mode === 'sugerido') {
        setManual({ ...suggested });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const totalMacroKcal = plan.proteinGrams * 4 + plan.carbGrams * 4 + plan.fatGrams * 9;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      <div className="bg-gradient-to-r from-zinc-900 via-[#18181B] to-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider mb-2">
            Nutrición Deportiva Avanzada
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">Calculadora Nutricional Mifflin-St Jeor</h1>
          <p className="text-zinc-400 text-sm">Cálculo de TMB, gasto energético total y distribución de macronutrientes.</p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-6 py-3 rounded-2xl shadow-lg shadow-[#FF5722]/30 transition text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Utensils size={18} /> {saving ? 'Guardando...' : 'Guardar Plan Nutricional'}
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Alumno</label>
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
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
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Modo de cálculo</label>
          <div className="flex gap-2">
            {(['sugerido', 'manual'] as Mode[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => switchMode(option)}
                className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-bold capitalize transition ${
                  mode === option
                    ? 'bg-[#FF5722] text-white shadow-md shadow-[#FF5722]/30'
                    : 'bg-[#18181B] text-zinc-400 border border-zinc-700 hover:text-white'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-end">
          <div className="w-full bg-[#18181B] border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-zinc-400">
            Objetivo actual: <span className="text-white font-bold">{plan.targetCalories} kcal</span>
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
          <h2 className="text-lg font-bold text-white tracking-tight">Parámetros Antropométricos</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={weight || ''}
                  onChange={(e) => setWeight(Number(e.target.value) || 0)}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Talla (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={height || ''}
                  onChange={(e) => setHeight(Number(e.target.value) || 0)}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Edad (años)</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value) || 0)}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Género</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'M' | 'F')}
                  className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
                >
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Factor de Actividad</label>
              <select
                value={activityMultiplier}
                onChange={(e) => setActivityMultiplier(Number(e.target.value))}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
              >
                <option value={1.2}>Sedentario (Poco o nada)</option>
                <option value={1.375}>Ligero (1-3 días/sem)</option>
                <option value={1.55}>Moderado (3-5 días/sem)</option>
                <option value={1.725}>Alto (6-7 días/sem)</option>
                <option value={1.9}>Atleta Pro (Entreno doble)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Objetivo Calórico</label>
              <select
                value={goalSurplus}
                onChange={(e) => setGoalSurplus(Number(e.target.value))}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
              >
                <option value={-500}>Déficit Agresivo (-500 kcal)</option>
                <option value={-250}>Déficit Moderado (-250 kcal)</option>
                <option value={0}>Mantenimiento (0 kcal)</option>
                <option value={350}>Superávit Limpio (+350 kcal)</option>
                <option value={500}>Superávit de Volumen (+500 kcal)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Notas del plan</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Preferencias, alergias, horarios..."
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF5722]"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Distribución Calórica y Macronutrientes</h2>
              <p className="text-xs text-zinc-400">
                {mode === 'manual' ? 'Valores editados manualmente.' : 'Calculado con Mifflin-St Jeor.'}
              </p>
            </div>
            <div className="bg-[#FF5722] text-white px-4 py-2 rounded-2xl font-black text-lg shadow-lg shadow-[#FF5722]/30 flex items-center gap-2">
              <Flame size={20} /> {plan.targetCalories} kcal / día
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { key: 'proteinGrams' as const, label: 'Proteínas', color: 'text-[#FF5722]', factor: 4 },
              { key: 'carbGrams' as const, label: 'Carbohidratos', color: 'text-emerald-400', factor: 4 },
              { key: 'fatGrams' as const, label: 'Grasas Saludables', color: 'text-blue-400', factor: 9 },
            ].map((macro) => {
              const grams = plan[macro.key];
              const kcal = grams * macro.factor;
              const percent = plan.targetCalories > 0 ? Math.round((kcal / plan.targetCalories) * 100) : 0;
              return (
                <div key={macro.key} className="bg-[#18181B] border border-zinc-800 p-5 rounded-2xl">
                  <p className="text-xs text-zinc-400 uppercase font-bold">{macro.label}</p>
                  {mode === 'manual' ? (
                    <input
                      type="number"
                      value={grams || ''}
                      onChange={(e) => updateManual(macro.key, e.target.value)}
                      className="w-full mt-2 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-2xl font-black text-white focus:outline-none focus:border-[#FF5722]"
                    />
                  ) : (
                    <p className="text-3xl font-black text-white mt-2">{grams} g</p>
                  )}
                  <p className={`text-xs mt-1 ${macro.color}`}>
                    {kcal} kcal ({percent}%)
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#18181B] border border-zinc-800 p-5 rounded-2xl">
              <p className="text-xs text-zinc-400 uppercase font-bold">Agua diaria recomendada</p>
              {mode === 'manual' ? (
                <input
                  type="number"
                  step="0.1"
                  value={manual.waterLitres || ''}
                  onChange={(e) => updateManual('waterLitres', e.target.value)}
                  className="w-full mt-2 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-2xl font-black text-white focus:outline-none focus:border-[#FF5722]"
                />
              ) : (
                <p className="text-3xl font-black text-white mt-2">{plan.waterLitres} L</p>
              )}
            </div>
            <div className="bg-[#18181B] border border-zinc-800 p-5 rounded-2xl">
              <p className="text-xs text-zinc-400 uppercase font-bold">Calorías por macros</p>
              <p className="text-3xl font-black text-white mt-2">{totalMacroKcal} kcal</p>
              <p className="text-xs text-zinc-400 mt-1">
                Diferencia vs objetivo: {totalMacroKcal - plan.targetCalories} kcal
              </p>
            </div>
          </div>

          <div className="bg-[#18181B] border border-zinc-800 p-6 rounded-2xl space-y-2">
            <h3 className="font-bold text-white text-base">Pautas de Hidratación y Nutrición Peri-entreno</h3>
            <ul className="space-y-2 text-sm text-zinc-300">
              <li>✓ <strong>Agua:</strong> mínimo {plan.waterLitres || 0} litros diarios distribuidos entre entrenamientos y descanso.</li>
              <li>✓ <strong>Pre-entreno:</strong> 0.4 g/kg de carbohidratos de fácil digestión + 25 g de proteína magra 90 min antes.</li>
              <li>✓ <strong>Intra-entreno:</strong> agua con electrolitos (sodio y potasio) en sesiones superiores a 60 minutos.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
