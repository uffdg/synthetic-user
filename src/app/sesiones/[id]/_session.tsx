'use client';

import { useState, useRef, useEffect } from 'react';
import type { Sesion, Persona, PasoInteractivo, ReporteInteractivo } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface Props {
  sesion: Sesion & { personas: Persona };
}

// ── Sub-components ──────────────────────────────────────────────────────────

const severidadVariants: Record<number, 'default' | 'warning' | 'error'> = {
  1: 'default',
  2: 'warning',
  3: 'error',
};
const severidadLabels: Record<number, string> = {
  1: 'Leve',
  2: 'Moderada',
  3: 'Crítica',
};
const tasaVariants: Record<string, 'success' | 'warning' | 'error'> = {
  completado: 'success',
  parcial: 'warning',
  abandonado: 'error',
};

function PasoCard({ paso }: { paso: PasoInteractivo }) {
  const [expanded, setExpanded] = useState(false);
  const imgSrc = `data:${paso.media_type};base64,${paso.screenshot_base64}`;

  return (
    <div className="flex gap-3">
      {/* Connector */}
      <div className="flex flex-col items-center gap-0 shrink-0">
        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-700 shrink-0">
          {paso.numero}
        </div>
        <div className="w-px flex-1 bg-gray-100 mt-1" />
      </div>

      {/* Content */}
      <div className="flex-1 pb-7 space-y-2.5 min-w-0">
        {/* Screenshot */}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          title={expanded ? 'Colapsar' : 'Expandir screenshot'}
          className="block w-full rounded-lg overflow-hidden border border-gray-200 hover:border-indigo-300 transition-colors text-left"
        >
          <img
            src={imgSrc}
            alt={`Screenshot paso ${paso.numero}`}
            className={`w-full object-top object-cover transition-all duration-200 ${
              expanded ? 'max-h-[600px]' : 'max-h-32'
            }`}
          />
          {!expanded && (
            <div className="px-3 py-1 bg-gray-50 border-t border-gray-100 text-xs text-gray-400">
              Click para expandir
            </div>
          )}
        </button>

        {/* User note */}
        {paso.nota_usuario && (
          <p className="text-xs text-gray-400 italic">
            Nota: &ldquo;{paso.nota_usuario}&rdquo;
          </p>
        )}

        {/* Think aloud */}
        <p className="text-sm text-gray-800 italic leading-relaxed">
          &ldquo;{paso.think_aloud}&rdquo;
        </p>

        {/* Action */}
        <p className="text-sm text-gray-600">
          <span className="font-medium text-gray-500">Acción:</span>{' '}
          {paso.accion_sugerida}
        </p>

        {/* Friction */}
        {paso.friccion && (
          <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={severidadVariants[paso.severidad ?? 1]}>
                {severidadLabels[paso.severidad ?? 1]}
              </Badge>
              {paso.elemento_ui && (
                <span className="text-xs text-gray-500 font-mono bg-gray-100 px-1.5 py-0.5 rounded">
                  {paso.elemento_ui}
                </span>
              )}
            </div>
            <p className="text-sm text-amber-800">{paso.friccion}</p>
          </div>
        )}

        {/* Task completed marker */}
        {paso.tarea_completada && (
          <div className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
            <span>✓</span>
            <span>Tarea completada en este paso</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ReporteFinal({ reporte }: { reporte: ReporteInteractivo }) {
  return (
    <div className="mt-2 rounded-xl bg-gray-900 text-white p-5 space-y-5">
      <div className="flex items-start gap-3">
        {reporte.tasa_exito && (
          <Badge variant={tasaVariants[reporte.tasa_exito] ?? 'default'}>
            {reporte.tasa_exito}
          </Badge>
        )}
        {reporte.resumen && (
          <p className="text-sm text-gray-300 leading-relaxed">{reporte.resumen}</p>
        )}
      </div>

      {reporte.conclusion && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Conclusión
          </p>
          <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-line">
            {reporte.conclusion}
          </p>
        </div>
      )}

      {reporte.recomendaciones && reporte.recomendaciones.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Recomendaciones
          </p>
          <ol className="space-y-2">
            {reporte.recomendaciones.map((r, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className="text-indigo-400 font-semibold shrink-0 w-4">
                  {i + 1}.
                </span>
                <span className="text-gray-200">{r}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export default function SessionInteractiva({ sesion }: Props) {
  const initialReporte = sesion.reporte as ReporteInteractivo | null;

  const [pasos, setPasos] = useState<PasoInteractivo[]>(
    initialReporte?.pasos ?? []
  );
  const [reporte, setReporte] = useState<ReporteInteractivo | null>(
    sesion.status === 'done' ? initialReporte : null
  );
  const [status, setStatus] = useState(sesion.status);

  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [nota, setNota] = useState('');
  const [analizando, setAnalizando] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const sessionTerminada = status === 'done';

  useEffect(() => {
    if (sessionTerminada) return;

    function handlePaste(e: ClipboardEvent) {
      if (analizando) return;
      const items = Array.from(e.clipboardData?.items ?? []);
      const imageItem = items.find((item) => item.type.startsWith('image/'));
      if (!imageItem) return;
      const file = imageItem.getAsFile();
      if (!file) return;
      setScreenshotFile(file);
      const reader = new FileReader();
      reader.onload = () => setScreenshotPreview(reader.result as string);
      reader.readAsDataURL(file);
    }

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [sessionTerminada, analizando]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScreenshotFile(file);
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  function clearFileInput() {
    setScreenshotFile(null);
    setScreenshotPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleAnalizarPaso() {
    if (!screenshotFile) return;
    setAnalizando(true);
    setError(null);

    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        resolve(dataUrl.split(',')[1]);
      };
      reader.readAsDataURL(screenshotFile);
    });

    const mediaType = screenshotFile.type as 'image/png' | 'image/jpeg' | 'image/webp';

    const res = await fetch('/api/sesiones/paso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sesion_id: sesion.id,
        screenshot_base64: base64,
        media_type: mediaType,
        nota_usuario: nota.trim() || undefined,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? 'Error al analizar el paso');
      setAnalizando(false);
      return;
    }

    const nuevoPaso = data.paso as PasoInteractivo;
    setPasos((prev) => [...prev, nuevoPaso]);
    setNota('');
    clearFileInput();
    if (status === 'pending') setStatus('running');
    setAnalizando(false);

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }

  async function handleFinalizar() {
    setFinalizando(true);
    setError(null);

    const res = await fetch('/api/sesiones/finalizar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sesion_id: sesion.id }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? 'Error al generar el reporte');
      setFinalizando(false);
      return;
    }

    setReporte(data.reporte as ReporteInteractivo);
    setStatus('done');
    setFinalizando(false);

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }

  const hayTareaCompletada = pasos.some((p) => p.tarea_completada);
  const mostrarBotonFinalizar = pasos.length >= 1 && !sessionTerminada;

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 210px)' }}>
      {/* ── Timeline ── */}
      <div className="flex-1 overflow-y-auto pr-1">
        {pasos.length === 0 && !sessionTerminada && (
          <div className="py-16 text-center text-gray-400 space-y-2">
            <p className="text-3xl">📸</p>
            <p className="text-sm">
              Subí o pegá el primer screenshot para comenzar.
            </p>
            <p className="text-xs text-gray-300">
              Podés hacer <kbd className="bg-gray-100 text-gray-500 px-1 py-0.5 rounded text-xs">⌘V</kbd> para pegar directo desde el portapapeles.
            </p>
          </div>
        )}

        {pasos.map((paso) => (
          <PasoCard key={paso.numero} paso={paso} />
        ))}

        {sessionTerminada && reporte && <ReporteFinal reporte={reporte} />}

        <div ref={bottomRef} />
      </div>

      {/* ── Input zone ── */}
      {!sessionTerminada && (
        <div className="border-t border-gray-200 bg-white pt-4 space-y-3 shrink-0">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex gap-2 items-stretch">
            {/* File upload */}
            <div className="shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
                id="screenshot-upload"
              />
              <label
                htmlFor="screenshot-upload"
                className={`flex items-center gap-2 h-full px-3 py-2 border rounded-lg cursor-pointer text-sm transition-colors ${
                  screenshotFile
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                    : 'border-gray-300 text-gray-500 hover:border-gray-400 hover:bg-gray-50'
                }`}
              >
                {screenshotPreview ? (
                  <>
                    <img
                      src={screenshotPreview}
                      alt="preview"
                      className="h-6 w-10 object-cover rounded"
                    />
                    <span className="max-w-[100px] truncate text-xs">
                      {screenshotFile?.name}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        clearFileInput();
                      }}
                      className="text-indigo-400 hover:text-indigo-700 ml-1"
                    >
                      ×
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-base">📎</span>
                    <span>Subir</span>
                    <span className="text-gray-300 text-xs">o ⌘V</span>
                  </>
                )}
              </label>
            </div>

            {/* Nota */}
            <input
              type="text"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && screenshotFile && !analizando) {
                  handleAnalizarPaso();
                }
              }}
              placeholder="Nota opcional — qué acabás de hacer en este paso"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            {/* Submit */}
            <Button
              onClick={handleAnalizarPaso}
              disabled={!screenshotFile || analizando}
              className="shrink-0"
            >
              {analizando ? (
                <span className="flex items-center gap-1.5">
                  <span className="animate-spin text-xs">⟳</span>
                  Analizando...
                </span>
              ) : (
                `Analizar paso ${pasos.length + 1}`
              )}
            </Button>
          </div>

          {/* Generar reporte final */}
          {mostrarBotonFinalizar && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-400">
                {hayTareaCompletada
                  ? 'Tarea completada — podés generar el reporte o continuar con más pasos.'
                  : `${pasos.length} paso${pasos.length > 1 ? 's' : ''} analizado${pasos.length > 1 ? 's' : ''}`}
              </p>
              <Button
                variant={hayTareaCompletada ? 'primary' : 'secondary'}
                onClick={handleFinalizar}
                disabled={finalizando}
                size="sm"
              >
                {finalizando ? 'Generando...' : 'Generar reporte final'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
