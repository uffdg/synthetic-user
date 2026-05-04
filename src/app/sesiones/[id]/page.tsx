import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Badge } from '@/components/ui/Badge';
import SessionInteractiva from './_session';
import type { Sesion, Persona } from '@/lib/types';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function SesionPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: sesion } = await supabase
    .from('sesiones')
    .select('*, personas(*)')
    .eq('id', id)
    .single();

  if (!sesion) notFound();

  const s = sesion as Sesion & { personas: Persona };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2 flex-wrap text-sm">
        <Link
          href={`/personas/${s.persona_id}`}
          className="font-medium text-indigo-600 hover:underline"
        >
          {s.personas?.nombre}
        </Link>
        <span className="text-gray-300">·</span>
        <Badge>v{s.persona_version}</Badge>
        <span className="text-gray-300">·</span>
        <span className="text-xs text-gray-400 truncate max-w-xs">{s.url}</span>
      </div>

      {/* Tarea */}
      <div className="px-3 py-2.5 bg-indigo-50 border border-indigo-100 rounded-lg">
        <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mr-2">
          Tarea:
        </span>
        <span className="text-sm text-indigo-900">{s.tarea}</span>
      </div>

      {/* Interactive session */}
      <SessionInteractiva sesion={s} />
    </div>
  );
}
