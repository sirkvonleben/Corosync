/**
 * @file ProfileView.tsx
 * @description Pantalla para la gestión del perfil del usuario logueado.
 * Permite cambiar nombre, sexo, correo electrónico, contraseña o eliminar la cuenta.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Platform, 
  TextInput, KeyboardAvoidingView, Alert, ScrollView, Modal 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import { 
  sendPasswordResetEmail, deleteUser, verifyBeforeUpdateEmail, 
  EmailAuthProvider, reauthenticateWithCredential, updateEmail, User as FirebaseAuthUser
} from 'firebase/auth'; 
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { auth } from '../../../config/firebase'; 
import { useCoroContext } from '../../../context/CoroContext';
import { useAuth } from '../../../context/AuthContext';
import { CustomButton } from '../../../components/CustomButton';
import { LoadingModal } from '../../../components/LoadingModal';
import { User } from '../../../models/types';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
const ROLES = {
  DIRECTOR: 'director',
  INTEGRANTE: 'integrante',
} as const;

const STORAGE_KEYS = {
  ADMIN_PROFILE_PREFIX: '@admin_profile_',
} as const;

const FIREBASE_ERRORS = {
  WRONG_PASSWORD: 'auth/wrong-password',
  INVALID_CREDENTIAL: 'auth/invalid-credential',
  INVALID_EMAIL: 'auth/invalid-email',
  EMAIL_IN_USE: 'auth/email-already-in-use',
  NOT_ALLOWED: 'auth/operation-not-allowed',
} as const;

const MESSAGES = {
  LOADING: 'Cargando perfil...',
  SAVE_SUCCESS_TITLE: '¡Guardado!',
  SAVE_SUCCESS_BODY: 'Tus datos de perfil se actualizaron.',
  INCOMPLETE_TITLE: 'Campos incompletos',
  INCOMPLETE_BODY: 'Debes ingresar el nuevo correo y tu contraseña actual.',
  EMAIL_SUCCESS_TITLE: '¡Éxito!',
  EMAIL_SUCCESS_BODY: 'Tu correo ha sido actualizado inmediatamente.',
  EMAIL_VERIFY_TITLE: 'Verificación solicitada',
  EMAIL_VERIFY_BODY: 'Firebase enviará un enlace de confirmación. Si no lo recibes (revisa SPAM), esa dirección ya está en uso.',
  ERROR_TITLE: 'Error',
  ERROR_PASSWORD: 'La contraseña actual es incorrecta.',
  ERROR_FORMAT: 'El formato del correo no es válido.',
  ERROR_IN_USE: 'Ese correo ya está registrado en otra cuenta.',
  RESET_SUCCESS_TITLE: 'Correo enviado',
  RESET_SUCCESS_BODY: 'Revisa tu bandeja de entrada para restablecer tu contraseña.',
  RESET_ERROR_BODY: 'No se pudo enviar el correo de recuperación.',
  DELETE_TITLE: 'Eliminar Cuenta',
  DELETE_BODY: 'Esta acción no se puede deshacer. ¿Deseas continuar?',
  DELETE_CONFIRM: 'Sí, Eliminar',
  DELETE_SEC_TITLE: 'Por seguridad',
  DELETE_SEC_BODY: 'Cierra sesión y vuelve a ingresar para eliminar tu cuenta.',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  PRIMARY_BORDER: '#bfdbfe',
  PRIMARY_DARK: '#1d4ed8',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#94a3b8',
  TEXT_SECONDARY: '#475569',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  BORDER_LIGHT: '#f1f5f9',
  BORDER_DARK: '#e2e8f0',
  DANGER: '#ef4444',
  DANGER_BG: '#fef2f2',
  DANGER_BORDER: '#fecaca',
  ROLE_MUSICIAN: '#10b981',
  ROLE_SINGER: '#ec4899',
  ROLE_INTEGRANTE: '#3b82f6',
  OVERLAY: 'rgba(0,0,0,0.4)',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/** Determina las iniciales para el avatar */
