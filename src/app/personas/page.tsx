import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { PersonaCard } from '@/components/personas/PersonaCard';
import { Button } from '@/components/ui/Button';
import type { Persona } from '@/lib/types';

export default async function PersonasPage() {
  const supabase = await createClient();
  const { data: personas, error } = await supabase
    .from('personas')
    .select('*')
    .eq('activa', true)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Personas</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Perfiles sintéticos para usability testing
          </p>
        </div>
        <Link href="/personas/nueva">
          <Button>Nueva persona</Button>
        </Link>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error.message}
        </div>
      )}

      {personas && personas.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm">No hay personas todavía.</p>
          <Link
            href="/personas/nueva"
            className="text-indigo-600 text-sm hover:underline mt-1 inline-block"
          >
            Crear la primera persona
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {personas?.map((p) => (
          <PersonaCard key={p.id} persona={p as Persona} />
        ))}
      </div>
    </div>
  );
}
