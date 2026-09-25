// frontend-snc/src/models/types.ts

export type RolCalculado = 'Cantante' | 'Músico' | 'Polivalente';

export interface User {
  rol: string;
  id: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  es_cantante: boolean;
  es_musico: boolean;
  rol_calculado: string;
  instrumento?: string | null;
  coro?: string | null; 
  correo?: string;      
  password?: string;    
  directorId?: string;
}

export type TipoEvento = 'Misa' | 'Ensayo' | 'Retiro';
export type ParteMisa = 'Entrada' | 'Piedad' | 'Gloria' | 'Aleluya' | 'Comunión' | 'Salida' | 'Adoración' | 'Ordinario';

export type TiempoLiturgico = 
  | 'ordinario' 
  | 'cuaresma' 
  | 'semana_santa' 
  | 'pascua' 
  | 'pentecostes' 
  | 'adviento' 
  | 'navidad' 
  | 'epifania';

export type EstadoAsistencia = 'presente' | 'ausente' | 'justificado';

export interface CoroEvent {
  id: string;
  titulo: string;
  fecha: string; 
  hora: string;
  coro?: string; // <--- ¡AQUÍ ESTABA EL ERROR! Ya está en minúscula ("coro")
  descripcion?: string;
  tipo: TipoEvento;
  tiempo_liturgico?: string | null;
  partes_misa?: ParteMisa[]; 
  notas_descripcion?: string;
  convocados: string[]; 
  setlist: string[]; 
  syncScrollEnabled?: boolean; // <-- NUEVO: Para saber si el scroll está vinculado
  currentScrollPosition?: number; // <-- NUEVO: Posición 'Y' dictada por el director
  directorId?: string;
  asistencia?: Record<string, EstadoAsistencia>;
  notificarAutoridad?: boolean;
  destinatariosNotificacion?: string[];
  notificacionEnviada?: boolean; // Para que el backend sepa si ya lo envió
  createdAt?: string; // Marca de tiempo para calcular los 2 minutos
  googleCalendarEventId?: string; // Para futuras ediciones/eliminaciones
}

export interface Song {
  id: string;
  titulo: string;
  artista?: string;
  tonoBase?: string;       // Ej: "C", "D", "Re Mayor"
  bpm?: string | number;   // Ej: 110
  etiquetas?: ParteMisa[]; // ['Entrada', 'Comunión', etc.]
  letra?: string;          // Aquí guardaremos el texto procesado o raw
  audioUrl?: string;       // URL del archivo subido
  hasChords?: boolean;     // Para saber si usamos el motor de acordes
  directorId?: string;
}

export interface Coro {
  id: string;
  nombre: string;
  direccion?: string;
  directorId?: string;
}