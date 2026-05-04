export interface PersonaConfig {
  demografia: {
    edad: number;
    ocupacion: string;
    ciudad: string;
    nivel_digital: 'basico' | 'intermedio' | 'avanzado';
  };
  comportamiento_navegacion: {
    patron: string;
    velocidad: 'lento' | 'normal' | 'rápido';
    tolerancia_friccion: 'baja' | 'media' | 'alta';
    clickea_sin_leer: boolean;
  };
  motivaciones: string[];
  fricciones_previas: string[];
  sesgos_cognitivos: string[];
  voz_think_aloud: string;
}

export interface Persona {
  id: string;
  nombre: string;
  descripcion: string;
  configuracion: PersonaConfig;
  version: number;
  activa: boolean;
  created_at: string;
  updated_at: string;
}

export interface PasoInteractivo {
  numero: number;
  screenshot_base64: string;
  media_type: 'image/png' | 'image/jpeg' | 'image/webp';
  nota_usuario?: string;
  think_aloud: string;
  accion_sugerida: string;
  friccion: string | null;
  severidad: 1 | 2 | 3 | null;
  elemento_ui: string | null;
  tarea_completada: boolean;
  timestamp: string;
}

export interface ReporteInteractivo {
  pasos: PasoInteractivo[];
  resumen?: string;
  tasa_exito?: 'completado' | 'parcial' | 'abandonado';
  conclusion?: string;
  recomendaciones?: string[];
}

export interface Sesion {
  id: string;
  persona_id: string;
  persona_version: number;
  persona_snapshot: PersonaConfig;
  url: string;
  tarea: string;
  status: 'pending' | 'running' | 'done' | 'error';
  reporte: ReporteInteractivo | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface Finding {
  id: string;
  sesion_id: string;
  paso: number;
  descripcion_paso: string;
  friccion: string;
  severidad: 1 | 2 | 3;
  accion_sugerida: string;
  elemento_ui: string;
  created_at: string;
}
