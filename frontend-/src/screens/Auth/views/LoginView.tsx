/**
 * @file LoginView.tsx
 * @description Vista de autenticación dual (Director / Integrante).
 * Permite iniciar sesión o crear cuenta, gestionando el formulario y delegando la autenticación.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState } from 'react';
import { 
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, 
  Platform, TouchableWithoutFeedback, Keyboard, Alert, TouchableOpacity, Modal, ScrollView
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore'; 
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { auth, db } from '../../../config/firebase'; 
import { CustomButton } from '../../../components/CustomButton';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface LoginViewProps {
  onLoginSuccess: (userName: string, role: string) => void;
}

// Constantes y "Magic Strings"
const STORAGE_KEYS = {
  ADMIN_PROFILE_PREFIX: '@admin_profile_',
  INTEGRANTE_SESSION: '@integrante_session',
} as const;

const TABS = {
  DIRECTOR: 'Director',
  INTEGRANTE: 'Integrante',
} as const;

type AuthTab = typeof TABS[keyof typeof TABS];

const ROLES = {
  DIRECTOR: 'director',
  INTEGRANTE: 'integrante',
} as const;

const MESSAGES = {
  INVALID_EMAIL: 'Ingresa un correo válido',
  REQUIRED_EMAIL: 'El correo es obligatorio',
  MIN_PASSWORD: 'Mínimo 6 caracteres',
  DENIED_TITLE: 'Acceso Denegado',
  DENIED_BODY: 'Correo o contraseña incorrectos.',
  DENIED_INTEGRANTE: 'Correo o contraseña de integrante incorrectos. Pídele a tu Director que verifique tus credenciales.',
  SUCCESS_TITLE: '¡Éxito!',
  SUCCESS_REGISTER: 'Cuenta creada correctamente.',
  ERROR_TITLE: 'Error',
  ERROR_REGISTER: 'No se pudo crear la cuenta.',
  ERROR_EMAIL_IN_USE: 'Ese correo ya está registrado.',
  ERROR_COUNTRY: 'Selecciona un país para registrarte.',
  ERROR_CONNECTION: 'No se pudo verificar tu cuenta. Intenta nuevamente.',
  PLACEHOLDER_COUNTRY: 'Selecciona tu país',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#94a3b8',
  TEXT_SECONDARY: '#64748b',
  BORDER: '#e2e8f0',
  ERROR_TEXT: '#ef4444',
  ERROR_BG: '#fef2f2',
  OVERLAY: 'rgba(0,0,0,0.3)',
  TAB_ACTIVE: '#0f172a',
  TAB_INACTIVE: 'transparent',
} as const;

const COUNTRIES = [
  'Argentina', 'Bolivia', 'Chile', 'Colombia', 'Costa Rica', 'Ecuador', 'El Salvador', 'España', 
  'Guatemala', 'Honduras', 'México', 'Nicaragua', 'Panamá', 'Paraguay', 'Perú', 'República Dominicana', 'Uruguay', 'Venezuela'
];

// Esquema Zod
const authSchema = z.object({
  email: z.string().email(MESSAGES.INVALID_EMAIL).min(1, MESSAGES.REQUIRED_EMAIL),
  password: z.string().min(6, MESSAGES.MIN_PASSWORD),
  country: z.string().optional(), 
});

type AuthFormData = z.infer<typeof authSchema>;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/**
 * Custom Hook que encapsula toda la interacción con Firebase y AsyncStorage.
 * Libera al componente visual de manejar lógica de base de datos o almacenamiento.
 */
