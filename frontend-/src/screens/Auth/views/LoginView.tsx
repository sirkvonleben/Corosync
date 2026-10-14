import React, { useState } from 'react';
import { 
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, 
  Platform, TouchableWithoutFeedback, Keyboard, Alert, TouchableOpacity, 
  Modal, ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc } from 'firebase/firestore'; 
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, NavigationProp } from '@react-navigation/native';

// ✅ API MODULAR (Igual que en la Web)
import { 
  getAuth, signInWithEmailAndPassword, signOut, 
  createUserWithEmailAndPassword, sendEmailVerification, 
  sendPasswordResetEmail, getMultiFactorResolver, PhoneAuthProvider 
} from '@react-native-firebase/auth';

import { db } from '../../../config/firebase'; 
import { CustomButton } from '../../../components/CustomButton';

export interface LoginViewProps {
  onLoginSuccess: (userName: string, role: string) => void;
}

export interface CountrySelectorModalProps {
  visible: boolean;
  currentValue?: string;
  onClose: () => void;
  onSelect: (country: string) => void;
}

const STORAGE_KEYS = { ADMIN_PROFILE_PREFIX: 'admin_profile_', INTEGRANTE_SESSION: 'integrante_session' } as const;
const TABS = { DIRECTOR: 'Director', INTEGRANTE: 'Integrante' } as const;
export type AuthTab = typeof TABS[keyof typeof TABS];
const ROLES = { DIRECTOR: 'director', INTEGRANTE: 'integrante' } as const;

const MESSAGES = {
  APP_TITLE: 'CoroSync', APP_SUBTITLE: 'Inicia sesión para planificar tus eventos y repertorios.',
  INVALID_EMAIL: 'Ingresa un correo válido', REQUIRED_EMAIL: 'El correo es obligatorio',
  MIN_PASSWORD: 'Mínimo 6 caracteres', DENIED_TITLE: 'Acceso Denegado', DENIED_BODY: 'Correo o contraseña incorrectos.',
  SUCCESS_REGISTER: 'Cuenta creada. Por favor, verifica tu correo.', ERROR_TITLE: 'Error',
  ERROR_REGISTER: 'No se pudo crear la cuenta.', ERROR_EMAIL_IN_USE: 'Ese correo ya está registrado.',
  ERROR_COUNTRY: 'Selecciona un país para registrarte.', ERROR_NO_PROFILE: 'No tienes un perfil de integrante asignado.',
  PLACEHOLDER_COUNTRY: 'Selecciona tu país', BTN_LOADING: 'Cargando...', BTN_CREATE: 'Crear Cuenta',
  BTN_LOGIN: 'Ingresar', LINK_NO_ACCOUNT: 'no tienes cuenta? crea una', LINK_BACK_LOGIN: 'volver a Iniciar Sesión',
  LINK_FORGOT_PASS: '¿Olvidaste tu contraseña?', RECOVERY_TITLE: 'Recuperación de Contraseña',
  LBL_EMAIL: 'CORREO ELECTRÓNICO', LBL_PASS: 'CONTRASEÑA', LBL_COUNTRY: 'PAÍS',
  PH_EMAIL: 'ejemplo@correo.com', PH_PASS: '••••••••',
} as const;

const COLORS = {
  PRIMARY: '#2563eb', BG_MAIN: '#f8fafc', BG_SURFACE: '#ffffff', TEXT_MAIN: '#1e293b', 
  TEXT_MUTED: '#94a3b8', TEXT_SECONDARY: '#64748b', TEXT_LIGHT: '#ffffff', BORDER: '#e2e8f0', 
  ERROR_TEXT: '#ef4444', ERROR_BG: '#fef2f2', OVERLAY: 'rgba(0,0,0,0.6)', TAB_ACTIVE: '#0f172a', 
  TAB_INACTIVE: 'transparent', ICON_BG: '#eff6ff',
} as const;

const COUNTRIES = ['Argentina', 'Chile', 'Colombia', 'México', 'Perú', 'España'];

const authSchema = z.object({
  email: z.string().email(MESSAGES.INVALID_EMAIL).min(1, MESSAGES.REQUIRED_EMAIL),
  password: z.string().min(6, MESSAGES.MIN_PASSWORD),
  country: z.string().optional(), 
});

export type AuthFormData = z.infer<typeof authSchema>;

