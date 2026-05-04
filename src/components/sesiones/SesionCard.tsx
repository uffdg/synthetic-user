import Link from 'next/link';
import type { Sesion, Persona } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface SesionCardProps {
  sesion: Sesion & { personas: Persona };
}

const statusVariants: Record<
  Sesion['status'],
  'default' | 'info' | 'success' | 'error' | 'warning'
> = {
  pending: 'warning',
  running: 'info',
  done: 'success',
  error: 'error',
};

const statusLabels: Record<Sesion['status'], string> = {
  pending: 'Pendiente',
  running: 'Corriendo',
  done: 'Completada',
  error: 'Error',
};

export function SesionCard({ sesion }: SesionCardProps) {
  return (
    <Link href={`/sesiones/${sesion.id}`}>
      <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-sm font-medium text-gray-900 truncate">
                {sesion.personas?.nombre}
              </span>
              <Badge>v{sesion.persona_version}</Badge>
              <Badge variant={statusVariants[sesion.status]}>
                {statusLabels[sesion.status]}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 line-clamp-1">{sesion.tarea}</p>
            <p className="text-xs text-gray-400 truncate mt-0.5">{sesion.url}</p>
          </div>
          <span className="text-xs text-gray-400 shrink-0">
            {new Date(sesion.created_at).toLocaleDateString('es-AR')}
          </span>
        </div>
      </Card>
    </Link>
  );
}
