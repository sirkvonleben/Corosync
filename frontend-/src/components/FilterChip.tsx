/**
 * @file FilterChip.tsx
 * @description Componente presentacional de tipo "Chip" o "Píldora".
 * Se utiliza para filtros seleccionables en listas o vistas de búsqueda.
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
export interface FilterChipProps {
  label: string;
  isActive: boolean;
  onPress: () => void;
}

// Configuración de UX
const CONFIG = {
  ACTIVE_OPACITY: 0.7,
} as const;

// Paleta centralizada para el componente
const COLORS = {
  BG_IDLE: '#f1f5f9',
  BG_ACTIVE: '#eff6ff',
  BORDER_IDLE: 'transparent',
  BORDER_ACTIVE: '#3b82f6',
  TEXT_IDLE: '#64748b',
  TEXT_ACTIVE: '#2563eb',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
interface ComputedStyles {
  containerStyle: StyleProp<ViewStyle>[];
  textStyle: StyleProp<TextStyle>[];
}

/**
 * Subrutina pura para determinar los estilos condicionales del Chip.
 * Evita la mezcla de lógica booleana directamente dentro del JSX.
 */
function getChipStyle(isActive: boolean): ComputedStyles {
  return {
    containerStyle: [
      styles.chip,
      isActive && styles.chipActive
    ],
    textStyle: [
      styles.text,
      isActive && styles.textActive
    ]
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function FilterChip({ label, isActive, onPress }: FilterChipProps) {
  // A. Estado de Interfaz (Local)
  // (Componente tonto/controlado, no maneja estado local)

  // B. Orquestación / Hooks de Dominio
  const { containerStyle, textStyle } = getChipStyle(isActive);

  // C. Orquestación de Eventos (Handlers)
  // (Manejado directamente por la prop onPress delegada al padre)

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // (No aplican para este componente)

  // E. Renderizado Principal (Happy Path)
  return (
    <TouchableOpacity
      style={containerStyle}
      onPress={onPress}
      activeOpacity={CONFIG.ACTIVE_OPACITY}
    >
      <Text style={textStyle}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  chip: {
    backgroundColor: COLORS.BG_IDLE,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.BORDER_IDLE,
  },
  chipActive: {
    backgroundColor: COLORS.BG_ACTIVE,
    borderColor: COLORS.BORDER_ACTIVE,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.TEXT_IDLE,
  },
  textActive: {
    color: COLORS.TEXT_ACTIVE,
  },
});