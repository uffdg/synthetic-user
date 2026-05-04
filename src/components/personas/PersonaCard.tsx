import Link from 'next/link';
import type { Persona } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

const nivelVariants: Record<
  string,
  'default' | 'info' | 'success'
> = {
  basico: 'default',
  intermedio: 'info',
  avanzado: 'success',
};

export function PersonaCard({ persona }: { persona: Persona }) {
  return (
    <Link href={`/personas/${persona.id}`}>
      <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="font-medium text-gray-900">{persona.nombre}</span>
              <Badge>v{persona.version}</Badge>
              <Badge variant={nivelVariants[persona.configuracion.demografia.nivel_digital]}>
                {persona.configuracion.demografia.nivel_digital}
              </Badge>
            </div>
            <p className="text-sm text-gray-500 line-clamp-2">{persona.descripcion}</p>
            <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
              <span>{persona.configuracion.demografia.edad} años</span>
              <span>·</span>
              <span>{persona.configuracion.demografia.ocupacion}</span>
              <span>·</span>
              <span>{persona.configuracion.demografia.ciudad}</span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
