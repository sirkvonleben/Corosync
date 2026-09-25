// frontend-snc/src/screens/Perfil/views/ProfileView.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Platform, 
  TextInput, KeyboardAvoidingView, Alert, ScrollView, Modal 
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import { sendPasswordResetEmail, deleteUser, verifyBeforeUpdateEmail, EmailAuthProvider, reauthenticateWithCredential, updateEmail } from 'firebase/auth'; 
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';

import { auth } from '../../../config/firebase'; 
import { useCoroContext } from '../../../context/CoroContext';
import { useAuth } from '../../../context/AuthContext';
import { CustomButton } from '../../../components/CustomButton';

// 👇 IMPORTAMOS EL MODAL DE CARGA 👇
import { LoadingModal } from '../../../components/LoadingModal';

export const ProfileView = () => {
  const navigation = useNavigation<any>();
  const { role, loggedUserData, reloadSession } = useCoroContext();
  const { handleLogout } = useAuth(); 
  const currentUser = auth.currentUser; 

  // 👇 ESTADO PARA CONTROLAR LA PANTALLA DE CARGA 👇
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        setIsLoading(true);
        if (reloadSession) await reloadSession();
        setTimeout(() => setIsLoading(false), 500);
      };
      loadData();
    }, [])
  );

  const [isFemale, setIsFemale] = useState(true);
  const [adminName, setAdminName] = useState('Director');
  
  const [isEmailModalVisible, setIsEmailModalVisible] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (currentUser) {
        const data = await AsyncStorage.getItem(`@admin_profile_${currentUser.uid}`);
        if (data) { 
          const { name, female } = JSON.parse(data); 
          setAdminName(name); 
          setIsFemale(female); 
        }
      }
    };
    loadProfile();
  }, [currentUser]);

  const handleSaveProfileInfo = async () => {
    if (currentUser) {
      await AsyncStorage.setItem(`@admin_profile_${currentUser.uid}`, JSON.stringify({ name: adminName, female: isFemale }));
      Alert.alert('¡Guardado!', 'Tus datos de perfil se actualizaron.');
    }
  };

  const handleChangeEmail = async () => {
    const cleanEmail = newEmail.trim().toLowerCase();
    
    if (!cleanEmail || !currentPassword || !currentUser || !currentUser.email) {
      Alert.alert('Campos incompletos', 'Debes ingresar el nuevo correo y tu contraseña actual.');
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);

      try {
        await updateEmail(currentUser, cleanEmail);
        Alert.alert('¡Éxito!', 'Tu correo ha sido actualizado inmediatamente.');
        setIsEmailModalVisible(false);
        setNewEmail('');
        setCurrentPassword('');
      } catch (updateError: any) {
        if (updateError.code === 'auth/operation-not-allowed') {
          await verifyBeforeUpdateEmail(currentUser, cleanEmail);
          Alert.alert(
            'Verificación solicitada', 
            `Si el correo ${cleanEmail} está disponible, Firebase enviará un enlace de confirmación.\n\nSi no recibes el correo (revisa tu SPAM), significa que esa dirección ya está registrada en otra cuenta de CoroSync.`
          );
          setIsEmailModalVisible(false);
          setNewEmail('');
          setCurrentPassword('');
        } else {
          throw updateError;
        }
      }
    } catch (error: any) {
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        Alert.alert('Error', 'La contraseña actual es incorrecta.');
      } else if (error.code === 'auth/invalid-email') {
        Alert.alert('Error', 'El formato del correo no es válido.');
      } else if (error.code === 'auth/email-already-in-use') {
        Alert.alert('Error', 'Ese correo ya está registrado en otra cuenta.');
      } else {
        Alert.alert('Error', `Detalle: ${error.message}`);
      }
    }
  };

  const handleResetPassword = async () => {
    if (currentUser?.email) {
      try {
        await sendPasswordResetEmail(auth, currentUser.email);
        Alert.alert('Correo enviado', 'Revisa tu bandeja de entrada para restablecer tu contraseña.');
      } catch (error) { 
        Alert.alert('Error', 'No se pudo enviar el correo de recuperación.'); 
      }
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert('Eliminar Cuenta', 'Esta acción no se puede deshacer. ¿Deseas continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sí, Eliminar', style: 'destructive', onPress: async () => {
          try { 
            await deleteUser(currentUser!); 
            handleLogout(); 
          } catch (error: any) { 
            Alert.alert('Por seguridad', 'Cierra sesión y vuelve a ingresar para eliminar tu cuenta.'); 
          }
        }
      }
    ]);
  };

  if (role === 'integrante' && loggedUserData) {
    const initials = `${loggedUserData.nombre?.charAt(0) || ''}${loggedUserData.apellido?.charAt(0) || ''}`.toUpperCase();
    const rol_calc = loggedUserData.rol_calculado || 'INTEGRANTE';
    let bgColor = '#3b82f6'; 
    if (rol_calc === 'Cantante') bgColor = '#ec4899'; 
    if (rol_calc === 'Músico') bgColor = '#10b981'; 

    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <LoadingModal visible={isLoading} message="Cargando perfil..." />
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <View style={styles.logoContainer}>
                <View style={styles.logoIconBg}>
                  <Ionicons name="musical-notes" size={16} color="white" />
                </View>
                <Text style={styles.appTitle}>CoroSync</Text>
              </View>
              <Text style={styles.sectionTitle}>Gestión de perfil</Text>
            </View>
            <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
              <Feather name="menu" size={20} color="#1e293b" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.contentPadding} showsVerticalScrollIndicator={false}>
          <View style={styles.profileAvatarBox}>
            <View style={[styles.profileAvatar, { backgroundColor: bgColor, borderColor: 'transparent' }]}>
              <Text style={{fontSize: 32, color: 'white', fontWeight: 'bold'}}>{initials}</Text>
            </View>
            <Text style={styles.profileRole}>{rol_calc.toUpperCase()} DEL CORO</Text>
            <Text style={styles.nameInput}>{loggedUserData.nombre} {loggedUserData.apellido}</Text>
          </View>
          
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>CORO ASIGNADO</Text>
            <View style={styles.infoRow}>
              <Ionicons name="business-outline" size={18} color="#475569" style={{ marginRight: 8 }} />
              <Text style={styles.infoValue}>{loggedUserData.coro || 'Sin asignar'}</Text>
            </View>
          </View>
          
          <View style={[styles.infoCard, {marginTop: 16}]}>
            <Text style={styles.infoLabel}>CORREO DE ACCESO</Text>
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={18} color="#475569" style={{ marginRight: 8 }} />
              <Text style={styles.infoValue}>{loggedUserData.correo || 'Sin correo'}</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message="Cargando perfil..." />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color="white" />
              </View>
              <Text style={styles.appTitle}>CoroSync</Text>
            </View>
            <Text style={styles.sectionTitle}>Gestión de perfil</Text>
          </View>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
            <Feather name="menu" size={20} color="#1e293b" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <KeyboardAvoidingView style={styles.contentPadding} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          
          <View style={styles.profileAvatarBox}>
            <TouchableOpacity style={styles.profileAvatar} activeOpacity={0.7} onPress={() => setIsFemale(!isFemale)}>
              <Ionicons name={isFemale ? "woman" : "man"} size={48} color="#60a5fa" />
              <View style={styles.editBadge}>
                <Ionicons name="pencil" size={12} color="#64748b" />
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
              <Ionicons name="mail-outline" size={18} color="#475569" style={{ marginRight: 8 }} />
              <Text style={styles.infoValue}>{currentUser?.email || 'Sin correo'}</Text>
            </View>
          </View>

          <View style={{marginTop: 30, gap: 12, paddingBottom: 40}}>
            <TouchableOpacity style={styles.actionBtnBlue} onPress={() => setIsEmailModalVisible(true)}>
              <Ionicons name="mail-open-outline" size={18} color="#334155" style={{ marginRight: 8 }} />
              <Text style={styles.actionBtnTextBlue}>Cambiar Correo</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtnBlue} onPress={handleResetPassword}>
              <Ionicons name="key-outline" size={18} color="#334155" style={{ marginRight: 8 }} />
              <Text style={styles.actionBtnTextBlue}>Cambiar Contraseña</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionBtnRedSmall} onPress={handleDeleteAccount}>
              <Ionicons name="trash-outline" size={16} color="#ef4444" style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnTextRedSmall}>Eliminar Cuenta</Text>
            </TouchableOpacity>
          </View>

        </KeyboardAvoidingView>
      </ScrollView>

      {/* MODAL PARA CAMBIAR CORREO RE-DISEÑADO */}
      <Modal visible={isEmailModalVisible} transparent animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.emailModalContent}>
            <Text style={styles.modalTitle}>Cambiar Correo</Text>
            <Text style={styles.modalSubtitle}>Por tu seguridad, necesitamos confirmar tu contraseña actual antes de realizar este cambio.</Text>
            
            <Text style={styles.inputLabel}>NUEVO CORREO ELECTRÓNICO</Text>
            <TextInput
              style={styles.input}
              placeholder="nuevo@correo.com"
              placeholderTextColor="#94a3b8"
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
              placeholderTextColor="#94a3b8"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false} 
            />
            
            <View style={styles.modalActions}>
              <CustomButton title="Cancelar" variant="secondary" onPress={() => {setIsEmailModalVisible(false); setNewEmail(''); setCurrentPassword('');}} style={{flex: 1}} />
              <CustomButton title="Actualizar" variant="primary" onPress={handleChangeEmail} disabled={!newEmail || !currentPassword} style={{flex: 1}} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: '#1e293b' },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  contentPadding: { padding: 24 },
  profileAvatarBox: { alignItems: 'center', marginBottom: 32, marginTop: 10 },
  profileAvatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#eff6ff', justifyContent: 'center', alignItems: 'center', marginBottom: 12, borderWidth: 3, borderColor: '#dbeafe' },
  editBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#ffffff', borderRadius: 12, padding: 6, borderWidth: 1, borderColor: '#e2e8f0', elevation: 2, justifyContent: 'center', alignItems: 'center' },
  profileRole: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  nameInput: { fontSize: 15, color: '#2563eb', fontWeight: '600', marginTop: 4, textAlign: 'center', borderBottomWidth: 1, borderBottomColor: '#bfdbfe', paddingBottom: 2, minWidth: 150 },
  saveHintText: { fontSize: 11, color: '#94a3b8', marginTop: 8 },
  infoCard: { backgroundColor: '#f8fafc', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#e2e8f0' },
  infoLabel: { fontSize: 10, fontWeight: '800', color: '#64748b', marginBottom: 6, letterSpacing: 0.5 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoValue: { fontSize: 16, color: '#475569', fontWeight: 'bold' },
  actionBtnBlue: { flexDirection: 'row', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, paddingVertical: 14, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  actionBtnTextBlue: { color: '#334155', fontWeight: '700', fontSize: 15 },
  actionBtnRedSmall: { flexDirection: 'row', backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginTop: 16 },
  actionBtnTextRedSmall: { color: '#ef4444', fontWeight: '700', fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  emailModalContent: { width: '100%', backgroundColor: '#ffffff', borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 8 },
  modalSubtitle: { fontSize: 13, color: '#64748b', marginBottom: 20, lineHeight: 18 },
  inputLabel: { fontSize: 10, fontWeight: '800', color: '#64748b', marginBottom: 6 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600', marginBottom: 16 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 }
});