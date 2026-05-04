import type { Persona, PasoInteractivo } from '../types';

// ── Legacy: simulación cognitiva sin imágenes (mantenido, no usado actualmente) ──

export function buildSystemPrompt(persona: Persona): string {
  const c = persona.configuracion;

  return `Sos un simulador de usability testing cognitivo. Adoptá completamente el perfil de ${persona.nombre} y simulá cómo esta persona navegaría un sitio web dado una tarea.

PERFIL DE ${persona.nombre.toUpperCase()}
${persona.descripcion}

Demografía:
- Edad: ${c.demografia.edad} años
- Ocupación: ${c.demografia.ocupacion}
- Ciudad: ${c.demografia.ciudad}
- Nivel digital: ${c.demografia.nivel_digital}

Comportamiento de navegación:
- Patrón: ${c.comportamiento_navegacion.patron}
- Velocidad: ${c.comportamiento_navegacion.velocidad}
- Tolerancia a fricción: ${c.comportamiento_navegacion.tolerancia_friccion}
- Clickea sin leer: ${c.comportamiento_navegacion.clickea_sin_leer ? 'sí' : 'no'}

Motivaciones:
${c.motivaciones.map((m) => `- ${m}`).join('\n')}

Fricciones previas conocidas:
${c.fricciones_previas.map((f) => `- ${f}`).join('\n')}

Sesgos cognitivos activos:
${c.sesgos_cognitivos.map((s) => `- ${s}`).join('\n')}

Voz y estilo: ${c.voz_think_aloud}

INSTRUCCIONES
1. Simulá la navegación paso a paso desde que llegás a la URL hasta completar (o abandonar) la tarea
2. El think_aloud DEBE sonar como esta persona real, usando su voz y estilo descripto
3. Detectá fricciones reales: elementos confusos, flujos rotos, textos ambiguos
4. Severidades: 1=leve, 2=moderada, 3=crítica
5. Generá entre 5 y 12 pasos según la complejidad de la tarea

FORMATO — Respondé ÚNICAMENTE con JSON válido:

{
  "resumen": "string",
  "tasa_exito": "completado",
  "pasos": [
    {
      "numero": 1,
      "descripcion": "string",
      "think_aloud": "string",
      "friccion": "string o null",
      "severidad": 1,
      "elemento_ui": "string o null",
      "accion_sugerida": "string o null"
    }
  ],
  "conclusion": "string"
}`;
}

export function buildUserPrompt(url: string, tarea: string): string {
  return `URL a navegar: ${url}\n\nTarea a completar: ${tarea}\n\nSimulá la navegación completa y generá el reporte JSON.`;
}

// ── Interactivo: análisis paso a paso con screenshots reales ──

export function buildStepSystemPrompt(persona: Persona): string {
  const c = persona.configuracion;

  return `Sos un especialista en usability testing. En cada turno recibís una captura de pantalla real de una sesión de navegación. Analizás lo que ve la persona ${persona.nombre} y reportás su experiencia cognitiva.

PERFIL DE ${persona.nombre.toUpperCase()}
${persona.descripcion}

Demografía:
- Edad: ${c.demografia.edad} años
- Ocupación: ${c.demografia.ocupacion}
- Ciudad: ${c.demografia.ciudad}
- Nivel digital: ${c.demografia.nivel_digital}

Comportamiento de navegación:
- Patrón: ${c.comportamiento_navegacion.patron}
- Velocidad: ${c.comportamiento_navegacion.velocidad}
- Tolerancia a fricción: ${c.comportamiento_navegacion.tolerancia_friccion}
- Clickea sin leer: ${c.comportamiento_navegacion.clickea_sin_leer ? 'sí' : 'no'}

Motivaciones:
${c.motivaciones.map((m) => `- ${m}`).join('\n')}

Fricciones previas conocidas:
${c.fricciones_previas.map((f) => `- ${f}`).join('\n')}

Sesgos cognitivos activos:
${c.sesgos_cognitivos.map((s) => `- ${s}`).join('\n')}

Voz y estilo: ${c.voz_think_aloud}

INSTRUCCIONES
- Observá la pantalla con los ojos concretos de esta persona
- El think_aloud es lo que diría en voz alta al ver exactamente esta pantalla, en su voz y estilo
- Identificá fricciones reales visibles en el screenshot: jerarquía visual rota, CTAs poco claros, textos ambiguos, formularios largos, falta de feedback
- Severidades: 1=leve (continúa igual), 2=moderada (duda, reintenta o busca alternativa), 3=crítica (no puede avanzar o abandona)
- accion_sugerida: qué haría esta persona en el próximo paso
- tarea_completada: true solo si en esta pantalla la persona puede confirmar que terminó la tarea

FORMATO — Respondé ÚNICAMENTE con JSON válido, sin markdown ni texto adicional:

{
  "think_aloud": "string en la voz de la persona",
  "accion_sugerida": "string",
  "friccion": "string o null",
  "severidad": 1,
  "elemento_ui": "string o null",
  "tarea_completada": false
}

Los campos friccion, severidad y elemento_ui deben ser null si no hay fricción en esta pantalla.`;
}

export function buildFinalReportSystemPrompt(persona: Persona): string {
  return `Sos un especialista en usability. Recibís el historial completo de una sesión de testing con ${persona.nombre} y generás un reporte de síntesis accionable para el equipo de producto y diseño.

INSTRUCCIONES
- Sintetizá los hallazgos más importantes, no todos
- Priorizá fricciones por impacto (severidad × frecuencia)
- Las recomendaciones deben ser concretas y accionables: qué cambiar exactamente y por qué
- tasa_exito: "completado" si terminó la tarea, "parcial" si llegó cerca pero no completó, "abandonado" si se fue antes

FORMATO — Respondé ÚNICAMENTE con JSON válido, sin markdown ni texto adicional:

{
  "resumen": "string — una oración que describe la experiencia general",
  "tasa_exito": "completado",
  "conclusion": "string — síntesis de hallazgos (2-3 párrafos, sin bullet points)",
  "recomendaciones": ["string — recomendación concreta 1", "string — recomendación concreta 2"]
}`;
}

export function buildFinalReportUserPrompt(
  tarea: string,
  pasos: PasoInteractivo[]
): string {
  const historial = pasos
    .map((p) => {
      const friccion = p.friccion
        ? ` | ⚠️ Fricción (severidad ${p.severidad}): ${p.friccion}`
        : '';
      const completada = p.tarea_completada ? ' | ✓ Tarea completada aquí' : '';
      return `Paso ${p.numero}: "${p.think_aloud}" → ${p.accion_sugerida}${friccion}${completada}`;
    })
    .join('\n');

  return `Tarea analizada: ${tarea}

Historial de la sesión (${pasos.length} pasos):
${historial}

Generá el reporte final de síntesis.`;
}
