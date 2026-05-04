-- =============================================================
-- Synthetic Users — Schema de Supabase
-- Correr en: Supabase Dashboard → SQL Editor → New query
-- =============================================================

-- Extensiones necesarias
create extension if not exists "uuid-ossp";

-- =============================================================
-- TABLA: personas
-- Perfiles sintéticos reutilizables con versionado
-- =============================================================
create table personas (
  id uuid primary key default uuid_generate_v4(),
  nombre text not null,
  descripcion text,
  configuracion jsonb not null default '{}',
  version integer not null default 1,
  activa boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices
create index personas_activa_idx on personas(activa);
create index personas_created_at_idx on personas(created_at desc);

-- Trigger para updated_at automático
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger personas_updated_at
  before update on personas
  for each row execute function update_updated_at();

-- =============================================================
-- TABLA: sesiones
-- Instancias de testing: una persona + una URL + una tarea
-- =============================================================
create table sesiones (
  id uuid primary key default uuid_generate_v4(),
  persona_id uuid not null references personas(id) on delete restrict,
  persona_version integer not null,
  persona_snapshot jsonb not null,       -- copia del perfil al momento de correr
  url text not null,
  tarea text not null,
  status text not null default 'pending'
    check (status in ('pending', 'running', 'done', 'error')),
  reporte jsonb,                          -- output completo del agente
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices
create index sesiones_persona_id_idx on sesiones(persona_id);
create index sesiones_status_idx on sesiones(status);
create index sesiones_created_at_idx on sesiones(created_at desc);

create trigger sesiones_updated_at
  before update on sesiones
  for each row execute function update_updated_at();

-- =============================================================
-- TABLA: findings
-- Fricciones individuales extraídas de cada sesión
-- =============================================================
create table findings (
  id uuid primary key default uuid_generate_v4(),
  sesion_id uuid not null references sesiones(id) on delete cascade,
  paso integer not null,
  descripcion_paso text,
  friccion text not null,
  severidad integer not null default 1
    check (severidad in (1, 2, 3)),
  accion_sugerida text,
  elemento_ui text,
  created_at timestamptz not null default now()
);

-- Índices
create index findings_sesion_id_idx on findings(sesion_id);
create index findings_severidad_idx on findings(severidad);

-- =============================================================
-- RLS (Row Level Security)
-- Por ahora: acceso abierto con anon key (equipo de confianza)
-- Para producción real: agregar auth por usuario
-- =============================================================
alter table personas enable row level security;
alter table sesiones enable row level security;
alter table findings enable row level security;

-- Política: cualquiera con la anon key puede leer y escribir
create policy "acceso_abierto_personas" on personas
  for all using (true) with check (true);

create policy "acceso_abierto_sesiones" on sesiones
  for all using (true) with check (true);

create policy "acceso_abierto_findings" on findings
  for all using (true) with check (true);

-- =============================================================
-- DATOS DE EJEMPLO
-- Dos personas iniciales para empezar a testear
-- =============================================================
insert into personas (nombre, descripcion, configuracion) values
(
  'Operador de comercio — nivel básico',
  'Dueño de un local de ropa en Rosario. Usa smartphone para todo pero evita apps nuevas.',
  '{
    "demografia": {
      "edad": 42,
      "ocupacion": "Dueño de comercio textil",
      "ciudad": "Rosario",
      "nivel_digital": "básico"
    },
    "comportamiento_navegacion": {
      "patron": "escanea titulares, ignora texto largo",
      "velocidad": "lento",
      "tolerancia_friccion": "muy baja",
      "clickea_sin_leer": true
    },
    "motivaciones": [
      "entender cuántos puntos tienen sus clientes",
      "activar una promoción rápido"
    ],
    "fricciones_previas": [
      "se confunde con formularios de más de 3 campos",
      "abandona si no encuentra lo que busca en 30 segundos",
      "no lee mensajes de error, cierra la pantalla"
    ],
    "sesgos_cognitivos": ["satisficing", "ansiedad ante errores", "aversión a lo desconocido"],
    "voz_think_aloud": "directo, impaciente, habla en primera persona, usa lenguaje coloquial rioplatense, se frustra en voz alta"
  }'::jsonb
),
(
  'Consumidor final — usuario activo',
  'Mujer de 28 años de CABA. Usa programas de loyalty en varias apps, compara beneficios.',
  '{
    "demografia": {
      "edad": 28,
      "ocupacion": "Empleada administrativa",
      "ciudad": "Buenos Aires",
      "nivel_digital": "avanzado"
    },
    "comportamiento_navegacion": {
      "patron": "lee los detalles antes de actuar",
      "velocidad": "moderado",
      "tolerancia_friccion": "media",
      "clickea_sin_leer": false
    },
    "motivaciones": [
      "maximizar sus puntos y beneficios",
      "entender exactamente cuándo vencen sus puntos",
      "comparar opciones antes de canjear"
    ],
    "fricciones_previas": [
      "se molesta si la información de beneficios no es clara",
      "desconfía de procesos con muchos pasos sin confirmación",
      "abandona si no hay feedback visual de sus acciones"
    ],
    "sesgos_cognitivos": ["maximización", "aversión a la pérdida", "comparación social"],
    "voz_think_aloud": "analítica, hace preguntas en voz alta, compara con otras apps que conoce, expresa expectativas explícitamente"
  }'::jsonb
);
