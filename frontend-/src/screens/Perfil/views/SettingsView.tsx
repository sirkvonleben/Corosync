/**
 * @file SettingsView.tsx
 * @description Pantalla de Configuración General. 
 * Permite gestionar notificaciones, acceder a políticas legales, FAQs y soporte.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, 
  Switch, Alert, Linking, Modal 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// [C] Componentes, Hooks, Utils y Estilos internos
import { CustomButton } from '../../../components/CustomButton';
import { LoadingModal } from '../../../components/LoadingModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
// Constantes inmutables
const STORAGE_KEYS = {
  NOTIFICATIONS: '@corosync_notifications',
} as const;

const APP_CONFIG = {
  VERSION: 'CoroSync App v1.0.0',
  SUPPORT_NUMBER: '51999999999',
  COMPLAINTS_URL: 'https://tu-sitio-web.com/reclamaciones',
  LOADER_DELAY_MS: 500,
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  PRIMARY_BORDER: '#93c5fd',
  TEXT_MAIN: '#1e293b',
  TEXT_SECONDARY: '#475569',
  TEXT_MUTED: '#64748b',
  TEXT_DISABLED: '#94a3b8',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  BORDER_LIGHT: '#f1f5f9',
  BORDER_DARK: '#e2e8f0',
  WARNING_ICON: '#d97706',
  WARNING_BG: '#fef3c7',
  SUCCESS_ICON: '#16a34a',
  SUCCESS_BG: '#dcfce7',
  DANGER_ICON: '#ef4444',
  DANGER_BG: '#fef2f2',
  OVERLAY: 'rgba(15, 23, 42, 0.6)',
} as const;

const MESSAGES = {
  TITLE: 'Configuración',
  LOADING: 'Cargando configuración...',
  SUPPORT_MSG: 'Hola equipo de CoroSync, necesito ayuda con mi cuenta:',
  ERROR_TITLE: 'Error',
  ERROR_WHATSAPP: 'No se pudo abrir WhatsApp. Verifica que la aplicación esté instalada.',
  ERROR_URL: 'No se pudo abrir el enlace.',
  COMPLAINT_TITLE: 'Libro de Reclamaciones',
  COMPLAINT_BODY: 'Serás redirigido a nuestro portal web de Indecopi para presentar tu reclamo o queja formal.',
  BTN_CANCEL: 'Cancelar',
  BTN_CONTINUE: 'Continuar',
  BTN_CLOSE: 'Cerrar',
  BTN_ACCEPT: 'Aceptar y Cerrar',
} as const;

const CONTENT_DATA = {
  FAQ: [
    { q: '1. ¿Cómo agrego una nueva canción?', a: 'Ve a la pestaña "Repertorio" en el menú principal y presiona el botón azul flotante (+) en la esquina inferior derecha. Puedes escribir la letra manual o importar un archivo de texto.' },
    { q: '2. ¿Mis integrantes pueden ver los acordes?', a: 'Sí. Una vez que agregues a un integrante desde la sección "Integrantes", ellos podrán descargar la app, iniciar sesión con el correo que les asignaste y verán el repertorio sincronizado.' },
    { q: '3. ¿Cómo funciona la sincronización en vivo?', a: 'En la vista de Detalles de Canción, el Director puede activar el botón "SYNC". Al deslizar la pantalla (scroll), la letra se moverá automáticamente en los celulares de todos los integrantes conectados a ese evento.' },
    { q: '4. ¿Qué hago si me equivoco al crear un evento?', a: 'En tu Calendario, mantén presionado el evento (toque largo) para abrir el menú de eliminación, o tócalo normalmente para entrar al modo de edición.' }
  ],
  TERMS: `Bienvenido a CoroSync. Al utilizar nuestra aplicación, aceptas estar sujeto a los siguientes términos y condiciones de uso.\n\n1. Uso del Servicio: CoroSync es una plataforma diseñada para la gestión de coros y ministerios musicales. Te comprometes a usar la aplicación con fines legales y respetando los derechos de autor de las letras y partituras que subas a la plataforma.\n\n2. Cuentas de Usuario: Eres responsable de mantener la confidencialidad de tu contraseña. El Director del coro es responsable de los correos y accesos otorgados a sus integrantes.\n\n3. Planes y Pagos: Los planes premium se facturan según el período elegido (mensual, bimensual o trimestral). No hay reembolsos por períodos parcialmente utilizados, pero puedes cancelar la renovación en cualquier momento.\n\n4. Disponibilidad: Hacemos nuestro mejor esfuerzo para que la plataforma esté disponible 24/7, pero no nos responsabilizamos por caídas temporales del servidor de bases de datos.`,
  PRIVACY: `En CoroSync, tu privacidad y la de los integrantes de tu coro es nuestra máxima prioridad.\n\n1. Datos Recopilados: Recopilamos información básica necesaria para el funcionamiento de la app: correos electrónicos, nombres de usuarios, y el contenido creado dentro de la app (repertorios, eventos).\n\n2. Uso de la Información: Utilizamos tus datos exclusivamente para proveer el servicio de sincronización, autenticar tu cuenta y enviarte notificaciones importantes sobre tus eventos musicales.\n\n3. Terceros: No vendemos, alquilamos ni compartimos tu información personal ni tu repertorio musical con empresas de publicidad o terceros bajo ninguna circunstancia. La base de datos está protegida por la infraestructura de seguridad de Google Firebase.\n\n4. Eliminación de Datos: Tienes el derecho de eliminar tu cuenta en cualquier momento desde la "Gestión de perfil". Al hacerlo, todos tus datos y repertorios se borrarán permanentemente de nuestros servidores.`,
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Hook para manejar la orquestación del estado de notificaciones y asincronía.
 */
