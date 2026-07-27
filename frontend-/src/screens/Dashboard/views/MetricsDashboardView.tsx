// frontend-snc/src/screens/Dashboard/views/MetricsDashboardView.tsx

import React from 'react';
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

const { width } = Dimensions.get('window');

export const MetricsDashboardView = () => {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.safeArea}>
      
      {/* FONDOS ABSTRACTOS PARA RESALTAR EL EFECTO CRISTAL */}
      <View style={[styles.blob, styles.blobBlue]} />
      <View style={[styles.blob, styles.blobPurple]} />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Métricas Generales</Text>
        <View style={{ width: 40 }} /> {/* Espaciador para centrar título */}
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

        {/* CONTENEDOR DE TARJETAS GLASSMORPHISM */}
        <View style={styles.cardsGrid}>
          
          {/* KPI 1: Asistencia General */}
          <View style={styles.glassCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrapper, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <Text style={styles.cardIcon}>📊</Text>
              </View>
              <Text style={styles.trendPositive}>↑ 12%</Text>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.kpiValue}>85%</Text>
              <Text style={styles.kpiLabel}>Asistencia General</Text>
            </View>
          </View>

          {/* KPI 2: Eventos Realizados */}
          <View style={styles.glassCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrapper, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
                <Text style={styles.cardIcon}>⛪</Text>
              </View>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.kpiValue}>08</Text>
              <Text style={styles.kpiLabel}>Eventos Completados</Text>
            </View>
          </View>

        </View>

        {/* KPI DESTACADO: Integrante Estrella */}
        <View style={[styles.glassCard, styles.fullWidthCard]}>
          <View style={styles.starHeader}>
            <Text style={styles.starTitle}>🌟 Asistencia Perfecta</Text>
            <Text style={styles.starBadge}>Este Mes</Text>
          </View>
          
          <View style={styles.memberRow}>
            <View style={styles.memberAvatar}>
              <Text style={styles.avatarEmoji}>🎤</Text>
            </View>
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>Valeria Gómez</Text>
              <Text style={styles.memberRole}>Cantante</Text>
            </View>
            <View style={styles.scoreContainer}>
              <Text style={styles.scoreValue}>4/4</Text>
              <Text style={styles.scoreLabel}>Eventos</Text>
            </View>
          </View>
        </View>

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
  // Formas abstractas para el fondo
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
    backgroundColor: '#bfdbfe', // Azul muy claro
  },
  blobPurple: {
    top: 250,
    left: -150,
    backgroundColor: '#e9d5ff', // Morado muy claro
  },
  // Fin de formas abstractas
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
  // ESTILOS GLASSMORPHISM
  glassCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.65)', // Blanco semitransparente
    borderRadius: 24,
    padding: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.9)', // Borde blanco para el reflejo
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