import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { SesionCard } from '@/components/sesiones/SesionCard';
import { Button } from '@/components/ui/Button';
import type { Sesion, Persona } from '@/lib/types';

export default async function SesionesPage() {
  const supabase = await createClient();
  const { data: sesiones, error } = await supabase
    .from('sesiones')
    .select('*, personas(*)')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Sesiones</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Historial de usability testing
          </p>
        </div>
        <Link href="/sesiones/nueva">
          <Button>Nueva sesión</Button>
        </Link>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error.message}
        </div>
      )}

      {sesiones && sesiones.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm">Todavía no hay sesiones.</p>
          <Link
            href="/sesiones/nueva"
            className="text-indigo-600 text-sm hover:underline mt-1 inline-block"
          >
            Lanzar la primera sesión
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {sesiones?.map((s) => (
          <SesionCard
            key={s.id}
            sesion={s as Sesion & { personas: Persona }}
          />
        ))}
      </div>
    </div>
  );
}
