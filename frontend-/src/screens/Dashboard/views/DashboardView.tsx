// frontend-snc/src/screens/Dashboard/views/DashboardView.tsx

import React from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useCoroStore } from '../../../store/useCoroStore';
import { CoroEvent } from '../../../models/types';

export const DashboardView = () => {
  // 1. Consumimos el arreglo de eventos desde el estado global de Zustand
  const events = useCoroStore((state) => state.events);

  // 2. Lógica de ordenamiento cronológico (de más próximo a más lejano)
  const sortedEvents = [...events].sort((a, b) => {
    const dateA = new Date(`${a.fecha}T${a.hora}`).getTime();
    const dateB = new Date(`${b.fecha}T${b.hora}`).getTime();
    return dateA - dateB;
  });

  const nextEvent = sortedEvents.length > 0 ? sortedEvents[0] : null;

  // 3. Helper para asignar colores semánticos dinámicamente según el tipo
  const getSemanticStyle = (tipo: string) => {
    switch (tipo) {
      case 'Misa': 
        return { border: '#3b82f6', bgBadge: '#eff6ff', textBadge: '#2563eb', icon: '🎤' };
      case 'Ensayo': 
        return { border: '#a855f7', bgBadge: '#faf5ff', textBadge: '#9333ea', icon: '👥' };
      default: // Retiros o eventualidades
        return { border: '#f59e0b', bgBadge: '#fffbeb', textBadge: '#d97706', icon: '🎸' };
    }
  };

  // Función auxiliar para formatear la fecha a un formato corto (ej. "Dom 28")
  const formatearFechaCorta = (fechaStr: string) => {
    const opciones: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric' };
    const fecha = new Date(fechaStr);
    // Ajuste simple para evitar desfases de zona horaria al parsear el string
    fecha.setMinutes(fecha.getMinutes() + fecha.getTimezoneOffset());
    let formato = fecha.toLocaleDateString('es-ES', opciones);
    return formato.charAt(0).toUpperCase() + formato.slice(1);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      
      {/* HEADER SUPERIOR */}
      <View style={styles.header}>
        <View style={styles.headerLogoContainer}>
          <View style={styles.logoBox}>
            <Text style={styles.logoIcon}>🎵</Text>
          </View>
          <Text style={styles.headerTitle}>CoroSync</Text>
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>👥</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>👤</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SECCIÓN DE BIENVENIDA */}
      <View style={styles.greetingSection}>
        <Text style={styles.greetingText}>Hola Director, 👋</Text>
        {nextEvent && (
          <View style={styles.nextEventBadge}>
            <Text style={styles.nextEventBadgeText}>
              🔔 Próximo evento - {formatearFechaCorta(nextEvent.fecha)}
            </Text>
          </View>
        )}
      </View>

      {/* ÁREA DE SCROLL PRINCIPAL (Tarjetas Dinámicas) */}
      <ScrollView 
        style={styles.mainScroll} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Próximos eventos</Text>
          <TouchableOpacity>
            <Text style={styles.seeAllText}>Ver todos</Text>
          </TouchableOpacity>
        </View>

        {/* MAPEO DINÁMICO DE EVENTOS */}
        {sortedEvents.map((evento: CoroEvent) => {
          const semantica = getSemanticStyle(evento.tipo);
          
          return (
            <TouchableOpacity 
              key={evento.id} 
              style={styles.eventCard}
              activeOpacity={0.7}
            >
              {/* Barra lateral semántica */}
              <View style={[styles.cardLeftBorder, { backgroundColor: semantica.border }]} />
              
              <View style={styles.cardHeader}>
                <View style={[styles.typeBadge, { backgroundColor: semantica.bgBadge }]}>
                  <Text style={[styles.typeBadgeText, { color: semantica.textBadge }]}>
                    {evento.tipo.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.dateTimeContainer}>
                  <Text style={styles.dateText}>{formatearFechaCorta(evento.fecha)}</Text>
                  <Text style={styles.timeText}>{evento.hora}</Text>
                </View>
              </View>

              <Text style={styles.eventTitle}>{evento.titulo}</Text>
              
              {evento.notas_descripcion ? (
                <Text style={styles.eventNotes} numberOfLines={2}>
                  {evento.notas_descripcion}
                </Text>
              ) : null}
              
              <View style={styles.cardFooter}>
                <View style={styles.participantsBadge}>
                  <Text style={styles.participantsText}>
                    {semantica.icon} {evento.convocados.length} Convocados
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Mensaje de estado vacío */}
        {sortedEvents.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>📅</Text>
            <Text style={styles.emptyStateTitle}>Agenda libre</Text>
            <Text style={styles.emptyStateText}>No hay eventos próximos registrados en el trimestre.</Text>
          </View>
        )}

      </ScrollView>

      {/* BOTTOM NAVIGATION (Efecto Glassmorphism) */}
      <BlurView intensity={80} tint="light" style={styles.bottomNav}>
        
        <TouchableOpacity style={styles.navItem}>
          <Text style={styles.navIcon}>📖</Text>
          <Text style={styles.navText}>Repertorio</Text>
        </TouchableOpacity>

        {/* Floating Action Button (FAB) en el centro */}
        <View style={styles.fabWrapper}>
          <TouchableOpacity style={styles.fabButton} activeOpacity={0.8}>
            <Text style={styles.fabIcon}>+</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.navItem}>
          <Text style={[styles.navIcon, { color: '#2563eb' }]}>📅</Text>
          <Text style={[styles.navText, { color: '#2563eb', fontWeight: 'bold' }]}>Calendario</Text>
        </TouchableOpacity>

      </BlurView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoBox: {
    backgroundColor: '#2563eb',
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  logoIcon: {
    fontSize: 16,
    color: '#fff',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBtnText: {
    fontSize: 16,
  },
  greetingSection: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  greetingText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  nextEventBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  nextEventBadgeText: {
    color: '#1d4ed8',
    fontSize: 13,
    fontWeight: '700',
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 120, // Espacio extra para el Bottom Nav
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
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
    alignItems: 'flex-start',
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
  dateTimeContainer: {
    alignItems: 'flex-end',
  },
  dateText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e293b',
  },
  timeText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 6,
  },
  eventNotes: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  participantsBadge: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  participantsText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#64748b',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 30,
    borderTopWidth: 1,
    borderTopColor: 'rgba(226, 232, 240, 0.5)',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
  },
  navIcon: {
    fontSize: 20,
    color: '#94a3b8',
    marginBottom: 4,
  },
  navText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
  },
  fabWrapper: {
    position: 'relative',
    top: -20,
  },
  fabButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 4,
    borderColor: '#f1f5f9',
  },
  fabIcon: {
    fontSize: 28,
    color: '#ffffff',
    fontWeight: '300',
  },
});