function useAuthOperations(onLoginSuccess: (userName: string, role: string) => void) {
  const [isLoading, setIsLoading] = useState(false);

  const loginDirector = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const uid = userCredential.user.uid;
      
      const storedProfile = await AsyncStorage.getItem(`${STORAGE_KEYS.ADMIN_PROFILE_PREFIX}${uid}`);
      const displayName = storedProfile ? JSON.parse(storedProfile).name : TABS.DIRECTOR;
      
      onLoginSuccess(displayName, ROLES.DIRECTOR); 
    } catch (error) {
      Alert.alert(MESSAGES.DENIED_TITLE, MESSAGES.DENIED_BODY);
    } finally {
      setIsLoading(false);
    }
  };

  const registerDirector = async (data: AuthFormData) => {
    if (!data.country) { 
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_COUNTRY); 
      return; 
    }
    
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const uid = userCredential.user.uid;
      
      await AsyncStorage.setItem(
        `${STORAGE_KEYS.ADMIN_PROFILE_PREFIX}${uid}`, 
        JSON.stringify({ name: 'Nuevo Director', female: true, country: data.country })
      );
      
      Alert.alert(MESSAGES.SUCCESS_TITLE, MESSAGES.SUCCESS_REGISTER, [
        { text: 'OK', onPress: () => onLoginSuccess('Nuevo Director', ROLES.DIRECTOR) }
      ]);
    } catch (error: unknown) {
      // Manejo seguro del error de Firebase sin usar 'any'
      const firebaseError = error as { code?: string };
      if (firebaseError.code === 'auth/email-already-in-use') {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_EMAIL_IN_USE);
      } else {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_REGISTER);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loginIntegrante = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      const q = query(
        collection(db, 'users'), 
        where('correo', '==', data.email.toLowerCase().trim()), 
        where('password', '==', data.password)
      );
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const integranteData = querySnapshot.docs[0].data();
        await AsyncStorage.setItem(
          STORAGE_KEYS.INTEGRANTE_SESSION, 
          JSON.stringify({ id: querySnapshot.docs[0].id, ...integranteData })
        );
        onLoginSuccess(`${integranteData.nombre}`, ROLES.INTEGRANTE); 
      } else {
        Alert.alert(MESSAGES.DENIED_TITLE, MESSAGES.DENIED_INTEGRANTE);
      }
    } catch (error) {
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_CONNECTION);
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, loginDirector, registerDirector, loginIntegrante };
}

/**
 * Subcomponente local para evitar el anidamiento del Modal de Paises
 */
interface CountrySelectorModalProps {
  visible: boolean;
  currentValue?: string;
  onClose: () => void;
  onSelect: (country: string) => void;
}

