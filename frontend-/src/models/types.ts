/**
 * @file types.ts
 * @description Contratos de dominio (Interfaces) y Tipos base de la aplicación.
 * Define la estructura de datos estricta para Usuarios, Eventos, Canciones y Coros.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// (No aplican dependencias)

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export const CALCULATED_ROLES = {
  CANTANTE: 'Cantante',
  MUSICO: 'Músico',
  POLIVALENTE: 'Polivalente',
} as const;
export type RolCalculado = typeof CALCULATED_ROLES[keyof typeof CALCULATED_ROLES];

export const EVENT_TYPES = {
  MISA: 'Misa',
  ENSAYO: 'Ensayo',
  RETIRO: 'Retiro',
} as const;
export type TipoEvento = typeof EVENT_TYPES[keyof typeof EVENT_TYPES];

export const MASS_PARTS = {
  ENTRADA: 'Entrada',
  PIEDAD: 'Piedad',
  GLORIA: 'Gloria',
  ALELUYA: 'Aleluya',
  COMUNION: 'Comunión',
  SALIDA: 'Salida',
  ADORACION: 'Adoración',
  ORDINARIO: 'Ordinario',
} as const;
export type ParteMisa = typeof MASS_PARTS[keyof typeof MASS_PARTS];

export const LITURGICAL_SEASONS = {
  ORDINARIO: 'ordinario',
  CUARESMA: 'cuaresma',
  SEMANA_SANTA: 'semana_santa',
  PASCUA: 'pascua',
  PENTECOSTES: 'pentecostes',
  ADVIENTO: 'adviento',
  NAVIDAD: 'navidad',
  EPIFANIA: 'epifania',
} as const;
export type TiempoLiturgico = typeof LITURGICAL_SEASONS[keyof typeof LITURGICAL_SEASONS];

export const ATTENDANCE_STATUS = {
  PRESENTE: 'presente',
  AUSENTE: 'ausente',
  JUSTIFICADO: 'justificado',
} as const;
export type EstadoAsistencia = typeof ATTENDANCE_STATUS[keyof typeof ATTENDANCE_STATUS];

// ============================================================================
// 3. SUBRUTINAS
// ============================================================================
// (No aplica)

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL (INTERFACES DE DOMINIO)
// ============================================================================
export interface User {
  id: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  es_cantante: boolean;
  es_musico: boolean;
  rol_calculado: RolCalculado; 
  rol: string; 
  instrumento?: string | null;
  coro?: string | null; 
  correo?: string;      
  password?: string;    
  directorId?: string;
}

export interface CoroEvent {
  id: string;
  titulo: string;
  fecha: string; 
  hora: string;
  tipo: TipoEvento;
  convocados: string[]; 
  setlist: string[]; 
  coro?: string; 
  descripcion?: string;
  tiempo_liturgico?: TiempoLiturgico | null; 
  partes_misa?: ParteMisa[]; 
  notas_descripcion?: string;
  syncScrollEnabled?: boolean; 
  currentScrollPosition?: number; 
  directorId?: string;
  asistencia?: Record<string, EstadoAsistencia>;
  notificarAutoridad?: boolean;
  destinatariosNotificacion?: string[];
  notificacionEnviada?: boolean; 
  createdAt?: string; 
  googleCalendarEventId?: string; 
}

export interface Song {
  id: string;
  titulo: string;
  artista?: string;
  tonoBase?: string;       
  bpm?: string | number;   
  etiquetas?: ParteMisa[]; 
  letra?: string;          
  audioUrl?: string;       
  hasChords?: boolean;     
  directorId?: string;
  syncScrollEnabled?: boolean; 
  currentScrollPosition?: number; 
}

export interface Coro {
  id: string;
  nombre: string;
  direccion?: string;
  directorId?: string;
  correosNotificacion?: string[]; 
}