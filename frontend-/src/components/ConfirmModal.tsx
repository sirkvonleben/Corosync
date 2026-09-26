/**
 * @file ConfirmModal.tsx
 * @description Componente presentacional reutilizable para diálogos de confirmación.
 * Soporta variantes destructivas (ej. eliminar) e informativas.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { ComponentProps } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';

// [B] Librerías de terceros (Vendor)
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
// (No aplican dependencias internas para este componente UI puro)

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
}

// Tipado estricto inferido directamente de la librería de íconos
type IoniconsName = ComponentProps<typeof Ionicons>['name'];

interface ModalThemeConfig {
  iconColor: string;
  iconBg: string;
  confirmBtnColor: string;
  iconName: IoniconsName;
}

// Constantes inmutables
const DEFAULT_TEXTS = {
  CONFIRM: 'Sí, continuar',
  CANCEL: 'No, cancelar',
} as const;

const MODAL_THEME = {
  DESTRUCTIVE: {
    ICON_COLOR: '#d97706',
    ICON_BG: '#fffbeb',
    CONFIRM_BTN_COLOR: '#ef4444',
    ICON_NAME: 'warning-outline' as IoniconsName,
  },
  INFO: {
    ICON_COLOR: '#2563eb',
    ICON_BG: '#eff6ff',
    CONFIRM_BTN_COLOR: '#2563eb',
    ICON_NAME: 'information-circle-outline' as IoniconsName,
  },
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Función pura que determina la paleta de colores y el ícono 
 * basándose en el nivel de riesgo de la acción.
 */
function getModalThemeConfig(isDestructive: boolean): ModalThemeConfig {
  const theme = isDestructive ? MODAL_THEME.DESTRUCTIVE : MODAL_THEME.INFO;
  
  return {
    iconColor: theme.ICON_COLOR,
    iconBg: theme.ICON_BG,
    confirmBtnColor: theme.CONFIRM_BTN_COLOR,
    iconName: theme.ICON_NAME,
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function ConfirmModal({
  visible,
  title,
  message,
  onCancel,
  onConfirm,
  confirmText = DEFAULT_TEXTS.CONFIRM,
  cancelText = DEFAULT_TEXTS.CANCEL,
  isDestructive = true,
}: ConfirmModalProps) {
  
  // A. Estado de Interfaz (Local)
  // (No hay estado local en este componente controlado)

  // B. Orquestación / Hooks de Dominio
  const themeConfig = getModalThemeConfig(isDestructive);

  // C. Orquestación de Eventos (Handlers)
  const handleConfirm = () => {
    onConfirm();
    onCancel(); // Asume que onCancel cambia la prop `visible` a false en el padre
  };

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Nota: En React Native, NO hacemos "if (!visible) return null" en el root 
  // porque el componente <Modal> necesita renderizarse para ejecutar sus animaciones de salida.

  // E. Renderizado Principal (Happy Path)
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          
          <View style={[styles.iconContainer, { backgroundColor: themeConfig.iconBg }]}>
            <Ionicons 
              name={themeConfig.iconName} 
              size={32} 
              color={themeConfig.iconColor} 
            />
          </View>
          
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          
          <View style={styles.modalActions}>
            <TouchableOpacity 
              style={styles.btnCancel} 
              onPress={onCancel}
              activeOpacity={0.7}
            >
              <Text style={styles.btnCancelText}>{cancelText}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.btnConfirm, { backgroundColor: themeConfig.confirmBtnColor }]} 
              onPress={handleConfirm}
              activeOpacity={0.7}
            >
              <Text style={styles.btnConfirmText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
          
        </View>
      </View>
    </Modal>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(15, 23, 42, 0.6)', 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 24 
  },
  modalContent: { 
    width: '100%', 
    backgroundColor: '#ffffff', 
    borderRadius: 24, 
    padding: 24, 
    alignItems: 'center', 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 10 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 20, 
    elevation: 15 
  },
  iconContainer: { 
    width: 64, 
    height: 64, 
    borderRadius: 32, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 16 
  },
  modalTitle: { 
    fontSize: 22, 
    fontWeight: '900', 
    color: '#1e293b', 
    marginBottom: 8, 
    textAlign: 'center' 
  },
  modalMessage: { 
    fontSize: 15, 
    color: '#475569', 
    textAlign: 'center', 
    marginBottom: 24, 
    lineHeight: 22 
  },
  modalActions: { 
    flexDirection: 'row', 
    gap: 12, 
    width: '100%' 
  },
  btnCancel: { 
    flex: 1, 
    backgroundColor: '#f1f5f9', 
    paddingVertical: 14, 
    borderRadius: 14, 
    alignItems: 'center' 
  },
  btnCancelText: { 
    color: '#334155', 
    fontWeight: '700', 
    fontSize: 15 
  },
  btnConfirm: { 
    flex: 1, 
    paddingVertical: 14, 
    borderRadius: 14, 
    alignItems: 'center', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 8, 
    elevation: 4 
  },
  btnConfirmText: { 
    color: '#ffffff', 
    fontWeight: '800', 
    fontSize: 15 
  },
});