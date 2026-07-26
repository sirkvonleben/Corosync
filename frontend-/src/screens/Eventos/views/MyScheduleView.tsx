// frontend-snc/src/screens/Cronograma/views/MyScheduleView.tsx

import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  SafeAreaView,
  ScrollView
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { useCoroStore } from '../../../store/useCoroStore';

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
  // Estado local para manejar qué día está seleccionado en la UI
  const [selectedDate, setSelectedDate] = useState('');
  
  // 1. Extraemos TODOS los eventos de la agenda global
  const allEvents = useCoroStore((state) => state.events);

  // 2. SIMULACIÓN DE AUTH: Fingimos que Valeria ("usr-1") inició sesión en la app
  const loggedUserId = 'usr-1';

  // 3. LÓGICA DE FILTRADO (Sub-tarea 2)
  // Utilizamos useMemo para que este cálculo solo se ejecute si cambian los eventos globales, optimizando el rendimiento
  const { userEvents, markedDatesMap } = useMemo(() => {
    
    // a) Filtramos para obtener SOLO los eventos donde Valeria está convocada
    const filteredEvents = allEvents.filter((evento) => 
      evento.convocados.includes(loggedUserId)
    );

    // b) Construimos el objeto de "días marcados" que requiere react-native-calendars
    // Formato requerido: { '2026-07-28': { marked: true, dotColor: 'red' }, ... }
    const datesMap: any = {};
    
    filteredEvents.forEach((evento) => {
      // Determinamos el color del punto según el tipo de evento
      let eventColor = '#2563eb'; // Misa (Azul) por defecto
      if (evento.tipo === 'Ensayo') eventColor = '#a855f7'; // Púrpura
      if (evento.tipo === 'Retiro') eventColor = '#d97706'; // Ámbar

      datesMap[evento.fecha] = {
        marked: true,
        dotColor: eventColor,
      };
    });

    return { userEvents: filteredEvents, markedDatesMap: datesMap };
  }, [allEvents]);

  // 4. Combinamos los días con eventos (puntos) + el día actualmente seleccionado (fondo azul)
  const finalMarkedDates = {
    ...markedDatesMap, // Desplegamos los días que tienen ensayos/misas
    ...(selectedDate && { // Y si tocamos un día, le sobreescribimos el estilo de "seleccionado"
      [selectedDate]: {
        ...markedDatesMap[selectedDate], // Mantenemos el punto si lo tenía
        selected: true,
        selectedColor: '#2563eb',
      }
    })
  };

  // Formateador de fecha para el título de la sección inferior
  const getSelectedDateLabel = () => {
    if (!selectedDate) return 'Selecciona una fecha';
    const date = new Date(selectedDate);
    // Ajuste de zona horaria para evitar que salga el día anterior
    date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
    return date.toLocaleDateString('es-ES', { 
      weekday: 'long', day: 'numeric', month: 'long' 
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* HEADER FIJO */}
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

      <ScrollView 
        style={styles.mainScroll} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        
        {/* CONTENEDOR DEL CALENDARIO INTERACTIVO */}
        <View style={styles.calendarContainer}>
          <Calendar
            // Fecha inicial (se abrirá en el mes actual)
            current={new Date().toISOString().split('T')[0]}
            // Manejador del evento al presionar un día
            onDayPress={(day: any) => {
              setSelectedDate(day.dateString);
            }}
            // 5. Inyectamos nuestro mapa de fechas calculado lógicamente
            markedDates={finalMarkedDates}
            // Estilos personalizados para combinar con nuestra UI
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

        {/* SECCIÓN DE RESULTADOS */}
        <View style={styles.agendaSection}>
          <Text style={styles.agendaTitle}>
            Agenda del {selectedDate ? getSelectedDateLabel() : 'día'}
          </Text>
          
          {/* Skeleton / Placeholder vacío temporal */}
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>📅</Text>
            <Text style={styles.emptyStateText}>
              {selectedDate 
                ? 'No tienes eventos programados para este día.' 
                : 'Toca un día en el calendario para ver tus eventos.'}
            </Text>
          </View>
        </View>

      </ScrollView>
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
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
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
  agendaSection: {
    paddingHorizontal: 4,
  },
  agendaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    textTransform: 'capitalize',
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
});