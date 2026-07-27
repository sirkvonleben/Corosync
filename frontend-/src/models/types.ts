// Usamos Union Types para restringir los roles permitidos
export type RolCalculado = 'Cantante' | 'Músico' | 'Polivalente';

export interface User {
  id: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string; // Formato ISO 8601 recomendado (YYYY-MM-DD)
  es_cantante: boolean;
  es_musico: boolean;
  rol?: string;
  rol_calculado: RolCalculado;
  instrumento?: string; // Opcional, solo requerido si es músico
}
// Tipos estrictos para la gestión de eventos según las reglas de negocio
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

// Usamos el nombre CoroEvent para evitar conflictos con el objeto "Event" nativo del navegador/JavaScript
export interface CoroEvent {
  id: string;
  titulo: string;
  tipo: TipoEvento;
  fecha: string; // Formato ISO 8601 (YYYY-MM-DD)
  hora: string;
  lugar: string;
  tiempo_liturgico?: TiempoLiturgico; // Opcional, principalmente para Misas
  partes_misa?: ParteMisa[]; // Arreglo de strings con los momentos litúrgicos
  notas_descripcion?: string;
  convocados: string[]; // Array de IDs de los usuarios (Users)
  setlist: string[]; // Array de IDs de las canciones (Songs)
}

export interface Song {
  id: string;
  titulo: string;
  autor?: string;
  tono: string; // Ej. "Do Mayor", "C", "G"
  bpm?: string; // Tempo (Beats per minute)
  enlace?: string; // URL de YouTube o Spotify
  letra: string; // Contendrá la letra y los acordes en formato [Acorde]
}