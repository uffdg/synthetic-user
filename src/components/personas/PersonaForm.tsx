'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Persona, PersonaConfig } from '@/lib/types';
import { Button } from '@/components/ui/Button';

interface PersonaFormProps {
  persona?: Persona;
}

const defaultConfig: PersonaConfig = {
  demografia: {
    edad: 30,
    ocupacion: '',
    ciudad: '',
    nivel_digital: 'intermedio',
  },
  comportamiento_navegacion: {
    patron: '',
    velocidad: 'normal',
    tolerancia_friccion: 'media',
    clickea_sin_leer: false,
  },
  motivaciones: [''],
  fricciones_previas: [''],
  sesgos_cognitivos: [''],
  voz_think_aloud: '',
};

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

const sectionTitle =
  'text-xs font-semibold text-gray-400 uppercase tracking-wide';

export function PersonaForm({ persona }: PersonaFormProps) {
  const router = useRouter();
  const [nombre, setNombre] = useState(persona?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(persona?.descripcion ?? '');
  const [config, setConfig] = useState<PersonaConfig>(
    persona?.configuracion ?? defaultConfig
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateDemografia<K extends keyof PersonaConfig['demografia']>(
    key: K,
    value: PersonaConfig['demografia'][K]
  ) {
    setConfig((c) => ({ ...c, demografia: { ...c.demografia, [key]: value } }));
  }

  function updateNav<K extends keyof PersonaConfig['comportamiento_navegacion']>(
    key: K,
    value: PersonaConfig['comportamiento_navegacion'][K]
  ) {
    setConfig((c) => ({
      ...c,
      comportamiento_navegacion: {
        ...c.comportamiento_navegacion,
        [key]: value,
      },
    }));
  }

  function updateList(
    field: 'motivaciones' | 'fricciones_previas' | 'sesgos_cognitivos',
    idx: number,
    value: string
  ) {
    setConfig((c) => {
      const list = [...c[field]];
      list[idx] = value;
      return { ...c, [field]: list };
    });
  }

  function addItem(
    field: 'motivaciones' | 'fricciones_previas' | 'sesgos_cognitivos'
  ) {
    setConfig((c) => ({ ...c, [field]: [...c[field], ''] }));
  }

  function removeItem(
    field: 'motivaciones' | 'fricciones_previas' | 'sesgos_cognitivos',
    idx: number
  ) {
    setConfig((c) => ({ ...c, [field]: c[field].filter((_, i) => i !== idx) }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const finalConfig: PersonaConfig = {
      ...config,
      motivaciones: config.motivaciones.filter(Boolean),
      fricciones_previas: config.fricciones_previas.filter(Boolean),
      sesgos_cognitivos: config.sesgos_cognitivos.filter(Boolean),
    };

    const supabase = createClient();

    if (persona) {
      const { error: err } = await supabase
        .from('personas')
        .update({
          nombre,
          descripcion,
          configuracion: finalConfig,
          version: persona.version + 1,
        })
        .eq('id', persona.id);

      if (err) {
        setError(err.message);
        setSaving(false);
        return;
      }
      router.push(`/personas/${persona.id}`);
      router.refresh();
    } else {
      const { data, error: err } = await supabase
        .from('personas')
        .insert({
          nombre,
          descripcion,
          configuracion: finalConfig,
          version: 1,
          activa: true,
        })
        .select()
        .single();

      if (err || !data) {
        setError(err?.message ?? 'Error al crear la persona');
        setSaving(false);
        return;
      }
      router.push(`/personas/${data.id}`);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="space-y-3">
        <h2 className={sectionTitle}>Datos básicos</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nombre
          </label>
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="ej: María — dueña de comercio"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Descripción
          </label>
          <textarea
            required
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            rows={3}
            placeholder="Descripción narrativa de quién es esta persona"
            className={inputClass}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>Demografía</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Edad
            </label>
            <input
              type="number"
              required
              min={18}
              max={80}
              value={config.demografia.edad}
              onChange={(e) =>
                updateDemografia('edad', parseInt(e.target.value))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nivel digital
            </label>
            <select
              value={config.demografia.nivel_digital}
              onChange={(e) =>
                updateDemografia(
                  'nivel_digital',
                  e.target
                    .value as PersonaConfig['demografia']['nivel_digital']
                )
              }
              className={inputClass}
            >
              <option value="basico">Básico</option>
              <option value="intermedio">Intermedio</option>
              <option value="avanzado">Avanzado</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ocupación
            </label>
            <input
              type="text"
              required
              value={config.demografia.ocupacion}
              onChange={(e) => updateDemografia('ocupacion', e.target.value)}
              placeholder="ej: Dueño de comercio"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ciudad
            </label>
            <input
              type="text"
              required
              value={config.demografia.ciudad}
              onChange={(e) => updateDemografia('ciudad', e.target.value)}
              placeholder="ej: Rosario"
              className={inputClass}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>Comportamiento de navegación</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Patrón
            </label>
            <input
              type="text"
              required
              value={config.comportamiento_navegacion.patron}
              onChange={(e) => updateNav('patron', e.target.value)}
              placeholder="ej: escanea antes de leer"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Velocidad
            </label>
            <select
              value={config.comportamiento_navegacion.velocidad}
              onChange={(e) =>
                updateNav(
                  'velocidad',
                  e.target
                    .value as PersonaConfig['comportamiento_navegacion']['velocidad']
                )
              }
              className={inputClass}
            >
              <option value="lento">Lento</option>
              <option value="normal">Normal</option>
              <option value="rápido">Rápido</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tolerancia a fricción
            </label>
            <select
              value={config.comportamiento_navegacion.tolerancia_friccion}
              onChange={(e) =>
                updateNav(
                  'tolerancia_friccion',
                  e.target
                    .value as PersonaConfig['comportamiento_navegacion']['tolerancia_friccion']
                )
              }
              className={inputClass}
            >
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>
          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              id="clickea_sin_leer"
              checked={config.comportamiento_navegacion.clickea_sin_leer}
              onChange={(e) => updateNav('clickea_sin_leer', e.target.checked)}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <label
              htmlFor="clickea_sin_leer"
              className="text-sm text-gray-700"
            >
              Clickea sin leer
            </label>
          </div>
        </div>
      </section>

      {(
        [
          ['motivaciones', 'Motivaciones'],
          ['fricciones_previas', 'Fricciones previas'],
          ['sesgos_cognitivos', 'Sesgos cognitivos'],
        ] as const
      ).map(([field, label]) => (
        <section key={field} className="space-y-3">
          <h2 className={sectionTitle}>{label}</h2>
          {config[field].map((item, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => updateList(field, idx, e.target.value)}
                placeholder={`${label.slice(0, -1)} ${idx + 1}`}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {config[field].length > 1 && (
                <button
                  type="button"
                  onClick={() => removeItem(field, idx)}
                  className="px-2 text-gray-300 hover:text-red-500 transition-colors text-lg leading-none"
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => addItem(field)}
            className="text-sm text-indigo-600 hover:text-indigo-800"
          >
            + Agregar
          </button>
        </section>
      ))}

      <section className="space-y-3">
        <h2 className={sectionTitle}>Voz del think-aloud</h2>
        <textarea
          required
          value={config.voz_think_aloud}
          onChange={(e) =>
            setConfig((c) => ({ ...c, voz_think_aloud: e.target.value }))
          }
          rows={2}
          placeholder="ej: directo, impaciente, usa lenguaje coloquial rioplatense"
          className={inputClass}
        />
      </section>

      <div className="flex gap-3 pt-4 border-t border-gray-200">
        <Button type="submit" disabled={saving}>
          {saving
            ? 'Guardando...'
            : persona
            ? 'Guardar cambios'
            : 'Crear persona'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.back()}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
