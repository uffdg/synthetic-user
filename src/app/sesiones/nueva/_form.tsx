'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { Persona } from '@/lib/types';

interface Props {
  preselectedPersonaId?: string;
}

export default function NuevaSesionForm({ preselectedPersonaId }: Props) {
  const router = useRouter();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [personaId, setPersonaId] = useState(preselectedPersonaId ?? '');
  const [url, setUrl] = useState('');
  const [tarea, setTarea] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from('personas')
      .select('*')
      .eq('activa', true)
      .order('nombre')
      .then(({ data }) => setPersonas((data ?? []) as Persona[]));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const persona = personas.find((p) => p.id === personaId);
    if (!persona) {
      setError('Seleccioná una persona');
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { data, error: err } = await supabase
      .from('sesiones')
      .insert({
        persona_id: personaId,
        persona_version: persona.version,
        persona_snapshot: persona.configuracion,
        url,
        tarea,
        status: 'pending',
      })
      .select()
      .single();

    if (err || !data) {
      setError(err?.message ?? 'Error al crear la sesión');
      setLoading(false);
      return;
    }

    router.push(`/sesiones/${data.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Persona</label>
        {personas.length === 0 && (
          <p className="text-sm text-gray-400">Cargando personas...</p>
        )}
        <div className="space-y-2">
          {personas.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPersonaId(p.id)}
              className={`w-full text-left p-3 rounded-lg border text-sm transition-colors ${
                personaId === p.id
                  ? 'border-indigo-500 bg-indigo-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900">{p.nombre}</span>
                <Badge>v{p.version}</Badge>
              </div>
              <p className="text-gray-500 text-xs mt-0.5 line-clamp-1">
                {p.descripcion}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
        <input
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tarea</label>
        <textarea
          required
          value={tarea}
          onChange={(e) => setTarea(e.target.value)}
          rows={3}
          placeholder="ej: Encontrar cómo ver mis puntos acumulados y canjear un beneficio"
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}

      <Button
        type="submit"
        disabled={loading || !personaId || !url || !tarea}
        className="w-full"
      >
        {loading ? 'Creando sesión...' : 'Comenzar sesión'}
      </Button>
    </form>
  );
}