function CountrySelectorModal({ visible, currentValue, onClose, onSelect }: CountrySelectorModalProps) {
  if (!visible) return null;
  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.dropdownMenu}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {COUNTRIES.map((country, index) => {
              const isSelected = currentValue === country;
              return (
                <TouchableOpacity 
                  key={country} 
                  style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected, index === COUNTRIES.length - 1 && { borderBottomWidth: 0 }]} 
                  onPress={() => { onSelect(country); onClose(); }}
                >
                  <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextSelected]}>{country}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

function useAuthOperations(onLoginSuccess: (userName: string, role: string) => void) {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showVerifyModal, setShowVerifyModal] = useState<boolean>(false);
  const [verifyEmailDestino, setVerifyEmailDestino] = useState<string>('');
  const navigation = useNavigation<NavigationProp<any>>();

  async function handleSecureLogin(data: AuthFormData, expectedRole: string): Promise<void> {
    setIsLoading(true);
    const authInstance = getAuth();
    try {
      const userCredential = await signInWithEmailAndPassword(authInstance, data.email.trim(), data.password);
      const user = userCredential.user;
      
      if (!user.emailVerified) {
        await signOut(authInstance);
        setVerifyEmailDestino(user.email || data.email);
        setShowVerifyModal(true);
        setIsLoading(false);
        return;
      }

      if (expectedRole === ROLES.DIRECTOR) {
        const storedProfile = await AsyncStorage.getItem(`${STORAGE_KEYS.ADMIN_PROFILE_PREFIX}${user.uid}`);
        const displayName = storedProfile ? JSON.parse(storedProfile).name : TABS.DIRECTOR;
        onLoginSuccess(displayName, ROLES.DIRECTOR); 
      } else {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const integranteData = userDoc.data();
          await AsyncStorage.setItem(STORAGE_KEYS.INTEGRANTE_SESSION, JSON.stringify({ id: user.uid, ...integranteData }));
          onLoginSuccess(`${integranteData.nombre}`, ROLES.INTEGRANTE);
        } else {
          Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_NO_PROFILE);
          await signOut(authInstance);
        }
      }
    } catch (error: any) {
      console.error('🔥 ERROR NATIVO DE LOGIN:', error);
      
      if (error.code === 'auth/multi-factor-auth-required') {
        try {
          const resolver = getMultiFactorResolver(authInstance, error);
          const phoneHint = resolver.hints.find((hint: any) => hint.factorId === 'phone');
          
          if (!phoneHint) {
            Alert.alert("Error", "Esta cuenta no tiene un teléfono registrado.");
            return;
          }

          const provider = new PhoneAuthProvider(authInstance);
          const verificationId = await provider.verifyPhoneNumber({
            multiFactorHint: phoneHint,
            session: resolver.session
          });
          
          // Enviamos el objeto de error ORIGINAL como JSON o las partes clave
          const mfaErrorPayload = JSON.stringify(error);

          navigation.navigate('MfaVerification', { 
            verificationId, 
            emailDestino: data.email, 
            errorPayload: mfaErrorPayload // Pasamos texto puro
          });
          
        } catch (mfaError: any) {
          console.error("Error al enviar SMS nativo:", mfaError);
          Alert.alert("Error", mfaError.message || "No se pudo enviar el SMS de verificación.");
        }
      } else {
        Alert.alert(MESSAGES.DENIED_TITLE, MESSAGES.DENIED_BODY);
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function registerDirector(data: AuthFormData): Promise<void> {
    if (!data.country) { Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_COUNTRY); return; }
    setIsLoading(true);
    const authInstance = getAuth();
    try {
      const userCredential = await createUserWithEmailAndPassword(authInstance, data.email, data.password);
      const user = userCredential.user;
      
      await AsyncStorage.setItem(
        `${STORAGE_KEYS.ADMIN_PROFILE_PREFIX}${user.uid}`, 
        JSON.stringify({ name: 'Nuevo Director', female: true, country: data.country })
      );

      await sendEmailVerification(user);
      await signOut(authInstance);
      
      setVerifyEmailDestino(user.email || data.email);
      setShowVerifyModal(true);
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_EMAIL_IN_USE);
      } else {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_REGISTER);
      }
    } finally {
      setIsLoading(false);
    }
  }
  
  return { isLoading, showVerifyModal, setShowVerifyModal, verifyEmailDestino, handleSecureLogin, registerDirector };
}