function useSettingsManager() {
  const [isLoading, setIsLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  
  const [modals, setModals] = useState({
    faq: false,
    terms: false,
    privacy: false,
  });

  const toggleModal = (key: keyof typeof modals, value: boolean) => {
    setModals(prev => ({ ...prev, [key]: value }));
  };

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const loadSettings = async () => {
        setIsLoading(true);
        try {
          const notifStatus = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
          if (notifStatus !== null && isActive) {
            setNotificationsEnabled(JSON.parse(notifStatus));
          }
        } catch (e) {
          // Fallo silencioso en lectura de settings
        } finally {
          setTimeout(() => {
            if (isActive) setIsLoading(false);
          }, APP_CONFIG.LOADER_DELAY_MS);
        }
      };
      loadSettings();

      return () => { isActive = false; };
    }, [])
  );

  const toggleNotifications = async (value: boolean) => {
    setNotificationsEnabled(value);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(value));
    } catch (e) {
      // Fallo silencioso en escritura
    }
  };

  const handleSupportWhatsApp = async () => {
    const url = `https://wa.me/${APP_CONFIG.SUPPORT_NUMBER}?text=${encodeURIComponent(MESSAGES.SUPPORT_MSG)}`;
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_WHATSAPP);
    }
  };

  const openReclamaciones = () => {
    Alert.alert(MESSAGES.COMPLAINT_TITLE, MESSAGES.COMPLAINT_BODY, [
      { text: MESSAGES.BTN_CANCEL, style: 'cancel' },
      { 
        text: MESSAGES.BTN_CONTINUE, 
        onPress: async () => {
          try {
            await Linking.openURL(APP_CONFIG.COMPLAINTS_URL);
          } catch (error) {
            Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_URL);
          }
        }
      }
    ]);
  };

  return {
    isLoading,
    notificationsEnabled,
    toggleNotifications,
    modals,
    toggleModal,
    handleSupportWhatsApp,
    openReclamaciones,
  };
}

/**
 * Subcomponente Puro: Modal Informativo genérico para textos legales y FAQs
 */
