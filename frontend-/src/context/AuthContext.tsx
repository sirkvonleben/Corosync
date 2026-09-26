/**
 * @file AuthContext.tsx
 * @description Definición del contexto de autenticación y Custom Hook para consumirlo.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
import { createContext, useContext } from 'react';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface AuthContextType {
  handleLogout: () => Promise<void> | void;
}

const ERROR_MESSAGES = {
  OUTSIDE_PROVIDER: 'useAuth debe ser utilizado dentro de un <AuthContext.Provider>.',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
export const AuthContext = createContext<AuthContextType | null>(null);

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error(ERROR_MESSAGES.OUTSIDE_PROVIDER);
  }
  return context;
}