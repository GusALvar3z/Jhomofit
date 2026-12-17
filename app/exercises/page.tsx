'use client';

import React, { useEffect, useState } from 'react';
import { Video, PlusCircle } from 'lucide-react';

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [isAdding, setIsAdding] = useState(false);
  const [newExercise, setNewExercise] = useState({ name: '', primaryMuscle: '', category: 'Básicos', equipment: '', instructions: '', videoUrl: '' });

  useEffect(() => {
    fetch('/api/exercises')
      .then(res => res.json())
      .then(data => setExercises(data.exercises || []))
      .catch(() => {});
  }, []);

  const addExercise = async () => {
    const res = await fetch('/api/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newExercise)
    });
    if (res.ok) {
      setExercises([...exercises, await res.json().then(d => d.exercise)]);
      setIsAdding(false);
      setNewExercise({ name: '', primaryMuscle: '', category: 'Básicos', equipment: '', instructions: '', videoUrl: '' });
    }
  };

  const filtered = exercises.filter(ex => {
    const matchSearch = ex.name.toLowerCase().includes(search.toLowerCase()) || ex.primaryMuscle.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === 'Todos' || ex.category === category;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      <div className="bg-gradient-to-r from-zinc-900 via-[#18181B] to-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider mb-2">
            Biblioteca Multimedia Profesional
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">{exercises.length}+ Ejercicios Especializados</h1>
          <p className="text-zinc-400 text-sm">Catálogo completo con biomecánica, articulación dominante y pautas técnicas para Jhomofit.</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-6 py-3 rounded-2xl shadow-lg shadow-[#FF5722]/30 transition flex items-center gap-2 text-sm"
        >
          <PlusCircle size={20} /> Crear Ejercicio
        </button>
      </div>

      {isAdding && (
        <div className="bg-zinc-900 border border-[#FF5722] p-6 rounded-3xl shadow-2xl space-y-4">
          <h2 className="text-white font-bold">Nuevo Ejercicio</h2>
          <input placeholder="Nombre" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewExercise({...newExercise, name: e.target.value})} />
          <input placeholder="Músculo Principal" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewExercise({...newExercise, primaryMuscle: e.target.value})} />
          <input placeholder="URL YouTube" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewExercise({...newExercise, videoUrl: e.target.value})} />
          <textarea placeholder="Instrucciones" className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white" onChange={e => setNewExercise({...newExercise, instructions: e.target.value})} />
          <button onClick={addExercise} className="bg-[#FF5722] text-white px-4 py-2 rounded-xl">Guardar</button>
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <input
            type="text"
            placeholder="Buscar por ejercicio, músculo o estímulo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full md:w-96 bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF5722]"
          />

          <div className="flex flex-wrap gap-2">
            {['Todos', 'Básicos', 'Máquinas', 'Auxiliares', 'Pliométricos', 'Balísticos/Potencia', 'Deporte específico/Fútbol', 'Readaptación'].map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  category === cat ? 'bg-[#FF5722] text-white shadow-md shadow-[#FF5722]/30' : 'bg-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(ex => (
            <div key={ex.id} className="bg-[#18181B] border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between hover:border-[#FF5722]/50 transition shadow-lg group">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-[#FF5722]/20 text-[#FF5722] px-2.5 py-1 rounded-lg font-bold uppercase">{ex.category}</span>
                  <span className="text-xs text-zinc-400 font-mono">{ex.joint}</span>
                </div>
                <h3 className="font-extrabold text-lg text-white group-hover:text-[#FF5722] transition">{ex.name}</h3>
                <p className="text-xs text-zinc-400"><strong>Músculo principal:</strong> {ex.primaryMuscle}</p>
                <p className="text-xs text-zinc-400 line-clamp-2">{ex.instructions}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-zinc-800 flex items-center justify-between text-xs">
                <span className="text-zinc-400">{ex.equipment}</span>
                {ex.videoUrl ? (
                    <a href={ex.videoUrl} target="_blank" className="text-[#FF5722] font-bold flex items-center gap-1 hover:underline">
                        <Video size={14} /> Ver técnica
                    </a>
                ) : (
                    <span className="text-zinc-600">Sin video</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