function CountrySelectorModal({ visible, currentValue, onClose, onSelect }: CountrySelectorModalProps) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.dropdownMenu}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {COUNTRIES.map((country, index) => {
              const isSelected = currentValue === country;
              const isLast = index === COUNTRIES.length - 1;
              
              return (
                <TouchableOpacity 
                  key={country} 
                  style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected, isLast && { borderBottomWidth: 0 }]} 
                  onPress={() => { onSelect(country); onClose(); }}
                >
                  <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemTextSelected]}>
                    {country}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function LoginView({ onLoginSuccess }: LoginViewProps) {
  
  // A. Estado de Interfaz (Local)
  const [activeTab, setActiveTab] = useState<AuthTab>(TABS.DIRECTOR);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [showCountryModal, setShowCountryModal] = useState(false);

  // B. Orquestación / Hooks de Dominio
  const { isLoading, loginDirector, registerDirector, loginIntegrante } = useAuthOperations(onLoginSuccess);
  
  const { control, handleSubmit, reset, formState: { errors, isValid } } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema), 
    mode: 'onChange', 
    defaultValues: { email: '', password: '', country: '' }
  });

  const isDirectorContext = activeTab === TABS.DIRECTOR;
  const showCountryInput = isDirectorContext && isCreatingAccount;

  // C. Orquestación de Eventos (Handlers)
  const handleTabChange = (tab: AuthTab) => {
    setActiveTab(tab);
    setIsCreatingAccount(false);
    reset(); 
  };

  const onSubmit = (data: AuthFormData) => {
    if (isDirectorContext) {
      if (isCreatingAccount) registerDirector(data);
      else loginDirector(data);
    } else {
      loginIntegrante(data);
    }
  };

  // D. Cláusulas de Guarda
  // (No hay renderizado condicional completo, la vista siempre se pinta bloqueando botones)

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          <View style={styles.content}>
            
            {/* Header / Logo */}
            <View style={styles.headerContainer}>
              <View style={styles.logoPlaceholder}>
                <Ionicons name="musical-notes" size={32} color={COLORS.PRIMARY} />
              </View>
              <Text style={styles.title}>CoroSync</Text>
              <Text style={styles.subtitle}>Inicia sesión para planificar tus eventos y repertorios.</Text>
            </View>

            {/* Tabs de Rol */}
            <View style={styles.tabsWrapper}>
              <TouchableOpacity 
                style={[styles.tabBtn, isDirectorContext ? styles.tabActive : styles.tabInactive]} 
                onPress={() => handleTabChange(TABS.DIRECTOR)}
              >
                <Text style={[styles.tabText, isDirectorContext ? styles.tabTextActive : styles.tabTextInactive]}>
                  {TABS.DIRECTOR}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.tabBtn, !isDirectorContext ? styles.tabActive : styles.tabInactive]} 
                onPress={() => handleTabChange(TABS.INTEGRANTE)}
              >
                <Text style={[styles.tabText, !isDirectorContext ? styles.tabTextActive : styles.tabTextInactive]}>
                  {TABS.INTEGRANTE}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Formulario */}
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>CORREO ELECTRÓNICO</Text>
                <Controller 
                  control={control} 
                  name="email" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput 
                      style={[styles.input, errors.email && styles.inputError]} 
                      placeholder="ejemplo@correo.com" 
                      placeholderTextColor={COLORS.TEXT_MUTED} 
                      keyboardType="email-address" 
                      autoCapitalize="none" 
                      value={value} 
                      onChangeText={onChange} 
                    />
                )}/>
                {errors.email && <Text style={styles.errorText}>{errors.email.message}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CONTRASEÑA</Text>
                <Controller 
                  control={control} 
                  name="password" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput 
                      style={[styles.input, errors.password && styles.inputError]} 
                      placeholder="••••••••" 
                      placeholderTextColor={COLORS.TEXT_MUTED} 
                      secureTextEntry 
                      value={value} 
                      onChangeText={onChange} 
                    />
                )}/>
                {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
              </View>

              {/* Input País y Modal Delegado */}
              {showCountryInput && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>PAÍS</Text>
                  <Controller 
                    control={control} 
                    name="country" 
                    render={({ field: { onChange, value } }) => (
                      <>
                        <TouchableOpacity 
                          style={[styles.input, styles.countrySelectorBox, errors.country && styles.inputError]} 
                          onPress={() => setShowCountryModal(true)}
                        >
                          <View style={styles.countrySelectorInner}>
                            <Text style={[styles.countryText, !value && styles.countryPlaceholder]}>
                              {value || MESSAGES.PLACEHOLDER_COUNTRY}
                            </Text>
                            <Ionicons name="chevron-down" size={18} color={COLORS.TEXT_MUTED} />
                          </View>
                        </TouchableOpacity>
                        
                        <CountrySelectorModal 
                          visible={showCountryModal}
                          currentValue={value}
                          onClose={() => setShowCountryModal(false)}
                          onSelect={onChange}
                        />
                      </>
                    )}
                  />
                  {errors.country && <Text style={styles.errorText}>{errors.country.message}</Text>}
                </View>
              )}

              {/* Botones de acción auxiliares */}
              <View style={styles.actionRow}>
                {isDirectorContext && !isCreatingAccount ? (
                  <TouchableOpacity style={styles.blackBadgeBtn} onPress={() => setIsCreatingAccount(true)}>
                    <Text style={styles.blackBadgeText}>no tienes cuenta? crea una</Text>
                  </TouchableOpacity>
                ) : isDirectorContext && isCreatingAccount ? (
                  <TouchableOpacity style={styles.blackBadgeBtn} onPress={() => setIsCreatingAccount(false)}>
                    <Text style={styles.blackBadgeText}>volver a Iniciar Sesión</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.flexSpacer}/>
                )}

                {!isCreatingAccount && (
                  <TouchableOpacity onPress={() => Alert.alert('Próximamente', 'Recuperación en construcción.')}>
                    <Text style={styles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Submit */}
              <View style={styles.buttonContainer}>
                <CustomButton 
                  title={isLoading ? "Cargando..." : (isCreatingAccount ? "Crear Cuenta" : "Ingresar")} 
                  variant="primary" 
                  onPress={handleSubmit(onSubmit)} 
                  disabled={!isValid || isLoading} 
                />
              </View>

            </View>
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  content: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  headerContainer: { alignItems: 'center', marginBottom: 30 },
  logoPlaceholder: { width: 64, height: 64, backgroundColor: '#eff6ff', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 8, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: COLORS.TEXT_SECONDARY, textAlign: 'center', paddingHorizontal: 20 },
  
  tabsWrapper: { flexDirection: 'row', backgroundColor: COLORS.BORDER, borderRadius: 12, padding: 4, marginBottom: 24 },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: COLORS.TAB_ACTIVE, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabInactive: { backgroundColor: COLORS.TAB_INACTIVE },
  tabText: { fontSize: 14, fontWeight: '600' },
  tabTextActive: { color: '#ffffff' },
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
  countryPlaceholder: { color: COLORS.TEXT_MUTED },
  
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 16 },
  blackBadgeBtn: { backgroundColor: COLORS.TAB_ACTIVE, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  blackBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },
  forgotPasswordText: { fontSize: 13, fontWeight: '600', color: COLORS.PRIMARY },
  flexSpacer: { flex: 1 },
  
  buttonContainer: { marginTop: 10 },
  
  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 },
  dropdownMenu: { width: '100%', maxHeight: 350, backgroundColor: COLORS.BG_SURFACE, borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemSelected: { backgroundColor: '#eff6ff' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' },
  dropdownItemTextSelected: { color: COLORS.PRIMARY, fontWeight: 'bold' },
});