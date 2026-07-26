// frontend-snc/src/screens/Cronograma/views/MyScheduleView.tsx

import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  SafeAreaView,
  FlatList
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { useCoroStore } from '../../../store/useCoroStore';
import { CoroEvent } from '../../../models/types'; // Asegúrate de importar la interfaz

// Configuración del idioma del calendario a Español
LocaleConfig.locales['es'] = {
  monthNames: [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ],
  monthNamesShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  dayNamesShort: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

export const MyScheduleView = () => {
  const [selectedDate, setSelectedDate] = useState('');
  
  const allEvents = useCoroStore((state) => state.events);
  const loggedUserId = 'usr-1';

  // 1. Filtrado para el Mapa del Calendario
  const { userEvents, markedDatesMap } = useMemo(() => {
    const filteredEvents = allEvents.filter((evento) => 
      evento.convocados.includes(loggedUserId)
    );

    const datesMap: any = {};
    
    filteredEvents.forEach((evento) => {
      let eventColor = '#2563eb'; 
      if (evento.tipo === 'Ensayo') eventColor = '#a855f7'; 
      if (evento.tipo === 'Retiro') eventColor = '#d97706'; 

      datesMap[evento.fecha] = {
        marked: true,
        dotColor: eventColor,
      };
    });

    return { userEvents: filteredEvents, markedDatesMap: datesMap };
  }, [allEvents]);

  // 2. Filtrado dinámico para la FlatList: Solo eventos del día seleccionado
  const eventsForSelectedDate = useMemo(() => {
    if (!selectedDate) return [];
    return userEvents.filter((evento) => evento.fecha === selectedDate);
  }, [selectedDate, userEvents]);

  const finalMarkedDates = {
    ...markedDatesMap, 
    ...(selectedDate && { 
      [selectedDate]: {
        ...markedDatesMap[selectedDate], 
        selected: true,
        selectedColor: '#2563eb',
      }
    })
  };

  const getSelectedDateLabel = () => {
    if (!selectedDate) return 'Selecciona una fecha';
    const date = new Date(selectedDate);
    date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
    return date.toLocaleDateString('es-ES', { 
      weekday: 'long', day: 'numeric', month: 'long' 
    });
  };

  // Helper semántico para colores e iconos de la tarjeta
  const getSemanticStyle = (tipo: string) => {
    switch (tipo) {
      case 'Misa': return { border: '#3b82f6', bgBadge: '#eff6ff', textBadge: '#2563eb', icon: '⛪' };
      case 'Ensayo': return { border: '#a855f7', bgBadge: '#faf5ff', textBadge: '#9333ea', icon: '🎤' };
      default: return { border: '#f59e0b', bgBadge: '#fffbeb', textBadge: '#d97706', icon: '🎸' };
    }
  };

  // --- COMPONENTES DE LA LISTA VIRTUALIZADA ---

  // Cabecera (Se desplaza con la lista)
  const renderHeader = () => (
    <View style={styles.scrollContent}>
      <View style={styles.calendarContainer}>
        <Calendar
          current={new Date().toISOString().split('T')[0]}
          onDayPress={(day: any) => setSelectedDate(day.dateString)}
          markedDates={finalMarkedDates}
          theme={{
            backgroundColor: '#ffffff',
            calendarBackground: '#ffffff',
            textSectionTitleColor: '#64748b',
            selectedDayBackgroundColor: '#2563eb',
            selectedDayTextColor: '#ffffff',
            todayTextColor: '#2563eb',
            dayTextColor: '#1e293b',
            textDisabledColor: '#cbd5e1',
            dotColor: '#2563eb',
            selectedDotColor: '#ffffff',
            arrowColor: '#2563eb',
            monthTextColor: '#1e293b',
            textDayFontWeight: '500',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: '600',
            textDayFontSize: 15,
            textMonthFontSize: 18,
            textDayHeaderFontSize: 13
          }}
        />
      </View>

      <Text style={styles.agendaTitle}>
        Agenda del {selectedDate ? getSelectedDateLabel() : 'día'}
      </Text>
    </View>
  );

  // Estado Vacío
  const renderEmptyState = () => (
    <View style={styles.emptyStateWrapper}>
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateIcon}>📅</Text>
        <Text style={styles.emptyStateText}>
          {selectedDate 
            ? 'No tienes eventos programados para este día.' 
            : 'Toca un día en el calendario para ver tus eventos.'}
        </Text>
      </View>
    </View>
  );

  // Tarjeta de Evento
  const renderEventItem = ({ item }: { item: CoroEvent }) => {
    const semantica = getSemanticStyle(item.tipo);
    
    return (
      <View style={styles.eventCard}>
        <View style={[styles.cardLeftBorder, { backgroundColor: semantica.border }]} />
        
        <View style={styles.cardHeader}>
          <View style={[styles.typeBadge, { backgroundColor: semantica.bgBadge }]}>
            <Text style={[styles.typeBadgeText, { color: semantica.textBadge }]}>
              {item.tipo.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.timeText}>🕒 {item.hora}</Text>
        </View>

        <Text style={styles.eventTitle}>{item.titulo}</Text>
        
        <View style={styles.locationContainer}>
          <Text style={styles.locationIcon}>📍</Text>
          <Text style={styles.locationText}>{item.lugar}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* HEADER FIJO (Fuera del Scroll/FlatList para que nunca desaparezca) */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn}>
            <Text style={styles.backBtnIcon}>←</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Mi Cronograma</Text>
            <Text style={styles.headerSubtitle}>Eventos asignados a ti</Text>
          </View>
        </View>
      </View>

      {/* LISTA VIRTUALIZADA (Integra el calendario y los resultados) */}
      <FlatList
        data={eventsForSelectedDate}
        keyExtractor={(item) => item.id}
        renderItem={renderEventItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.flatListContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnIcon: {
    fontSize: 20,
    color: '#475569',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  flatListContent: {
    paddingBottom: 40,
  },
  scrollContent: {
    padding: 20,
  },
  calendarContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
    paddingBottom: 10,
    marginBottom: 24,
  },
  agendaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8, // Reducido ligeramente para ajustarse mejor a las tarjetas
    textTransform: 'capitalize',
  },
  emptyStateWrapper: {
    paddingHorizontal: 20,
  },
  emptyState: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    borderStyle: 'dashed',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateIcon: {
    fontSize: 32,
    marginBottom: 12,
    opacity: 0.5,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    fontWeight: '500',
  },
  // Nuevos estilos para las tarjetas dinámicas
  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20, // Margen lateral para que coincida con el padding
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    position: 'relative',
    overflow: 'hidden',
  },
  cardLeftBorder: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  timeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationIcon: {
    fontSize: 12,
  },
  locationText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  }
});