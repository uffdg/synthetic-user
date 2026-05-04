# Synthetic Users — Contexto para Claude Code

## Qué es este proyecto

Herramienta interna para correr sesiones de usability testing sintético. Permite crear personas (perfiles de usuarios ficticios), correrlas contra URLs reales con tareas específicas, y obtener reportes de fricciones y hallazgos generados por Claude.

**Uso principal:** testear páginas web como si fueran distintos tipos de usuarios, sin necesitar usuarios reales.

**Equipo:** uso personal + equipo de Qurable (startup B2B2C de loyalty en LATAM).

---

## Stack real

| Capa | Tecnología |
|---|---|
| Framework | Next.js 14 (App Router) |
| Estilos | Tailwind CSS |
| Base de datos | Supabase (Postgres) |
| Auth | Sin implementar (RLS abierta para beta) |
| Simulación | Claude API puro — sin browser, sin Stagehand, sin Browserbase |
| LLM | `claude-sonnet-4-20250514` |
| Deploy | Vercel (no deployado aún) |

**Nota crítica:** Browserbase y Stagehand fueron descartados. El agente simula la navegación cognitivamente — Claude recibe la URL y la tarea, adopta el perfil de la persona, y genera un reporte de think-aloud + findings como si hubiera navegado el sitio.

---

## Variables de entorno

Archivo `.env.local` en la raíz:

```
NEXT_PUBLIC_SUPABASE_URL=https://nbjorjtjwxhvmfjacexb.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5iam9yanRqd3hodm1mamFjZXhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1NTc4NTgsImV4cCI6MjA5MzEzMzg1OH0.rvYjhnOynjLFAhs1OoGmmzIWq6NAiRyJqQKLVxMMpxU
ANTHROPIC_API_KEY=sk-ant-...
```

Sin `BROWSERBASE_API_KEY` ni `BROWSERBASE_PROJECT_ID` — ya no se usan.

Trampas conocidas del `.env.local`:
- El valor de `NEXT_PUBLIC_SUPABASE_ANON_KEY` debe ser el JWT completo (tres segmentos separados por `.`)
- El `ANTHROPIC_API_KEY` no debe tener espacios iniciales

---

## Estructura de archivos real

```
synthetic-users/
├── CLAUDE.md                             ← este archivo
├── ARCHITECTURE.md                       ← decisiones técnicas (puede estar desactualizado)
├── schema.sql                            ← schema de Supabase (correr en SQL Editor)
├── .env.local                            ← variables de entorno (no commitear)
├── next.config.js                        ← sin i18n, sin configuración especial
├── tailwind.config.js
├── tsconfig.json
│
└── src/
    ├── app/
    │   ├── layout.tsx                    ← nav global (Synthetic Users | Personas | Sesiones)
    │   ├── page.tsx                      ← redirect a /personas
    │   ├── globals.css
    │   │
    │   ├── personas/
    │   │   ├── page.tsx                  ← lista, Server Component, carga desde Supabase
    │   │   ├── nueva/
    │   │   │   └── page.tsx              ← wrapper mínimo, renderiza PersonaForm sin persona
    │   │   └── [id]/
    │   │       ├── page.tsx              ── detalle + lista de sesiones como historial
    │   │       └── editar/
    │   │           └── page.tsx          ← carga persona, renderiza PersonaForm con persona
    │   │
    │   ├── sesiones/
    │   │   ├── page.tsx                  ← historial, Server Component
    │   │   ├── nueva/
    │   │   │   ├── page.tsx              ← Server Component, lee searchParams, pasa persona_id
    │   │   │   └── _form.tsx             ← Client Component con toda la lógica del formulario
    │   │   └── [id]/
    │   │       └── page.tsx              ← reporte, Server Component
    │   │
    │   └── api/
    │       └── sesiones/
    │           └── correr/
    │               └── route.ts          ← endpoint principal, maxDuration=120
    │
    ├── components/
    │   ├── ui/
    │   │   ├── Button.tsx                ← variants: primary | secondary | ghost | danger
    │   │   ├── Badge.tsx                 ← variants: default | success | warning | error | info
    │   │   └── Card.tsx                  ← wrapper con borde y sombra
    │   ├── personas/
    │   │   ├── PersonaCard.tsx           ← card clickeable con nombre, versión, nivel, datos
    │   │   ├── PersonaForm.tsx           ← Client Component, crea y edita personas
    │   │   └── VersionHistory.tsx        ← lista de sesiones de esa persona (hace de historial)
    │   └── sesiones/
    │       ├── SesionCard.tsx            ← card con persona, versión, status, tarea, URL
    │       ├── ReporteView.tsx           ← think-aloud paso a paso + findings + conclusión
    │       └── FindingItem.tsx           ← fricción individual con severidad y sugerencia
    │
    ├── lib/
    │   ├── supabase/
    │   │   ├── client.ts                 ← createBrowserClient para Client Components
    │   │   └── server.ts                 ← createServerClient para Server Components y routes
    │   ├── agent/
    │   │   └── prompts.ts                ← buildSystemPrompt(persona) + buildUserPrompt(url, tarea)
    │   └── types.ts                      ← Persona, PersonaConfig, Sesion, Finding
    │
    └── hooks/
        ├── usePersonas.ts                ← fetch de personas activas (no usado en páginas aún)
        └── useSesiones.ts                ← fetch de sesiones con personas (no usado en páginas aún)
```

