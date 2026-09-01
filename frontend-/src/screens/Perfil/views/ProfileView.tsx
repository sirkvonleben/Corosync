// frontend-snc/src/screens/Perfil/views/ProfileView.tsx

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, StatusBar, FlatList, Modal, TextInput, KeyboardAvoidingView, Alert, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import { sendPasswordResetEmail, deleteUser } from 'firebase/auth'; 
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '../../../config/firebase'; 
import { useCoroContext } from '../../../context/CoroContext';
import { CustomButton } from '../../../components/CustomButton';
import { Coro } from '../../../models/types';
import { useAuth } from '../../../navigation/AppRouter'; 

const coroSchema = z.object({ nombre: z.string().min(4, 'Mínimo 4 caracteres'), direccion: z.string().optional() });
type CoroFormData = z.infer<typeof coroSchema>;

export const ProfileView = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { state, addCoro, updateCoro, deleteCoro, role, loggedUserData } = useCoroContext();
  const { handleLogout } = useAuth(); 
  const allCoros = state.coros || [];
  
  const currentUser = auth.currentUser; 

  // --- VISTA ÚNICA EXCLUSIVA PARA INTEGRANTES ---
  if (role === 'integrante' && loggedUserData) {
    const initials = `${loggedUserData.nombre?.charAt(0) || ''}${loggedUserData.apellido?.charAt(0) || ''}`.toUpperCase();
    const rol_calc = loggedUserData.rol_calculado || 'INTEGRANTE';
    let bgColor = '#3b82f6'; if (rol_calc === 'Cantante') bgColor = '#ec4899'; if (rol_calc === 'Músico') bgColor = '#10b981'; 

    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}><Text style={styles.backBtnIcon}>←</Text></TouchableOpacity>
            <Text style={styles.headerTitle}>Mi Perfil</Text>
            <TouchableOpacity style={styles.logoutBtn} onPress={() => { Alert.alert('Cerrar Sesión', '¿Seguro que deseas salir?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Salir', style: 'destructive', onPress: () => handleLogout() }]); }}>
              <Text style={{fontSize: 20}}>🚪</Text>
            </TouchableOpacity>
          </View>
        </View>
        <ScrollView style={styles.contentPadding}>
          <View style={styles.profileAvatarBox}>
            <View style={[styles.profileAvatar, { backgroundColor: bgColor, borderColor: 'transparent' }]}>
              <Text style={{fontSize: 32, color: 'white', fontWeight: 'bold'}}>{initials}</Text>
            </View>
            <Text style={styles.profileRole}>{rol_calc.toUpperCase()} DEL CORO</Text>
            <Text style={styles.nameInput}>{loggedUserData.nombre} {loggedUserData.apellido}</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>CORO ASIGNADO</Text>
            <Text style={styles.infoValue}>🏛️ {loggedUserData.coro || 'Sin asignar'}</Text>
          </View>

          <View style={[styles.infoCard, {marginTop: 16}]}>
            <Text style={styles.infoLabel}>CORREO DE ACCESO</Text>
            <Text style={styles.infoValue}>✉️ {loggedUserData.correo || 'Sin correo'}</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // --- VISTA PARA DIRECTORES ---
  const [activeTab, setActiveTab] = useState<'Perfil' | 'Coros'>('Perfil');
  const [isModalVisible, setModalVisible] = useState(false);
  const [coroToEdit, setCoroToEdit] = useState<Coro | null>(null);

  const [isFemale, setIsFemale] = useState(true);
  const [adminName, setAdminName] = useState('Director');

  useEffect(() => {
    const loadProfile = async () => {
      if (currentUser) {
        const data = await AsyncStorage.getItem(`@admin_profile_${currentUser.uid}`);
        if (data) { const { name, female } = JSON.parse(data); setAdminName(name); setIsFemale(female); }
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

  const handleResetPassword = async () => {
    if (currentUser?.email) {
      try {
        await sendPasswordResetEmail(auth, currentUser.email);
        Alert.alert('Correo enviado', 'Revisa tu bandeja de entrada para restablecer tu contraseña.');
      } catch (error) { Alert.alert('Error', 'No se pudo enviar el correo de recuperación.'); }
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert('Eliminar Cuenta', 'Esta acción no se puede deshacer. ¿Deseas continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sí, Eliminar', style: 'destructive', onPress: async () => {
        try { await deleteUser(currentUser!); handleLogout(); } 
        catch (error: any) { Alert.alert('Por seguridad', 'Cierra sesión y vuelve a ingresar para eliminar tu cuenta.'); }
      }}
    ]);
  };

  const { control, handleSubmit, reset, formState: { errors, isValid, isDirty } } = useForm<CoroFormData>({
    resolver: zodResolver(coroSchema), defaultValues: { nombre: '', direccion: '' }
  });

  const onSubmitCoro = async (data: CoroFormData) => {
    if (coroToEdit) await updateCoro(coroToEdit.id, data); else await addCoro(data);
    setModalVisible(false); reset();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}><Text style={styles.backBtnIcon}>←</Text></TouchableOpacity>
            <Text style={styles.headerTitle}>Configuración</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => { Alert.alert('Cerrar Sesión', '¿Seguro que deseas salir?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Salir', style: 'destructive', onPress: () => handleLogout() }]); }}>
            <Text style={{fontSize: 20}}>🚪</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.segmentedControl}>
          <TouchableOpacity style={[styles.segmentBtn, activeTab === 'Perfil' && styles.segmentBtnSelected]} onPress={() => setActiveTab('Perfil')}>
            <Text style={[styles.segmentBtnText, activeTab === 'Perfil' && { color: '#2563eb' }]}>👤 Mi Perfil</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.segmentBtn, activeTab === 'Coros' && styles.segmentBtnSelected]} onPress={() => setActiveTab('Coros')}>
            <Text style={[styles.segmentBtnText, activeTab === 'Coros' && { color: '#2563eb' }]}>🏛️ Coros</Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'Perfil' && (
        <KeyboardAvoidingView style={styles.contentPadding} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.profileAvatarBox}>
            <TouchableOpacity style={styles.profileAvatar} activeOpacity={0.7} onPress={() => setIsFemale(!isFemale)}>
              <Text style={{fontSize: 45}}>{isFemale ? '👩‍💼' : '👨‍💼'}</Text>
              <View style={styles.editBadge}><Text style={{fontSize: 10}}>✏️</Text></View>
            </TouchableOpacity>
            <Text style={styles.profileRole}>{isFemale ? 'Directora del Coro' : 'Director del Coro'}</Text>
            <TextInput style={styles.nameInput} value={adminName} onChangeText={setAdminName} placeholder="Tu Nombre" onBlur={handleSaveProfileInfo} returnKeyType="done" />
            <Text style={styles.saveHintText}>Toca tu nombre o avatar para editar</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>CORREO ELECTRÓNICO (SOLO LECTURA)</Text>
            <Text style={styles.infoValue}>{currentUser?.email || 'Sin correo'}</Text>
          </View>

          <View style={{marginTop: 30, gap: 12}}>
            <TouchableOpacity style={styles.actionBtnBlue} onPress={handleResetPassword}><Text style={styles.actionBtnTextBlue}>🔑 Cambiar Contraseña</Text></TouchableOpacity>
            <TouchableOpacity style={styles.actionBtnRed} onPress={handleDeleteAccount}><Text style={styles.actionBtnTextRed}>🗑️ Eliminar Cuenta</Text></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {activeTab === 'Coros' && (
        <>
          <FlatList data={allCoros} keyExtractor={(item) => item.id} renderItem={({ item }) => (
            <View style={styles.coroCard}>
              <View style={styles.cardIconBox}><Text style={{fontSize: 24}}>🏛️</Text></View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.nombre}</Text>
                {item.direccion ? <Text style={styles.cardSubtitle}>📍 {item.direccion}</Text> : null}
              </View>
              <TouchableOpacity style={styles.dotsBtn} onPress={() => Alert.alert(item.nombre, '¿Qué deseas hacer?', [{ text: 'Editar', onPress: () => { setCoroToEdit(item); reset({ nombre: item.nombre, direccion: item.direccion || '' }); setModalVisible(true); } }, { text: 'Eliminar', onPress: () => deleteCoro(item.id), style: 'destructive' }, { text: 'Cancelar', style: 'cancel' }])}><Text style={styles.dotsIcon}>⋮</Text></TouchableOpacity>
            </View>
          )} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 40, color: '#94a3b8'}}>No tienes coros registrados.</Text>} />
          
          {/* 👇 BOTÓN ACTUALIZADO CON SAFE AREA 👇 */}
          <TouchableOpacity 
            style={[styles.fabContainer, { bottom: insets.bottom + 25 }]} 
            activeOpacity={0.9} 
            onPress={() => { setCoroToEdit(null); reset({ nombre: '', direccion: '' }); setModalVisible(true); }}
          >
            <View style={styles.fab}><Text style={styles.fabText}>+</Text></View>
          </TouchableOpacity>
        </>
      )}

      <Modal visible={isModalVisible} transparent={true} animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}><Text style={{color: '#64748b', fontWeight: 'bold'}}>✕</Text></TouchableOpacity>
            <Text style={styles.modalTitle}>{coroToEdit ? 'Editar Coro' : 'Nuevo Coro'}</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>NOMBRE DEL CORO</Text>
              <Controller control={control} name="nombre" render={({ field: { onChange, value } }) => (<TextInput style={[styles.input, errors.nombre && styles.inputError]} placeholder="Ej. Coro San Pablo" value={value} onChangeText={onChange} />)}/>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>DIRECCIÓN (OPCIONAL)</Text>
              <Controller control={control} name="direccion" render={({ field: { onChange, value } }) => (<TextInput style={styles.input} placeholder="Ej. Av. Principal 123" value={value} onChangeText={onChange} />)}/>
            </View>
            <View style={styles.modalActions}>
              <CustomButton title="Cancelar" variant="secondary" onPress={() => setModalVisible(false)} style={{flex: 1}} />
              <CustomButton title="Guardar" variant="primary" onPress={handleSubmit(onSubmitCoro)} disabled={!isValid || !isDirty} style={{flex: 1}} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  backBtnIcon: { fontSize: 20, color: '#475569', fontWeight: 'bold' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b' },
  logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fef2f2', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#fee2e2' },
  segmentedControl: { flexDirection: 'row', backgroundColor: '#f1f5f9', padding: 4, borderRadius: 12 },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnSelected: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentBtnText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  contentPadding: { padding: 24 },
  profileAvatarBox: { alignItems: 'center', marginBottom: 32, marginTop: 10 },
  profileAvatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#eff6ff', justifyContent: 'center', alignItems: 'center', marginBottom: 12, borderWidth: 3, borderColor: '#dbeafe' },
  editBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#ffffff', borderRadius: 12, padding: 4, borderWidth: 1, borderColor: '#e2e8f0', elevation: 2 },
  profileRole: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  nameInput: { fontSize: 15, color: '#2563eb', fontWeight: '600', marginTop: 4, textAlign: 'center', borderBottomWidth: 1, borderBottomColor: '#bfdbfe', paddingBottom: 2, minWidth: 150 },
  saveHintText: { fontSize: 11, color: '#94a3b8', marginTop: 8 },
  infoCard: { backgroundColor: '#f8fafc', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#e2e8f0' },
  infoLabel: { fontSize: 10, fontWeight: '800', color: '#64748b', marginBottom: 6, letterSpacing: 0.5 },
  infoValue: { fontSize: 16, color: '#475569', fontWeight: 'bold' },
  actionBtnBlue: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, paddingVertical: 14, alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  actionBtnTextBlue: { color: '#334155', fontWeight: '700', fontSize: 15 },
  actionBtnRed: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  actionBtnTextRed: { color: '#ef4444', fontWeight: '700', fontSize: 15 },
  listContent: { padding: 24, paddingBottom: 120 },
  coroCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardIconBox: { width: 50, height: 50, borderRadius: 12, backgroundColor: '#fdf4ff', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  cardSubtitle: { fontSize: 13, color: '#64748b' },
  dotsBtn: { padding: 8 },
  dotsIcon: { fontSize: 20, color: '#94a3b8', fontWeight: 'bold' },
 fabContainer: { 
    position: 'absolute', 
    bottom: 24, // Ajusta este único número si choca con tu footer (prueba con 90 si tu footer es flotante)
    right: 24, // Lo alineamos a la derecha (estándar móvil). Si lo prefieres al centro usa: alignSelf: 'center'
    zIndex: 999, 
    elevation: 999 
  },
  fab: { 
    width: 60, 
    height: 60, 
    borderRadius: 30, 
    backgroundColor: '#2563eb', 
    justifyContent: 'center', 
    alignItems: 'center', 
    shadowColor: '#2563eb', 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.4, 
    shadowRadius: 8, 
    elevation: 8,
    borderWidth: 2,
    borderColor: '#ffffff' // Un borde blanco sutil lo hace resaltar más sobre el contenido
  },
  fabText: { 
    color: '#ffffff', 
    fontSize: 32, 
    fontWeight: '300', 
    marginTop: -2 
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#ffffff', borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  closeModalBtn: { position: 'absolute', top: 20, right: 20, width: 32, height: 32, backgroundColor: '#f1f5f9', borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputError: { borderColor: '#ef4444' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 12 }
});