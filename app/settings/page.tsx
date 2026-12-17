'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';

export default function SettingsPage() {
  const [branding, setBranding] = useState({
    brandName: 'JHOMOFIT STUDIO',
    slug: 'jhomofitapp',
    trainerName: 'Jhoel Moises',
    primaryColor: '#FF5722',
    whatsapp: '+51988776655'
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/branding')
      .then(res => res.json())
      .then(data => setBranding(data))
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/branding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(branding)
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      <div className="bg-gradient-to-r from-zinc-900 via-[#18181B] to-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF5722]/10 text-[#FF5722] text-xs font-bold uppercase tracking-wider mb-2">
            White-Label & Branding
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">Configuración de Marca Jhomofit</h1>
          <p className="text-zinc-400 text-sm">Personaliza el nombre, logo y colores de la plataforma para tus alumnos.</p>
        </div>
      </div>

      {saved && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl text-emerald-400 font-bold text-sm text-center">
          ¡Configuración guardada y aplicada en toda la plataforma con éxito!
        </div>
      )}

      <form onSubmit={handleSave} className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">Nombre de la Marca</label>
            <input
              type="text"
              value={branding.brandName}
              onChange={(e) => setBranding({ ...branding, brandName: e.target.value })}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">Nombre del Entrenador</label>
            <input
              type="text"
              value={branding.trainerName}
              onChange={(e) => setBranding({ ...branding, trainerName: e.target.value })}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">WhatsApp de Contacto</label>
            <input
              type="text"
              value={branding.whatsapp}
              onChange={(e) => setBranding({ ...branding, whatsapp: e.target.value })}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white font-bold focus:outline-none focus:border-[#FF5722]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">Color Primario Jhomofit</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={branding.primaryColor}
                onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                className="w-12 h-12 rounded-xl bg-transparent cursor-pointer border border-zinc-700"
              />
              <input
                type="text"
                value={branding.primaryColor}
                onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white font-mono font-bold focus:outline-none focus:border-[#FF5722]"
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-800 flex justify-end">
          <button
            type="submit"
            className="bg-[#FF5722] hover:bg-[#F4511E] text-white font-bold px-8 py-3.5 rounded-2xl shadow-xl shadow-[#FF5722]/30 transition flex items-center gap-2 text-sm"
          >
            <Save size={18} /> Guardar Cambios
          </button>
        </div>
      </form>
    </div>
  );
}