**Nota:** `lib/agent/runner.ts` nunca se creó. Toda la lógica del agente vive en `route.ts` directamente.

---

## Modelo de datos

### `personas`

```sql
id            uuid        PK
nombre        text
descripcion   text
configuracion jsonb       ← ver estructura abajo
version       integer     ← se incrementa en cada edición (muta la misma fila)
activa        boolean     ← false = archivada, nunca borrar
created_at    timestamptz
updated_at    timestamptz (trigger automático)
```

**Estructura de `configuracion`:**
```json
{
  "demografia": {
    "edad": 34,
    "ocupacion": "Dueño de comercio",
    "ciudad": "Rosario",
    "nivel_digital": "basico" | "intermedio" | "avanzado"
  },
  "comportamiento_navegacion": {
    "patron": "escanea antes de leer",
    "velocidad": "lento" | "normal" | "rápido",
    "tolerancia_friccion": "baja" | "media" | "alta",
    "clickea_sin_leer": true
  },
  "motivaciones": ["string"],
  "fricciones_previas": ["string"],
  "sesgos_cognitivos": ["string"],
  "voz_think_aloud": "directo, impaciente, rioplatense"
}
```

### `sesiones`

```sql
id               uuid        PK
persona_id       uuid        FK → personas.id (restrict on delete)
persona_version  integer     ← versión de la persona al momento de correr
persona_snapshot jsonb       ← copia completa del configuracion usado
url              text
tarea            text
status           text        ← 'pending' | 'running' | 'done' | 'error'
reporte          jsonb       ← output completo del agente (ver estructura abajo)
error_message    text        ← null si no hubo error
created_at       timestamptz
updated_at       timestamptz
```

**Estructura del `reporte`:**
```json
{
  "resumen": "string",
  "tasa_exito": "completado" | "parcial" | "abandonado",
  "pasos": [
    {
      "numero": 1,
      "descripcion": "Llegada a la home",
      "think_aloud": "string en voz de la persona",
      "friccion": "string | null",
      "severidad": 1 | 2 | 3 | null,
      "elemento_ui": "string | null",
      "accion_sugerida": "string | null"
    }
  ],
  "conclusion": "string"
}
```

### `findings`

```sql
id               uuid  PK
sesion_id        uuid  FK → sesiones.id (cascade on delete)
paso             integer
descripcion_paso text
friccion         text
severidad        integer  ← 1 leve | 2 moderada | 3 crítica
accion_sugerida  text
elemento_ui      text
created_at       timestamptz
```

Los findings se extraen automáticamente de `reporte.pasos` al guardar la sesión (pasos donde `friccion != null`).

---

## Flujo de sesiones

