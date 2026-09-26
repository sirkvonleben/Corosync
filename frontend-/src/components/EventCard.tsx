/**
 * @file EventCard.tsx
 * @description Tarjeta presentacional para mostrar los detalles de un evento del coro.
 * Incluye lógica de permisos (Director) para edición y eliminación.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';

// [B] Librerías de terceros (Vendor)
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { CoroEvent, User } from '../models/types';
import { useCoroContext } from '../context/CoroContext';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface EventCardProps {
  evento: CoroEvent;
  onDelete: (id: string, titulo: string) => void;
  onEdit: (evento: CoroEvent) => void;
  isDirector?: boolean;
}

interface EventTheme {
  border: string;
  bg: string;
}

// Constantes inmutables
const UI_CONSTANTS = {
  MAX_DESC_LENGTH: 150,
  LONG_PRESS_DELAY_MS: 500,
} as const;

const EVENT_TYPES = {
  MISA: 'Misa',
  ENSAYO: 'Ensayo',
} as const;

const LITURGICAL_SEASONS: Record<string, string> = {
  ordinario: 'Tiempo Ordinario',
  cuaresma: 'Cuaresma',
  semana_santa: 'Semana Santa',
  pascua: 'Pascua',
  pentecostes: 'Pentecostés',
  adviento: 'Adviento',
  navidad: 'Navidad',
  epifania: 'Epifanía',
} as const;

const THEME_COLORS = {
  MISA: { border: '#2563eb', bg: '#eff6ff' },
  ENSAYO: { border: '#9333ea', bg: '#faf5ff' },
  DEFAULT: { border: '#d97706', bg: '#fffbeb' },
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Calcula los colores semánticos basados en el tipo de evento.
 */
function getEventTheme(tipo: string): EventTheme {
  if (tipo === EVENT_TYPES.MISA) return THEME_COLORS.MISA;
  if (tipo === EVENT_TYPES.ENSAYO) return THEME_COLORS.ENSAYO;
  return THEME_COLORS.DEFAULT;
}

/**
 * Filtra los usuarios convocados asegurando que pertenecen al mismo coro.
 */
function getValidAttendeesCount(convocados: string[] = [], allUsers: User[] = [], coroId: string): number {
  return convocados.filter(id => {
    const user = allUsers.find(u => u.id === id);
    return user && user.coro === coroId;
  }).length;
}

/**
 * Formatea la fecha para extraer el día de la semana y el día del mes.
 */
function formatEventDate(fecha: string): { diaLetra: string; mesFormat: string } {
  // Se fuerza a las 12:00 para evitar desplazamientos por zona horaria
  const dateObj = new Date(`${fecha}T12:00:00`);
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  
  return {
    diaLetra: dias[dateObj.getDay()],
    mesFormat: dateObj.getDate().toString().padStart(2, '0'),
  };
}

/**
 * Trunca textos largos y añade elipsis.
 */
function truncateDescription(text?: string | null): string | null {
  if (!text) return null;
  return text.length > UI_CONSTANTS.MAX_DESC_LENGTH 
    ? `${text.substring(0, UI_CONSTANTS.MAX_DESC_LENGTH)}...` 
    : text;
}

/**
 * Mapea el código de tiempo litúrgico a su nombre legible.
 */
