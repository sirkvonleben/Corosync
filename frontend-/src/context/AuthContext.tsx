/**
 * @file AuthContext.tsx
 * @description Proveedor de contexto y Custom Hook para la gestión de autenticación global.
 * Administra el estado de la sesión activa en Firebase, barreras de verificación y limpieza de datos.
 * Mantiene Type-Safety estricto sin usar 'any' (ASVS / Clean Code).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// [B] Librerías de terceros (Vendor)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from 'firebase/auth'; // <-- Tipado oficial estricto

// [C] Componentes, Hooks, Utils y Estilos internos
import { auth } from '../config/firebase';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface AuthContextType {
  currentUser: User | null;
  handleLogout: () => Promise<void>;
  isLoadingSession: boolean;
}

export interface AuthProviderProps {
  children: ReactNode;
}

const AUTH_CONSTANTS = {
  ERRORS: {
    OUTSIDE_PROVIDER: 'useAuth debe ser utilizado dentro de un <AuthContext.Provider>.',
    LOGOUT_FAILED: 'Error al cerrar sesión: ',
  },
  // Llaves utilizadas en la app para limpiar la basura al salir.
  // Nota: No borramos los perfiles de director porque funcionan como "Recordar cuenta".
  STORAGE_KEYS_TO_CLEAR: [
    'integrante_session',
    'corosync_notifications'
  ] as string[], 
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/** Instancia del Contexto Global */
export const AuthContext = createContext<AuthContextType | null>(null);

/**
 * Custom Hook seguro para consumir el contexto de autenticación.
 * @throws {Error} Si se usa fuera del AuthProvider.
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error(AUTH_CONSTANTS.ERRORS.OUTSIDE_PROVIDER);
  }
  return context;
}

/**
 * Custom Hook orquestador que gestiona la conexión a Firebase Auth
 * y las políticas de limpieza locales.
 */
function useAuthProviderLogic(): AuthContextType {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  // Escuchar el estado de la sesión de Firebase en tiempo real
  useEffect(() => {
    // 👇 SOLUCIÓN AL ERROR 7006: Asignamos 'unknown' explícitamente para evitar 'any'
    const unsubscribe = auth.onAuthStateChanged(async (nativeUser: unknown) => {
      
      // Moldeamos de forma segura al tipo estricto 'User'
      const user = nativeUser as unknown as User;

      if (user) {
        // BARRERA DE SEGURIDAD GLOBAL (ASVS V2.7.1)
        // Solo permitimos que el estado global reconozca la sesión si el correo está verificado
        if (user.emailVerified) {
          setCurrentUser(user);
        } else {
          // Si Firebase intentó auto-loguear un usuario recién creado sin verificar, lo expulsamos
          await auth.signOut();
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setIsLoadingSession(false);
    });
    
    return unsubscribe;
  }, []);

  // Función de Logout que cumple con estándares de seguridad (ASVS V7.4.1)
  const handleLogout = async () => {
    try {
      setIsLoadingSession(true);
      
      // 1. Invalidar la sesión en Firebase (Revoca el Refresh Token en el servidor)
      await auth.signOut();

      // 2. Limpiar rastros locales de sesiones antiguas del dispositivo
      await AsyncStorage.multiRemove(AUTH_CONSTANTS.STORAGE_KEYS_TO_CLEAR);
      
      setCurrentUser(null);
    } catch (error) {
      console.error(AUTH_CONSTANTS.ERRORS.LOGOUT_FAILED, error);
    } finally {
      setIsLoadingSession(false);
    }
  };

  return { currentUser, handleLogout, isLoadingSession };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function AuthProvider({ children }: AuthProviderProps) {
  // A. Estado de Interfaz (Local)
  // B. Orquestación / Hooks de Dominio
  const authState = useAuthProviderLogic();

  // C. Orquestación de Eventos (Handlers)
  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // (El Provider siempre se renderiza para envolver a la app)

  // E. Renderizado Principal (Happy Path)
  return (
    <AuthContext.Provider value={authState}>
      {children}
    </AuthContext.Provider>
  );
}