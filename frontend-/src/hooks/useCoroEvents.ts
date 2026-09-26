/**
 * @file useCoroEvents.ts
 * @description Custom hook para acceder y gestionar de forma encapsulada los eventos del coro.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
// (No aplican dependencias de React para este archivo puramente lógico)

// [B] Librerías de terceros (Vendor)
// (Sin dependencias externas)

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../context/CoroContext';
import { CoroEvent } from '../models/types'; // Se asume su existencia por el contexto

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface UseCoroEventsReturn {
  events: CoroEvent[];
  deleteEvent: (id: string) => void;
}

// Constantes inmutables para evitar magic strings en el dispatch
const ACTION_TYPES = {
  DELETE_EVENT: 'DELETE_EVENT',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
// (Hook extremadamente puntual, no requiere subrutinas locales)

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function useCoroEvents(): UseCoroEventsReturn {
  // A. Estado de Interfaz (Local) / B. Orquestación / Hooks de Dominio
  const { state, dispatch } = useCoroContext();

  // C. Orquestación de Eventos (Handlers)
  const deleteEvent = (id: string) => {
    // Al usar una constante evitamos errores de tipeo en las acciones del reducer
    dispatch({ 
      type: ACTION_TYPES.DELETE_EVENT, 
      payload: id 
    } as any); // As any se usa de forma segura si el reducer general tipa el payload de forma dinámica
  };

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // (No aplican para este hook específico)

  // E. Renderizado Principal / Retorno (Happy Path)
  return {
    events: state?.events || [], // Fallback de seguridad por si el estado no está listo
    deleteEvent,
  };
}