function getAvatarInitials(nombre?: string, apellido?: string): string {
  return `${nombre?.charAt(0) || ''}${apellido?.charAt(0) || ''}`.toUpperCase();
}

/** Determina el color de fondo del avatar del integrante según su rol */
function getIntegranteAvatarColor(rolCalculado?: string): string {
  if (rolCalculado === 'Cantante') return COLORS.ROLE_SINGER;
  if (rolCalculado === 'Músico') return COLORS.ROLE_MUSICIAN;
  return COLORS.ROLE_INTEGRANTE;
}

/** Hook para gestionar la carga simulada de sincronización */
function useProfileLoader(reloadSession?: () => Promise<void>) {
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const loadData = async () => {
        setIsLoading(true);
        if (reloadSession) await reloadSession();
        setTimeout(() => {
          if (isActive) setIsLoading(false);
        }, 500);
      };
      loadData();
      return () => { isActive = false; };
    }, [reloadSession])
  );

  return isLoading;
}

/** Hook orquestador para toda la gestión del perfil del Director y la cuenta de Firebase */
function useProfileManager(currentUser: FirebaseAuthUser | null, handleLogout: () => void) {
  const [isFemale, setIsFemale] = useState(true);
  const [adminName, setAdminName] = useState('Director');
  
  const [isEmailModalVisible, setIsEmailModalVisible] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');

  // Carga de Perfil Local (AsyncStorage)
  useEffect(() => {
    const loadProfile = async () => {
      if (currentUser) {
        const data = await AsyncStorage.getItem(`${STORAGE_KEYS.ADMIN_PROFILE_PREFIX}${currentUser.uid}`);
        if (data) { 
          const { name, female } = JSON.parse(data); 
          setAdminName(name); 
          setIsFemale(female); 
        }
      }
    };
    loadProfile();
  }, [currentUser]);

  // Manejo de Perfil Local
  const handleSaveProfileInfo = async () => {
    if (currentUser) {
      await AsyncStorage.setItem(
        `${STORAGE_KEYS.ADMIN_PROFILE_PREFIX}${currentUser.uid}`, 
        JSON.stringify({ name: adminName, female: isFemale })
      );
      Alert.alert(MESSAGES.SAVE_SUCCESS_TITLE, MESSAGES.SAVE_SUCCESS_BODY);
    }
  };

  // Manejo de Firebase: Correo
  const handleChangeEmail = async () => {
    const cleanEmail = newEmail.trim().toLowerCase();
    
    if (!cleanEmail || !currentPassword || !currentUser || !currentUser.email) {
      Alert.alert(MESSAGES.INCOMPLETE_TITLE, MESSAGES.INCOMPLETE_BODY);
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);

      try {
        await updateEmail(currentUser, cleanEmail);
        Alert.alert(MESSAGES.EMAIL_SUCCESS_TITLE, MESSAGES.EMAIL_SUCCESS_BODY);
        setIsEmailModalVisible(false);
        setNewEmail('');
        setCurrentPassword('');
      } catch (error: unknown) {
        const fbError = error as { code?: string };
        if (fbError.code === FIREBASE_ERRORS.NOT_ALLOWED) {
          await verifyBeforeUpdateEmail(currentUser, cleanEmail);
          Alert.alert(MESSAGES.EMAIL_VERIFY_TITLE, MESSAGES.EMAIL_VERIFY_BODY);
          setIsEmailModalVisible(false);
          setNewEmail('');
          setCurrentPassword('');
        } else {
          throw error;
        }
      }
    } catch (error: unknown) {
      const fbError = error as { code?: string, message?: string };
      if (fbError.code === FIREBASE_ERRORS.WRONG_PASSWORD || fbError.code === FIREBASE_ERRORS.INVALID_CREDENTIAL) {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_PASSWORD);
      } else if (fbError.code === FIREBASE_ERRORS.INVALID_EMAIL) {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_FORMAT);
      } else if (fbError.code === FIREBASE_ERRORS.EMAIL_IN_USE) {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_IN_USE);
      } else {
        Alert.alert(MESSAGES.ERROR_TITLE, `Detalle: ${fbError.message}`);
      }
    }
  };

  // Manejo de Firebase: Contraseña
  const handleResetPassword = async () => {
    if (currentUser?.email) {
      try {
        await sendPasswordResetEmail(auth, currentUser.email);
        Alert.alert(MESSAGES.RESET_SUCCESS_TITLE, MESSAGES.RESET_SUCCESS_BODY);
      } catch (error) { 
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.RESET_ERROR_BODY); 
      }
    }
  };

  // Manejo de Firebase: Eliminar Cuenta
  const handleDeleteAccount = () => {
    Alert.alert(MESSAGES.DELETE_TITLE, MESSAGES.DELETE_BODY, [
      { text: 'Cancelar', style: 'cancel' },
      { 
        text: MESSAGES.DELETE_CONFIRM, 
        style: 'destructive', 
        onPress: async () => {
          try { 
            // Assert no null porque la alerta solo se dispara si currentUser existe
            await deleteUser(currentUser!); 
            handleLogout(); 
          } catch (error) { 
            Alert.alert(MESSAGES.DELETE_SEC_TITLE, MESSAGES.DELETE_SEC_BODY); 
          }
        }
      }
    ]);
  };

  return {
    isFemale, setIsFemale,
    adminName, setAdminName,
    isEmailModalVisible, setIsEmailModalVisible,
    newEmail, setNewEmail,
    currentPassword, setCurrentPassword,
    handleSaveProfileInfo, handleChangeEmail,
    handleResetPassword, handleDeleteAccount
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function ProfileView() {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation<NavigationProp<any>>();
  
  // B. Orquestación / Hooks de Dominio
  const { role, loggedUserData, reloadSession } = useCoroContext();
  const { handleLogout } = useAuth(); 
  const currentUser = auth.currentUser; 
  
  const isLoading = useProfileLoader(reloadSession);

  const {
    isFemale, setIsFemale,
    adminName, setAdminName,
    isEmailModalVisible, setIsEmailModalVisible,
    newEmail, setNewEmail,
    currentPassword, setCurrentPassword,
    handleSaveProfileInfo, handleChangeEmail,
    handleResetPassword, handleDeleteAccount
  } = useProfileManager(currentUser, handleLogout);

  // D. Cláusulas de Guarda (Early Returns para Error/Loading y Roles)

  // Variante: Perfil de solo lectura para el Integrante
  if (role === ROLES.INTEGRANTE && loggedUserData) {
    const initials = getAvatarInitials(loggedUserData.nombre, loggedUserData.apellido);
    const rol_calc = loggedUserData.rol_calculado || 'INTEGRANTE';
    const avatarColor = getIntegranteAvatarColor(loggedUserData.rol_calculado);

    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <LoadingModal visible={isLoading} message={MESSAGES.LOADING} />
        
        {/* Cabecera Compartida */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <View style={styles.logoContainer}>
                <View style={styles.logoIconBg}>
                  <Ionicons name="musical-notes" size={16} color={COLORS.TEXT_LIGHT} />
                </View>
                <Text style={styles.appTitle}>CoroSync</Text>
              </View>
              <Text style={styles.sectionTitle}>Gestión de perfil</Text>
            </View>
            <TouchableOpacity style={styles.hamburgerBtn} onPress={() => (navigation as any).openDrawer()}>
              <Feather name="menu" size={20} color={COLORS.TEXT_MAIN} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.contentPadding} showsVerticalScrollIndicator={false}>
          <View style={styles.profileAvatarBox}>
            <View style={[styles.profileAvatar, { backgroundColor: avatarColor, borderColor: 'transparent' }]}>
              <Text style={styles.integranteAvatarText}>{initials}</Text>
            </View>
            <Text style={styles.profileRole}>{rol_calc.toUpperCase()} DEL CORO</Text>
            <Text style={styles.integranteNameText}>{loggedUserData.nombre} {loggedUserData.apellido}</Text>
          </View>
          
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>CORO ASIGNADO</Text>
            <View style={styles.infoRow}>
              <Ionicons name="business-outline" size={18} color={COLORS.TEXT_SECONDARY} style={styles.iconMarginRight} />
              <Text style={styles.infoValue}>{loggedUserData.coro || 'Sin asignar'}</Text>
            </View>
          </View>
          
          <View style={[styles.infoCard, styles.infoCardMarginTop]}>
            <Text style={styles.infoLabel}>CORREO DE ACCESO</Text>
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={18} color={COLORS.TEXT_SECONDARY} style={styles.iconMarginRight} />
              <Text style={styles.infoValue}>{loggedUserData.correo || 'Sin correo'}</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // E. Renderizado Principal (Happy Path - DIRECTOR)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message={MESSAGES.LOADING} />

      {/* Cabecera Compartida */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color={COLORS.TEXT_LIGHT} />
              </View>
              <Text style={styles.appTitle}>CoroSync</Text>
            </View>
            <Text style={styles.sectionTitle}>Gestión de perfil</Text>
          </View>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => (navigation as any).openDrawer()}>
            <Feather name="menu" size={20} color={COLORS.TEXT_MAIN} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <KeyboardAvoidingView style={styles.contentPadding} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          
          <View style={styles.profileAvatarBox}>
            <TouchableOpacity style={styles.profileAvatar} activeOpacity={0.7} onPress={() => setIsFemale(!isFemale)}>
              <Ionicons name={isFemale ? "woman" : "man"} size={48} color="#60a5fa" />
              <View style={styles.editBadge}>
                <Ionicons name="pencil" size={12} color={COLORS.TEXT_MUTED} />
              </View>
            </TouchableOpacity>
            
            <Text style={styles.profileRole}>{isFemale ? 'Directora del Coro' : 'Director del Coro'}</Text>
            
            <TextInput 
              style={styles.nameInput} 
              value={adminName} 
              onChangeText={setAdminName} 
              placeholder="Tu Nombre" 
              onBlur={handleSaveProfileInfo} 
              returnKeyType="done" 
            />
            <Text style={styles.saveHintText}>Toca tu nombre o avatar para editar</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>CORREO ELECTRÓNICO</Text>
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={18} color={COLORS.TEXT_SECONDARY} style={styles.iconMarginRight} />
              <Text style={styles.infoValue}>{currentUser?.email || 'Sin correo'}</Text>
            </View>
          </View>

          <View style={styles.actionsContainer}>
            <TouchableOpacity style={styles.actionBtnBlue} onPress={() => setIsEmailModalVisible(true)}>
              <Ionicons name="mail-open-outline" size={18} color={COLORS.TEXT_SECONDARY} style={styles.iconMarginRight} />
              <Text style={styles.actionBtnTextBlue}>Cambiar Correo</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtnBlue} onPress={handleResetPassword}>
              <Ionicons name="key-outline" size={18} color={COLORS.TEXT_SECONDARY} style={styles.iconMarginRight} />
              <Text style={styles.actionBtnTextBlue}>Cambiar Contraseña</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionBtnRedSmall} onPress={handleDeleteAccount}>
              <Ionicons name="trash-outline" size={16} color={COLORS.DANGER} style={styles.iconMarginRightSmall} />
              <Text style={styles.actionBtnTextRedSmall}>Eliminar Cuenta</Text>
            </TouchableOpacity>
          </View>

        </KeyboardAvoidingView>
      </ScrollView>

      {/* MODAL PARA CAMBIAR CORREO */}
      <Modal visible={isEmailModalVisible} transparent animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.emailModalContent}>
            <Text style={styles.modalTitle}>Cambiar Correo</Text>
            <Text style={styles.modalSubtitle}>Por tu seguridad, necesitamos confirmar tu contraseña actual antes de realizar este cambio.</Text>
            
            <Text style={styles.inputLabel}>NUEVO CORREO ELECTRÓNICO</Text>
            <TextInput
              style={styles.input}
              placeholder="nuevo@correo.com"
              placeholderTextColor={COLORS.TEXT_MUTED}
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false} 
            />

            <Text style={styles.inputLabel}>TU CONTRASEÑA ACTUAL</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={COLORS.TEXT_MUTED}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false} 
            />
            
            <View style={styles.modalActions}>
              <CustomButton 
                title="Cancelar" 
                variant="secondary" 
                onPress={() => { setIsEmailModalVisible(false); setNewEmail(''); setCurrentPassword(''); }} 
                style={styles.flexOne} 
              />
              <CustomButton 
                title="Actualizar" 
                variant="primary" 
                onPress={handleChangeEmail} 
                disabled={!newEmail || !currentPassword} 
                style={styles.flexOne} 
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, zIndex: 10, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: COLORS.PRIMARY, padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  
  contentPadding: { padding: 24 },
  
  profileAvatarBox: { alignItems: 'center', marginBottom: 32, marginTop: 10 },
  profileAvatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.PRIMARY_LIGHT, justifyContent: 'center', alignItems: 'center', marginBottom: 12, borderWidth: 3, borderColor: COLORS.PRIMARY_BORDER },
  editBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: COLORS.BG_SURFACE, borderRadius: 12, padding: 6, borderWidth: 1, borderColor: COLORS.BORDER_DARK, elevation: 2, justifyContent: 'center', alignItems: 'center' },
  profileRole: { fontSize: 18, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  nameInput: { fontSize: 15, color: COLORS.PRIMARY, fontWeight: '600', marginTop: 4, textAlign: 'center', borderBottomWidth: 1, borderBottomColor: COLORS.PRIMARY_BORDER, paddingBottom: 2, minWidth: 150 },
  saveHintText: { fontSize: 11, color: COLORS.TEXT_MUTED, marginTop: 8 },
  
  integranteAvatarText: { fontSize: 32, color: COLORS.TEXT_LIGHT, fontWeight: 'bold' },
  integranteNameText: { fontSize: 15, color: COLORS.PRIMARY, fontWeight: '600', marginTop: 4, textAlign: 'center' },

  infoCard: { backgroundColor: COLORS.BG_MAIN, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.BORDER_DARK },
  infoCardMarginTop: { marginTop: 16 },
  infoLabel: { fontSize: 10, fontWeight: '800', color: COLORS.TEXT_MUTED, marginBottom: 6, letterSpacing: 0.5 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoValue: { fontSize: 16, color: COLORS.TEXT_SECONDARY, fontWeight: 'bold' },
  iconMarginRight: { marginRight: 8 },
  iconMarginRightSmall: { marginRight: 6 },
  
  actionsContainer: { marginTop: 30, gap: 12, paddingBottom: 40 },
  actionBtnBlue: { flexDirection: 'row', backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingVertical: 14, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  actionBtnTextBlue: { color: COLORS.TEXT_SECONDARY, fontWeight: '700', fontSize: 15 },
  actionBtnRedSmall: { flexDirection: 'row', backgroundColor: COLORS.DANGER_BG, borderWidth: 1, borderColor: COLORS.DANGER_BORDER, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginTop: 16 },
  actionBtnTextRedSmall: { color: COLORS.DANGER, fontWeight: '700', fontSize: 13 },
  
  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emailModalContent: { width: '100%', backgroundColor: COLORS.BG_SURFACE, borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 8 },
  modalSubtitle: { fontSize: 13, color: COLORS.TEXT_MUTED, marginBottom: 20, lineHeight: 18 },
  
  inputLabel: { fontSize: 10, fontWeight: '800', color: COLORS.TEXT_MUTED, marginBottom: 6 },
  input: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600', marginBottom: 16 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 }
});