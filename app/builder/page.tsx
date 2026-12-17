'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Save, Layers } from 'lucide-react';

interface Block {
  id: string;
  type: string;
  exerciseId?: string;
  exerciseName: string;
  sets: number;
  reps: number;
  load: number;
  rir: number;
  rest: number;
}

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const BLOCK_TYPES = [
  'Estándar',
  'Circuito / Superserie',
  'EMOM',
  'AMRAP',
  'Check-in',
  'Descanso',
];

function newBlock(exerciseName: string, exerciseId?: string): Block {
  return {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: 'Estándar',
    exerciseId,
    exerciseName,
    sets: 4,
    reps: 10,
    load: 0,
    rir: 2,
    rest: 60,
  };
}

export default function RoutineBuilderPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [clientId, setClientId] = useState('');
  const [exercises, setExercises] = useState<any[]>([]);
  const [macrocycle, setMacrocycle] = useState<any>(null);
  const [days, setDays] = useState<any[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [focus, setFocus] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedDay, setSelectedDay] = useState('Lunes');
  const [selectedWeek, setSelectedWeek] = useState(1);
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

    fetch('/api/exercises')
      .then((res) => res.json())
      .then((data) => setExercises(data.exercises || []))
      .catch(() => setError('No se pudo cargar el catálogo de ejercicios.'));
  }, []);

  // Al cambiar de alumno, arranca en su semana actual si tiene rutina guardada;
  // si no, en la última semana con datos.
  useEffect(() => {
    if (!clientId || clients.length === 0) return;
    const client = clients.find((c) => c.id === clientId);
    if (!client) return;
    const fallbackWeek = Math.min(
      Math.max(Number(client.currentWeek) || 1, 1),
      Number(client.totalWeeks) || 12
    );

    fetch(`/api/routines?clientId=${clientId}`)
      .then((res) => res.json())
      .then((data) => {
        const weeks: number[] = (data.days || [])
          .map((day: any) => Number(day.weekNumber))
          .filter((value: number) => Number.isFinite(value) && value > 0);
        if (weeks.includes(fallbackWeek)) setSelectedWeek(fallbackWeek);
        else if (weeks.length > 0) setSelectedWeek(Math.max(...weeks));
        else setSelectedWeek(fallbackWeek);
      })
      .catch(() => setSelectedWeek(fallbackWeek));
  }, [clientId, clients]);

  // Carga la rutina del alumno para la semana seleccionada.
  useEffect(() => {
    if (!clientId) return;
    setMessage('');
    fetch(`/api/routines?clientId=${clientId}&week=${selectedWeek}`)
      .then((res) => res.json())
      .then((data) => {
        setMacrocycle(data.macrocycle || null);
        setDays(data.days || []);
      })
      .catch(() => setError('No se pudo cargar la rutina guardada.'));
  }, [clientId, selectedWeek]);

  // Al cambiar de día, precarga los bloques guardados.
  useEffect(() => {
    const day = days.find((item) => item.dayName === selectedDay);
    setFocus(day?.focus || '');
    setBlocks(
      Array.isArray(day?.blocks)
        ? day.blocks.map((block: any, index: number) => ({
            id: String(block.id ?? `blk-${selectedWeek}-${index}-${Math.random().toString(36).slice(2, 6)}`),
            type: String(block.type ?? 'Estándar'),
            exerciseId: block.exerciseId ? String(block.exerciseId) : undefined,
            exerciseName: String(block.exerciseName ?? ''),
            sets: Number(block.sets) || 0,
            reps: Number(block.reps) || 0,
            load: Number(block.load) || 0,
            rir: Number(block.rir) || 0,
            rest: Number(block.rest) || 0,
          }))
        : []
    );
  }, [days, selectedDay, selectedWeek]);

  const totalWeeks = Math.max(Number(macrocycle?.totalWeeks) || Number(clients.find((c) => c.id === clientId)?.totalWeeks) || 12, 1);

  const addExerciseToRoutine = (ex: any) => {
    setBlocks((current) => [...current, newBlock(ex.name, ex.id)]);
  };

  const addSpecialBlock = (type: string, name: string) => {
    const block = newBlock(name);
    block.type = type;
    block.sets = type === 'Descanso' ? 0 : 3;
    block.reps = type === 'Descanso' ? 0 : 12;
    block.rest = type === 'Circuito / Superserie' ? 45 : 0;
    setBlocks((current) => [...current, block]);
  };

  const updateBlock = (id: string, key: keyof Block, value: string) => {
    const isText = key === 'type' || key === 'exerciseName' || key === 'exerciseId';
    setBlocks((current) =>
      current.map((block) =>
        block.id === id
          ? { ...block, [key]: isText ? value : Number(value) || 0 }
          : block
      )
    );
  };

  const removeBlock = (id: string) => {
    setBlocks((current) => current.filter((block) => block.id !== id));
  };

  const filteredExercises = exercises.filter((ex) => {
    const name = String(ex.name || '').toLowerCase();
    const muscle = String(ex.primaryMuscle || '').toLowerCase();
    const term = search.toLowerCase();
    const matchSearch = name.includes(term) || muscle.includes(term);
    const matchCat = selectedCategory === 'Todos' || ex.category === selectedCategory;
    return matchSearch && matchCat;
  });

  const volume = useMemo(
    () => blocks.reduce((sum, block) => sum + block.sets * block.reps * block.load, 0),
    [blocks]
  );

  const save = async () => {
    setMessage('');
    setError('');

    if (!clientId) {
      setError('Selecciona un alumno antes de guardar.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          weekNumber: selectedWeek,
          dayName: selectedDay,
          focus,
          blocks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'No se pudo guardar la rutina.');

      if (data.macrocycle) setMacrocycle(data.macrocycle);
      if (data.day) {
        setDays((current) => {
          const others = current.filter((item) => item.dayName !== selectedDay);
          return [...others, data.day];
        });
      }
      setMessage(`Rutina guardada: ${selectedDay} · Semana ${selectedWeek} (${blocks.length} bloques).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const categories = ['Todos', 'Básicos', 'Máquinas', 'Auxiliares', 'Pliométricos', 'Deporte específico/Fútbol'];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      <div className="bg-gradient-to-r from-zinc-900 via-[#18181B] to-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider mb-2">
            Periodización de {totalWeeks} Semanas
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">Constructor Avanzado de Rutinas</h1>
          <p className="text-zinc-400 text-sm">Crea sesiones con el sistema de 6 elementos de bloque para Jhomofit.</p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-6 py-3 rounded-2xl shadow-lg shadow-[#FF5722]/30 transition text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Save size={18} /> {saving ? 'Guardando...' : 'Guardar Periodización'}
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[220px]">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Alumno</span>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full bg-[#18181B] border border-zinc-700 text-white font-bold px-4 py-2 rounded-xl focus:outline-none focus:border-[#FF5722]"
            >
              <option value="">Selecciona un alumno</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Semana:</span>
            <select
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(Number(e.target.value))}
              className="bg-[#18181B] border border-zinc-700 text-white font-bold px-4 py-2 rounded-xl focus:outline-none focus:border-[#FF5722]"
            >
              {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  Semana {w}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[240px]">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1">Enfoque del día</span>
            <input
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="Ej: Tren inferior — fuerza"
              className="w-full bg-[#18181B] border border-zinc-700 text-white px-4 py-2 rounded-xl focus:outline-none focus:border-[#FF5722]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          {DAYS.map((day) => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                selectedDay === day
                  ? 'bg-[#FF5722] text-white shadow-md shadow-[#FF5722]/30'
                  : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
              }`}
            >
              {day}
            </button>
          ))}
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
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-4">
          <h2 className="text-lg font-bold text-white tracking-tight">Catálogo Multimedia ({exercises.length} Ejercicios)</h2>

          <div className="space-y-3">
            <input
              type="text"
              placeholder="Buscar ejercicio o músculo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF5722]"
            />

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-[10px] px-2.5 py-1 rounded-lg font-bold transition ${
                    selectedCategory === cat ? 'bg-[#FF5722] text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {filteredExercises.map((ex) => (
              <div
                key={ex.id || ex.name}
                className="bg-[#18181B] border border-zinc-800 p-3.5 rounded-2xl flex items-center justify-between hover:border-[#FF5722]/50 transition group"
              >
                <div>
                  <span className="text-[10px] bg-[#FF5722]/20 text-[#FF5722] px-2 py-0.5 rounded font-bold uppercase">{ex.category}</span>
                  <h4 className="font-bold text-sm text-white mt-1 group-hover:text-[#FF5722] transition">{ex.name}</h4>
                  <p className="text-xs text-zinc-400">Músculo: {ex.primaryMuscle}</p>
                </div>
                <button
                  onClick={() => addExerciseToRoutine(ex)}
                  aria-label={`Agregar ${ex.name}`}
                  className="w-9 h-9 rounded-xl bg-[#FF5722]/20 text-[#FF5722] hover:bg-[#FF5722] hover:text-white flex items-center justify-center transition shrink-0"
                >
                  <Plus size={18} />
                </button>
              </div>
            ))}
            {filteredExercises.length === 0 && (
              <p className="text-xs text-zinc-400 text-center py-6">Sin resultados para la búsqueda.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Bloques: <span className="text-[#FF5722]">{selectedDay} (Semana {selectedWeek})</span>
              </h2>
              <p className="text-xs text-zinc-400">Organiza ejercicios, superseries y hábitos diarios.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                Volumen calculado: {volume.toLocaleString('es-PE')} kg
              </span>
            </div>
          </div>

          {blocks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-zinc-400">
              <Layers size={40} className="mb-3 text-zinc-600" />
              <p className="text-sm">Este día aún no tiene bloques. Agrega ejercicios desde el catálogo.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {blocks.map((block, index) => (
                <div key={block.id} className="bg-[#18181B] border border-zinc-800 p-4 rounded-2xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-[#FF5722]/20 text-[#FF5722] px-2 py-0.5 rounded font-bold">#{index + 1}</span>
                      <input
                        value={block.exerciseName}
                        onChange={(e) => updateBlock(block.id, 'exerciseName', e.target.value)}
                        className="bg-transparent text-white font-bold text-base focus:outline-none border-b border-transparent focus:border-[#FF5722] min-w-[180px]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={block.type}
                        onChange={(e) => updateBlock(block.id, 'type', e.target.value)}
                        className="bg-zinc-900 border border-zinc-700 text-zinc-300 text-xs font-bold rounded-lg px-2 py-1.5 focus:outline-none focus:border-[#FF5722]"
                      >
                        {BLOCK_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => removeBlock(block.id)}
                        aria-label="Eliminar bloque"
                        className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 flex items-center justify-center transition"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                    {[
                      { key: 'sets' as const, label: 'Series' },
                      { key: 'reps' as const, label: 'Reps' },
                      { key: 'load' as const, label: 'Carga (kg)', step: 0.5 },
                      { key: 'rir' as const, label: 'RIR' },
                      { key: 'rest' as const, label: 'Descanso (s)' },
                    ].map((field) => (
                      <label key={field.key} className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 flex flex-col">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase">{field.label}</span>
                        <input
                          type="number"
                          step={field.step ?? 1}
                          value={block[field.key] || ''}
                          onChange={(e) => updateBlock(block.id, field.key, e.target.value)}
                          className="bg-transparent text-white font-bold focus:outline-none mt-0.5"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-400">Agregar bloque especial:</span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => addSpecialBlock('Circuito / Superserie', 'Superserie')}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold px-4 py-2 rounded-xl border border-zinc-700 transition"
              >
                + Superserie
              </button>
              <button
                onClick={() => addSpecialBlock('EMOM', 'EMOM')}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold px-4 py-2 rounded-xl border border-zinc-700 transition"
              >
                + EMOM
              </button>
              <button
                onClick={() => addSpecialBlock('AMRAP', 'AMRAP')}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold px-4 py-2 rounded-xl border border-zinc-700 transition"
              >
                + AMRAP
              </button>
              <button
                onClick={() => addSpecialBlock('Check-in', 'Cuestionario de Fatiga y Sueño')}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold px-4 py-2 rounded-xl border border-zinc-700 transition"
              >
                + Check-in
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
