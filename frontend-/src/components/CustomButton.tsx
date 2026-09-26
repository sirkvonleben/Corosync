/**
 * @file CustomButton.tsx
 * @description Componente de botón reutilizable con soporte para múltiples variantes (primario, secundario) y estados (deshabilitado).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React from 'react';
import { 
  TouchableOpacity, 
  Text, 
  StyleSheet, 
  ViewStyle, 
  TextStyle, 
  StyleProp 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
// (Sin dependencias externas)

// [C] Componentes, Hooks, Utils y Estilos internos
// (Sin dependencias internas)

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export const BUTTON_VARIANTS = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
} as const;

export type ButtonVariant = typeof BUTTON_VARIANTS[keyof typeof BUTTON_VARIANTS];

export interface CustomButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Constantes inmutables de configuración visual
const BUTTON_CONFIG = {
  ACTIVE_OPACITY: 0.7,
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  SECONDARY_BG: '#ffffff',
  SECONDARY_BORDER: '#e2e8f0',
  SECONDARY_TEXT: '#475569',
  DISABLED_BG: '#94a3b8',
  TEXT_LIGHT: '#ffffff',
  TRANSPARENT: 'transparent',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
interface ComputedStyles {
  containerStyle: StyleProp<ViewStyle>[];
  textStyle: StyleProp<TextStyle>[];
}

/**
 * Subrutina pura que calcula los estilos aplicables basándose en la variante y estado.
 * Aísla la lógica condicional fuera de la vista.
 */
function getButtonStyle(variant: ButtonVariant, disabled: boolean): ComputedStyles {
  const isPrimary = variant === BUTTON_VARIANTS.PRIMARY;

  const containerStyle: StyleProp<ViewStyle>[] = [
    styles.buttonBase,
    isPrimary ? styles.primaryBg : styles.secondaryBg,
    disabled && styles.disabledBg,
  ];

  const textStyle: StyleProp<TextStyle>[] = [
    styles.textBase,
    isPrimary ? styles.primaryText : styles.secondaryText,
    disabled && styles.disabledText,
  ];

  return { containerStyle, textStyle };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function CustomButton({ 
  title, 
  onPress, 
  variant = BUTTON_VARIANTS.PRIMARY, 
  disabled = false,
  style 
}: CustomButtonProps) {
  
  // A. Estado de Interfaz (Local)
  // (Este componente es controlado y no requiere estado local)

  // B. Orquestación / Hooks de Dominio
  const { containerStyle, textStyle } = getButtonStyle(variant, disabled);

  // C. Orquestación de Eventos (Handlers)
  // (Manejado directamente por la prop onPress delegada al padre)

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // (No aplican para este componente puramente presentacional)

  // E. Renderizado Principal (Happy Path)
  return (
    <TouchableOpacity 
      style={[containerStyle, style]} 
      onPress={onPress}
      disabled={disabled}
      activeOpacity={BUTTON_CONFIG.ACTIVE_OPACITY}
    >
      <Text style={textStyle}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  buttonBase: {
    borderRadius: 14, 
    paddingVertical: 16, 
    alignItems: 'center', 
    justifyContent: 'center',
  },
  primaryBg: {
    backgroundColor: COLORS.PRIMARY,
    shadowColor: COLORS.PRIMARY, 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 8, 
    elevation: 4,
  },
  secondaryBg: {
    backgroundColor: COLORS.SECONDARY_BG, 
    borderWidth: 1, 
    borderColor: COLORS.SECONDARY_BORDER,
  },
  disabledBg: {
    backgroundColor: COLORS.DISABLED_BG, 
    shadowOpacity: 0,
    borderColor: COLORS.TRANSPARENT,
  },
  textBase: {
    fontWeight: '800', 
    fontSize: 15,
  },
  primaryText: { 
    color: COLORS.TEXT_LIGHT,
  },
  secondaryText: { 
    color: COLORS.SECONDARY_TEXT,
  },
  disabledText: { 
    color: COLORS.TEXT_LIGHT,
  }
});