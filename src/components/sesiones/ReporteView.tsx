import type { Sesion, Finding } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { FindingItem } from './FindingItem';

interface ReporteViewProps {
  sesion: Sesion;
  findings: Finding[];
}

const tasaVariants: Record<string, 'success' | 'warning' | 'error'> = {
  completado: 'success',
  parcial: 'warning',
  abandonado: 'error',
};

const tasaLabels: Record<string, string> = {
  completado: 'Completado',
  parcial: 'Parcial',
  abandonado: 'Abandonado',
};

export function ReporteView({ sesion, findings }: ReporteViewProps) {
  const reporte = sesion.reporte as any;

  if (!reporte) return null;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Badge variant={tasaVariants[reporte.tasa_exito] ?? 'default'}>
          {tasaLabels[reporte.tasa_exito] ?? reporte.tasa_exito}
        </Badge>
        <p className="text-sm text-gray-600">{reporte.resumen}</p>
      </div>

      <section>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
          Think-aloud paso a paso
        </h3>
        <div className="space-y-5">
          {reporte.pasos?.map((paso: any) => (
            <div key={paso.numero} className="flex gap-3">
              <div className="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-700">
                {paso.numero}
              </div>
              <div className="flex-1 space-y-1.5 pb-5 border-b border-gray-100 last:border-0 last:pb-0">
                <p className="text-xs font-medium text-gray-500">
                  {paso.descripcion}
                </p>
                <p className="text-sm text-gray-700 italic">
                  &ldquo;{paso.think_aloud}&rdquo;
                </p>
                {paso.friccion && (
                  <div className="mt-2 p-2.5 bg-amber-50 border border-amber-100 rounded text-sm text-amber-800">
                    <span className="font-medium">Fricción:</span>{' '}
                    {paso.friccion}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {findings.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Findings ({findings.length})
          </h3>
          <div className="space-y-2">
            {findings.map((f) => (
              <FindingItem key={f.id} finding={f} />
            ))}
          </div>
        </section>
      )}

      <section className="p-4 bg-gray-50 rounded-lg border border-gray-100">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Conclusión
        </h3>
        <p className="text-sm text-gray-700">{reporte.conclusion}</p>
      </section>
    </div>
  );
}
