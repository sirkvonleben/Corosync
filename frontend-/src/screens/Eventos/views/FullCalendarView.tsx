/**
 * @file FullCalendarView.tsx
 * @description Vista del calendario principal. Agrupa los eventos por fecha, 
 * permite la navegación mensual/anual y muestra el detalle de cada día en un modal.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useMemo, useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  Platform, 
  Dimensions, 
  ScrollView 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { Calendar, LocaleConfig, DateData } from 'react-native-calendars';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { CoroEvent } from '../../../models/types';
import { EventCard } from '../../../components/EventCard'; 
import { LoadingModal } from '../../../components/LoadingModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export type GroupedEvents = Record<string, CoroEvent[]>;

export interface DayComponentProps {
  date?: DateData;
  state?: 'disabled' | 'today' | 'selected' | '' | string;
}

export interface UseCalendarNavigationReturn {
  currentDate: string;
  currentYear: number;
  currentMonthNum: number;
  currentMonthName: string;
  handleToday: () => void;
  handleYearChange: (offset: number) => void;
  handleMonthSelect: (monthIndex: number) => void;
  setCurrentDate: (date: string) => void;
}

const { width } = Dimensions.get('window');

// Constantes inmutables
const UI_CONFIG = {
  CELL_WIDTH: (width - 48) / 7,
  LOADER_DELAY_MS: 500,
  MAX_EVENTS_PREVIEW: 4,
} as const;

const ROLES = {
  DIRECTOR: 'director',
} as const;

const EVENT_TYPES = {
  MISA: 'Misa',
  ENSAYO: 'Ensayo',
} as const;

const MESSAGES = {
  LOADING: 'Cargando calendario...',
  SELECT_MONTH: 'Seleccionar Mes',
  CALENDAR_TITLE: 'Calendario',
  APP_NAME: 'CoroSync',
  TODAY_BTN: 'Hoy',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#64748b',
  TEXT_SECONDARY: '#475569',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#ffffff',
  BG_SURFACE: '#f8fafc',
  BG_MUTED: '#f1f5f9',
  BORDER: '#e2e8f0',
  MISA_ICON: '#3b82f6',
  ENSAYO_ICON: '#a855f7',
  OVERLAY: 'rgba(0,0,0,0.4)',
} as const;

const LOCALE_ES = {
  monthNames: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'],
  monthNamesShort: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'],
  dayNames: ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'],
  dayNamesShort: ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],
  today: 'Hoy'
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Configura la internacionalización global del calendario.
 */
function setupCalendarLocale() {
  LocaleConfig.locales['es'] = LOCALE_ES;
  LocaleConfig.defaultLocale = 'es';
}
setupCalendarLocale();

/**
 * Función pura para capitalizar y formatear el título del modal diario.
 */
function formatModalTitle(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  const mes = LOCALE_ES.monthNames[parseInt(m, 10) - 1];
  return `${parseInt(d, 10)} de ${mes} ${y}`;
}

/**
 * Custom Hook para gestionar el retardo de carga inicial del calendario.
 */
function useCalendarLoader(reloadSession?: () => Promise<void>): boolean {
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const loadData = async () => {
        setIsLoading(true);
        if (reloadSession) await reloadSession();
        setTimeout(() => {
          if (isActive) setIsLoading(false);
        }, UI_CONFIG.LOADER_DELAY_MS);
      };
      
      loadData();
      return () => { isActive = false; };
    }, [reloadSession])
  );

  return isLoading;
}

/**
 * Custom Hook para la lógica de agrupación de eventos por fecha.
 */
function useGroupedEvents(allEvents: CoroEvent[]): GroupedEvents {
  return useMemo(() => {
    const groups: GroupedEvents = {};
    allEvents.forEach(event => {
      if (!groups[event.fecha]) groups[event.fecha] = [];
      groups[event.fecha].push(event);
    });
    return groups;
  }, [allEvents]);
}

/**
 * Custom Hook para manejar toda la navegación de fechas (Meses, Años, Hoy).
 */
