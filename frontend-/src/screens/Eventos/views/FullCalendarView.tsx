// frontend-snc/src/screens/Eventos/views/FullCalendarView.tsx

import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Platform, Dimensions, ScrollView } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCoroContext } from '../../../context/CoroContext';
import { EventCard } from '../../../components/EventCard'; 

// Íconos Vectoriales de Expo
import { Ionicons, Feather } from '@expo/vector-icons';

// 👇 IMPORTAMOS EL MODAL DE CARGA 👇
import { LoadingModal } from '../../../components/LoadingModal';

// Traducción del Calendario
LocaleConfig.locales['es'] = {
  monthNames: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'],
  monthNamesShort: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'],
  dayNames: ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'],
  dayNamesShort: ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],
  today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

const { width } = Dimensions.get('window');
const cellWidth = (width - 48) / 7; 

export const FullCalendarView = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  
  // Agregamos reloadSession
  const { state, role, deleteEvent, reloadSession } = useCoroContext(); 
  const allEvents = state.events || [];

  // 👇 ESTADO PARA CONTROLAR LA PANTALLA DE CARGA 👇
  const [isLoading, setIsLoading] = useState(true);

  // Efecto de carga al entrar a la pantalla
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        setIsLoading(true);
        if (reloadSession) await reloadSession();
        // Le damos tiempo al calendario para renderizar los días
        setTimeout(() => setIsLoading(false), 500);
      };
      loadData();
    }, [])
  );

  const [currentDate, setCurrentDate] = useState(() => {
    const tzOffset = new Date().getTimezoneOffset() * 60000;
    return new Date(Date.now() - tzOffset).toISOString().split('T')[0];
  });
  
  const [showMonthModal, setShowMonthModal] = useState(false);
  
  // Estados para el Modal de Eventos del Día
  const [showDayModal, setShowDayModal] = useState(false);
  const [selectedDayEvents, setSelectedDayEvents] = useState<any[]>([]);
  const [selectedDayString, setSelectedDayString] = useState('');

  const currentYear = parseInt(currentDate.split('-')[0], 10);
  const currentMonthNum = parseInt(currentDate.split('-')[1], 10);
  const currentMonthName = LocaleConfig.locales['es'].monthNames[currentMonthNum - 1];

  const groupedEvents = useMemo(() => {
    const groups: any = {};
    allEvents.forEach(event => {
      if (!groups[event.fecha]) groups[event.fecha] = [];
      groups[event.fecha].push(event);
    });
    return groups;
  }, [allEvents]);

  const handleToday = () => {
    const tzOffset = new Date().getTimezoneOffset() * 60000;
    setCurrentDate(new Date(Date.now() - tzOffset).toISOString().split('T')[0]);
  };

  const handleYearChange = (offset: number) => {
    const newYear = currentYear + offset;
    setCurrentDate(`${newYear}-${currentMonthNum.toString().padStart(2, '0')}-01`);
  };

  const handleMonthSelect = (monthIndex: number) => {
    setCurrentDate(`${currentYear}-${(monthIndex + 1).toString().padStart(2, '0')}-01`);
    setShowMonthModal(false);
  };

  const formatModalTitle = (dateStr: string) => {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    const mes = LocaleConfig.locales['es'].monthNames[parseInt(m, 10) - 1];
    return `${parseInt(d, 10)} de ${mes} ${y}`;
  };

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      
      {/* 👇 INTEGRACIÓN DEL MODAL DE CARGA 👇 */}
      <LoadingModal visible={isLoading} message="Cargando calendario..." />

      {/* HEADER SUPERIOR RENOVADO */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIconBg}>
              <Ionicons name="musical-notes" size={16} color="white" />
            </View>
            <Text style={styles.appTitle}>CoroSync</Text>
          </View>
          <Text style={styles.sectionTitle}>Calendario</Text>
        </View>

        {/* Botón de Hamburguesa */}
        <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
          <Feather name="menu" size={20} color="#1e293b" />
        </TouchableOpacity>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.leftTools}>
          <TouchableOpacity style={styles.toolBtn} onPress={() => setShowMonthModal(true)}>
            <Text style={styles.toolBtnText}>{currentMonthName}</Text>
            <Ionicons name="chevron-down" size={14} color="#64748b" style={{ marginLeft: 4 }} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolBtn} onPress={handleToday}>
            <Text style={styles.toolBtnText}>Hoy</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rightTools}>
          <TouchableOpacity style={styles.arrowBtn} onPress={() => handleYearChange(-1)}>
            <Ionicons name="chevron-back" size={20} color="#475569" />
          </TouchableOpacity>
          <Text style={styles.yearText}>{currentYear}</Text>
          <TouchableOpacity style={styles.arrowBtn} onPress={() => handleYearChange(1)}>
            <Ionicons name="chevron-forward" size={20} color="#475569" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.calendarContainer}>
        <Calendar
          key={currentDate} 
          current={currentDate}
          onMonthChange={(month: any) => setCurrentDate(month.dateString)}
          monthFormat={' '} 
          hideArrows={true} 
          enableSwipeMonths={true}
          theme={{
            backgroundColor: '#ffffff',
            calendarBackground: '#ffffff',
            textSectionTitleColor: '#64748b',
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
          } as any}
          
          dayComponent={({ date, state }: any) => {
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
                onPress={() => {
                  if(!isDisabled && dayEvents.length > 0) {
                    setSelectedDayString(date.dateString);
                    setSelectedDayEvents(dayEvents);
                    setShowDayModal(true);
                  }
                }}
              >
                <Text style={[styles.dayText, isDisabled && styles.dayTextDisabled]}>
                  {date.day}
                </Text>
                
                <View style={styles.eventIconsBox}>
                  {dayEvents.slice(0, 4).map((ev: any, i: number) => (
                    <Ionicons 
                      key={i} 
                      name={ev.tipo === 'Misa' ? 'business' : 'mic'} 
                      size={12} 
                      color={ev.tipo === 'Misa' ? '#3b82f6' : '#a855f7'} 
                      style={{ marginRight: 2 }}
                    />
                  ))}
                  {dayEvents.length > 4 && <Text style={styles.moreEventsText}>+</Text>}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* ======================================================= */}
      {/* 1. MODAL DE LOS EVENTOS DEL DÍA (Tarjetas Editables) */}
      {/* ======================================================= */}
      <Modal visible={showDayModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.eventsModalContainer}>
            
            <View style={styles.eventsModalHeader}>
              <Text style={styles.eventsModalTitle}>{formatModalTitle(selectedDayString)}</Text>
              <TouchableOpacity style={styles.closeBtnSmall} onPress={() => setShowDayModal(false)}>
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
              {selectedDayEvents.map((ev) => (
                <EventCard 
                  key={ev.id}
                  evento={ev} 
                  isDirector={role === 'director'} 
                  onDelete={(id) => {
                    deleteEvent(id);
                    const remaining = selectedDayEvents.filter(e => e.id !== id);
                    setSelectedDayEvents(remaining);
                    if(remaining.length === 0) setShowDayModal(false); 
                  }}
                  onEdit={(e) => {
                    setShowDayModal(false); 
                    navigation.navigate('NewEvent', { eventoToEdit: e }); 
                  }} 
                />
              ))}
            </ScrollView>

          </View>
        </View>
      </Modal>

      {/* ======================================================= */}
      {/* 2. MODAL SELECTOR DE MESES */}
      {/* ======================================================= */}
      <Modal visible={showMonthModal} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowMonthModal(false)}>
          <View style={styles.monthPickerContainer}>
            <Text style={styles.modalTitle}>Seleccionar Mes</Text>
            <View style={styles.monthsGrid}>
              {LocaleConfig.locales['es'].monthNamesShort.map((mes: string, index: number) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.monthPill, currentMonthNum - 1 === index && styles.monthPillActive]}
                  onPress={() => handleMonthSelect(index)}
                >
                  <Text style={[styles.monthPillText, currentMonthNum - 1 === index && styles.monthPillTextActive]}>
                    {mes.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* FALSA BARRA INFERIOR Y FAB */}
      <View style={[styles.fakeBottomBar, { height: 65 + insets.bottom, paddingBottom: Platform.OS === 'android' ? insets.bottom + 5 : insets.bottom }]} />
      {role === 'director' && (
        <TouchableOpacity style={[styles.globalFabContainer, { bottom: insets.bottom + 30 }]} activeOpacity={0.9} onPress={() => navigation.navigate('NewEvent')}>
          <View style={styles.globalFab}>
            <Feather name="plus" size={32} color="white" />
          </View>
        </TouchableOpacity>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  
  /* ESTILOS DEL HEADER */
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 24, paddingBottom: 16, paddingTop: 10, backgroundColor: '#ffffff' },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: '#1e293b' },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12, backgroundColor: '#ffffff' },
  leftTools: { flexDirection: 'row', gap: 10 },
  rightTools: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toolBtn: { paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, backgroundColor: '#ffffff', flexDirection: 'row', alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
  toolBtnText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  yearText: { fontSize: 16, fontWeight: '800', color: '#1e293b', minWidth: 42, textAlign: 'center' },
  arrowBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff' },
  calendarContainer: { paddingHorizontal: 24, flex: 1, paddingBottom: 100 },
  
  dayCell: {
    width: cellWidth - 4, 
    height: 70, 
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12, 
    padding: 6,
    backgroundColor: '#ffffff',
  },
  dayCellToday: { borderColor: '#2563eb', borderWidth: 1.5, backgroundColor: '#eff6ff' },
  dayCellDisabled: { opacity: 0.4, backgroundColor: '#f8fafc' },
  dayText: { fontSize: 13, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  dayTextDisabled: { color: '#94a3b8' },
  eventIconsBox: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginTop: 'auto' },
  moreEventsText: { fontSize: 10, fontWeight: 'bold', color: '#64748b', marginLeft: 2 },

  // Estilos Comunes Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 20, textAlign: 'center' },
  
  // Modal de Meses
  monthPickerContainer: { backgroundColor: '#ffffff', borderRadius: 24, padding: 24, width: '100%', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  monthsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  monthPill: { width: '30%', paddingVertical: 14, borderRadius: 12, backgroundColor: '#f1f5f9', alignItems: 'center' },
  monthPillActive: { backgroundColor: '#2563eb' },
  monthPillText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  monthPillTextActive: { color: '#ffffff' },

  // Modal de Eventos del Día
  eventsModalContainer: { backgroundColor: '#f8fafc', borderRadius: 24, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, width: '100%', maxHeight: '80%', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  eventsModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingHorizontal: 4 },
  eventsModalTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b' },
  closeBtnSmall: { width: 32, height: 32, backgroundColor: '#e2e8f0', borderRadius: 16, justifyContent: 'center', alignItems: 'center' },

  fakeBottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  globalFabContainer: { position: 'absolute', right: 24, zIndex: 999, elevation: 999 },
  globalFab: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: '#ffffff' }
});