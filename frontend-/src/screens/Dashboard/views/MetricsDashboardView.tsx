/**
 * @file DashboardView.tsx
 * @description Vista principal del Dashboard. Muestra los próximos eventos del coro 
 * y notificaciones de cumpleaños.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal } from 'react-native';

// [B] Librerías de terceros (Vendor)
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { Ionicons, Feather } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { CoroEvent, User } from '../../../models/types';
import { LoadingModal } from '../../../components/LoadingModal';
import { ConfirmModal } from '../../../components/ConfirmModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface MemberWithBirthday extends User {
  fechaNacimiento?: string;
  fecha_nacimiento: string;
  diasRestantes: number;
}

export interface SemanticStyle {
  border: string;
  bgBadge: string;
  textBadge: string;
}

export interface EventToDelete {
  id: string;
  titulo: string;
}

// Constantes inmutables
const CONFIG = {
  MAX_BIRTHDAY_DAYS: 14,
  MAX_UPCOMING_EVENTS: 3,
  LOADER_DELAY_MS: 1200,
} as const;

const ROLES = {
  DIRECTOR: 'director',
  INTEGRANTE: 'integrante',
} as const;

const EVENT_TYPES = {
  MISA: 'Misa',
  ENSAYO: 'Ensayo',
} as const;

const MESSAGES = {
  LOADING_EVENTS: 'Cargando tus eventos...',
  DELETE_TITLE: 'Eliminar Evento',
  DELETE_CONFIRM: 'Sí, eliminar',
  FREE_AGENDA_TITLE: 'Agenda libre',
  FREE_AGENDA_BODY: 'No hay eventos próximos registrados en el trimestre.',
  BDAY_TITLE: '¡Próximo cumpleaños! 🎂',
  BDAY_EMPTY: 'No hay cumpleaños próximos en las siguientes 2 semanas.',
  NOTED: '¡Anotado!',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#64748b',
  TEXT_LIGHT: '#ffffff',
  TEXT_SECONDARY: '#475569',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  BORDER: '#f1f5f9',
  BORDER_DARK: '#e2e8f0',
  DANGER: '#ef4444',
  SEMANTIC: {
    MISA: { border: '#3b82f6', bgBadge: '#eff6ff', textBadge: '#2563eb' },
    ENSAYO: { border: '#a855f7', bgBadge: '#faf5ff', textBadge: '#9333ea' },
    DEFAULT: { border: '#f59e0b', bgBadge: '#fffbeb', textBadge: '#d97706' },
  }
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Hook orquestador de los estados de carga asíncronos y sincronización de sesión.
 */
function useDashboardLoader(reloadSession?: () => Promise<void>) {
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => { 
      let isActive = true;

      const loadData = async () => {
        if (isActive) setIsLoading(true);
        if (reloadSession) await reloadSession();
        
        setTimeout(() => {
          if (isActive) setIsLoading(false);
        }, CONFIG.LOADER_DELAY_MS); 
      };
      
      loadData();

      return () => { isActive = false; };
    }, [reloadSession])
  );

  return isLoading;
}

/**
 * Hook para procesar y aislar la lógica de cálculo del próximo cumpleaños.
 */
function useNextBirthday(users: User[]): MemberWithBirthday | null {
  return useMemo(() => {
    if (!users || users.length === 0) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let closestMember: MemberWithBirthday | null = null;
    let minDays = CONFIG.MAX_BIRTHDAY_DAYS + 1; 

    users.forEach((user) => {
      // Cast seguro temporal para acceder a propiedades no estandarizadas
      const member = user as any; 
      const fechaNac = member.fechaNacimiento || member.fecha_nacimiento;
      if (!fechaNac) return;

      const [y, m, d] = fechaNac.split('-');
      if (!m || !d) return;

      let bday = new Date(today.getFullYear(), parseInt(m, 10) - 1, parseInt(d, 10));
      
      if (bday < today) {
        bday = new Date(today.getFullYear() + 1, parseInt(m, 10) - 1, parseInt(d, 10));
      }

      const diffTime = bday.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays >= 0 && diffDays <= CONFIG.MAX_BIRTHDAY_DAYS) {
        if (diffDays < minDays) {
          minDays = diffDays;
          closestMember = { ...member, diasRestantes: diffDays };
        }
      }
    });

    return closestMember;
  }, [users]);
}