1. Usuario va a `/sesiones/nueva` (o desde `/personas/[id]` → "Lanzar sesión" que pre-selecciona la persona via `?persona_id=`)
2. Selecciona persona, escribe URL y tarea, hace click en "Lanzar sesión"
3. El cliente hace `POST /api/sesiones/correr` con `{ persona_id, url, tarea }`
4. El endpoint:
   - Crea la fila en `sesiones` con status `running`
   - Llama a Claude con `buildSystemPrompt(persona)` + `buildUserPrompt(url, tarea)`
   - Parsea el JSON del response (stripeando markdown si Claude lo envuelve en ` ```json `)
   - Guarda el reporte en `sesiones.reporte`, status → `done`
   - Extrae findings y los inserta en `findings`
   - Devuelve `{ sesion_id }`
5. El cliente navega a `/sesiones/[sesion_id]`
6. La página carga el reporte (Server Component, datos ya disponibles)

**Tiempo típico:** 20–50 segundos. El botón muestra "Simulando sesión..." y hay un aviso de hasta 60 segundos. Si Claude tarda más, Vercel puede cortar (maxDuration=120 en el route).

**Sin polling:** la sesión detail page no hace polling. Como el redirect sólo ocurre después de que la API responde, los datos siempre están listos al llegar.

---

## Estado de cada módulo

### ✅ Completo y funcionando

| Módulo | Archivo(s) | Notas |
|---|---|---|
| Listado de personas | `personas/page.tsx` + `PersonaCard.tsx` | Server Component, carga desde Supabase |
| Crear persona | `personas/nueva/page.tsx` + `PersonaForm.tsx` | Formulario con listas dinámicas add/remove |
| Detalle de persona | `personas/[id]/page.tsx` + `VersionHistory.tsx` | Muestra config completa + sesiones como historial |
| Editar persona | `personas/[id]/editar/page.tsx` | Reutiliza PersonaForm, incrementa version |
| Listado de sesiones | `sesiones/page.tsx` + `SesionCard.tsx` | Server Component |
| Nueva sesión | `sesiones/nueva/_form.tsx` | Selector de persona, URL, tarea |
| Reporte de sesión | `sesiones/[id]/page.tsx` + `ReporteView.tsx` + `FindingItem.tsx` | Think-aloud + findings tabulados |
| API del agente | `api/sesiones/correr/route.ts` | Crea sesión + llama Claude + guarda reporte + findings |
| Prompts del agente | `lib/agent/prompts.ts` | buildSystemPrompt y buildUserPrompt |
| Tipos globales | `lib/types.ts` | Persona, PersonaConfig, Sesion, Finding |
| Clientes Supabase | `lib/supabase/client.ts` + `server.ts` | Browser y server clients |
| UI base | `ui/Button.tsx` + `ui/Badge.tsx` + `ui/Card.tsx` | Variants tipados |

### ⚠️ Existe pero sin uso activo

| Módulo | Archivo(s) | Notas |
|---|---|---|
| Hook usePersonas | `hooks/usePersonas.ts` | Implementado, no usado en páginas (que son Server Components) |
| Hook useSesiones | `hooks/useSesiones.ts` | Ídem |

### ❌ No implementado

| Módulo | Notas |
|---|---|
| Auth / login | Supabase Auth está en el stack teórico pero sin implementar. RLS completamente abierta. |
| Archivar persona | El campo `activa` existe en BD pero no hay botón en la UI para archivar |
| Página `/sesiones` vacía con personas archivadas | Edge case sin manejar |
| Export PDF | No implementado |
| Agregación cross-sesiones | No hay vista comparativa entre sesiones de una misma persona |

### 🐛 Bugs conocidos / limitaciones

- **`any` en route.ts y ReporteView.tsx:** el reporte se tipea como `any` porque la estructura viene de Claude. Técnicamente viola la convención "sin any" pero es deliberado hasta que se formalice el tipo del reporte.
- **Editar persona muta la fila:** `PersonaForm` hace `UPDATE` sobre la fila existente e incrementa `version`. No crea una fila nueva. El campo `persona_snapshot` en sesiones garantiza que el historial esté preservado, pero no hay forma de navegar a "la persona tal como era en v2".
- **Sin feedback visual mientras carga el detalle de persona:** si Supabase tarda, la página queda en blanco hasta que el Server Component resuelve.
- **El campo `rápido` tiene tilde:** en la base de datos el valor es `"rápido"` (con tilde). El select en el formulario también usa `"rápido"`. Si se crea una persona desde SQL directamente, usar el valor con tilde.

---

## Decisiones de diseño importantes

**1. Agente cognitivo sin browser**
Se descartó Stagehand+Browserbase. El agente recibe URL y tarea y simula cognitivamente la experiencia como la persona. Ventaja: más rápido, más barato, sin dependencia de servicios externos. Limitación: Claude no ve el sitio real, infiere desde su conocimiento de la URL y la descripción del site.

**2. Sesión sincrónica**
`POST /api/sesiones/correr` bloquea hasta que Claude termina. No hay job queue ni WebSockets. Simple y suficiente para uso interno. Si se necesita escalar, reemplazar con una cola (Inngest, Trigger.dev, etc.).

**3. Server Components por defecto**
Todas las páginas de listado y detalle son Server Components que leen Supabase directamente. Los Client Components son mínimos: `PersonaForm` (formulario interactivo) y `_form.tsx` de nueva sesión (necesita `useEffect` y `fetch`).

**4. Separación page.tsx + _form.tsx en /sesiones/nueva**
En Next.js 14 App Router, `useSearchParams()` en un Client Component requiere Suspense. Para evitarlo, `page.tsx` es Server Component y lee `searchParams` como prop, pasando `persona_id` como prop al Client Component `_form.tsx`.

**5. Versionado de personas: muta, no crea**
Editar una persona actualiza la misma fila e incrementa `version`. La integridad histórica se mantiene porque cada sesión guarda `persona_snapshot`. No hay tabla de versiones separada.

**6. RLS abierta**
Las políticas de Supabase permiten todo sin autenticación. Apropiado para beta con equipo pequeño y confianza mutua. Antes de hacer público: implementar auth y RLS por `auth.uid()`.

---

## Convenciones de código

- TypeScript estricto — la excepción deliberada es `reporte: any` (JSON de Claude)
- Server Components por defecto, `'use client'` solo cuando hay interactividad o efectos
- PascalCase para componentes, camelCase para utils y hooks
- Todos los textos de UI en español
- `params` en páginas dinámicas de Next.js 14 es una `Promise` — siempre hacer `await params`
- El modelo Claude a usar en el agente es siempre `claude-sonnet-4-20250514`

---

## Comandos

```bash
npm install          # instalar dependencias
npm run dev          # desarrollo (corre en :3000, o :3001 si está ocupado)
npm run build        # build de producción
npx tsc --noEmit     # chequeo de tipos sin compilar
```

El schema de Supabase está en `schema.sql` en la raíz. Hay datos de seed con dos personas de ejemplo.
