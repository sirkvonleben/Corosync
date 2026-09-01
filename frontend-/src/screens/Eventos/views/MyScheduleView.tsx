// frontend-snc/src/screens/Eventos/views/MyScheduleView.tsx

import React, { useMemo, useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Alert, Platform, StatusBar, ScrollView } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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

  useFocusEffect(useCallback(() => { reloadSession(); }, []));

  const [dirName, setDirName] = useState('Director');
  useEffect(() => {
    if(role === 'director' && auth.currentUser) {
      AsyncStorage.getItem(`@admin_profile_${auth.currentUser.uid}`).then(d => { if(d) setDirName(JSON.parse(d).name); });
    }
  }, [role]);

  const displayName = role === 'integrante' ? loggedUserData?.nombre : dirName;

  const userEvents = useMemo(() => {
    let filtered = [...allEvents]; 
    if (role === 'integrante' && loggedUserData) {
      filtered = filtered.filter(e => 
        e.convocados?.includes(loggedUserData.id) && 
        e.coro === loggedUserData.coro 
      );
    }
    if (activeFilter !== 'Todos') filtered = filtered.filter(e => e.tipo === activeFilter);
    return filtered.sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
  }, [allEvents, activeFilter, role, loggedUserData]);

  const handleDeleteEvent = (id: string, titulo: string) => {
    deleteEvent(id);
  };

  const getNextEventText = () => {
    let upcomingEvents = [...allEvents];
    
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
  
  const insets = useSafeAreaInsets();
  const nextEventText = getNextEventText();

  const renderHeader = () => (
    <View style={styles.headerWrapper}>
      <View style={styles.sectionHeader}>
        <Text style={styles.agendaTitle}>Próximos eventos</Text>
        <TouchableOpacity><Text style={styles.linkText}>Ver todos</Text></TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
        {['Todos', 'Misa', 'Ensayo'].map((filter) => (
          <FilterChip key={filter} label={filter} isActive={activeFilter === filter} onPress={() => setActiveFilter(filter)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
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

      {renderHeader()}

      <FlatList
        data={userEvents} 
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard 
            evento={item} onDelete={handleDeleteEvent} 
            onEdit={(e) => navigation.navigate('NewEvent', { eventoToEdit: e })} 
            isDirector={role === 'director'} 
          />
        )}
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

      {/* 👇 BOTÓN FLOTANTE ALINEADO POR ENCIMA DEL TAB BAR 👇 */}


    </SafeAreaView>
  );
};

// frontend-snc/src/screens/Eventos/views/MyScheduleView.tsx

const styles = StyleSheet.create({
  // ==========================================
  // 1. ESTRUCTURA BASE Y CABECERA (HEADER)
  // ==========================================
  // paddingTop lee la altura de la barra de estado del celular en Android
  safeArea: { flex: 1, backgroundColor: '#f8fafc', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 1, paddingBottom: 1, backgroundColor: '#f8fafc', zIndex: 10 },
  
  // Fila superior: Logo y botones de perfil/miembros
  topNavbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 1 },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 8, borderRadius: 10 },
  logoIconText: { fontSize: 16, color: '#ff0000' },
  logoText: { fontSize: 22, fontWeight: '900', color: '#26364f', letterSpacing: -0.5 },
  
  // Iconos de acción (👤 y 👥)
  actionIcons: { flexDirection: 'row', gap: 12 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0', elevation: 2 },

  // ==========================================
  // 2. SALUDO Y NOTIFICACIÓN PRÓXIMO EVENTO
  // ==========================================
  greetingContainer: { marginBottom: 5, minHeight: 5 },
  greetingText: { fontSize: 26, fontWeight: 'bold', color: '#1e293b', marginBottom: 12 },
  notificationPill: { backgroundColor: '#eff6ff', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, alignSelf: 'flex-start' },
  notificationText: { color: '#2563eb', fontWeight: '700', fontSize: 13 },

  // ==========================================
  // 3. BARRA DE FILTROS Y TÍTULO ("Próximos eventos")
  // ==========================================
  headerWrapper: { paddingBottom: 8, backgroundColor: '#f8fafc', zIndex: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
  paddingHorizontal: 24, marginBottom: 12, marginTop: 1 },
  agendaTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  linkText: { fontSize: 14, fontWeight: '600', color: '#2563eb' },
  filtersContainer: { gap: 8, paddingHorizontal: 24, paddingBottom: 8 }, 

  // ==========================================
  // 4. LISTA DE EVENTOS (FLATLIST) Y ESTADOS
  // ==========================================
  // paddingBottom: 130 garantiza que el último evento se pueda desplazar por encima del menú inferior y el FAB
  flatListContent: { paddingBottom: 160 }, 

  // Estado vacío (Cuando no hay eventos programados)
  emptyStateWrapper: { paddingHorizontal: 24, marginTop: 20 },
  emptyState: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, borderStyle: 'dashed', padding: 32, alignItems: 'center', justifyContent: 'center' },
  emptyStateIcon: { fontSize: 32, marginBottom: 12, opacity: 0.5 },
  emptyStateText: { fontSize: 14, color: '#64748b', textAlign: 'center', fontWeight: '500' },

  // ==========================================
  // 5. BOTÓN FLOTANTE (+) LOCAL
  // ==========================================
  // *Nota: Si ya moviste este botón a AppRouter.tsx, este código ya no hace falta.
  fabContainer: { position: 'absolute', right: 24, zIndex: 999, elevation: 999 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: '#ffffff' },
  fabText: { color: '#ffffff', fontSize: 32, fontWeight: '300', marginTop: -2 },
});