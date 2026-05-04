import Link from 'next/link';
import type { Sesion } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';

interface VersionHistoryProps {
  sesiones: Sesion[];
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

export function VersionHistory({ sesiones }: VersionHistoryProps) {
  if (sesiones.length === 0) {
    return (
      <p className="text-sm text-gray-400">
        Todavía no hay sesiones con esta persona.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {sesiones.map((s) => (
        <Link key={s.id} href={`/sesiones/${s.id}`}>
          <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
            <div className="flex items-center gap-3 min-w-0">
              <Badge>v{s.persona_version}</Badge>
              <div className="min-w-0">
                <p className="text-sm text-gray-700 truncate">{s.tarea}</p>
                <p className="text-xs text-gray-400 truncate">{s.url}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 ml-3">
              <Badge variant={statusVariants[s.status]}>
                {statusLabels[s.status]}
              </Badge>
              <span className="text-xs text-gray-400">
                {new Date(s.created_at).toLocaleDateString('es-AR')}
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
