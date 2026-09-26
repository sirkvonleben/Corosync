/**
 * @file dateFormatter.ts
 * @description Utilidad pura para formatear fechas a un formato legible en español, 
 * compensando automáticamente la desviación de la zona horaria local.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
// (No requiere dependencias externas de React para esta utilidad)

// [B] Librerías de terceros (Vendor)
// (Sin dependencias externas)

// [C] Componentes, Hooks, Utils y Estilos internos
// (Sin dependencias internas)

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
// Configuraciones centralizadas para la internacionalización
const LOCALE = {
  SPANISH: 'es-ES',
} as const;

// Tipado estricto nativo para las opciones de formato
const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
};

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Ajusta la fecha para compensar la desviación de la zona horaria local.
 * Evita problemas comunes donde una fecha UTC se renderiza como el día anterior en la UI.
 * 
 * @param {string} dateString - Cadena de texto con la fecha original.
 * @returns {Date} Instancia de Date corregida al horario local.
 */
function createTimezoneAdjustedDate(dateString: string): Date {
  const date = new Date(dateString);
  // Compensación del offset de la zona horaria actual
  date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
  return date;
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
/**
 * Formatea un string de fecha a un formato largo y descriptivo en español.
 * 
 * @param {string} dateString - Fecha a formatear (ej. ISO 8601).
 * @returns {string} Fecha formateada o un string vacío si la entrada es inválida.
 */
export function formatDateToSpanish(dateString: string): string {
  // D. Cláusulas de Guarda (Early Returns para Error/Valores Nulos)
  if (!dateString) {
    return '';
  }

  // B. Orquestación / Lógica de Dominio
  const adjustedDate = createTimezoneAdjustedDate(dateString);

  // E. Renderizado / Retorno Principal (Happy Path)
  return adjustedDate.toLocaleDateString(LOCALE.SPANISH, DATE_FORMAT_OPTIONS);
}