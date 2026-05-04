# Architecture — Synthetic Users

## Contexto

Herramienta interna para usability testing sintético. Permite crear perfiles de usuarios ficticios (personas), correrlos contra URLs reales con tareas específicas, y obtener reportes de fricciones.

**Audiencia de este doc:** equipo técnico que necesita entender las decisiones de diseño.

---

## Stack y justificaciones

### Next.js 14 (App Router)
- Server Components reduce la cantidad de JS en el cliente
- API Routes en el mismo repo simplifican el deploy
- Vercel como plataforma target — integración nativa

### Supabase
- Postgres con API REST y realtime incluidos
- Auth con magic link sin fricción para el equipo
- RLS para control de acceso sin backend custom
- Free tier suficiente para el volumen de Beta 0

### Stagehand + Browserbase
- Stagehand es la capa de abstracción sobre Playwright para uso con LLMs
- Browserbase provee el browser headless en la nube — sin infraestructura propia
- Alternativa evaluada: Playwright local — descartada porque requiere infraestructura en el servidor de deploy

### Claude API (claude-sonnet-4-20250514)
- Modelo con mejor balance costo/capacidad para razonamiento conductual
- La simulación de think-aloud requiere capacidad de rol + razonamiento encadenado
- Se usa en dos momentos: durante la navegación (decisiones paso a paso) y al final (síntesis del reporte)

### Vercel
- Deploy automático desde GitHub
- Edge functions para el API route del agente
- Free tier suficiente para Beta 0

---

## Decisiones de diseño

### Versionado de personas
Las personas nunca se editan destructivamente. Cada cambio incrementa `version`. Las sesiones guardan `persona_version` y `persona_snapshot` para trazabilidad completa — podés saber exactamente con qué configuración se corrió cada test, aunque la persona haya evolucionado.

### Sesiones en background
El agente corre de forma asíncrona. El usuario lanza la sesión y puede cerrar la pestaña. El status se actualiza en Supabase y el frontend hace polling para mostrar el resultado cuando está listo.

Alternativa evaluada: WebSockets para tiempo real — descartada para Beta 0 por complejidad innecesaria.

### RLS abierto en Beta 0
Las políticas de RLS están configuradas como acceso abierto con la anon key. Esto es intencional para Beta 0 con un equipo de confianza. Para evolucionar a producto, reemplazar con políticas por `auth.uid()`.

### Sin soft-delete en sesiones
Las sesiones se pueden borrar físicamente. Solo las personas se archivan (soft-delete con `activa = false`). Los findings se borran en cascada con su sesión.

---

## Flujo del agente (detalle técnico)

```
POST /api/sesiones/correr { sesion_id }
  │
  ├── Valida que la sesión existe y está en 'pending'
  ├── Actualiza status → 'running'
  ├── Inicializa Stagehand con Browserbase
  ├── Navega a la URL
  │
  ├── Loop de navegación:
  │   ├── Claude decide el próximo paso como la persona
  │   ├── Stagehand ejecuta la acción en el browser
  │   ├── Claude verbaliza el think-aloud del paso
  │   └── Registra fricción si la hay
  │
  ├── Al completar la tarea o alcanzar timeout (3 min):
  │   ├── Claude sintetiza el reporte final
  │   └── Guarda reporte en sesiones.reporte
  │
  ├── Guarda findings individuales en tabla findings
  └── Actualiza status → 'done' (o 'error' si falló)
```

### Estructura del reporte JSON

```typescript
interface Reporte {
  resumen: string;                    // 2-3 oraciones del resultado general
  tarea_completada: boolean;
  punto_abandono?: string;            // si no completó la tarea
  pasos: Paso[];
  findings: Finding[];
  recomendaciones: string[];          // top 3 acciones sugeridas
}

interface Paso {
  numero: number;
  descripcion: string;               // qué hizo el agente
  think_aloud: string;               // verbalización del personaje
  friccion?: string;                 // si hubo fricción en este paso
  severidad?: 1 | 2 | 3;
}

interface Finding {
  paso: number;
  friccion: string;
  severidad: 1 | 2 | 3;            // 1=leve, 2=moderada, 3=crítica
  elemento_ui?: string;
  accion_sugerida: string;
}
```

---

## Límites conocidos del Beta 0

- No funciona con páginas detrás de login (el agente no tiene credenciales)
- No funciona con SPAs que cargan contenido con mucho delay (timeout de 3 min)
- No hay análisis agregado cross-sesiones (para eso usar NotebookLM externamente)
- Sin export automático — los reportes se copian manualmente
- Sin notificaciones — el usuario tiene que volver a la app para ver el resultado

---

## Evolución prevista

| Feature | Complejidad | Cuando |
|---|---|---|
| Auth por usuario con roles | Baja | Si escala el equipo |
| Modo en vivo (ver el browser navegar) | Alta | V1 |
| Análisis agregado cross-sesiones | Media | V1 |
| Export PDF del reporte | Baja | V1 |
| Soporte para páginas con login | Alta | V2 |
| Multi-workspace | Alta | Si evoluciona a producto |
