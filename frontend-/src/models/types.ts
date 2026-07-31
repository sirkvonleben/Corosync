// frontend-snc/src/models/types.ts

export type RolCalculado = 'Cantante' | 'Músico' | 'Polivalente';

export interface User {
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
  directorId?: string;
  asistencia?: Record<string, EstadoAsistencia>; 
}

export interface Song {
  id: string;
  titulo: string;
  artista?: string;
  tono?: string;
  etiquetas?: ParteMisa[]; 
  letra?: string;
  enlace_youtube?: string;
  directorId?: string;
}

export interface Coro {
  id: string;
  nombre: string;
  direccion?: string;
  directorId?: string;
}