import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';
import {
  buildFinalReportSystemPrompt,
  buildFinalReportUserPrompt,
} from '@/lib/agent/prompts';
import type { Persona, ReporteInteractivo } from '@/lib/types';

export const maxDuration = 60;

function parseSintesis(text: string): Partial<ReporteInteractivo> {
  const cleaned = text
    .replace(/^```(?:json)?\s*/m, '')
    .replace(/\s*```\s*$/m, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function POST(request: NextRequest) {
  try {
    const { sesion_id } = (await request.json()) as { sesion_id: string };

    if (!sesion_id) {
      return NextResponse.json({ error: 'Falta sesion_id' }, { status: 400 });
    }

    const supabase = await createClient();

    const { data: sesion, error } = await supabase
      .from('sesiones')
      .select('*, personas(*)')
      .eq('id', sesion_id)
      .single();

    if (error || !sesion) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
    }

    const persona = sesion.personas as Persona;
    const reporte = sesion.reporte as ReporteInteractivo;

    if (!reporte?.pasos?.length) {
      return NextResponse.json(
        { error: 'La sesión no tiene pasos para sintetizar' },
        { status: 400 }
      );
    }

    const client = new Anthropic();

    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: buildFinalReportSystemPrompt(persona),
      messages: [
        {
          role: 'user',
          content: buildFinalReportUserPrompt(sesion.tarea, reporte.pasos),
        },
      ],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      throw new Error('Respuesta inesperada del modelo');
    }

    const sintesis = parseSintesis(content.text);

    const reporteActualizado: ReporteInteractivo = {
      ...reporte,
      ...sintesis,
    };

    await supabase
      .from('sesiones')
      .update({ reporte: reporteActualizado, status: 'done' })
      .eq('id', sesion_id);

    return NextResponse.json({ reporte: reporteActualizado });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Error al generar el reporte',
      },
      { status: 500 }
    );
  }
}
