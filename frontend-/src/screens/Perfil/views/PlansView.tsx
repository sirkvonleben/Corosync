/**
 * @file PlansView.tsx
 * @description Pantalla para la selección y pago de planes Premium.
 * Renderiza la oferta dinámica "Bendiciones" y gestiona el redireccionamiento a MercadoPago.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Linking 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { LoadingModal } from '../../../components/LoadingModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export type PremiumPeriod = '1_month' | '2_months' | '3_months';

export interface PlanConfig {
  id: PremiumPeriod;
  monthlyPrice: string;
  billingText: string;
  savingsBadge: string | null;
  buttonText: string;
  url: string;
}

// Configuración UI
const UI_CONFIG = {
  LOADER_DELAY_MS: 500,
  TRIAL_DAYS_MOCK: 14, // MOCK: Para integrarse luego con Firebase
} as const;

// Colores centralizados
const COLORS = {
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  PRIMARY_BORDER: '#bfdbfe',
  PRIMARY_DARK: '#1d4ed8',
  PREMIUM: '#f59e0b',
  PREMIUM_LIGHT: '#fef3c7',
  SUCCESS: '#16a34a',
  SUCCESS_BG: '#f0fdf4',
  SUCCESS_BORDER: '#bbf7d0',
  TEXT_MAIN: '#1e293b',
  TEXT_SECONDARY: '#334155',
  TEXT_MUTED: '#64748b',
  TEXT_DISABLED: '#94a3b8',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  BORDER_LIGHT: '#f1f5f9',
  BORDER_DARK: '#e2e8f0',
} as const;

const MESSAGES = {
  TITLE: 'Suscripción',
  LOADING: 'Cargando suscripción...',
  TRIAL_TITLE: 'Estás en periodo de prueba',
  HERO_TITLE: 'Activa tu acceso total',
  HERO_SUBTITLE: 'Desbloquea el potencial de tu ministerio y organiza tu repertorio y eventos sin límites.',
  PAYMENT_TITLE: 'Pasarela Segura (Activación Automática)',
  PAYMENT_BODY: 'Serás redirigido a la pasarela web.\n\nAl completar el pago, nuestro servidor procesará el Webhook y activará tu membresía automáticamente.',
  ERROR_TITLE: 'Error',
  ERROR_BODY: 'No se pudo abrir el enlace de pago en el navegador.',
} as const;

const PREMIUM_FEATURES = [
  'Coros e integrantes ilimitados',
  'Repertorio y eventos infinitos',
  'Sincronización de letras en vivo',
  'Soporte prioritario'
] as const;

// Oferta principal con variables de facturación
const PREMIUM_TIERS: Record<PremiumPeriod, PlanConfig> = {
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

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Custom Hook que centraliza la lógica de negocio para la selección y pago de planes premium.
 */
