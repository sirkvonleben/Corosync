// frontend-snc/src/screens/Dashboard/views/DashboardView.tsx

import React, { useMemo, useState, useCallback } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useCoroContext } from '../../../context/CoroContext';
import { useCoroStore } from '../../../store/useCoroStore'; 
import { CoroEvent } from '../../../models/types';

// Íconos Vectoriales de Expo
import { Ionicons, Feather } from '@expo/vector-icons';

// IMPORTAMOS LOS MODALES GLOBALES
import { LoadingModal } from '../../../components/LoadingModal';
import { ConfirmModal } from '../../../components/ConfirmModal';

export const DashboardView = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  
  const { role, loggedUserData, deleteEvent } = useCoroContext();
  
  const allEvents = useCoroStore(state => state.events);
  const fetchEvents = useCoroStore(state => state.fetchEvents);
  const allUsers = useCoroStore(state => state.users); 
  
  const [showNotifBox, setShowNotifBox] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<{ id: string; titulo: string } | null>(null);

  // =========================================================================
  // LÓGICA DE CARGA CORREGIDA (Sin setTimeout, usando try/finally)
  // =========================================================================
  useFocusEffect(
    useCallback(() => { 
      let isActive = true;

      const loadData = async () => {
        if (isActive) setIsLoading(true);
        
        try {
          // Esperamos a que Zustand y Firebase terminen de hablar
          await fetchEvents();
        } catch (error) {
          console.error("Error cargando el Dashboard:", error);
        } finally {
          // Sin importar si hubo error o si trajo 0 eventos, apagamos el loader
          if (isActive) setIsLoading(false);
        }
      };
      
      loadData();

      return () => {
        isActive = false;
      };
    }, [fetchEvents])
  );
  // =========================================================================

  const nextBirthday = useMemo(() => {
    if (!allUsers || allUsers.length === 0) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let closestMember: any = null;
    let minDays = 15; 

    allUsers.forEach((member: any) => {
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

      if (diffDays >= 0 && diffDays <= 14) {
        if (diffDays < minDays) {
          minDays = diffDays;
          closestMember = { ...member, diasRestantes: diffDays };
        }
      }
    });

    return closestMember;
  }, [allUsers]);

  const nextThreeEvents = useMemo(() => {
    let filtered = [...allEvents]; 
    if (role === 'integrante' && loggedUserData) {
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

    return upcomingEvents.slice(0, 3);
  }, [allEvents, role, loggedUserData]);

  const executeDelete = () => {
    if (eventToDelete) {
      deleteEvent(eventToDelete.id);
      setEventToDelete(null);
    }
    setIsDeleteModalVisible(false); // Apagar modal al confirmar
  };

  const getSemanticStyle = (tipo: string) => {
    switch (tipo) {
      case 'Misa': return { border: '#3b82f6', bgBadge: '#eff6ff', textBadge: '#2563eb' };
      case 'Ensayo': return { border: '#a855f7', bgBadge: '#faf5ff', textBadge: '#9333ea' };
      default: return { border: '#f59e0b', bgBadge: '#fffbeb', textBadge: '#d97706' };
    }
  };

  const formatearFechaCorta = (fechaStr: string) => {
    const opciones: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric' };
    const [yyyy, mm, dd] = fechaStr.split('-');
    const fecha = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    let formato = fecha.toLocaleDateString('es-ES', opciones);
    return formato.charAt(0).toUpperCase() + formato.slice(1);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message="Cargando tus eventos..." />

      <ConfirmModal 
        visible={isDeleteModalVisible}
        title="Eliminar Evento"
        message={`¿Estás seguro de que deseas eliminar el evento "${eventToDelete?.titulo}"?`}
        confirmText="Sí, eliminar"
        onCancel={() => setIsDeleteModalVisible(false)}
        onConfirm={executeDelete}
      />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIconBg}>
              <Ionicons name="musical-notes" size={16} color="white" />
            </View>
            <Text style={styles.appTitle}>CoroSync</Text>
          </View>
          <Text style={styles.sectionTitle}>Próximos eventos</Text>
        </View>
        
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
            <Feather name="menu" size={20} color="#1e293b" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.bellBtn} onPress={() => setShowNotifBox(true)}>
            <Ionicons name={nextBirthday ? "notifications" : "notifications-outline"} size={20} color={nextBirthday ? "#1e293b" : "#64748b"} />
            {nextBirthday && <View style={styles.redDot} />}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {nextThreeEvents.map((evento: CoroEvent) => {
          const semantica = getSemanticStyle(evento.tipo);
          const descripcionMostrar = evento.descripcion || evento.notas_descripcion;
          
          return (
            <TouchableOpacity 
              key={evento.id} 
              style={styles.eventCard} 
              activeOpacity={0.7}
              onPress={() => role === 'director' ? navigation.navigate('NewEvent', { eventoToEdit: evento }) : null}
            >
              <View style={[styles.cardLeftBorder, { backgroundColor: semantica.border }]} />
              
              <View style={styles.cardInner}>
                
                <View style={styles.cardLeftCol}>
                  <View style={styles.cardTextContent}>
                    <Text style={styles.eventTitle}>{evento.titulo}</Text>
                    {descripcionMostrar ? (
                      <Text style={styles.eventNotes} numberOfLines={2}>
                        {descripcionMostrar}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.cardRightCol}>
                  <View style={styles.topRightActions}>
                    <View style={[styles.typeBadge, { backgroundColor: semantica.bgBadge }]}>
                      <Text style={[styles.typeBadgeText, { color: semantica.textBadge }]}>
                        {evento.tipo.toUpperCase()}
                      </Text>
                    </View>
                    
                    {role === 'director' && (
                      <TouchableOpacity 
                        style={styles.dotsBtn} 
                        onPress={(e) => {
                          e.stopPropagation();
                          setEventToDelete({ id: evento.id, titulo: evento.titulo });
                          setIsDeleteModalVisible(true);
                        }}
                      >
                        <Ionicons name="ellipsis-vertical" size={18} color="#94a3b8" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.pillsContainer}>
                    <View style={styles.smallPill}>
                      <Ionicons name="business-outline" size={10} color="#475569" style={{ marginRight: 4 }} />
                      <Text style={styles.smallPillText}>{(evento as any).etiquetas?.[0] || 'Tiempo Ordinario'}</Text>
                    </View>
                    <View style={styles.smallPill}>
                      <Ionicons name="people-outline" size={10} color="#475569" style={{ marginRight: 4 }} />
                      <Text style={styles.smallPillText}>{evento.coro || 'Voces Divinas'}</Text>
                    </View>
                    <View style={[styles.smallPill, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}>
                      <Ionicons name="person-outline" size={10} color="#2563eb" style={{ marginRight: 4 }} />
                      <Text style={[styles.smallPillText, { color: '#2563eb' }]}>{evento.convocados?.length || 0} Voces</Text>
                    </View>
                  </View>

                  <View style={styles.dateTimeContainer}>
                    <Text style={styles.dateText}>{formatearFechaCorta(evento.fecha)}</Text>
                    <Text style={styles.timeText}>{evento.hora}</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

        {nextThreeEvents.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color="#94a3b8" style={{ marginBottom: 16, opacity: 0.5 }} />
            <Text style={styles.emptyStateTitle}>Agenda libre</Text>
            <Text style={styles.emptyStateText}>No hay eventos próximos registrados en el trimestre.</Text>
          </View>
        )}
      </ScrollView>

      {role === 'director' && (
        <TouchableOpacity 
          style={[styles.globalFab, { bottom: insets.bottom + 24 }]} 
          activeOpacity={0.9}
          onPress={() => navigation.navigate('NewEvent')}
        >
          <Feather name="plus" size={32} color="white" />
        </TouchableOpacity>
      )}

      <Modal visible={showNotifBox} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowNotifBox(false)}>
          <View style={styles.notifBox}>
            <View style={styles.notifHeader}>
              <Text style={styles.notifTitle}>¡Próximo cumpleaños! 🎂</Text>
            </View>
            
            <Text style={styles.notifText}>
              {nextBirthday 
                ? `El cumpleaños de ${nextBirthday.nombre} se acerca. ¡Faltan solo ${nextBirthday.diasRestantes} ${nextBirthday.diasRestantes === 1 ? 'día' : 'días'}!`
                : 'No hay cumpleaños próximos en las siguientes 2 semanas.'}
            </Text>

            <TouchableOpacity style={styles.closeNotifBtn} onPress={() => setShowNotifBox(false)}>
              <Text style={styles.closeNotifText}>¡Anotado!</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: '#1e293b' },
  
  headerRight: { flexDirection: 'column', alignItems: 'center', gap: 12 },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  bellBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, position: 'relative' },
  redDot: { position: 'absolute', top: 10, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: '#ef4444', borderWidth: 2, borderColor: '#ffffff' },

  mainScroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 100 }, 
  
  eventCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: '#f1f5f9', position: 'relative', overflow: 'hidden' },
  cardLeftBorder: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 },
  cardInner: { flexDirection: 'row', justifyContent: 'space-between' },
  cardLeftCol: { flex: 1, paddingRight: 12, justifyContent: 'flex-start' },
  
  cardTextContent: { flex: 1, justifyContent: 'center', marginTop: 4 },
  eventTitle: { fontSize: 17, fontWeight: 'bold', color: '#1e293b', marginBottom: 6 },
  eventNotes: { fontSize: 13, color: '#94a3b8', fontStyle: 'italic', lineHeight: 18 },
  
  cardRightCol: { alignItems: 'flex-end', justifyContent: 'space-between', minWidth: 120 },
  
  topRightActions: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  typeBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  dotsBtn: { paddingHorizontal: 6, paddingVertical: 2, marginLeft: 8 },

  pillsContainer: { alignItems: 'flex-end', gap: 4, marginBottom: 12 },
  smallPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  smallPillText: { fontSize: 10, fontWeight: '600', color: '#475569' },
  dateTimeContainer: { alignItems: 'flex-end' },
  dateText: { fontSize: 14, fontWeight: '900', color: '#1e293b' },
  timeText: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyStateTitle: { fontSize: 18, fontWeight: 'bold', color: '#64748b', marginBottom: 8 },
  emptyStateText: { fontSize: 14, color: '#94a3b8', textAlign: 'center', paddingHorizontal: 20 },
  globalFab: { position: 'absolute', right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: '#ffffff', zIndex: 9999 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  notifBox: { backgroundColor: '#ffffff', borderRadius: 24, padding: 24, width: '100%', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15, alignItems: 'center' },
  notifHeader: { marginBottom: 16 },
  notifTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b' },
  notifText: { fontSize: 15, color: '#475569', textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  closeNotifBtn: { backgroundColor: '#2563eb', paddingVertical: 14, borderRadius: 14, width: '100%', alignItems: 'center' },
  closeNotifText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' }
});