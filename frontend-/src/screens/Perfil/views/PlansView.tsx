// frontend-snc/src/screens/Perfil/views/PlansView.tsx

import React, { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Linking 
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { LoadingModal } from '../../../components/LoadingModal';

type PremiumPeriod = '1_month' | '2_months' | '3_months';

// Oferta única ("Bendiciones") con variables de facturación
const PREMIUM_TIERS: Record<PremiumPeriod, any> = {
  '1_month': {
    id: '1_month',
    monthlyPrice: '13.00',
    billingText: 'Facturado S/ 13.00 cada mes',
    savingsBadge: null,
    buttonText: 'Seleccionar 1 Mes',
    url: 'https://link.mercadopago.pe/bendiciones'
  },
  '2_months': {
    id: '2_months',
    monthlyPrice: '11.50',
    billingText: 'Facturado S/ 23.00 cada 2 meses',
    savingsBadge: 'Ahorra 11%',
    buttonText: 'Seleccionar 2 Meses',
    url: 'https://link.mercadopago.pe/apostol'
  },
  '3_months': {
    id: '3_months',
    monthlyPrice: '11.00',
    billingText: 'Facturado S/ 33.00 cada 3 meses',
    savingsBadge: 'Ahorra 15%',
    buttonText: 'Seleccionar 3 Meses',
    url: 'https://link.mercadopago.pe/absoluta'
  }
};

const PREMIUM_FEATURES = [
  'Coros e integrantes ilimitados',
  'Repertorio y eventos infinitos',
  'Sincronización de letras en vivo',
  'Soporte prioritario'
];

export const PlansView = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      setTimeout(() => setIsLoading(false), 500);
    }, [])
  );

  // MOCK de estado de prueba (Luego conectar a Firebase)
  const diasRestantes = 14;

  const [selectedPeriod, setSelectedPeriod] = useState<PremiumPeriod>('1_month');
  const activeOffer = PREMIUM_TIERS[selectedPeriod];

  const handleSelectPremium = () => {
    Alert.alert(
      'Pasarela Segura (Activación Automática)', 
      `Serás redirigido a la pasarela web.\n\nAl completar el pago, nuestro servidor procesará el Webhook y activará tu membresía de ${selectedPeriod.replace('_', ' ').replace('s', 'ses')} automáticamente.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Ir a Pagar', 
          onPress: async () => {
            try {
              await Linking.openURL(activeOffer.url);
            } catch (error) {
              Alert.alert('Error', 'No se pudo abrir el enlace de pago en el navegador.');
            }
          } 
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message="Cargando suscripción..." />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Suscripción</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* BANNER DE PRUEBA (CONTADOR) */}
        <View style={styles.currentPlanBanner}>
          <Ionicons name="time-outline" size={24} color="#2563eb" style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Estás en periodo de prueba</Text>
            <Text style={styles.bannerSubtitle}>{diasRestantes} días restantes para expirar.</Text>
          </View>
        </View>

        <View style={styles.headerTextContainer}>
          <Text style={styles.titleText}>Activa tu acceso total</Text>
          <Text style={styles.subtitleText}>Desbloquea el potencial de tu ministerio y organiza tu repertorio y eventos sin límites.</Text>
        </View>

        <View style={styles.plansContainer}>
          <View style={[styles.planCard, styles.premiumCard]}>
            <View style={styles.badgeContainerPremium}>
              <Text style={styles.badgeTextPremium}>MEMBRESÍA BENDICIONES</Text>
            </View>

            {/* PESTAÑAS COMO PROTAGONISTAS */}
            <View style={styles.tabsContainer}>
              <TouchableOpacity 
                style={[styles.tab, selectedPeriod === '1_month' && styles.activeTab]}
                onPress={() => setSelectedPeriod('1_month')}
              >
                <Text style={[styles.tabText, selectedPeriod === '1_month' && styles.activeTabText]}>1 Mes</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.tab, selectedPeriod === '2_months' && styles.activeTab]}
                onPress={() => setSelectedPeriod('2_months')}
              >
                <Text style={[styles.tabText, selectedPeriod === '2_months' && styles.activeTabText]}>2 Meses</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.tab, selectedPeriod === '3_months' && styles.activeTab]}
                onPress={() => setSelectedPeriod('3_months')}
              >
                <Text style={[styles.tabText, selectedPeriod === '3_months' && styles.activeTabText]}>3 Meses</Text>
              </TouchableOpacity>
            </View>

            {/* ZONA DE PRECIO DINÁMICO */}
            <View style={styles.priceArea}>
              <View style={styles.priceRow}>
                <Text style={styles.currencySymbol}>S/ </Text>
                <Text style={styles.priceText}>{activeOffer.monthlyPrice}</Text>
                <Text style={styles.periodText}> / mes</Text>
              </View>
              
              <View style={styles.billingRow}>
                <Text style={styles.billingText}>{activeOffer.billingText}</Text>
                {activeOffer.savingsBadge && (
                  <View style={styles.savingsBadge}>
                    <Text style={styles.savingsText}>{activeOffer.savingsBadge}</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.featuresContainer}>
              {PREMIUM_FEATURES.map((feat, i) => (
                <View key={`premium-feat-${i}`} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle" size={18} color="#f59e0b" style={{ marginRight: 8 }} />
                  <Text style={styles.featureText}>{feat}</Text>
                </View>
              ))}
            </View>

            {/* BOTÓN DINÁMICO */}
            <TouchableOpacity style={styles.selectBtnPremium} onPress={handleSelectPremium}>
              <Text style={styles.selectBtnTextPremium}>{activeOffer.buttonText}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footerInfo}>
          <Ionicons name="shield-checkmark-outline" size={20} color="#94a3b8" style={{ marginBottom: 8 }} />
          <Text style={styles.footerText}>Pagos 100% seguros y encriptados vía Webhooks.</Text>
          <Text style={styles.footerText}>Aceptamos Yape y todas las tarjetas de crédito/débito.</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  scrollContent: { padding: 24, paddingBottom: 60 },
  
  currentPlanBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe', borderRadius: 16, padding: 16, marginBottom: 30 },
  bannerTitle: { fontSize: 15, fontWeight: '800', color: '#1d4ed8', marginBottom: 2 },
  bannerSubtitle: { fontSize: 13, color: '#3b82f6', fontWeight: '600' },

  headerTextContainer: { marginBottom: 30, alignItems: 'center' },
  titleText: { fontSize: 26, fontWeight: '900', color: '#1e293b', textAlign: 'center', marginBottom: 8 },
  subtitleText: { fontSize: 14, color: '#64748b', textAlign: 'center', paddingHorizontal: 10, lineHeight: 20 },
  plansContainer: { gap: 32 }, 
  
  planCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3, position: 'relative' },
  premiumCard: { borderColor: '#f59e0b', borderWidth: 2, shadowColor: '#f59e0b', shadowOpacity: 0.15, shadowRadius: 20, elevation: 8, paddingTop: 36 },
  
  badgeContainerPremium: { position: 'absolute', top: -12, alignSelf: 'center', backgroundColor: '#f59e0b', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16 },
  badgeTextPremium: { color: '#ffffff', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  
  tabsContainer: { flexDirection: 'row', backgroundColor: '#f8fafc', borderRadius: 12, padding: 4, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 24 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 13, fontWeight: '700', color: '#94a3b8' },
  activeTabText: { color: '#f59e0b', fontWeight: '900' },

  priceArea: { alignItems: 'center', marginBottom: 20 },
  priceRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  currencySymbol: { fontSize: 20, fontWeight: '800', color: '#1e293b', marginTop: 4, marginRight: 4 },
  priceText: { fontSize: 48, fontWeight: '900', color: '#1e293b', letterSpacing: -1.5, lineHeight: 52 },
  periodText: { fontSize: 16, color: '#64748b', fontWeight: '600', alignSelf: 'flex-end', paddingBottom: 8 },
  
  billingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  billingText: { fontSize: 13, color: '#64748b', fontWeight: '500' },
  savingsBadge: { backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  savingsText: { color: '#16a34a', fontSize: 11, fontWeight: '900' },
  
  divider: { height: 1, backgroundColor: '#f1f5f9', marginBottom: 24 },
  
  featuresContainer: { gap: 14, marginBottom: 30 },
  featureRow: { flexDirection: 'row', alignItems: 'center' },
  featureText: { fontSize: 15, color: '#334155', fontWeight: '500' },
  
  selectBtnPremium: { borderRadius: 16, paddingVertical: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f59e0b', shadowColor: '#f59e0b', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
  selectBtnTextPremium: { fontSize: 16, fontWeight: '900', color: '#ffffff' },
  
  footerInfo: { marginTop: 40, alignItems: 'center' },
  footerText: { fontSize: 12, color: '#94a3b8', textAlign: 'center', marginBottom: 4 }
});