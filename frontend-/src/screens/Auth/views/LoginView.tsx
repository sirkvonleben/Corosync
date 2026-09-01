// frontend-snc/src/screens/Auth/views/LoginView.tsx

import React, { useState } from 'react';
import { 
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, 
  Platform, TouchableWithoutFeedback, Keyboard, Alert, TouchableOpacity, Modal, ScrollView
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore'; // <-- NUEVO PARA BUSCAR INTEGRANTES

import { auth, db } from '../../../config/firebase'; 
import { CustomButton } from '../../../components/CustomButton';

const authSchema = z.object({
  email: z.string().email('Ingresa un correo válido').min(1, 'El correo es obligatorio'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
  country: z.string().optional(), // Solo usado al crear cuenta de director
});

type AuthFormData = z.infer<typeof authSchema>;

interface LoginViewProps {
  onLoginSuccess: (userName: string, role: string) => void;
}

export const LoginView = ({ onLoginSuccess }: LoginViewProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'Director' | 'Integrante'>('Director');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [showCountryModal, setShowCountryModal] = useState(false);

  const countries = [
    'Argentina', 'Bolivia', 'Chile', 'Colombia', 'Costa Rica', 'Ecuador', 'El Salvador', 'España', 
    'Guatemala', 'Honduras', 'México', 'Nicaragua', 'Panamá', 'Paraguay', 'Perú', 'República Dominicana', 'Uruguay', 'Venezuela'
  ];

  const { control, handleSubmit, reset, formState: { errors, isValid } } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema), mode: 'onChange', defaultValues: { email: '', password: '', country: '' }
  });

  const handleTabChange = (tab: 'Director' | 'Integrante') => {
    setActiveTab(tab);
    setIsCreatingAccount(false);
    reset(); // Limpia los campos al cambiar de pestaña
  };

  // --- LÓGICA 1: LOGIN DE DIRECTOR (FIREBASE AUTH) ---
  const onDirectorLogin = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const uid = userCredential.user.uid;
      
      const storedProfile = await AsyncStorage.getItem(`@admin_profile_${uid}`);
      let displayName = 'Director';
      if (storedProfile) displayName = JSON.parse(storedProfile).name;
      
      setIsLoading(false);
      onLoginSuccess(displayName, 'director'); // Pasamos el rol
    } catch (error: any) {
      setIsLoading(false);
      Alert.alert('Acceso Denegado', 'Correo o contraseña incorrectos.');
    }
  };

  // --- LÓGICA 2: CREAR CUENTA DIRECTOR (FIREBASE AUTH) ---
  const onDirectorRegister = async (data: AuthFormData) => {
    if(!data.country) { Alert.alert('Error', 'Selecciona un país para registrarte.'); return; }
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const uid = userCredential.user.uid;
      await AsyncStorage.setItem(`@admin_profile_${uid}`, JSON.stringify({ name: 'Nuevo Director', female: true, country: data.country }));
      
      setIsLoading(false);
      Alert.alert('¡Éxito!', 'Cuenta creada correctamente.', [{ text: 'OK', onPress: () => onLoginSuccess('Nuevo Director', 'director') }]);
    } catch (error: any) {
      setIsLoading(false);
      if (error.code === 'auth/email-already-in-use') Alert.alert('Error', 'Ese correo ya está registrado.');
      else Alert.alert('Error', 'No se pudo crear la cuenta.');
    }
  };

  // --- LÓGICA 3: LOGIN DE INTEGRANTE (FIRESTORE DATABASE) ---
  const onIntegranteLogin = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      // Buscamos en la colección "users" a alguien que tenga este correo Y esta contraseña
      const q = query(collection(db, 'users'), where('correo', '==', data.email.toLowerCase().trim()), where('password', '==', data.password));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        // ¡Se encontró al integrante!
        const integranteData = querySnapshot.docs[0].data();
        
        // Guardamos su ID temporalmente en AsyncStorage para la sesión local
        await AsyncStorage.setItem('@integrante_session', JSON.stringify({ id: querySnapshot.docs[0].id, ...integranteData }));
        
        setIsLoading(false);
        onLoginSuccess(`${integranteData.nombre}`, 'integrante'); // Pasamos el rol
      } else {
        setIsLoading(false);
        Alert.alert('Acceso Denegado', 'Correo o contraseña de integrante incorrectos. Pídele a tu Director que verifique tus credenciales.');
      }
    } catch (error) {
      setIsLoading(false);
      Alert.alert('Error de conexión', 'No se pudo verificar tu cuenta. Intenta nuevamente.');
    }
  };

  const onSubmit = (data: AuthFormData) => {
    if (activeTab === 'Director') {
      if (isCreatingAccount) onDirectorRegister(data);
      else onDirectorLogin(data);
    } else {
      onIntegranteLogin(data);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          <View style={styles.content}>
            
            <View style={styles.headerContainer}>
              <View style={styles.logoPlaceholder}><Text style={styles.logoText}>🎵</Text></View>
              <Text style={styles.title}>CoroSync</Text>
              <Text style={styles.subtitle}>Inicia sesión para planificar tus eventos y repertorios.</Text>
            </View>

            {/* 👇 PESTAÑAS ESTILO IMAGE_81BA9B 👇 */}
            <View style={styles.tabsWrapper}>
              <TouchableOpacity style={[styles.tabBtn, activeTab === 'Director' ? styles.tabActive : styles.tabInactive]} onPress={() => handleTabChange('Director')}>
                <Text style={[styles.tabText, activeTab === 'Director' ? styles.tabTextActive : styles.tabTextInactive]}>Director</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.tabBtn, activeTab === 'Integrante' ? styles.tabActive : styles.tabInactive]} onPress={() => handleTabChange('Integrante')}>
                <Text style={[styles.tabText, activeTab === 'Integrante' ? styles.tabTextActive : styles.tabTextInactive]}>Integrante</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>CORREO ELECTRÓNICO</Text>
                <Controller control={control} name="email" render={({ field: { onChange, value } }) => (
                  <TextInput style={[styles.input, errors.email && styles.inputError]} placeholder="ejemplo@correo.com" placeholderTextColor="#94a3b8" keyboardType="email-address" autoCapitalize="none" value={value} onChangeText={onChange} />
                )}/>
                {errors.email && <Text style={styles.errorText}>{errors.email.message}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CONTRASEÑA</Text>
                <Controller control={control} name="password" render={({ field: { onChange, value } }) => (
                  <TextInput style={[styles.input, errors.password && styles.inputError]} placeholder="••••••••" placeholderTextColor="#94a3b8" secureTextEntry value={value} onChangeText={onChange} />
                )}/>
                {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
              </View>

              {/* País (Solo visible si es Director y está creando cuenta) */}
              {(activeTab === 'Director' && isCreatingAccount) && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>PAÍS</Text>
                  <Controller control={control} name="country" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={[styles.input, { justifyContent: 'center' }, errors.country && styles.inputError]} onPress={() => setShowCountryModal(true)}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ color: value ? '#1e293b' : '#94a3b8', fontSize: 15, fontWeight: '500' }}>{value || 'Selecciona tu país'}</Text>
                          <Text style={{ color: '#94a3b8', fontSize: 16 }}>⌄</Text>
                        </View>
                      </TouchableOpacity>
                      <Modal visible={showCountryModal} transparent animationType="fade">
                        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowCountryModal(false)}>
                          <View style={styles.dropdownMenu}>
                            <ScrollView showsVerticalScrollIndicator={false}>
                              {countries.map((country, index) => (
                                <TouchableOpacity key={country} style={[styles.dropdownItem, value === country && styles.dropdownItemSelected, index === countries.length - 1 && { borderBottomWidth: 0 }]} onPress={() => { onChange(country); setShowCountryModal(false); }}>
                                  <Text style={[styles.dropdownItemText, value === country && { color: '#2563eb', fontWeight: 'bold' }]}>{country}</Text>
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          </View>
                        </TouchableOpacity>
                      </Modal>
                    </>
                  )}/>
                  {errors.country && <Text style={styles.errorText}>{errors.country.message}</Text>}
                </View>
              )}

              {/* Botones de acción bajo el formulario */}
              <View style={styles.actionRow}>
                {activeTab === 'Director' && !isCreatingAccount ? (
                  <TouchableOpacity style={styles.blackBadgeBtn} onPress={() => setIsCreatingAccount(true)}>
                    <Text style={styles.blackBadgeText}>no tienes cuenta? crea una</Text>
                  </TouchableOpacity>
                ) : activeTab === 'Director' && isCreatingAccount ? (
                  <TouchableOpacity style={styles.blackBadgeBtn} onPress={() => setIsCreatingAccount(false)}>
                    <Text style={styles.blackBadgeText}>volver a Iniciar Sesión</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{flex: 1}}/> /* Espaciador para Integrantes */
                )}

                {(!isCreatingAccount) && (
                  <TouchableOpacity onPress={() => Alert.alert('Próximamente', 'Recuperación en construcción.')}>
                    <Text style={styles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
                  </TouchableOpacity>
                )}
              </View>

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
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  content: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  headerContainer: { alignItems: 'center', marginBottom: 30 },
  logoPlaceholder: { width: 64, height: 64, backgroundColor: '#eff6ff', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  logoText: { fontSize: 32 },
  title: { fontSize: 28, fontWeight: '900', color: '#1e293b', marginBottom: 8, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', paddingHorizontal: 20 },
  
  tabsWrapper: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 12, padding: 4, marginBottom: 24 },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: '#0f172a', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabInactive: { backgroundColor: 'transparent' },
  tabText: { fontSize: 14, fontWeight: '600' },
  tabTextActive: { color: '#ffffff' },
  tabTextInactive: { color: '#64748b' },

  formContainer: { marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  input: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '500' },
  inputError: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  errorText: { color: '#ef4444', fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 16 },
  blackBadgeBtn: { backgroundColor: '#0f172a', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  blackBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },
  forgotPasswordText: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
  
  buttonContainer: { marginTop: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  dropdownMenu: { width: '100%', maxHeight: 350, backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemSelected: { backgroundColor: '#eff6ff' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' }
});