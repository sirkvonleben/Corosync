// frontend-snc/src/screens/Eventos/views/MyScheduleView.tsx

import React, { useMemo } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView, 
  FlatList, 
  Alert,
  Platform,
  StatusBar // <-- IMPORTADO PARA SOLUCIONAR EL CHOQUE CON LA INTERFAZ
} from 'react-native';
import { useCoroContext } from '../../../context/CoroContext'; 
import { EventCard } from '../../../components/EventCard'; 

interface MyScheduleViewProps {
  userName?: string;
}

export const MyScheduleView = ({ userName = 'Usuario' }: MyScheduleViewProps) => {
  const { state, deleteEvent } = useCoroContext();
  const allEvents = state.events;
  const loggedUserId = 'usr-1';

  // Filtrar y ordenar eventos del más próximo al más lejano
  const userEvents = useMemo(() => {
    return allEvents
      .filter((evento) => evento.convocados?.includes(loggedUserId))
      .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
  }, [allEvents]);

  const handleDeleteEvent = (id: string, titulo: string) => {
    Alert.alert(
      'Eliminar Evento',
      `¿Estás seguro que deseas eliminar "${titulo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => deleteEvent(id) }
      ]
    );
  };

  // <-- LÓGICA INTELIGENTE PARA LA NOTIFICACIÓN -->
  const getNextEventText = () => {
    if (userEvents.length === 0) return null; // Si no hay eventos, retorna null
    
    const nextEvent = userEvents[0]; // Toma el evento más cercano
    const dateObj = new Date(nextEvent.fecha + 'T12:00:00');
    const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const diaSemana = dias[dateObj.getDay()];
    const diaNumero = dateObj.getDate();
    
    return `🔔 Próxima ${nextEvent.tipo.toLowerCase()} - ${diaSemana} ${diaNumero}`;
  };

  const nextEventText = getNextEventText();

  const renderHeader = () => (
    <View style={styles.sectionHeader}>
      <Text style={styles.agendaTitle}>Próximos eventos</Text>
      <TouchableOpacity>
        <Text style={styles.linkText}>Ver todos</Text>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyStateWrapper}>
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateIcon}>📅</Text>
        <Text style={styles.emptyStateText}>
          No tienes eventos próximos programados.
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.topNavbar}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIconBg}>
              <Text style={styles.logoIconText}>🎵</Text>
            </View>
            <Text style={styles.logoText}>CoroSync</Text>
          </View>
          <View style={styles.actionIcons}>
            <TouchableOpacity style={styles.iconBtn}><Text style={{fontSize: 16}}>👥</Text></TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn}><Text style={{fontSize: 16}}>👤</Text></TouchableOpacity>
          </View>
        </View>

        <View style={styles.greetingContainer}>
          <Text style={styles.greetingText}>Hola {userName}, 👋</Text>
          
          {/* Solo se renderiza si nextEventText tiene contenido */}
          {nextEventText && (
            <View style={styles.notificationPill}>
              <Text style={styles.notificationText}>{nextEventText}</Text>
            </View>
          )}
        </View>
      </View>

      <FlatList
        data={userEvents}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard evento={item} onDelete={handleDeleteEvent} />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.flatListContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  // Se agregó el paddingTop dinámico para evitar chocar con la barra de hora/batería de Android
  safeArea: { flex: 1, backgroundColor: '#f8fafc', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 10, backgroundColor: '#f8fafc', zIndex: 10 },
  topNavbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 8, borderRadius: 10 },
  logoIconText: { fontSize: 16, color: 'white' },
  logoText: { fontSize: 22, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  actionIcons: { flexDirection: 'row', gap: 12 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0', elevation: 2 },
  greetingContainer: { marginBottom: 10, minHeight: 60 },
  greetingText: { fontSize: 26, fontWeight: 'bold', color: '#1e293b', marginBottom: 12 },
  notificationPill: { backgroundColor: '#eff6ff', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, alignSelf: 'flex-start' },
  notificationText: { color: '#2563eb', fontWeight: '700', fontSize: 13 },
  flatListContent: { paddingBottom: 100 }, 
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24, marginBottom: 16, marginTop: 10 },
  agendaTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  linkText: { fontSize: 14, fontWeight: '600', color: '#2563eb' },
  emptyStateWrapper: { paddingHorizontal: 24, marginTop: 20 },
  emptyState: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, borderStyle: 'dashed', padding: 32, alignItems: 'center', justifyContent: 'center' },
  emptyStateIcon: { fontSize: 32, marginBottom: 12, opacity: 0.5 },
  emptyStateText: { fontSize: 14, color: '#64748b', textAlign: 'center', fontWeight: '500' }
});