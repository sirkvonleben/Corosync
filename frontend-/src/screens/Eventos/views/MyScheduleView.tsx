// frontend-snc/src/screens/Cronograma/views/MyScheduleView.tsx

import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput, // <-- NUEVO: Para el buscador
  Alert,      // <-- NUEVO: Para la confirmación de eliminación
  ScrollView
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { CoroEvent } from '../../../models/types'; 

// <-- NUEVO: Importamos el Context en lugar de Zustand
import { useCoroContext } from '../../../context/CoroContext'; 

LocaleConfig.locales['es'] = {
  monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  monthNamesShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  dayNamesShort: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

export const MyScheduleView = () => {
  const [selectedDate, setSelectedDate] = useState('');
  
  // <-- NUEVO: Estados para Buscador y Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Todos');
  
  // <-- NUEVO: Consumimos el estado global desde Context API
  const { state, dispatch } = useCoroContext();
  const allEvents = state.events;
  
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

  // 2. Filtrado dinámico (Por Día + Búsqueda + Filtro de Tipo)
  const filteredAgenda = useMemo(() => {
    if (!selectedDate) return [];
    
    // Primero, obtener los del día seleccionado
    let filtered = userEvents.filter((evento) => evento.fecha === selectedDate);

    // Luego, aplicar el filtro por Tipo de Evento
    if (activeFilter !== 'Todos') {
      filtered = filtered.filter(e => e.tipo === activeFilter);
    }

    // Finalmente, aplicar el buscador de texto
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(e => 
        e.titulo.toLowerCase().includes(query) || 
        e.lugar.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [selectedDate, userEvents, activeFilter, searchQuery]);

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

  const getSemanticStyle = (tipo: string) => {
    switch (tipo) {
      case 'Misa': return { border: '#3b82f6', bgBadge: '#eff6ff', textBadge: '#2563eb', icon: '⛪' };
      case 'Ensayo': return { border: '#a855f7', bgBadge: '#faf5ff', textBadge: '#9333ea', icon: '🎤' };
      default: return { border: '#f59e0b', bgBadge: '#fffbeb', textBadge: '#d97706', icon: '🎸' };
    }
  };

  // <-- NUEVO: Función para confirmar y eliminar (RÚBRICA)
  const handleDeleteEvent = (id: string, titulo: string) => {
    Alert.alert(
      'Eliminar Evento',
      `¿Estás seguro que deseas eliminar "${titulo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive',
          onPress: () => {
            // Disparamos la acción de eliminar al Reducer
            dispatch({ type: 'DELETE_EVENT', payload: id });
          } 
        }
      ]
    );
  };

  // Cabecera (Calendario + Buscador + Filtros)
  const renderHeader = () => {
    const filters = ['Todos', 'Misa', 'Ensayo', 'Retiro'];

    return (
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

        {/* <-- NUEVO: Buscador de Texto (RÚBRICA) --> */}
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por título o lugar..."
          placeholderTextColor="#94a3b8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        {/* <-- NUEVO: Filtros por Categoría (RÚBRICA) --> */}
        <View style={styles.filtersWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
            {filters.map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}
                onPress={() => setActiveFilter(filter)}
              >
                <Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <Text style={styles.agendaTitle}>
          Agenda del {selectedDate ? getSelectedDateLabel() : 'día'}
        </Text>
      </View>
    );
  };

  // Estado Vacío
  const renderEmptyState = () => (
    <View style={styles.emptyStateWrapper}>
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateIcon}>📅</Text>
        <Text style={styles.emptyStateText}>
          {selectedDate 
            ? 'No se encontraron eventos programados para este día con los filtros actuales.' 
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
        
        {/* <-- NUEVO: Botón de Eliminar (RÚBRICA) --> */}
        <TouchableOpacity 
          style={styles.deleteBtn} 
          onPress={() => handleDeleteEvent(item.id, item.titulo)}
        >
          <Text style={styles.deleteBtnIcon}>🗑️</Text>
        </TouchableOpacity>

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

      <FlatList
        data={filteredAgenda} // Usamos la lista filtrada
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
    marginBottom: 20,
  },
  // <-- ESTILOS NUEVOS: Buscador y Filtros -->
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1e293b',
    marginBottom: 12,
  },
  filtersWrapper: {
    marginBottom: 20,
  },
  filtersContainer: {
    gap: 8,
    paddingRight: 20,
  },
  filterChip: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#3b82f6',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  filterTextActive: {
    color: '#2563eb',
  },
  // <-- FIN ESTILOS NUEVOS -->
  agendaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8, 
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
  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20, 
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
  // <-- ESTILOS NUEVOS: Botón de Eliminar -->
  deleteBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 8,
    zIndex: 2,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
  },
  deleteBtnIcon: {
    fontSize: 14,
  },
  // <-- FIN ESTILOS NUEVOS -->
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingRight: 40, // Espacio para que no choque con el botón de eliminar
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
    paddingRight: 30, // Espacio para que no choque con el botón de eliminar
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