function InfoModal({
  visible,
  title,
  onClose,
  buttonText,
  children
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  buttonText: string;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>
          <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          <View style={styles.modalFooter}>
            <CustomButton title={buttonText} variant="primary" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function SettingsView() {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation<NavigationProp<any>>();

  // B. Orquestación / Hooks de Dominio
  const {
    isLoading,
    notificationsEnabled,
    toggleNotifications,
    modals,
    toggleModal,
    handleSupportWhatsApp,
    openReclamaciones,
  } = useSettingsManager();

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Utilizamos el LoadingModal para evitar re-renderizados pesados en la navegación

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message={MESSAGES.LOADING} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.TEXT_MAIN} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{MESSAGES.TITLE}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* SECCIÓN GENERAL */}
        <Text style={styles.sectionTitle}>General</Text>
        <View style={styles.card}>
          <View style={styles.rowItem}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: COLORS.PRIMARY_LIGHT }]}>
                <Ionicons name="notifications-outline" size={20} color={COLORS.PRIMARY} />
              </View>
              <Text style={styles.rowLabel}>Notificaciones Push</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: COLORS.BORDER_DARK, true: COLORS.PRIMARY_BORDER }}
              thumbColor={notificationsEnabled ? COLORS.PRIMARY : COLORS.BG_MAIN}
            />
          </View>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.rowItem} onPress={() => toggleModal('faq', true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: COLORS.WARNING_BG }]}>
                <Ionicons name="help-circle-outline" size={20} color={COLORS.WARNING_ICON} />
              </View>
              <Text style={styles.rowLabel}>Preguntas Frecuentes (FAQ)</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.TEXT_DISABLED} />
          </TouchableOpacity>
        </View>

        {/* SECCIÓN SOPORTE */}
        <Text style={styles.sectionTitle}>Ayuda y Soporte</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.rowItem} onPress={handleSupportWhatsApp}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: COLORS.SUCCESS_BG }]}>
                <Ionicons name="logo-whatsapp" size={20} color={COLORS.SUCCESS_ICON} />
              </View>
              <View>
                <Text style={styles.rowLabel}>Contactar a Soporte</Text>
                <Text style={styles.rowSubtitle}>Escríbenos por WhatsApp</Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={18} color={COLORS.TEXT_DISABLED} />
          </TouchableOpacity>
        </View>

        {/* SECCIÓN LEGAL */}
        <Text style={styles.sectionTitle}>Legal</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.rowItem} onPress={() => toggleModal('terms', true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: COLORS.BORDER_LIGHT }]}>
                <Ionicons name="document-text-outline" size={20} color={COLORS.TEXT_SECONDARY} />
              </View>
              <Text style={styles.rowLabel}>Términos y Condiciones</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.TEXT_DISABLED} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.rowItem} onPress={() => toggleModal('privacy', true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: COLORS.BORDER_LIGHT }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.TEXT_SECONDARY} />
              </View>
              <Text style={styles.rowLabel}>Políticas de Privacidad</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.TEXT_DISABLED} />
          </TouchableOpacity>
          
          <View style={styles.divider} />
          
          <TouchableOpacity style={styles.rowItem} onPress={openReclamaciones}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: COLORS.DANGER_BG }]}>
                <Ionicons name="book-outline" size={20} color={COLORS.DANGER_ICON} />
              </View>
              <Text style={styles.rowLabel}>Libro de Reclamaciones</Text>
            </View>
            <Ionicons name="open-outline" size={18} color={COLORS.TEXT_DISABLED} />
          </TouchableOpacity>
        </View>

        <View style={styles.footerVersion}>
          <Text style={styles.versionText}>{APP_CONFIG.VERSION}</Text>
        </View>

      </ScrollView>

      {/* ==================================================================== */}
      {/* MODALES INFORMATIVOS */}
      {/* ==================================================================== */}

      <InfoModal 
        visible={modals.faq} 
        title="Preguntas Frecuentes" 
        onClose={() => toggleModal('faq', false)} 
        buttonText={MESSAGES.BTN_CLOSE}
      >
        {CONTENT_DATA.FAQ.map((item, index) => (
          <View key={index} style={styles.faqItem}>
            <Text style={styles.faqQuestion}>{item.q}</Text>
            <Text style={styles.faqAnswer}>{item.a}</Text>
          </View>
        ))}
      </InfoModal>

      <InfoModal 
        visible={modals.terms} 
        title="Términos y Condiciones" 
        onClose={() => toggleModal('terms', false)} 
        buttonText={MESSAGES.BTN_ACCEPT}
      >
        <Text style={styles.legalText}>{CONTENT_DATA.TERMS}</Text>
      </InfoModal>

      <InfoModal 
        visible={modals.privacy} 
        title="Políticas de Privacidad" 
        onClose={() => toggleModal('privacy', false)} 
        buttonText={MESSAGES.BTN_ACCEPT}
      >
        <Text style={styles.legalText}>{CONTENT_DATA.PRIVACY}</Text>
      </InfoModal>

    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.BORDER_LIGHT, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.TEXT_MAIN },
  headerSpacer: { width: 40 },
  scrollContent: { padding: 24, paddingBottom: 60 },
  
  sectionTitle: { fontSize: 13, fontWeight: '800', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12, marginLeft: 4 },
  card: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 20, padding: 8, marginBottom: 24, borderWidth: 1, borderColor: COLORS.BORDER_DARK, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  rowItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 12 },
  rowLeft: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  rowLabel: { fontSize: 15, fontWeight: '600', color: COLORS.TEXT_MAIN },
  rowSubtitle: { fontSize: 12, color: COLORS.TEXT_MUTED, marginTop: 2 },
  divider: { height: 1, backgroundColor: COLORS.BORDER_LIGHT, marginHorizontal: 12 },
  
  footerVersion: { alignItems: 'center', marginTop: 10, marginBottom: 30 },
  versionText: { fontSize: 12, color: COLORS.TEXT_DISABLED, fontWeight: '500' },
  
  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', maxHeight: '80%', backgroundColor: COLORS.BG_SURFACE, borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 16, textAlign: 'center' },
  modalScroll: { marginBottom: 20 },
  modalFooter: { width: '100%', paddingTop: 10 },
  
  legalText: { fontSize: 14, color: COLORS.TEXT_SECONDARY, lineHeight: 22, textAlign: 'justify' },
  faqItem: { marginBottom: 20 },
  faqQuestion: { fontSize: 15, fontWeight: '800', color: COLORS.PRIMARY, marginBottom: 6 },
  faqAnswer: { fontSize: 14, color: COLORS.TEXT_SECONDARY, lineHeight: 20 }
});