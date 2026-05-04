import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';
import { buildStepSystemPrompt } from '@/lib/agent/prompts';
import type { Persona, PasoInteractivo, ReporteInteractivo } from '@/lib/types';

export const maxDuration = 60;

function parseStep(text: string): Omit<
  PasoInteractivo,
  'numero' | 'screenshot_base64' | 'media_type' | 'nota_usuario' | 'timestamp'
> {
  const cleaned = text
    .replace(/^```(?:json)?\s*/m, '')
    .replace(/\s*```\s*$/m, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sesion_id, screenshot_base64, media_type, nota_usuario } = body as {
      sesion_id: string;
      screenshot_base64: string;
      media_type: 'image/png' | 'image/jpeg' | 'image/webp';
      nota_usuario?: string;
    };

    if (!sesion_id || !screenshot_base64 || !media_type) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    const supabase = await createClient();

    const { data: sesion, error: sesionError } = await supabase
      .from('sesiones')
      .select('*, personas(*)')
      .eq('id', sesion_id)
      .single();

    if (sesionError || !sesion) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
    }

    const persona = sesion.personas as Persona;
    const reporte = (sesion.reporte ?? { pasos: [] }) as ReporteInteractivo;
    const pasoNumero = reporte.pasos.length + 1;

    // Build conversation history — text only for previous steps to save tokens
    const messages: Anthropic.MessageParam[] = [];

    for (const paso of reporte.pasos) {
      messages.push({
        role: 'user',
        content: `Paso ${paso.numero}${paso.nota_usuario ? ` — Nota del tester: "${paso.nota_usuario}"` : ''}`,
      });
      messages.push({
        role: 'assistant',
        content: JSON.stringify({
          think_aloud: paso.think_aloud,
          accion_sugerida: paso.accion_sugerida,
          friccion: paso.friccion,
          severidad: paso.severidad,
          elemento_ui: paso.elemento_ui,
          tarea_completada: paso.tarea_completada,
        }),
      });
    }

    // Current step with actual image
    messages.push({
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type, data: screenshot_base64 },
        },
        {
          type: 'text',
          text: `Paso ${pasoNumero}${nota_usuario ? ` — Nota del tester: "${nota_usuario}"` : ''}\n\nTarea: ${sesion.tarea}\n\nAnalizá esta pantalla como la persona del perfil.`,
        },
      ],
    });

    const client = new Anthropic();

    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: buildStepSystemPrompt(persona),
      messages,
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      throw new Error('Respuesta inesperada del modelo');
    }

    const resultado = parseStep(content.text);

    const nuevoPaso: PasoInteractivo = {
      numero: pasoNumero,
      screenshot_base64,
      media_type,
      nota_usuario: nota_usuario || undefined,
      timestamp: new Date().toISOString(),
      ...resultado,
    };

    const updatedReporte: ReporteInteractivo = {
      ...reporte,
      pasos: [...reporte.pasos, nuevoPaso],
    };

    const updateData: Record<string, unknown> = { reporte: updatedReporte };
    if (sesion.status === 'pending') updateData.status = 'running';

    await supabase.from('sesiones').update(updateData).eq('id', sesion_id);

    // Save finding immediately if there's friction
    if (nuevoPaso.friccion) {
      await supabase.from('findings').insert({
        sesion_id,
        paso: nuevoPaso.numero,
        descripcion_paso: `Paso ${nuevoPaso.numero}`,
        friccion: nuevoPaso.friccion,
        severidad: nuevoPaso.severidad ?? 1,
        accion_sugerida: nuevoPaso.accion_sugerida ?? '',
        elemento_ui: nuevoPaso.elemento_ui ?? '',
      });
    }

    return NextResponse.json({ paso: nuevoPaso });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error al analizar el paso' },
      { status: 500 }
    );
  }
}
