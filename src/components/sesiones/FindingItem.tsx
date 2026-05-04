import type { Finding } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';

const severidadVariants: Record<1 | 2 | 3, 'default' | 'warning' | 'error'> = {
  1: 'default',
  2: 'warning',
  3: 'error',
};

const severidadLabels: Record<1 | 2 | 3, string> = {
  1: 'Leve',
  2: 'Moderada',
  3: 'Crítica',
};

export function FindingItem({ finding }: { finding: Finding }) {
  return (
    <div className="flex gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100">
      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-semibold text-gray-600">
        {finding.paso}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-gray-500">{finding.descripcion_paso}</span>
          <Badge variant={severidadVariants[finding.severidad]}>
            {severidadLabels[finding.severidad]}
          </Badge>
        </div>
        <p className="text-sm text-gray-800">{finding.friccion}</p>
        {finding.elemento_ui && (
          <p className="text-xs text-gray-500">
            <span className="font-medium">Elemento:</span> {finding.elemento_ui}
          </p>
        )}
        {finding.accion_sugerida && (
          <p className="text-xs text-gray-500">
            <span className="font-medium">Acción sugerida:</span>{' '}
            {finding.accion_sugerida}
          </p>
        )}
      </div>
    </div>
  );
}
