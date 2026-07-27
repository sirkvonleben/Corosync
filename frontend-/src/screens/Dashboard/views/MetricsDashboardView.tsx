// frontend-snc/src/screens/Dashboard/views/MetricsDashboardView.tsx

import React, { useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView, 
  TouchableOpacity,
  Dimensions
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

// Importaciones de estado y modelos locales
import { useCoroStore } from '../../../store/useCoroStore';
import { User } from '../../../models/types';

const { width } = Dimensions.get('window');

export const MetricsDashboardView = () => {
  const navigation = useNavigation();
  
  // 1. Extraemos el estado global
  const events = useCoroStore(state => state.events);
  const users = useCoroStore(state => state.users);

  // 2. LÓGICA SCRUM-71: Cálculos de métricas procesados en memoria
  const metrics = useMemo(() => {
    // Filtramos solo los eventos que ya tienen algún registro de asistencia
    const evaluatedEvents = events.filter(
      e => e.asistencia && Object.keys(e.asistencia).length > 0
    );

    const completedCount = evaluatedEvents.length;

    // Cálculo 1: Asistencia Global
    let totalSummoned = 0;
    let totalPresent = 0;

    evaluatedEvents.forEach(evento => {
      totalSummoned += evento.convocados.length;
      if (evento.asistencia) {
        Object.values(evento.asistencia).forEach(estado => {
          if (estado === 'presente') totalPresent++;
        });
      }
    });

    const globalPercent = totalSummoned === 0 
      ? 0 
      : Math.round((totalPresent / totalSummoned) * 100);

    // Cálculo 2: Integrante Estrella
    let bestUser: User | null = null;
    let maxAttendance = 0;
    let totalSummonedForBest = 0;

    users.forEach(user => {
      let userSummonedCount = 0;
      let userPresentCount = 0;

      evaluatedEvents.forEach(evento => {
        if (evento.convocados.includes(user.id)) {
          userSummonedCount++;
          if (evento.asistencia && evento.asistencia[user.id] === 'presente') {
            userPresentCount++;
          }
        }
      });

      // Si este usuario tiene más asistencias que el récord actual, toma la corona
      if (userPresentCount > maxAttendance && userPresentCount > 0) {
        maxAttendance = userPresentCount;
        bestUser = user;
        totalSummonedForBest = userSummonedCount;
      }
    });

    return {
      completedEvents: completedCount,
      globalAttendance: globalPercent,
      topMember: bestUser ? {
        user: bestUser as User, // <--- SOLUCIÓN: Casting explícito para eliminar el 'never'
        presentCount: maxAttendance,
        summonedCount: totalSummonedForBest
      } : null
    };
  }, [events, users]);

  return (
    <SafeAreaView style={styles.safeArea}>
      
      <View style={[styles.blob, styles.blobBlue]} />
      <View style={[styles.blob, styles.blobPurple]} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Métricas Generales</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        style={styles.mainScroll} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerTextContainer}>
          <Text style={styles.greeting}>Resumen del Mes</Text>
          <Text style={styles.subtitle}>Julio 2026</Text>
        </View>

        <View style={styles.cardsGrid}>
          
          <View style={styles.glassCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrapper, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <Text style={styles.cardIcon}>📊</Text>
              </View>
              {/* Mostramos flecha verde si la asistencia es aceptable (>70%), roja si no */}
              {metrics.globalAttendance >= 70 ? (
                <Text style={styles.trendPositive}>↑ Óptimo</Text>
              ) : (
                <Text style={styles.trendNegative}>↓ Revisar</Text>
              )}
            </View>
            <View style={styles.cardBody}>
              {/* Inyectamos la variable calculada */}
              <Text style={styles.kpiValue}>{metrics.globalAttendance}%</Text>
              <Text style={styles.kpiLabel}>Asistencia General</Text>
            </View>
          </View>

          <View style={styles.glassCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrapper, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
                <Text style={styles.cardIcon}>⛪</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              {/* Inyectamos el conteo de eventos */}
              <Text style={styles.kpiValue}>
                {metrics.completedEvents < 10 ? `0${metrics.completedEvents}` : metrics.completedEvents}
              </Text>
              <Text style={styles.kpiLabel}>Eventos Completados</Text>
            </View>
          </View>

        </View>

        {/* Renderizado condicional: Solo mostramos la tarjeta si hay un integrante estrella */}
        {metrics.topMember ? (
          <View style={[styles.glassCard, styles.fullWidthCard]}>
            <View style={styles.starHeader}>
              <Text style={styles.starTitle}>🌟 Asistencia Perfecta</Text>
              <Text style={styles.starBadge}>Destacado</Text>
            </View>
            
            <View style={styles.memberRow}>
              <View style={styles.memberAvatar}>
                <Text style={styles.avatarEmoji}>
                  {metrics.topMember.user.rol_calculado === 'Músico' ? '🎸' : '🎤'}
                </Text>
              </View>
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>
                  {metrics.topMember.user.nombre} {metrics.topMember.user.apellido}
                </Text>
                <Text style={styles.memberRole}>
                  {metrics.topMember.user.rol_calculado}
                </Text>
              </View>
              <View style={styles.scoreContainer}>
                <Text style={styles.scoreValue}>
                  {metrics.topMember.presentCount}/{metrics.topMember.summonedCount}
                </Text>
                <Text style={styles.scoreLabel}>Eventos</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={[styles.glassCard, styles.fullWidthCard, { alignItems: 'center', padding: 30 }]}>
            <Text style={{ fontSize: 40, marginBottom: 10 }}>🌱</Text>
            <Text style={{ color: '#64748b', textAlign: 'center', fontWeight: '500' }}>
              Registra la asistencia del primer evento para revelar al integrante destacado.
            </Text>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Próximos Análisis</Text>
        </View>

        <View style={[styles.glassCard, styles.placeholderCard]}>
          <Text style={styles.placeholderIcon}>📈</Text>
          <Text style={styles.placeholderText}>
            La gráfica de tendencia histórica estará disponible próximamente en esta sección.
          </Text>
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
  blob: {
    position: 'absolute',
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: 9999,
    opacity: 0.4,
  },
  blobBlue: {
    top: -50,
    right: -100,
    backgroundColor: '#bfdbfe', 
  },
  blobPurple: {
    top: 250,
    left: -150,
    backgroundColor: '#e9d5ff', 
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  backBtnIcon: {
    fontSize: 20,
    color: '#1e293b',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
  },
  mainScroll: {
    flex: 1,
    zIndex: 2,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
  },
  headerTextContainer: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 4,
  },
  cardsGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  glassCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.65)', 
    borderRadius: 24,
    padding: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.9)', 
    shadowColor: '#334155',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  fullWidthCard: {
    width: '100%',
    marginBottom: 24,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconWrapper: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardIcon: {
    fontSize: 20,
  },
  trendPositive: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10b981',
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  // Agregada clase negativa para cuando baje el %
  trendNegative: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ef4444',
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  cardBody: {
    gap: 4,
  },
  kpiValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0f172a',
  },
  kpiLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    lineHeight: 18,
  },
  starHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  starTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  starBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#8b5cf6',
    backgroundColor: '#ede9fe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarEmoji: {
    fontSize: 22,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  memberRole: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  scoreContainer: {
    alignItems: 'center',
    paddingLeft: 12,
    borderLeftWidth: 1,
    borderLeftColor: '#e2e8f0',
  },
  scoreValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2563eb',
  },
  scoreLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  placeholderCard: {
    alignItems: 'center',
    padding: 32,
    borderStyle: 'dashed',
    borderColor: '#cbd5e1',
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  placeholderIcon: {
    fontSize: 32,
    marginBottom: 12,
    opacity: 0.5,
  },
  placeholderText: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 14,
    lineHeight: 22,
    paddingHorizontal: 16,
  }
});