export function LoginView({ onLoginSuccess }: LoginViewProps): React.ReactElement {
  const [activeTab, setActiveTab] = useState<AuthTab>(TABS.DIRECTOR);
  const [isCreatingAccount, setIsCreatingAccount] = useState<boolean>(false);
  const [showCountryModal, setShowCountryModal] = useState<boolean>(false);

  const { isLoading, showVerifyModal, setShowVerifyModal, verifyEmailDestino, handleSecureLogin, registerDirector } = useAuthOperations(onLoginSuccess);
  
  const form = useForm<AuthFormData>({
    resolver: zodResolver(authSchema), mode: 'onChange', defaultValues: { email: '', password: '', country: '' }
  });

  const isDirectorContext = activeTab === TABS.DIRECTOR;
  const showCountryInput = isDirectorContext && isCreatingAccount;

  function handleSubmitAuth(data: AuthFormData): void {
    if (isDirectorContext && isCreatingAccount) registerDirector(data);
    else handleSecureLogin(data, isDirectorContext ? ROLES.DIRECTOR : ROLES.INTEGRANTE);
  }

  async function handleForgotPassword(): Promise<void> {
    const currentEmail = form.getValues('email');
    if (!currentEmail) {
      Alert.alert('Atención', 'Escribe tu correo electrónico primero.');
      return;
    }
    try {
      const authInstance = getAuth();
      await sendPasswordResetEmail(authInstance, currentEmail.trim());
      Alert.alert(MESSAGES.RECOVERY_TITLE, 'Enlace enviado a tu bandeja de entrada o spam.');
    } catch (error) {
      Alert.alert(MESSAGES.ERROR_TITLE, 'No se pudo enviar el correo.');
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          <View style={styles.content}>
            
            <View style={styles.headerContainer}>
              <View style={styles.logoPlaceholder}>
                <Ionicons name="musical-notes" size={32} color={COLORS.PRIMARY} />
              </View>
              <Text style={styles.title}>{MESSAGES.APP_TITLE}</Text>
              <Text style={styles.subtitle}>{MESSAGES.APP_SUBTITLE}</Text>
            </View>

            <View style={styles.tabsWrapper}>
              <TouchableOpacity style={[styles.tabBtn, isDirectorContext ? styles.tabActive : styles.tabInactive]} onPress={() => { setActiveTab(TABS.DIRECTOR); setIsCreatingAccount(false); form.reset(); }}>
                <Text style={[styles.tabText, isDirectorContext ? styles.tabTextActive : styles.tabTextInactive]}>{TABS.DIRECTOR}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.tabBtn, !isDirectorContext ? styles.tabActive : styles.tabInactive]} onPress={() => { setActiveTab(TABS.INTEGRANTE); setIsCreatingAccount(false); form.reset(); }}>
                <Text style={[styles.tabText, !isDirectorContext ? styles.tabTextActive : styles.tabTextInactive]}>{TABS.INTEGRANTE}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{MESSAGES.LBL_EMAIL}</Text>
                <Controller 
                  control={form.control} name="email" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput style={[styles.input, form.formState.errors.email && styles.inputError]} placeholder={MESSAGES.PH_EMAIL} placeholderTextColor={COLORS.TEXT_MUTED} keyboardType="email-address" autoCapitalize="none" value={value} onChangeText={onChange} />
                  )}
                />
                {form.formState.errors.email && <Text style={styles.errorText}>{form.formState.errors.email.message}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{MESSAGES.LBL_PASS}</Text>
                <Controller 
                  control={form.control} name="password" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput style={[styles.input, form.formState.errors.password && styles.inputError]} placeholder={MESSAGES.PH_PASS} placeholderTextColor={COLORS.TEXT_MUTED} secureTextEntry value={value} onChangeText={onChange} />
                  )}
                />
                {form.formState.errors.password && <Text style={styles.errorText}>{form.formState.errors.password.message}</Text>}
              </View>

              {showCountryInput && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>{MESSAGES.LBL_COUNTRY}</Text>
                  <Controller 
                    control={form.control} name="country" 
                    render={({ field: { onChange, value } }) => (
                      <>
                        <TouchableOpacity style={[styles.input, styles.countrySelectorBox, form.formState.errors.country && styles.inputError]} onPress={() => setShowCountryModal(true)}>
                          <View style={styles.countrySelectorInner}>
                            <Text style={[styles.countryText, !value && {color: COLORS.TEXT_MUTED}]}>{value || MESSAGES.PLACEHOLDER_COUNTRY}</Text>
                            <Ionicons name="chevron-down" size={18} color={COLORS.TEXT_MUTED} />
                          </View>
                        </TouchableOpacity>
                        <CountrySelectorModal visible={showCountryModal} currentValue={value} onClose={() => setShowCountryModal(false)} onSelect={onChange} />
                      </>
                    )}
                  />
                  {form.formState.errors.country && <Text style={styles.errorText}>{form.formState.errors.country.message}</Text>}
                </View>
              )}

              <View style={styles.actionRow}>
                {isDirectorContext && !isCreatingAccount ? (
                  <TouchableOpacity style={styles.blackBadgeBtn} onPress={() => setIsCreatingAccount(true)}>
                    <Text style={styles.blackBadgeText}>{MESSAGES.LINK_NO_ACCOUNT}</Text>
                  </TouchableOpacity>
                ) : isDirectorContext && isCreatingAccount ? (
                  <TouchableOpacity style={styles.blackBadgeBtn} onPress={() => setIsCreatingAccount(false)}>
                    <Text style={styles.blackBadgeText}>{MESSAGES.LINK_BACK_LOGIN}</Text>
                  </TouchableOpacity>
                ) : <View style={{ flex: 1 }}/>}

                {!isCreatingAccount && (
                  <TouchableOpacity onPress={handleForgotPassword}>
                    <Text style={styles.forgotPasswordText}>{MESSAGES.LINK_FORGOT_PASS}</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.buttonContainer}>
                <CustomButton title={isLoading ? MESSAGES.BTN_LOADING : (isCreatingAccount ? MESSAGES.BTN_CREATE : MESSAGES.BTN_LOGIN)} variant="primary" onPress={form.handleSubmit(handleSubmitAuth)} disabled={!form.formState.isValid || isLoading} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>

      <Modal visible={showVerifyModal} transparent animationType="slide">
        <View style={styles.verifyModalOverlay}>
          <View style={styles.verifyModalContent}>
            <View style={styles.verifyIconContainer}>
              <Ionicons name="mail-unread-outline" size={48} color={COLORS.PRIMARY} />
            </View>
            <Text style={styles.verifyModalTitle}>Verifica tu correo</Text>
            <Text style={styles.verifyModalText}>
              Enlace de confirmación enviado a <Text style={{fontWeight: 'bold'}}>{verifyEmailDestino}</Text>. 
              Revisa tu bandeja de entrada o spam para activar tu cuenta.
            </Text>
            <CustomButton title="Ya lo verifiqué, Iniciar Sesión" variant="primary" onPress={() => { setShowVerifyModal(false); form.resetField('password'); }} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  content: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  headerContainer: { alignItems: 'center', marginBottom: 30 },
  logoPlaceholder: { width: 64, height: 64, backgroundColor: COLORS.ICON_BG, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 8, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: COLORS.TEXT_SECONDARY, textAlign: 'center', paddingHorizontal: 20 },
  tabsWrapper: { flexDirection: 'row', backgroundColor: COLORS.BORDER, borderRadius: 12, padding: 4, marginBottom: 24 },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: COLORS.TAB_ACTIVE, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabInactive: { backgroundColor: COLORS.TAB_INACTIVE },
  tabText: { fontSize: 14, fontWeight: '600' },
  tabTextActive: { color: COLORS.TEXT_LIGHT },
  tabTextInactive: { color: COLORS.TEXT_SECONDARY },
  formContainer: { marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_SECONDARY, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  input: { backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '500' },
  inputError: { borderColor: COLORS.ERROR_TEXT, backgroundColor: COLORS.ERROR_BG },
  errorText: { color: COLORS.ERROR_TEXT, fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  countrySelectorBox: { justifyContent: 'center' },
  countrySelectorInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  countryText: { color: COLORS.TEXT_MAIN, fontSize: 15, fontWeight: '500' },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 16 },
  blackBadgeBtn: { backgroundColor: COLORS.TAB_ACTIVE, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  blackBadgeText: { color: COLORS.TEXT_LIGHT, fontSize: 11, fontWeight: 'bold' },
  forgotPasswordText: { fontSize: 13, fontWeight: '600', color: COLORS.PRIMARY },
  buttonContainer: { marginTop: 10 },
  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 },
  dropdownMenu: { width: '100%', maxHeight: 350, backgroundColor: COLORS.BG_SURFACE, borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomColor: '#f1f5f9', borderBottomWidth: 1 },
  dropdownItemSelected: { backgroundColor: '#eff6ff' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' },
  dropdownItemTextSelected: { color: COLORS.PRIMARY, fontWeight: 'bold' },
  verifyModalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'flex-end' },
  verifyModalContent: { backgroundColor: COLORS.BG_SURFACE, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 30, paddingBottom: Platform.OS === 'ios' ? 40 : 30, alignItems: 'center' },
  verifyIconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.ICON_BG, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  verifyModalTitle: { fontSize: 22, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 12 },
  verifyModalText: { fontSize: 15, color: COLORS.TEXT_SECONDARY, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
});