function useCalendarNavigation(): UseCalendarNavigationReturn {
  const [currentDate, setCurrentDate] = useState<string>(() => {
    const tzOffset = new Date().getTimezoneOffset() * 60000;
    return new Date(Date.now() - tzOffset).toISOString().split('T')[0];
  });

  const currentYear = parseInt(currentDate.split('-')[0], 10);
  const currentMonthNum = parseInt(currentDate.split('-')[1], 10);
  const currentMonthName = LOCALE_ES.monthNames[currentMonthNum - 1];

  const handleToday = useCallback(() => {
    const tzOffset = new Date().getTimezoneOffset() * 60000;
    setCurrentDate(new Date(Date.now() - tzOffset).toISOString().split('T')[0]);
  }, []);

  const handleYearChange = useCallback((offset: number) => {
    const newYear = currentYear + offset;
    setCurrentDate(`${newYear}-${currentMonthNum.toString().padStart(2, '0')}-01`);
  }, [currentYear, currentMonthNum]);

  const handleMonthSelect = useCallback((monthIndex: number) => {
    setCurrentDate(`${currentYear}-${(monthIndex + 1).toString().padStart(2, '0')}-01`);
  }, [currentYear]);

  return {
    currentDate,
    currentYear,
    currentMonthNum,
    currentMonthName,
    handleToday,
    handleYearChange,
    handleMonthSelect,
    setCurrentDate
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function FullCalendarView() {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation<NavigationProp<any>>();
  const insets = useSafeAreaInsets();
  
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [showDayModal, setShowDayModal] = useState(false);
  const [selectedDayEvents, setSelectedDayEvents] = useState<CoroEvent[]>([]);
  const [selectedDayString, setSelectedDayString] = useState('');

  // B. Orquestación / Hooks de Dominio
  const { state, role, deleteEvent, reloadSession } = useCoroContext(); 
  const allEvents = state?.events || [];
  
  const isLoading = useCalendarLoader(reloadSession);
  const groupedEvents = useGroupedEvents(allEvents);
  
  const {
    currentDate,
    currentYear,
    currentMonthNum,
    currentMonthName,
    handleToday,
    handleYearChange,
    handleMonthSelect,
    setCurrentDate
  } = useCalendarNavigation();

  // C. Orquestación de Eventos (Handlers)
  const handleOpenMonthModal = () => setShowMonthModal(true);
  const handleCloseMonthModal = () => setShowMonthModal(false);
  const handleCloseDayModal = () => setShowDayModal(false);
  const handleOpenDrawer = () => (navigation as any).openDrawer();
  const handleNavigateNewEvent = () => navigation.navigate('NewEvent');

  const onMonthSelectAndClose = (index: number) => {
    handleMonthSelect(index);
    handleCloseMonthModal();
  };

  const handleDayPress = (dateString: string, dayEvents: CoroEvent[], isDisabled: boolean) => {
    if (!isDisabled && dayEvents.length > 0) {
      setSelectedDayString(dateString);
      setSelectedDayEvents(dayEvents);
      setShowDayModal(true);
    }
  };

  const handleRemoveEventFromModal = (eventId: string) => {
    deleteEvent(eventId);
    const remaining = selectedDayEvents.filter(e => e.id !== eventId);
    setSelectedDayEvents(remaining);
    if (remaining.length === 0) handleCloseDayModal();
  };

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Devolvemos el esqueleto principal con el LoadingModal para evitar bloqueos del hilo UI
  if (isLoading) {
    return (
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        <LoadingModal visible={true} message={MESSAGES.LOADING} />
      </View>
    );
  }

  // E. Renderizado Principal (Happy Path)
  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      
      {/* HEADER SUPERIOR */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIconBg}>
              <Ionicons name="musical-notes" size={16} color={COLORS.TEXT_LIGHT} />
            </View>
            <Text style={styles.appTitle}>{MESSAGES.APP_NAME}</Text>
          </View>
          <Text style={styles.sectionTitle}>{MESSAGES.CALENDAR_TITLE}</Text>
        </View>

        <TouchableOpacity style={styles.hamburgerBtn} onPress={handleOpenDrawer}>
          <Feather name="menu" size={20} color={COLORS.TEXT_MAIN} />
        </TouchableOpacity>
      </View>

      {/* TOOLBAR NAVEGACIÓN DE FECHAS */}
      <View style={styles.toolbar}>
        <View style={styles.leftTools}>
          <TouchableOpacity style={styles.toolBtn} onPress={handleOpenMonthModal}>
            <Text style={styles.toolBtnText}>{currentMonthName}</Text>
            <Ionicons name="chevron-down" size={14} color={COLORS.TEXT_MUTED} style={styles.iconMarginLeft} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolBtn} onPress={handleToday}>
            <Text style={styles.toolBtnText}>{MESSAGES.TODAY_BTN}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rightTools}>
          <TouchableOpacity style={styles.arrowBtn} onPress={() => handleYearChange(-1)}>
            <Ionicons name="chevron-back" size={20} color={COLORS.TEXT_SECONDARY} />
          </TouchableOpacity>
          <Text style={styles.yearText}>{currentYear}</Text>
          <TouchableOpacity style={styles.arrowBtn} onPress={() => handleYearChange(1)}>
            <Ionicons name="chevron-forward" size={20} color={COLORS.TEXT_SECONDARY} />
          </TouchableOpacity>
        </View>
      </View>

      {/* CALENDARIO */}
      <View style={styles.calendarContainer}>
        <Calendar
          key={currentDate} 
          current={currentDate}
          onMonthChange={(month: { dateString: string }) => setCurrentDate(month.dateString)}
          monthFormat={' '} 
          hideArrows={true} 
          enableSwipeMonths={true}
          theme={{
            backgroundColor: COLORS.BG_MAIN,
            calendarBackground: COLORS.BG_MAIN,
            textSectionTitleColor: COLORS.TEXT_MUTED,
            textDayHeaderFontWeight: '800',
            textDayHeaderFontSize: 12,
            'stylesheet.calendar.main': {
              week: {
                marginTop: 4,
                marginBottom: 4,
                flexDirection: 'row',
                justifyContent: 'space-between'
              }
            }
          } as any} // Tipado del theme en esta librería requiere 'as any' para sobreescribir stylesheet interno
          
          dayComponent={({ date, state }: DayComponentProps) => {
            if (!date) return <View />;
            const isDisabled = state === 'disabled'; 
            const isToday = state === 'today';
            const dayEvents = groupedEvents[date.dateString] || [];

            return (
              <TouchableOpacity 
                activeOpacity={0.7}
                style={[
                  styles.dayCell, 
                  isToday && styles.dayCellToday,
                  isDisabled && styles.dayCellDisabled
                ]}
                onPress={() => handleDayPress(date.dateString, dayEvents, isDisabled)}
              >
                <Text style={[styles.dayText, isDisabled && styles.dayTextDisabled]}>
                  {date.day}
                </Text>
                
                <View style={styles.eventIconsBox}>
                  {dayEvents.slice(0, UI_CONFIG.MAX_EVENTS_PREVIEW).map((ev, i) => {
                    const isMisa = ev.tipo === EVENT_TYPES.MISA;
                    return (
                      <Ionicons 
                        key={ev.id || i} 
                        name={isMisa ? 'business' : 'mic'} 
                        size={12} 
                        color={isMisa ? COLORS.MISA_ICON : COLORS.ENSAYO_ICON} 
                        style={styles.eventIcon}
                      />
                    );
                  })}
                  {dayEvents.length > UI_CONFIG.MAX_EVENTS_PREVIEW && (
                    <Text style={styles.moreEventsText}>+</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* MODAL: EVENTOS DEL DÍA */}
      <Modal visible={showDayModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.eventsModalContainer}>
            <View style={styles.eventsModalHeader}>
              <Text style={styles.eventsModalTitle}>{formatModalTitle(selectedDayString)}</Text>
              <TouchableOpacity style={styles.closeBtnSmall} onPress={handleCloseDayModal}>
                <Ionicons name="close" size={20} color={COLORS.TEXT_MUTED} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.eventsScroll}>
              {selectedDayEvents.map((ev) => (
                <EventCard 
                  key={ev.id}
                  evento={ev} 
                  isDirector={role === ROLES.DIRECTOR} 
                  onDelete={() => handleRemoveEventFromModal(ev.id)}
                  onEdit={(e) => {
                    handleCloseDayModal(); 
                    navigation.navigate('NewEvent', { eventoToEdit: e }); 
                  }} 
                />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL: SELECTOR DE MESES */}
      <Modal visible={showMonthModal} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={handleCloseMonthModal}>
          <View style={styles.monthPickerContainer}>
            <Text style={styles.modalTitle}>{MESSAGES.SELECT_MONTH}</Text>
            <View style={styles.monthsGrid}>
              {LOCALE_ES.monthNamesShort.map((mes: string, index: number) => {
                const isActive = currentMonthNum - 1 === index;
                return (
                  <TouchableOpacity 
                    key={mes} 
                    style={[styles.monthPill, isActive && styles.monthPillActive]}
                    onPress={() => onMonthSelectAndClose(index)}
                  >
                    <Text style={[styles.monthPillText, isActive && styles.monthPillTextActive]}>
                      {mes.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* FALSA BARRA INFERIOR Y FAB */}
      <View style={[
        styles.fakeBottomBar, 
        { height: 65 + insets.bottom, paddingBottom: Platform.OS === 'android' ? insets.bottom + 5 : insets.bottom }
      ]} />
      
      {role === ROLES.DIRECTOR && (
        <TouchableOpacity 
          style={[styles.globalFabContainer, { bottom: insets.bottom + 30 }]} 
          activeOpacity={0.9} 
          onPress={handleNavigateNewEvent}
        >
          <View style={styles.globalFab}>
            <Feather name="plus" size={32} color={COLORS.TEXT_LIGHT} />
          </View>
        </TouchableOpacity>
      )}

    </View>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 24, paddingBottom: 16, paddingTop: 10, backgroundColor: COLORS.BG_MAIN },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: COLORS.PRIMARY, padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12, backgroundColor: COLORS.BG_MAIN },
  leftTools: { flexDirection: 'row', gap: 10 },
  rightTools: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toolBtn: { paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 8, backgroundColor: COLORS.BG_MAIN, flexDirection: 'row', alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
  toolBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.TEXT_MAIN },
  iconMarginLeft: { marginLeft: 4 },
  yearText: { fontSize: 16, fontWeight: '800', color: COLORS.TEXT_MAIN, minWidth: 42, textAlign: 'center' },
  arrowBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: COLORS.BORDER, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.BG_MAIN },
  calendarContainer: { paddingHorizontal: 24, flex: 1, paddingBottom: 100 },
  
  dayCell: { width: UI_CONFIG.CELL_WIDTH - 4, height: 70, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, padding: 6, backgroundColor: COLORS.BG_MAIN },
  dayCellToday: { borderColor: COLORS.PRIMARY, borderWidth: 1.5, backgroundColor: COLORS.PRIMARY_LIGHT },
  dayCellDisabled: { opacity: 0.4, backgroundColor: COLORS.BG_SURFACE },
  dayText: { fontSize: 13, fontWeight: '700', color: COLORS.TEXT_MAIN, marginBottom: 4 },
  dayTextDisabled: { color: COLORS.TEXT_MUTED },
  eventIconsBox: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginTop: 'auto' },
  eventIcon: { marginRight: 2 },
  moreEventsText: { fontSize: 10, fontWeight: 'bold', color: COLORS.TEXT_MUTED, marginLeft: 2 },

  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.TEXT_MAIN, marginBottom: 20, textAlign: 'center' },
  
  monthPickerContainer: { backgroundColor: COLORS.BG_MAIN, borderRadius: 24, padding: 24, width: '100%', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  monthsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  monthPill: { width: '30%', paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.BG_MUTED, alignItems: 'center' },
  monthPillActive: { backgroundColor: COLORS.PRIMARY },
  monthPillText: { fontSize: 13, fontWeight: '700', color: COLORS.TEXT_SECONDARY },
  monthPillTextActive: { color: COLORS.TEXT_LIGHT },

  eventsModalContainer: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 24, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, width: '100%', maxHeight: '80%', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  eventsModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingHorizontal: 4 },
  eventsModalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN },
  closeBtnSmall: { width: 32, height: 32, backgroundColor: COLORS.BORDER, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  eventsScroll: { paddingBottom: 20 },

  fakeBottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.BG_MAIN, borderTopWidth: 1, borderTopColor: COLORS.BORDER },
  globalFabContainer: { position: 'absolute', right: 24, zIndex: 999, elevation: 999 },
  globalFab: { width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.PRIMARY, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.PRIMARY, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: COLORS.TEXT_LIGHT }
});