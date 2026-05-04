import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PersonaForm } from '@/components/personas/PersonaForm';
import type { Persona } from '@/lib/types';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditarPersonaPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: persona } = await supabase
    .from('personas')
    .select('*')
    .eq('id', id)
    .single();

  if (!persona) notFound();

  const p = persona as Persona;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Editar persona</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Guardar cambios creará la versión {p.version + 1}
        </p>
      </div>
      <PersonaForm persona={p} />
    </div>
  );
}
