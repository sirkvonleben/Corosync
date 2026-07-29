// frontend-snc/src/models/types.ts

export type RolCalculado = 'Cantante' | 'Músico' | 'Polivalente';

export interface User {
  id: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string; 
  es_cantante: boolean;
  es_musico: boolean;
  rol?: string;
  rol_calculado: RolCalculado;
  instrumento?: string; 
}

export type TipoEvento = 'Misa' | 'Ensayo' | 'Retiro';

export type TiempoLiturgico = 
  | 'ordinario' 
  | 'cuaresma' 
  | 'semana_santa' 
  | 'pascua' 
  | 'pentecostes' 
  | 'adviento' 
  | 'navidad' 
  | 'epifania';

export type ParteMisa = 
  | 'Entrada' 
  | 'Piedad' 
  | 'Gloria' 
  | 'Aleluya' 
  | 'Comunión' 
  | 'Salida' 
  | 'Adoración' 
  | 'Ordinario';

// <-- NUEVO: Tipos estrictos para la asistencia
export type EstadoAsistencia = 'presente' | 'ausente' | 'justificado';

export interface CoroEvent {
  id: string;
  titulo: string;
  tipo: TipoEvento;
  fecha: string; 
  hora: string;
  lugar: string;
  descripcion?: string;
  tiempo_liturgico?: TiempoLiturgico; 
  partes_misa?: ParteMisa[]; 
  notas_descripcion?: string;
  convocados: string[]; 
  setlist: string[]; 
  // <-- NUEVO: Diccionario que mapea ID del usuario con su estado
  asistencia?: Record<string, EstadoAsistencia>; 
}

export interface Song {
  id: string;
  titulo: string;
  autor?: string;
  tono: string; 
  bpm?: string; 
  enlace?: string; 
  letra: string; 
}