function formatSeason(season?: string | null): string | null {
  if (!season) return null;
  return LITURGICAL_SEASONS[season] || season;
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function EventCard({ 
  evento, 
  onDelete, 
  onEdit, 
  isDirector = false 
}: EventCardProps) {
  
  // A. Estado de Interfaz (Local)
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // B. Orquestación / Hooks de Dominio
  const { state } = useCoroContext();
  const allUsers = state?.users || [];

  const theme = getEventTheme(evento.tipo);
  const { diaLetra, mesFormat } = formatEventDate(evento.fecha);
  const attendeesCount = getValidAttendeesCount(evento.convocados, allUsers, evento.id!);
  
  const seasonLabel = formatSeason(evento.tiempo_liturgico);
  const truncatedDesc = truncateDescription(evento.descripcion);

  // C. Orquestación de Eventos (Handlers)
  const handleOpenDelete = (e?: any) => {
    if (e?.stopPropagation) e.stopPropagation();
    if (isDirector) setShowDeleteModal(true);
  };

  const handleCloseDelete = () => setShowDeleteModal(false);

  const handleDeleteConfirm = () => {
    handleCloseDelete();
    onDelete(evento.id, evento.titulo);
  };

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // (No aplican para este componente)

  // E. Renderizado Principal (Happy Path)
  return (
    <>
      <TouchableOpacity 
        style={styles.cardContainer} 
        activeOpacity={0.8}
        onPress={() => onEdit(evento)} 
        onLongPress={handleOpenDelete} 
        delayLongPress={UI_CONSTANTS.LONG_PRESS_DELAY_MS} 
      >
        <View style={[styles.sideIndicator, { backgroundColor: theme.border }]} />
        
        <View style={styles.cardMain}>
          
          {/* Botón de Eliminar - Esquina Superior Derecha */}
          {isDirector && (
            <TouchableOpacity 
              style={styles.deleteBtn} 
              onPress={handleOpenDelete}
            >
              <Ionicons name="trash-outline" size={14} color="#ef4444" />
            </TouchableOpacity>
          )}

          <View style={styles.columnsWrapper}>
            {/* COLUMNA IZQUIERDA (Tipo, Título, Descripción) */}
            <View style={styles.leftColumn}>
              <View style={[styles.typePill, { backgroundColor: theme.bg }]}>
                <Text style={[styles.typeText, { color: theme.border }]}>
                  {evento.tipo.toUpperCase()}
                </Text>
              </View>
              
              <Text style={styles.title} numberOfLines={2}>{evento.titulo}</Text>
              
              {truncatedDesc && (
                <Text style={styles.descriptionText}>{truncatedDesc}</Text>
              )}
            </View>

            {/* COLUMNA DERECHA (Metadatos Apilados a la Derecha) */}
            <View style={styles.rightColumn}>
              {seasonLabel && (
                <View style={styles.infoBox}>
                  <Ionicons name="business-outline" size={12} color="#475569" style={styles.iconMargin} />
                  <Text style={styles.infoBoxText}>{seasonLabel}</Text>
                </View>
              )}
              
              {evento.coro && (
                <View style={styles.infoBox}>
                  <Ionicons name="home-outline" size={12} color="#475569" style={styles.iconMargin} />
                  <Text style={styles.infoBoxText}>{evento.coro}</Text>
                </View>
              )}
              
              <View style={styles.statPillBlue}>
                <Ionicons name="people" size={12} color="#2563eb" style={styles.iconMargin} />
                <Text style={styles.statTextBlue}>
                  {attendeesCount > 0 ? `${attendeesCount} Voces` : 'Sin asignar'}
                </Text>
              </View>
              
              <View style={styles.dateBlock}>
                <Text style={styles.dateText}>{diaLetra} {mesFormat}</Text>
                <Text style={styles.timeText}>{evento.hora}</Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* MODAL DE CONFIRMACIÓN DE ELIMINACIÓN */}
      <Modal visible={showDeleteModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Ionicons name="warning-outline" size={28} color="#d97706" />
            </View>
            <Text style={styles.modalTitle}>Eliminar Evento</Text>
            <Text style={styles.modalMessage}>
              ¿Realmente desea eliminar el evento "{evento.titulo}"?
            </Text>
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnNo} onPress={handleCloseDelete}>
                <Text style={styles.btnNoText}>No, cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnYes} onPress={handleDeleteConfirm}>
                <Text style={styles.btnYesText}>Sí, eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  cardContainer: { backgroundColor: '#ffffff', borderRadius: 16, marginBottom: 16, marginHorizontal: 24, flexDirection: 'row', overflow: 'hidden', borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  sideIndicator: { width: 6 },
  cardMain: { flex: 1, padding: 16, position: 'relative' },
  
  deleteBtn: { position: 'absolute', top: 12, right: 12, zIndex: 10, padding: 6, backgroundColor: '#fef2f2', borderRadius: 8, borderWidth: 1, borderColor: '#fee2e2' },
  iconMargin: { marginRight: 4 },
  
  columnsWrapper: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch' },
  
  leftColumn: { flex: 1, paddingRight: 16, justifyContent: 'flex-start' },
  typePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 12 },
  typeText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 8 },
  descriptionText: { fontSize: 13, color: '#94a3b8', fontStyle: 'italic', lineHeight: 18 }, 
  
  rightColumn: { alignItems: 'flex-end', justifyContent: 'flex-start', paddingTop: 28 }, 
  infoBox: { borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#ffffff', flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  infoBoxText: { fontSize: 11, fontWeight: '600', color: '#475569' },
  
  statPillBlue: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#eff6ff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16, borderWidth: 1, borderColor: '#bfdbfe', marginBottom: 12 },
  statTextBlue: { fontSize: 11, fontWeight: '700', color: '#2563eb' },
  
  dateBlock: { alignItems: 'flex-end', marginTop: 'auto' }, 
  dateText: { fontSize: 16, fontWeight: '900', color: '#1e293b' },
  timeText: { fontSize: 13, color: '#64748b', marginTop: 2, fontWeight: '500' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#ffffff', borderRadius: 20, padding: 24, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  modalIconContainer: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fffbeb', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 8 },
  modalMessage: { fontSize: 14, color: '#475569', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  modalActions: { flexDirection: 'row', gap: 12, width: '100%' },
  btnNo: { flex: 1, backgroundColor: '#f1f5f9', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  btnNoText: { color: '#475569', fontWeight: '700', fontSize: 15 },
  btnYes: { flex: 1, backgroundColor: '#ef4444', paddingVertical: 14, borderRadius: 12, alignItems: 'center', shadowColor: '#ef4444', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  btnYesText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
});