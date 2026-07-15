// Usamos Union Types para restringir los roles permitidos
export type RolCalculado = 'Cantante' | 'Músico' | 'Polivalente';

export interface User {
  id: string;
  nombre_completo: string;
  fecha_nacimiento: string; // Formato ISO 8601 recomendado (YYYY-MM-DD)
  es_cantante: boolean;
  es_musico: boolean;
  rol_calculado: RolCalculado;
  instrumento?: string; // Opcional, solo requerido si es músico
}