function usePremiumPlans() {
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<PremiumPeriod>('1_month');
  
  const activeOffer = PREMIUM_TIERS[selectedPeriod];

  // Simulación de carga para prevenir parpadeos en transiciones
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      setIsLoading(true);
      setTimeout(() => {
        if (isActive) setIsLoading(false);
      }, UI_CONFIG.LOADER_DELAY_MS);

      return () => { isActive = false; };
    }, [])
  );

  const handleSelectPremium = () => {
    Alert.alert(
      MESSAGES.PAYMENT_TITLE, 
      MESSAGES.PAYMENT_BODY,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Ir a Pagar', 
          onPress: async () => {
            try {
              await Linking.openURL(activeOffer.url);
            } catch (error) {
              Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_BODY);
            }
          } 
        }
      ]
    );
  };

  return { 
    isLoading, 
    selectedPeriod, 
    setSelectedPeriod, 
    activeOffer, 
    handleSelectPremium 
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function PlansView() {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation<NavigationProp<any>>();
  const insets = useSafeAreaInsets();
  
  // B. Orquestación / Hooks de Dominio
  const { 
    isLoading, 
    selectedPeriod, 
    setSelectedPeriod, 
    activeOffer, 
    handleSelectPremium 
  } = usePremiumPlans();

  // C. Orquestación de Eventos (Handlers)
  // Manejados en el Custom Hook o inyectados directamente.

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Utilizamos el LoadingModal para evitar re-renderizados pesados y 
  // asegurar el montaje limpio de la vista en el stack navigation.

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message={MESSAGES.LOADING} />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.TEXT_MAIN} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{MESSAGES.TITLE}</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* BANNER DE PRUEBA */}
        <View style={styles.currentPlanBanner}>
          <Ionicons name="time-outline" size={24} color={COLORS.PRIMARY} style={styles.iconMarginRight} />
          <View style={styles.flexOne}>
            <Text style={styles.bannerTitle}>{MESSAGES.TRIAL_TITLE}</Text>
            <Text style={styles.bannerSubtitle}>{UI_CONFIG.TRIAL_DAYS_MOCK} días restantes para expirar.</Text>
          </View>
        </View>

        {/* COPY PRINCIPAL */}
        <View style={styles.headerTextContainer}>
          <Text style={styles.titleText}>{MESSAGES.HERO_TITLE}</Text>
          <Text style={styles.subtitleText}>{MESSAGES.HERO_SUBTITLE}</Text>
        </View>

        {/* TARJETA DE PLANES */}
        <View style={styles.plansContainer}>
          <View style={[styles.planCard, styles.premiumCard]}>
            <View style={styles.badgeContainerPremium}>
              <Text style={styles.badgeTextPremium}>MEMBRESÍA BENDICIONES</Text>
            </View>

            {/* PESTAÑAS (TABS) */}
            <View style={styles.tabsContainer}>
              {(['1_month', '2_months', '3_months'] as PremiumPeriod[]).map((period) => {
                const isActive = selectedPeriod === period;
                const labelMap: Record<PremiumPeriod, string> = {
                  '1_month': '1 Mes',
                  '2_months': '2 Meses',
                  '3_months': '3 Meses'
                };
                return (
                  <TouchableOpacity 
                    key={period}
                    style={[styles.tab, isActive && styles.activeTab]}
                    onPress={() => setSelectedPeriod(period)}
                  >
                    <Text style={[styles.tabText, isActive && styles.activeTabText]}>
                      {labelMap[period]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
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

            {/* FEATURES */}
            <View style={styles.featuresContainer}>
              {PREMIUM_FEATURES.map((feat, i) => (
                <View key={`premium-feat-${i}`} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.PREMIUM} style={styles.iconMarginRight} />
                  <Text style={styles.featureText}>{feat}</Text>
                </View>
              ))}
            </View>

            {/* BOTÓN DE ACCIÓN */}
            <TouchableOpacity style={styles.selectBtnPremium} onPress={handleSelectPremium}>
              <Text style={styles.selectBtnTextPremium}>{activeOffer.buttonText}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* FOOTER DE SEGURIDAD */}
        <View style={styles.footerInfo}>
          <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.TEXT_DISABLED} style={styles.footerIcon} />
          <Text style={styles.footerText}>Pagos 100% seguros y encriptados vía Webhooks.</Text>
          <Text style={styles.footerText}>Aceptamos Yape y todas las tarjetas de crédito/débito.</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.BORDER_LIGHT, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.TEXT_MAIN },
  headerPlaceholder: { width: 40 },
  scrollContent: { padding: 24, paddingBottom: 60 },
  
  currentPlanBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.PRIMARY_LIGHT, borderWidth: 1, borderColor: COLORS.PRIMARY_BORDER, borderRadius: 16, padding: 16, marginBottom: 30 },
  bannerTitle: { fontSize: 15, fontWeight: '800', color: COLORS.PRIMARY_DARK, marginBottom: 2 },
  bannerSubtitle: { fontSize: 13, color: COLORS.PRIMARY, fontWeight: '600' },

  headerTextContainer: { marginBottom: 30, alignItems: 'center' },
  titleText: { fontSize: 26, fontWeight: '900', color: COLORS.TEXT_MAIN, textAlign: 'center', marginBottom: 8 },
  subtitleText: { fontSize: 14, color: COLORS.TEXT_MUTED, textAlign: 'center', paddingHorizontal: 10, lineHeight: 20 },
  plansContainer: { gap: 32 }, 
  
  planCard: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: COLORS.BORDER_DARK, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3, position: 'relative' },
  premiumCard: { borderColor: COLORS.PREMIUM, borderWidth: 2, shadowColor: COLORS.PREMIUM, shadowOpacity: 0.15, shadowRadius: 20, elevation: 8, paddingTop: 36 },
  
  badgeContainerPremium: { position: 'absolute', top: -12, alignSelf: 'center', backgroundColor: COLORS.PREMIUM, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16 },
  badgeTextPremium: { color: COLORS.TEXT_LIGHT, fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  
  tabsContainer: { flexDirection: 'row', backgroundColor: COLORS.BG_MAIN, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: COLORS.BORDER_DARK, marginBottom: 24 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: COLORS.BG_SURFACE, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.TEXT_DISABLED },
  activeTabText: { color: COLORS.PREMIUM, fontWeight: '900' },

  priceArea: { alignItems: 'center', marginBottom: 20 },
  priceRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  currencySymbol: { fontSize: 20, fontWeight: '800', color: COLORS.TEXT_MAIN, marginTop: 4, marginRight: 4 },
  priceText: { fontSize: 48, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -1.5, lineHeight: 52 },
  periodText: { fontSize: 16, color: COLORS.TEXT_MUTED, fontWeight: '600', alignSelf: 'flex-end', paddingBottom: 8 },
  
  billingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  billingText: { fontSize: 13, color: COLORS.TEXT_MUTED, fontWeight: '500' },
  savingsBadge: { backgroundColor: COLORS.SUCCESS_BG, borderWidth: 1, borderColor: COLORS.SUCCESS_BORDER, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  savingsText: { color: COLORS.SUCCESS, fontSize: 11, fontWeight: '900' },
  
  divider: { height: 1, backgroundColor: COLORS.BORDER_LIGHT, marginBottom: 24 },
  
  featuresContainer: { gap: 14, marginBottom: 30 },
  featureRow: { flexDirection: 'row', alignItems: 'center' },
  featureText: { fontSize: 15, color: COLORS.TEXT_SECONDARY, fontWeight: '500' },
  
  selectBtnPremium: { borderRadius: 16, paddingVertical: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.PREMIUM, shadowColor: COLORS.PREMIUM, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
  selectBtnTextPremium: { fontSize: 16, fontWeight: '900', color: COLORS.TEXT_LIGHT },
  
  footerInfo: { marginTop: 40, alignItems: 'center' },
  footerIcon: { marginBottom: 8 },
  footerText: { fontSize: 12, color: COLORS.TEXT_DISABLED, textAlign: 'center', marginBottom: 4 },
  iconMarginRight: { marginRight: 12 }
});