import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { VersionHistory } from '@/components/personas/VersionHistory';
import type { Persona, Sesion } from '@/lib/types';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PersonaDetallePage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: persona }, { data: sesiones }] = await Promise.all([
    supabase.from('personas').select('*').eq('id', id).single(),
    supabase
      .from('sesiones')
      .select('*')
      .eq('persona_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  if (!persona) notFound();

  const p = persona as Persona;
  const c = p.configuracion;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-xl font-semibold text-gray-900">{p.nombre}</h1>
            <Badge>v{p.version}</Badge>
          </div>
          <p className="text-sm text-gray-500">{p.descripcion}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link href={`/sesiones/nueva?persona_id=${p.id}`}>
            <Button size="sm">Lanzar sesión</Button>
          </Link>
          <Link href={`/personas/${p.id}/editar`}>
            <Button size="sm" variant="secondary">
              Editar
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4 space-y-3">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Demografía
          </h2>
          <dl className="space-y-1.5 text-sm">
            {(
              [
                ['Edad', `${c.demografia.edad} años`],
                ['Ocupación', c.demografia.ocupacion],
                ['Ciudad', c.demografia.ciudad],
                ['Nivel digital', c.demografia.nivel_digital],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-gray-500">{label}</dt>
                <dd className="text-gray-900 text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-4 space-y-3">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Navegación
          </h2>
          <dl className="space-y-1.5 text-sm">
            {(
              [
                ['Patrón', c.comportamiento_navegacion.patron],
                ['Velocidad', c.comportamiento_navegacion.velocidad],
                ['Tolerancia', c.comportamiento_navegacion.tolerancia_friccion],
                [
                  'Clickea sin leer',
                  c.comportamiento_navegacion.clickea_sin_leer ? 'Sí' : 'No',
                ],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-gray-500">{label}</dt>
                <dd className="text-gray-900 text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {(
          [
            ['Motivaciones', c.motivaciones],
            ['Fricciones previas', c.fricciones_previas],
            ['Sesgos cognitivos', c.sesgos_cognitivos],
          ] as const
        ).map(([label, items]) => (
          <Card key={label} className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              {label}
            </h2>
            <ul className="space-y-1.5">
              {items.map((item, i) => (
                <li key={i} className="text-sm text-gray-700 flex gap-1.5">
                  <span className="text-gray-300 shrink-0">·</span>
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card className="p-4 space-y-2">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
          Voz del think-aloud
        </h2>
        <p className="text-sm text-gray-700 italic">
          &ldquo;{c.voz_think_aloud}&rdquo;
        </p>
      </Card>

      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-3">
          Sesiones ({sesiones?.length ?? 0})
        </h2>
        <VersionHistory sesiones={(sesiones ?? []) as Sesion[]} />
      </section>
    </div>
  );
}