/**
 * Hook para filtrar y ordenar cronológicamente los eventos del coro.
 */
function useUpcomingEvents(allEvents: CoroEvent[], role: string | null, loggedUserData: User | null): CoroEvent[] {
  return useMemo(() => {
    let filtered = [...allEvents]; 
    
    if (role === ROLES.INTEGRANTE && loggedUserData) {
      filtered = filtered.filter(e => 
        e.convocados?.includes(loggedUserData.id) && e.coro === loggedUserData.coro 
      );
    }
    
    filtered.sort((a, b) => new Date(`${a.fecha}T${a.hora}`).getTime() - new Date(`${b.fecha}T${b.hora}`).getTime());
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const upcomingEvents = filtered.filter(e => {
       const [yyyy, mm, dd] = e.fecha.split('-');
       const eventDate = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
       return eventDate >= today;
    });

    return upcomingEvents.slice(0, CONFIG.MAX_UPCOMING_EVENTS);
  }, [allEvents, role, loggedUserData]);
}

/**
 * Subrutinas puras para UI y formateo.
 */
function getSemanticStyle(tipo: string): SemanticStyle {
  switch (tipo) {
    case EVENT_TYPES.MISA: return COLORS.SEMANTIC.MISA;
    case EVENT_TYPES.ENSAYO: return COLORS.SEMANTIC.ENSAYO;
    default: return COLORS.SEMANTIC.DEFAULT;
  }
}

