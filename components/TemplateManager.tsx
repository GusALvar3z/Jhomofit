'use client';

import { useState, useEffect } from 'react';
import { Copy, Plus, Trash2, X } from 'lucide-react';
import { useModalAccessibility } from '@/lib/use-modal-accessibility';

interface TemplateRow {
  id: string;
  name: string;
  type: string;
  content: string;
}

function parseContent(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function summarize(template: TemplateRow): string {
  const content = parseContent(template.content);
  if (Array.isArray(content.blocks)) {
    return `${content.blocks.length} bloque(s) de ejercicios`;
  }
  const keys = Object.keys(content);
  if (keys.length === 0) return 'Contenido vacío';
  return `Campos: ${keys.slice(0, 4).join(', ')}`;
}

export default function TemplateManager() {
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'Workout', content: '' });
  const dialogRef = useModalAccessibility<HTMLDivElement>(isModalOpen, () => {
    if (!saving) setIsModalOpen(false);
  });

  const loadTemplates = () => {
    setLoading(true);
    fetch('/api/templates')
      .then((res) => res.json())
      .then((data) => {
        setTemplates(Array.isArray(data) ? data : []);
        setError('');
      })
      .catch(() => setError('No se pudieron cargar las plantillas.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const createTemplate = async () => {
    setError('');
    if (!form.name.trim()) {
      setError('El nombre de la plantilla es obligatorio.');
      return;
    }

    let content: unknown = {};
    if (form.content.trim()) {
      try {
        content = JSON.parse(form.content);
      } catch {
        setError('El contenido debe ser JSON válido (por ejemplo: {"blocks": []}).');
        return;
      }
    }

    setSaving(true);
    const res = await fetch('/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: form.name.trim(), type: form.type, content }),
    });
    setSaving(false);

    if (res.ok) {
      setIsModalOpen(false);
      setForm({ name: '', type: 'Workout', content: '' });
      loadTemplates();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'No se pudo crear la plantilla.');
    }
  };

  const duplicateTemplate = async (template: TemplateRow) => {
    const res = await fetch('/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `${template.name} (copia)`,
        type: template.type,
        content: parseContent(template.content),
      }),
    });
    if (res.ok) loadTemplates();
    else setError('No se pudo duplicar la plantilla.');
  };

  const deleteTemplate = async (template: TemplateRow) => {
    if (!window.confirm(`¿Eliminar la plantilla "${template.name}"?`)) return;
    const res = await fetch('/api/templates', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: template.id }),
    });
    if (res.ok) loadTemplates();
    else setError('No se pudo eliminar la plantilla.');
  };

  return (
    <div className="p-8 bg-[#0F0F12] rounded-2xl border border-zinc-800 text-white">
      <div className="flex justify-between items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold">Plantillas Maestras</h2>
          <p className="text-sm text-zinc-400">
            Reutiliza rutinas y planes de nutrición guardados como JSON.
          </p>
        </div>
        <button
          onClick={() => {
            setError('');
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 bg-[#FF5722] hover:bg-[#FA541C] px-4 py-2 rounded"
        >
          <Plus size={18} /> Nueva Plantilla
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-template-title"
            tabIndex={-1}
            className="bg-zinc-900 border border-zinc-700 p-6 rounded-2xl w-full max-w-xl space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 id="new-template-title" className="text-lg font-bold">Nueva plantilla</h3>
              <button onClick={() => setIsModalOpen(false)} aria-label="Cerrar">
                <X />
              </button>
            </div>

            <label className="text-xs text-zinc-400 space-y-1 block">
              Nombre
              <input
                data-modal-initial-focus
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ej. Full Body Fuerza 4 días"
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </label>

            <label className="text-xs text-zinc-400 space-y-1 block">
              Tipo
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
              >
                <option value="Workout">Rutina / Workout</option>
                <option value="Nutrition">Nutrición</option>
              </select>
            </label>

            <label className="text-xs text-zinc-400 space-y-1 block">
              Contenido JSON (opcional)
              <textarea
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                rows={8}
                placeholder={'{\n  "blocks": [\n    { "type": "Estándar", "exerciseName": "Sentadilla", "sets": 4, "reps": 8, "rir": 2, "rest": 90 }\n  ]\n}'}
                className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white font-mono text-xs"
              />
            </label>

            <div className="flex gap-3">
              <button
                onClick={() => setIsModalOpen(false)}
                className="flex-1 bg-zinc-800 text-zinc-200 font-bold py-3 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={createTemplate}
                disabled={saving}
                className="flex-1 bg-[#FF5722] text-white font-bold py-3 rounded-xl disabled:opacity-60"
              >
                {saving ? 'Guardando...' : 'Crear plantilla'}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-zinc-400 text-sm">Cargando plantillas...</p>
      ) : templates.length === 0 ? (
        <div className="p-8 bg-zinc-900 rounded-xl border border-dashed border-zinc-700 text-center">
          <p className="text-zinc-300 font-bold mb-1">Aún no hay plantillas</p>
          <p className="text-zinc-400 text-sm">
            Crea la primera para reutilizar bloques de rutina o planes de nutrición.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templates.map((tpl) => (
            <div key={tpl.id} className="p-4 bg-zinc-900 rounded-lg border border-zinc-800">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold">{tpl.name}</h3>
                <span className="text-[10px] uppercase tracking-wider px-2 py-1 rounded bg-[#FF5722]/10 text-[#FF5722] font-bold shrink-0">
                  {tpl.type}
                </span>
              </div>
              <p className="text-zinc-400 text-sm mt-2 mb-4">{summarize(tpl)}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => duplicateTemplate(tpl)}
                  className="text-zinc-400 hover:text-white"
                  title="Duplicar plantilla"
                  aria-label={`Duplicar ${tpl.name}`}
                >
                  <Copy size={18} />
                </button>
                <button
                  onClick={() => deleteTemplate(tpl)}
                  className="text-red-500 hover:text-red-400"
                  title="Eliminar plantilla"
                  aria-label={`Eliminar ${tpl.name}`}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
