/**
 * @file LoadingModal.tsx
 * @description Componente presentacional que bloquea la pantalla con un indicador de carga.
 * Se utiliza para operaciones asíncronas globales que impiden la interacción del usuario.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React from 'react';
import { 
  Modal, 
  View, 
  Text, 
  ActivityIndicator, 
  StyleSheet 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
// (Sin dependencias externas)

// [C] Componentes, Hooks, Utils y Estilos internos
// (Sin dependencias internas)

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface LoadingModalProps {
  /** Determina si el modal bloqueador de pantalla está visible */
  visible: boolean;
  /** Mensaje opcional debajo del spinner */
  message?: string;
}

// Textos por defecto
const DEFAULT_TEXTS = {
  LOADING_MESSAGE: 'Cargando información...',
} as const;

// Configuración de UI e íconos
const UI_CONFIG = {
  INDICATOR_SIZE: 'large',
} as const;

// Paleta de colores centralizada
const COLORS = {
  PRIMARY: '#2563eb',
  TEXT_MAIN: '#1e293b',
  BOX_BG: '#ffffff',
  BORDER: '#f1f5f9',
  SHADOW: '#000',
  OVERLAY_BG: 'rgba(255, 255, 255, 0.8)',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
// (Componente puramente presentacional, no requiere subrutinas ni hooks locales)

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function LoadingModal({ 
  visible, 
  message = DEFAULT_TEXTS.LOADING_MESSAGE 
}: LoadingModalProps) {
  
  // A. Estado de Interfaz (Local)
  // (Este componente es controlado y "tonto", no requiere estado local)

  // B. Orquestación / Hooks de Dominio
  // (No aplica)

  // C. Orquestación de Eventos (Handlers)
  // (No aplica)

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // (En RN, <Modal> debe renderizarse siempre en el árbol para manejar sus propias animaciones
  // en base a la prop 'visible')

  // E. Renderizado Principal (Happy Path)
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.box}>
          <ActivityIndicator 
            size={UI_CONFIG.INDICATOR_SIZE} 
            color={COLORS.PRIMARY} 
          />
          <Text style={styles.text}>
            {message}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  overlay: { 
    flex: 1, 
    backgroundColor: COLORS.OVERLAY_BG, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  box: { 
    backgroundColor: COLORS.BOX_BG, 
    padding: 24, 
    borderRadius: 16, 
    alignItems: 'center', 
    shadowColor: COLORS.SHADOW, 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 12, 
    elevation: 5, 
    borderWidth: 1, 
    borderColor: COLORS.BORDER 
  },
  text: { 
    marginTop: 16, 
    fontSize: 14, 
    fontWeight: '700', 
    color: COLORS.TEXT_MAIN 
  }
});