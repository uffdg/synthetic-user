import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';
import { buildSystemPrompt, buildUserPrompt } from '@/lib/agent/prompts';
import type { Persona } from '@/lib/types';

export const maxDuration = 120;

function parseReporte(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?\s*/m, '')
    .replace(/\s*```\s*$/m, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function POST(request: NextRequest) {
  let sesionId: string | null = null;

  try {
    const body = await request.json();
    const { persona_id, url, tarea } = body as {
      persona_id: string;
      url: string;
      tarea: string;
    };

    if (!persona_id || !url || !tarea) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    const supabase = await createClient();

    const { data: persona, error: personaError } = await supabase
      .from('personas')
      .select('*')
      .eq('id', persona_id)
      .single();

    if (personaError || !persona) {
      return NextResponse.json({ error: 'Persona no encontrada' }, { status: 404 });
    }

    const { data: sesion, error: sesionError } = await supabase
      .from('sesiones')
      .insert({
        persona_id,
        persona_version: persona.version,
        persona_snapshot: persona.configuracion,
        url,
        tarea,
        status: 'running',
      })
      .select()
      .single();

    if (sesionError || !sesion) {
      return NextResponse.json({ error: 'Error al crear la sesión' }, { status: 500 });
    }

    sesionId = sesion.id as string;

    const client = new Anthropic();

    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: buildSystemPrompt(persona as Persona),
      messages: [
        {
          role: 'user',
          content: buildUserPrompt(url, tarea),
        },
      ],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      throw new Error('Respuesta inesperada del modelo');
    }

    const reporte = parseReporte(content.text);

    await supabase
      .from('sesiones')
      .update({ status: 'done', reporte })
      .eq('id', sesionId);

    const reporteAny = reporte as any;
    const findings = (reporteAny.pasos ?? [])
      .filter((p: any) => p.friccion !== null && p.friccion !== undefined)
      .map((p: any) => ({
        sesion_id: sesionId,
        paso: p.numero,
        descripcion_paso: p.descripcion,
        friccion: p.friccion,
        severidad: p.severidad ?? 1,
        accion_sugerida: p.accion_sugerida ?? '',
        elemento_ui: p.elemento_ui ?? '',
      }));

    if (findings.length > 0) {
      await supabase.from('findings').insert(findings);
    }

    return NextResponse.json({ sesion_id: sesionId });
  } catch (error) {
    if (sesionId) {
      const supabase = await createClient();
      await supabase
        .from('sesiones')
        .update({
          status: 'error',
          error_message:
            error instanceof Error ? error.message : 'Error desconocido',
        })
        .eq('id', sesionId);
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Error al ejecutar la sesión',
      },
      { status: 500 }
    );
  }
}