function formatShortDate(fechaStr: string): string {
  const opciones: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric' };
  const [yyyy, mm, dd] = fechaStr.split('-');
  const fecha = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  const formato = fecha.toLocaleDateString('es-ES', opciones);
  return formato.charAt(0).toUpperCase() + formato.slice(1);
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function DashboardView() {
  // A. Estado de Interfaz (Local)
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp<any>>();
  
  const [showNotifBox, setShowNotifBox] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<EventToDelete | null>(null);

  // B. Orquestación / Hooks de Dominio
  const { state, deleteEvent, role, loggedUserData, reloadSession } = useCoroContext();
  const allEvents = state?.events || [];
  const allUsers = state?.users || [];

  const isLoading = useDashboardLoader(reloadSession);
  const nextBirthday = useNextBirthday(allUsers);
  const nextThreeEvents = useUpcomingEvents(allEvents, role, loggedUserData);

  // C. Orquestación de Eventos (Handlers)
  const executeDelete = () => {
    if (eventToDelete) {
      deleteEvent(eventToDelete.id);
      setEventToDelete(null);
    }
    setIsDeleteModalVisible(false);
  };

  const handleOpenDeleteModal = (evento: CoroEvent, e: any) => {
    e.stopPropagation();
    setEventToDelete({ id: evento.id, titulo: evento.titulo });
    setIsDeleteModalVisible(true);
  };

  const handleEditEvent = (evento: CoroEvent) => {
    if (role === ROLES.DIRECTOR) {
      navigation.navigate('NewEvent', { eventoToEdit: evento });
    }
  };

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Devuelve el contenedor limpio con el loader activo antes de pintar sub-componentes pesados
  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingModal visible={true} message={MESSAGES.LOADING_EVENTS} />
      </SafeAreaView>
    );
  }

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      {/* Modales Controlados */}
      <ConfirmModal 
        visible={isDeleteModalVisible}
        title={MESSAGES.DELETE_TITLE}
        message={`¿Estás seguro de que deseas eliminar el evento "${eventToDelete?.titulo}"?`}
        confirmText={MESSAGES.DELETE_CONFIRM}
        onCancel={() => setIsDeleteModalVisible(false)}
        onConfirm={executeDelete}
      />

      <Modal visible={showNotifBox} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowNotifBox(false)}>
          <View style={styles.notifBox}>
            <View style={styles.notifHeader}>
              <Text style={styles.notifTitle}>{MESSAGES.BDAY_TITLE}</Text>
            </View>
            <Text style={styles.notifText}>
              {nextBirthday 
                ? `El cumpleaños de ${nextBirthday.nombre} se acerca. ¡Faltan solo ${nextBirthday.diasRestantes} ${nextBirthday.diasRestantes === 1 ? 'día' : 'días'}!`
                : MESSAGES.BDAY_EMPTY}
            </Text>
            <TouchableOpacity style={styles.closeNotifBtn} onPress={() => setShowNotifBox(false)}>
              <Text style={styles.closeNotifText}>{MESSAGES.NOTED}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Cabecera Principal */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIconBg}>
              <Ionicons name="musical-notes" size={16} color={COLORS.TEXT_LIGHT} />
            </View>
            <Text style={styles.appTitle}>CoroSync</Text>
          </View>
          <Text style={styles.sectionTitle}>Próximos eventos</Text>
        </View>
        
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => (navigation as any).openDrawer()}>
            <Feather name="menu" size={20} color={COLORS.TEXT_MAIN} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.bellBtn} onPress={() => setShowNotifBox(true)}>
            <Ionicons 
              name={nextBirthday ? "notifications" : "notifications-outline"} 
              size={20} 
              color={nextBirthday ? COLORS.TEXT_MAIN : COLORS.TEXT_MUTED} 
            />
            {nextBirthday && <View style={styles.redDot} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista de Eventos */}
      <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {nextThreeEvents.map((evento: CoroEvent) => {
          const semantica = getSemanticStyle(evento.tipo);
          const descripcionMostrar = evento.descripcion || evento.notas_descripcion;
          
          return (
            <TouchableOpacity 
              key={evento.id} 
              style={styles.eventCard} 
              activeOpacity={0.7}
              onPress={() => handleEditEvent(evento)}
            >
              <View style={[styles.cardLeftBorder, { backgroundColor: semantica.border }]} />
              <View style={styles.cardInner}>
                
                {/* Columna Izquierda (Info de Evento) */}
                <View style={styles.cardLeftCol}>
                  <View style={styles.cardTextContent}>
                    <Text style={styles.eventTitle}>{evento.titulo}</Text>
                    {descripcionMostrar ? (
                      <Text style={styles.eventNotes} numberOfLines={2}>{descripcionMostrar}</Text>
                    ) : null}
                  </View>
                </View>

                {/* Columna Derecha (Píldoras y Detalles) */}
                <View style={styles.cardRightCol}>
                  <View style={styles.topRightActions}>
                    <View style={[styles.typeBadge, { backgroundColor: semantica.bgBadge }]}>
                      <Text style={[styles.typeBadgeText, { color: semantica.textBadge }]}>
                        {evento.tipo.toUpperCase()}
                      </Text>
                    </View>
                    
                    {role === ROLES.DIRECTOR && (
                      <TouchableOpacity 
                        style={styles.dotsBtn} 
                        onPress={(e) => handleOpenDeleteModal(evento, e)}
                      >
                        <Ionicons name="ellipsis-vertical" size={18} color={COLORS.TEXT_MUTED} />
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.pillsContainer}>
                    <View style={styles.smallPill}>
                      <Ionicons name="business-outline" size={10} color={COLORS.TEXT_SECONDARY} style={styles.iconMargin} />
                      <Text style={styles.smallPillText}>{(evento as any).etiquetas?.[0] || 'Tiempo Ordinario'}</Text>
                    </View>
                    <View style={styles.smallPill}>
                      <Ionicons name="people-outline" size={10} color={COLORS.TEXT_SECONDARY} style={styles.iconMargin} />
                      <Text style={styles.smallPillText}>{evento.coro || 'Voces Divinas'}</Text>
                    </View>
                    <View style={styles.smallPillBlue}>
                      <Ionicons name="person-outline" size={10} color={COLORS.PRIMARY} style={styles.iconMargin} />
                      <Text style={styles.smallPillTextBlue}>{evento.convocados?.length || 0} Voces</Text>
                    </View>
                  </View>

                  <View style={styles.dateTimeContainer}>
                    <Text style={styles.dateText}>{formatShortDate(evento.fecha)}</Text>
                    <Text style={styles.timeText}>{evento.hora}</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Estado Vacío */}
        {nextThreeEvents.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color={COLORS.TEXT_MUTED} style={styles.emptyIcon} />
            <Text style={styles.emptyStateTitle}>{MESSAGES.FREE_AGENDA_TITLE}</Text>
            <Text style={styles.emptyStateText}>{MESSAGES.FREE_AGENDA_BODY}</Text>
          </View>
        )}
      </ScrollView>

      {/* Botón FAB Global */}
      {role === ROLES.DIRECTOR && (
        <TouchableOpacity 
          style={[styles.globalFab, { bottom: insets.bottom + 24 }]} 
          activeOpacity={0.9}
          onPress={() => navigation.navigate('NewEvent')}
        >
          <Feather name="plus" size={32} color={COLORS.TEXT_LIGHT} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, zIndex: 10, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: COLORS.PRIMARY, padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  headerRight: { flexDirection: 'column', alignItems: 'center', gap: 12 },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  bellBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, position: 'relative' },
  redDot: { position: 'absolute', top: 10, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.DANGER, borderWidth: 2, borderColor: COLORS.BG_SURFACE },
  
  mainScroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 100 }, 
  
  eventCard: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: COLORS.BORDER, position: 'relative', overflow: 'hidden' },
  cardLeftBorder: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 },
  cardInner: { flexDirection: 'row', justifyContent: 'space-between' },
  cardLeftCol: { flex: 1, paddingRight: 12, justifyContent: 'flex-start' },
  cardTextContent: { flex: 1, justifyContent: 'center', marginTop: 4 },
  eventTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.TEXT_MAIN, marginBottom: 6 },
  eventNotes: { fontSize: 13, color: COLORS.TEXT_MUTED, fontStyle: 'italic', lineHeight: 18 },
  
  cardRightCol: { alignItems: 'flex-end', justifyContent: 'space-between', minWidth: 120 },
  topRightActions: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  typeBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  dotsBtn: { paddingHorizontal: 6, paddingVertical: 2, marginLeft: 8 },
  
  pillsContainer: { alignItems: 'flex-end', gap: 4, marginBottom: 12 },
  smallPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  smallPillText: { fontSize: 10, fontWeight: '600', color: COLORS.TEXT_SECONDARY },
  smallPillBlue: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.PRIMARY_LIGHT, borderWidth: 1, borderColor: '#bfdbfe', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  smallPillTextBlue: { fontSize: 10, fontWeight: '600', color: COLORS.PRIMARY },
  iconMargin: { marginRight: 4 },
  
  dateTimeContainer: { alignItems: 'flex-end' },
  dateText: { fontSize: 14, fontWeight: '900', color: COLORS.TEXT_MAIN },
  timeText: { fontSize: 12, color: COLORS.TEXT_MUTED, fontWeight: '500' },
  
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyIcon: { marginBottom: 16, opacity: 0.5 },
  emptyStateTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.TEXT_MUTED, marginBottom: 8 },
  emptyStateText: { fontSize: 14, color: COLORS.TEXT_MUTED, textAlign: 'center', paddingHorizontal: 20 },
  globalFab: { position: 'absolute', right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.PRIMARY, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.PRIMARY, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: COLORS.TEXT_LIGHT, zIndex: 9999 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  notifBox: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 24, padding: 24, width: '100%', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15, alignItems: 'center' },
  notifHeader: { marginBottom: 16 },
  notifTitle: { fontSize: 20, fontWeight: '900', color: COLORS.TEXT_MAIN },
  notifText: { fontSize: 15, color: COLORS.TEXT_SECONDARY, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  closeNotifBtn: { backgroundColor: COLORS.PRIMARY, paddingVertical: 14, borderRadius: 14, width: '100%', alignItems: 'center' },
  closeNotifText: { color: COLORS.TEXT_LIGHT, fontSize: 15, fontWeight: 'bold' }
});