// frontend-snc/src/screens/Eventos/views/MyScheduleView.tsx

import React, { useMemo, useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, FlatList, Alert, Platform, StatusBar, ScrollView } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

import { useCoroContext } from '../../../context/CoroContext'; 
import { EventCard } from '../../../components/EventCard'; 
import { FilterChip } from '../../../components/FilterChip'; 
import { auth } from '../../../config/firebase'; 
import { CoroEvent } from '../../../models/types';

export const MyScheduleView = () => {
  const { state, deleteEvent, role, loggedUserData, reloadSession } = useCoroContext();
  const navigation = useNavigation<any>(); 
  const allEvents = state.events;
  
  const [activeFilter, setActiveFilter] = useState('Todos');

  // Asegura que siempre lea quién está logueado al enfocar la pantalla
  useFocusEffect(useCallback(() => { reloadSession(); }, []));

  // Lógica inteligente para el nombre y avatar
  const [dirName, setDirName] = useState('Director');
  useEffect(() => {
    if(role === 'director' && auth.currentUser) {
      AsyncStorage.getItem(`@admin_profile_${auth.currentUser.uid}`).then(d => { if(d) setDirName(JSON.parse(d).name); });
    }
  }, [role]);

  const displayName = role === 'integrante' ? loggedUserData?.nombre : dirName;

  // 👇 DOBLE FILTRO ESTRICTO PARA EL INTEGRANTE 👇
  const userEvents = useMemo(() => {
    let filtered = [...allEvents]; 
    if (role === 'integrante' && loggedUserData) {
      filtered = filtered.filter(e => 
        e.convocados?.includes(loggedUserData.id) && 
        e.coro === loggedUserData.coro // <-- EXIGE QUE EL CORO COINCIDA
      );
    }
    if (activeFilter !== 'Todos') filtered = filtered.filter(e => e.tipo === activeFilter);
    return filtered.sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
  }, [allEvents, activeFilter, role, loggedUserData]);

  const handleDeleteEvent = (id: string, titulo: string) => {
    Alert.alert('Eliminar Evento', `¿Estás seguro que deseas eliminar "${titulo}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => deleteEvent(id) }
    ]);
  };

  const getNextEventText = () => {
    let upcomingEvents = [...allEvents];
    
    // 👇 DOBLE FILTRO TAMBIÉN PARA LA NOTIFICACIÓN 👇
    if (role === 'integrante' && loggedUserData) {
      upcomingEvents = upcomingEvents.filter(e => 
        e.convocados?.includes(loggedUserData.id) && 
        e.coro === loggedUserData.coro
      );
    }
    
    upcomingEvents.sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    if (upcomingEvents.length === 0) return null; 
    
    const nextEvent = upcomingEvents[0]; 
    const dateObj = new Date(nextEvent.fecha + 'T12:00:00');
    const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return `🔔 Próxima ${nextEvent.tipo.toLowerCase()} - ${dias[dateObj.getDay()]} ${dateObj.getDate()}`;
  };

  const nextEventText = getNextEventText();

  const renderHeader = () => (
    <View style={styles.headerWrapper}>
      <View style={styles.sectionHeader}>
        <Text style={styles.agendaTitle}>Próximos eventos</Text>
        <TouchableOpacity><Text style={styles.linkText}>Ver todos</Text></TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
        {['Todos', 'Misa', 'Ensayo', 'Retiro'].map((filter) => (
          <FilterChip key={filter} label={filter} isActive={activeFilter === filter} onPress={() => setActiveFilter(filter)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.topNavbar}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIconBg}><Text style={styles.logoIconText}>🎵</Text></View>
            <Text style={styles.logoText}>CoroSync</Text>
          </View>
          <View style={styles.actionIcons}>
            {role === 'director' && (
              <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Members')}><Text style={{fontSize: 16}}>👥</Text></TouchableOpacity>
            )}
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Profile')}><Text style={{fontSize: 16}}>👤</Text></TouchableOpacity>
          </View>
        </View>

        <View style={styles.greetingContainer}>
          <Text style={styles.greetingText}>Hola {displayName}, 👋</Text>
          {nextEventText && (
            <View style={styles.notificationPill}><Text style={styles.notificationText}>{nextEventText}</Text></View>
          )}
        </View>
      </View>

      <FlatList
        data={userEvents} keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard 
            evento={item} onDelete={handleDeleteEvent} 
            onEdit={(e) => navigation.navigate('NewEvent', { eventoToEdit: e })} 
            isDirector={role === 'director'} 
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyStateWrapper}>
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📅</Text>
              <Text style={styles.emptyStateText}>No tienes eventos programados para esta categoría.</Text>
            </View>
          </View>
        }
        contentContainerStyle={styles.flatListContent}





        
        showsVerticalScrollIndicator={false}

        
      />

{/* Añade esto justo debajo del FlatList */}
      {role === 'director' && (
        <TouchableOpacity 
          style={styles.fabContainer} 
          activeOpacity={0.9} 
          onPress={() => navigation.navigate('NewEvent')}
        >
          <View style={styles.fab}><Text style={styles.fabText}>+</Text></View>
        </TouchableOpacity>
      )}


    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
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
  headerWrapper: { marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24, marginBottom: 12, marginTop: 10 },
  agendaTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  linkText: { fontSize: 14, fontWeight: '600', color: '#2563eb' },
  filtersContainer: { gap: 8, paddingHorizontal: 24, paddingBottom: 8 }, 
  emptyStateWrapper: { paddingHorizontal: 24, marginTop: 20 },
  emptyState: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, borderStyle: 'dashed', padding: 32, alignItems: 'center', justifyContent: 'center' },
  emptyStateIcon: { fontSize: 32, marginBottom: 12, opacity: 0.5 },
  emptyStateText: { fontSize: 14, color: '#64748b', textAlign: 'center', fontWeight: '500' },
 fabContainer: { position: 'absolute', bottom: -20, alignSelf: 'center', zIndex: 20 },
  fab: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8 },
  fabText: { color: '#ffffff', fontSize: 36, fontWeight: '300', marginTop: -4 },
});