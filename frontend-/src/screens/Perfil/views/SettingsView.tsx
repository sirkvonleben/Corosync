// frontend-snc/src/screens/Perfil/views/SettingsView.tsx

import React, { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert, Linking, Modal 
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CustomButton } from '../../../components/CustomButton';

// 👇 IMPORTAMOS EL MODAL DE CARGA 👇
import { LoadingModal } from '../../../components/LoadingModal';

export const SettingsView = () => {
  const navigation = useNavigation<any>();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  
  const [showFAQ, setShowFAQ] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  // 👇 ESTADO PARA CONTROLAR LA PANTALLA DE CARGA 👇
  const [isLoading, setIsLoading] = useState(true);

  // Cargamos los settings simulando carga de interfaz
  useFocusEffect(
    useCallback(() => {
      const loadSettings = async () => {
        setIsLoading(true);
        try {
          const notifStatus = await AsyncStorage.getItem('@corosync_notifications');
          if (notifStatus !== null) {
            setNotificationsEnabled(JSON.parse(notifStatus));
          }
        } catch (e) {
          console.error('Error cargando configuración', e);
        } finally {
          setTimeout(() => setIsLoading(false), 500);
        }
      };
      loadSettings();
    }, [])
  );

  const toggleNotifications = async (value: boolean) => {
    setNotificationsEnabled(value);
    try {
      await AsyncStorage.setItem('@corosync_notifications', JSON.stringify(value));
    } catch (e) {
      console.error('Error guardando configuración', e);
    }
  };

  // 👇 FUNCIÓN DE WHATSAPP 👇
  const handleSupportWhatsApp = async () => {
    const numero = '51999999999'; // Reemplaza con tu número real
    const mensaje = 'Hola equipo de CoroSync, necesito ayuda con mi cuenta:';
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
    
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Error', 'No se pudo abrir WhatsApp. Verifica que la aplicación esté instalada.');
    }
  };

  // 👇 FUNCIÓN LIBRO DE RECLAMACIONES 👇
  const openReclamaciones = () => {
    Alert.alert(
      'Libro de Reclamaciones', 
      'Serás redirigido a nuestro portal web de Indecopi para presentar tu reclamo o queja formal.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Continuar', 
          onPress: async () => {
            try {
              // Reemplaza esta URL con el link real de tu libro de reclamaciones
              await Linking.openURL('https://tu-sitio-web.com/reclamaciones');
            } catch (error) {
              Alert.alert('Error', 'No se pudo abrir el enlace.');
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      {/* 👇 INTEGRACIÓN DEL MODAL DE CARGA 👇 */}
      <LoadingModal visible={isLoading} message="Cargando configuración..." />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configuración</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <Text style={styles.sectionTitle}>General</Text>
        <View style={styles.card}>
          <View style={styles.rowItem}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#eff6ff' }]}>
                <Ionicons name="notifications-outline" size={20} color="#2563eb" />
              </View>
              <Text style={styles.rowLabel}>Notificaciones Push</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={notificationsEnabled ? '#2563eb' : '#f8fafc'}
            />
          </View>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.rowItem} onPress={() => setShowFAQ(true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#fef3c7' }]}>
                <Ionicons name="help-circle-outline" size={20} color="#d97706" />
              </View>
              <Text style={styles.rowLabel}>Preguntas Frecuentes (FAQ)</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Ayuda y Soporte</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.rowItem} onPress={handleSupportWhatsApp}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#dcfce7' }]}>
                <Ionicons name="logo-whatsapp" size={20} color="#16a34a" />
              </View>
              <View>
                <Text style={styles.rowLabel}>Contactar a Soporte</Text>
                <Text style={styles.rowSubtitle}>Escríbenos por WhatsApp</Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={18} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Legal</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.rowItem} onPress={() => setShowTerms(true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#f1f5f9' }]}>
                <Ionicons name="document-text-outline" size={20} color="#475569" />
              </View>
              <Text style={styles.rowLabel}>Términos y Condiciones</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.rowItem} onPress={() => setShowPrivacy(true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#f1f5f9' }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#475569" />
              </View>
              <Text style={styles.rowLabel}>Políticas de Privacidad</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>
          
          <View style={styles.divider} />
          
          {/* 👇 BOTÓN LIBRO DE RECLAMACIONES 👇 */}
          <TouchableOpacity style={styles.rowItem} onPress={openReclamaciones}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#fef2f2' }]}>
                <Ionicons name="book-outline" size={20} color="#ef4444" />
              </View>
              <Text style={styles.rowLabel}>Libro de Reclamaciones</Text>
            </View>
            <Ionicons name="open-outline" size={18} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        <View style={styles.footerVersion}>
          <Text style={styles.versionText}>CoroSync App v1.0.0</Text>
        </View>

      </ScrollView>

      {/* MODALES LEGALES Y FAQ */}
      <Modal visible={showFAQ} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Preguntas Frecuentes</Text>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.faqItem}>
                <Text style={styles.faqQuestion}>1. ¿Cómo agrego una nueva canción?</Text>
                <Text style={styles.faqAnswer}>Ve a la pestaña "Repertorio" en el menú principal y presiona el botón azul flotante (+) en la esquina inferior derecha. Puedes escribir la letra manual o importar un archivo de texto.</Text>
              </View>
              <View style={styles.faqItem}>
                <Text style={styles.faqQuestion}>2. ¿Mis integrantes pueden ver los acordes?</Text>
                <Text style={styles.faqAnswer}>Sí. Una vez que agregues a un integrante desde la sección "Integrantes", ellos podrán descargar la app, iniciar sesión con el correo que les asignaste y verán el repertorio sincronizado.</Text>
              </View>
              <View style={styles.faqItem}>
                <Text style={styles.faqQuestion}>3. ¿Cómo funciona la sincronización en vivo?</Text>
                <Text style={styles.faqAnswer}>En la vista de Detalles de Canción, el Director puede activar el botón "SYNC". Al deslizar la pantalla (scroll), la letra se moverá automáticamente en los celulares de todos los integrantes conectados a ese evento.</Text>
              </View>
              <View style={styles.faqItem}>
                <Text style={styles.faqQuestion}>4. ¿Qué hago si me equivoco al crear un evento?</Text>
                <Text style={styles.faqAnswer}>En tu Calendario, mantén presionado el evento (toque largo) para abrir el menú de eliminación, o tócalo normalmente para entrar al modo de edición.</Text>
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <CustomButton title="Cerrar" variant="primary" onPress={() => setShowFAQ(false)} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showTerms} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Términos y Condiciones</Text>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.legalText}>
                Bienvenido a CoroSync. Al utilizar nuestra aplicación, aceptas estar sujeto a los siguientes términos y condiciones de uso.{"\n\n"}
                1. Uso del Servicio: CoroSync es una plataforma diseñada para la gestión de coros y ministerios musicales. Te comprometes a usar la aplicación con fines legales y respetando los derechos de autor de las letras y partituras que subas a la plataforma.{"\n\n"}
                2. Cuentas de Usuario: Eres responsable de mantener la confidencialidad de tu contraseña. El Director del coro es responsable de los correos y accesos otorgados a sus integrantes.{"\n\n"}
                3. Planes y Pagos: Los planes premium se facturan según el período elegido (mensual, bimensual o trimestral). No hay reembolsos por períodos parcialmente utilizados, pero puedes cancelar la renovación en cualquier momento.{"\n\n"}
                4. Disponibilidad: Hacemos nuestro mejor esfuerzo para que la plataforma esté disponible 24/7, pero no nos responsabilizamos por caídas temporales del servidor de bases de datos.
              </Text>
            </ScrollView>
            <View style={styles.modalFooter}>
              <CustomButton title="Aceptar y Cerrar" variant="primary" onPress={() => setShowTerms(false)} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showPrivacy} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Políticas de Privacidad</Text>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.legalText}>
                En CoroSync, tu privacidad y la de los integrantes de tu coro es nuestra máxima prioridad.{"\n\n"}
                1. Datos Recopilados: Recopilamos información básica necesaria para el funcionamiento de la app: correos electrónicos, nombres de usuarios, y el contenido creado dentro de la app (repertorios, eventos).{"\n\n"}
                2. Uso de la Información: Utilizamos tus datos exclusivamente para proveer el servicio de sincronización, autenticar tu cuenta y enviarte notificaciones importantes sobre tus eventos musicales.{"\n\n"}
                3. Terceros: No vendemos, alquilamos ni compartimos tu información personal ni tu repertorio musical con empresas de publicidad o terceros bajo ninguna circunstancia. La base de datos está protegida por la infraestructura de seguridad de Google Firebase.{"\n\n"}
                4. Eliminación de Datos: Tienes el derecho de eliminar tu cuenta en cualquier momento desde la "Gestión de perfil". Al hacerlo, todos tus datos y repertorios se borrarán permanentemente de nuestros servidores.
              </Text>
            </ScrollView>
            <View style={styles.modalFooter}>
              <CustomButton title="Aceptar y Cerrar" variant="primary" onPress={() => setShowPrivacy(false)} />
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  scrollContent: { padding: 24, paddingBottom: 60 },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12, marginLeft: 4 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, padding: 8, marginBottom: 24, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  rowItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 12 },
  rowLeft: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  rowLabel: { fontSize: 15, fontWeight: '600', color: '#1e293b' },
  rowSubtitle: { fontSize: 12, color: '#64748b', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#f1f5f9', marginHorizontal: 12 },
  footerVersion: { alignItems: 'center', marginTop: 10, marginBottom: 30 },
  versionText: { fontSize: 12, color: '#94a3b8', fontWeight: '500' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', maxHeight: '80%', backgroundColor: '#ffffff', borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b', marginBottom: 16, textAlign: 'center' },
  modalScroll: { marginBottom: 20 },
  modalFooter: { width: '100%', paddingTop: 10 },
  legalText: { fontSize: 14, color: '#475569', lineHeight: 22, textAlign: 'justify' },
  faqItem: { marginBottom: 20 },
  faqQuestion: { fontSize: 15, fontWeight: '800', color: '#2563eb', marginBottom: 6 },
  faqAnswer: { fontSize: 14, color: '#475569', lineHeight: 20 }
});