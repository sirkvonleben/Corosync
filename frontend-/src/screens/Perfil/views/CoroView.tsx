// frontend-snc/src/screens/Perfil/views/CoroView.tsx

import React, { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Platform, 
  FlatList, Modal, TextInput, KeyboardAvoidingView, Alert 
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useCoroContext } from '../../../context/CoroContext';
import { CustomButton } from '../../../components/CustomButton';
import { Coro } from '../../../models/types';
import { EmailManagerModal } from '../../../components/EmailManagerModal';

import { LoadingModal } from '../../../components/LoadingModal';
// 👇 IMPORTAMOS EL MODAL DE CONFIRMACIÓN 👇
import { ConfirmModal } from '../../../components/ConfirmModal';

const coroSchema = z.object({ 
  nombre: z.string().min(4, 'Mínimo 4 caracteres'), 
  direccion: z.string().optional() 
});
type CoroFormData = z.infer<typeof coroSchema>;

export const CoroView = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { state, addCoro, updateCoro, deleteCoro, reloadSession } = useCoroContext();
  const allCoros = state.coros || [];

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

  const [isModalVisible, setModalVisible] = useState(false);
  const [coroToEdit, setCoroToEdit] = useState<Coro | null>(null);
  const [isReadOnly, setIsReadOnly] = useState(false);
  
  const [selectedCoroForEmail, setSelectedCoroForEmail] = useState<Coro | null>(null);
  const [isEmailModalVisible, setIsEmailModalVisible] = useState(false);

  // 👇 ESTADOS PARA EL NUEVO MODAL DE ELIMINACIÓN 👇
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [coroToDelete, setCoroToDelete] = useState<Coro | null>(null);

  const { control, handleSubmit, reset, formState: { errors, isValid, isDirty } } = useForm<CoroFormData>({
    resolver: zodResolver(coroSchema), 
    defaultValues: { nombre: '', direccion: '' }
  });

  const onSubmitCoro = async (data: CoroFormData) => {
    if (coroToEdit) {
      await updateCoro(coroToEdit.id, data);
    } else {
      await addCoro(data);
    }
    setModalVisible(false); 
    reset();
  };

  const handleSaveEmails = async (updatedEmails: string[]) => {
    if (!selectedCoroForEmail) return;
    try {
      await updateCoro(selectedCoroForEmail.id, {
        ...selectedCoroForEmail,
        correosNotificacion: updatedEmails,
      } as any);
      setIsEmailModalVisible(false);
      setSelectedCoroForEmail(null);
    } catch (error) {
      Alert.alert('Error', 'No se pudieron actualizar los correos del coro.');
    }
  };

  const handleOpenNew = () => {
    setCoroToEdit(null);
    setIsReadOnly(false);
    reset({ nombre: '', direccion: '' });
    setModalVisible(true);
  };

  const handleOpenDetails = (coro: Coro) => {
    setCoroToEdit(coro);
    setIsReadOnly(true);
    reset({ nombre: coro.nombre, direccion: coro.direccion || '' });
    setModalVisible(true);
  };

  // 👇 FUNCIÓN PARA EJECUTAR LA ELIMINACIÓN DESDE EL MODAL 👇
  const executeDelete = () => {
    if (coroToDelete) {
      deleteCoro(coroToDelete.id);
      setCoroToDelete(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message="Cargando tus coros..." />

      {/* 👇 MODAL DE ELIMINACIÓN MODERNO 👇 */}
      <ConfirmModal 
        visible={isDeleteModalVisible}
        title="Eliminar Coro"
        message={`¿Seguro que deseas eliminar "${coroToDelete?.nombre}"?`}
        confirmText="Sí, eliminar"
        onCancel={() => setIsDeleteModalVisible(false)}
        onConfirm={executeDelete}
      />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color="white" />
              </View>
              <Text style={styles.appTitle}>CoroSync</Text>
            </View>
            <Text style={styles.sectionTitle}>Gestión de coros</Text>
          </View>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
            <Feather name="menu" size={20} color="#1e293b" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList 
        data={allCoros} 
        keyExtractor={(item) => item.id} 
        renderItem={({ item }) => {
          const emails = (item as any).correosNotificacion || [];
          const tieneCorreos = emails.length > 0;

          return (
            <TouchableOpacity 
              style={styles.coroCard} 
              activeOpacity={0.7} 
              onPress={() => handleOpenDetails(item)}
            >
              <View style={styles.cardIconBox}>
                <Ionicons name="business-outline" size={24} color="#d946ef" />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{item.nombre}</Text>
                {item.direccion ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Ionicons name="location-outline" size={12} color="#64748b" style={{ marginRight: 4 }} />
                    <Text style={styles.cardSubtitle}>{item.direccion}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.cardActionsGroup}>
                <TouchableOpacity 
                  style={[styles.mailBtn, tieneCorreos && styles.mailBtnActive]} 
                  onPress={(e) => {
                    e.stopPropagation(); 
                    setSelectedCoroForEmail(item);
                    setIsEmailModalVisible(true);
                  }}
                >
                  <Ionicons name={tieneCorreos ? "mail" : "mail-outline"} size={18} color={tieneCorreos ? "#2563eb" : "#94a3b8"} />
                  {tieneCorreos && (
                    <View style={styles.mailBadge}>
                      <Text style={styles.mailBadgeText}>{emails.length}</Text>
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.dotsBtn} 
                  onPress={(e) => {
                    e.stopPropagation(); 
                    // 👇 LLAMAMOS AL NUEVO MODAL EN LUGAR DE ALERT.ALERT 👇
                    setCoroToDelete(item);
                    setIsDeleteModalVisible(true);
                  }}
                >
                  <Ionicons name="ellipsis-vertical" size={20} color="#94a3b8" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }} 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Ionicons name="business-outline" size={48} color="#cbd5e1" style={{ marginBottom: 12 }} />
            <Text style={{ textAlign: 'center', color: '#94a3b8' }}>No tienes coros registrados.</Text>
          </View>
        } 
      />
      
      <TouchableOpacity 
        style={[styles.fabContainer, { bottom: insets.bottom + 25 }]} 
        activeOpacity={0.9} 
        onPress={handleOpenNew}
      >
        <View style={styles.fab}>
          <Feather name="plus" size={32} color="white" />
        </View>
      </TouchableOpacity>

      {/* MODAL DE EDICIÓN / CREACIÓN */}
      <Modal visible={isModalVisible} transparent={true} animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlayForm} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={20} color="#64748b" />
            </TouchableOpacity>
            
            <Text style={styles.modalTitle}>
              {coroToEdit ? (isReadOnly ? 'Detalles del Coro' : 'Editar Coro') : 'Nuevo Coro'}
            </Text>

            <View pointerEvents={isReadOnly ? 'none' : 'auto'} style={{ opacity: isReadOnly ? 0.9 : 1 }}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>NOMBRE DEL CORO</Text>
                <Controller 
                  control={control} 
                  name="nombre" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput 
                      style={[styles.input, errors.nombre && styles.inputError]} 
                      placeholder="Ej. Coro San Pablo" 
                      value={value} 
                      onChangeText={onChange} 
                    />
                  )}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>DIRECCIÓN (OPCIONAL)</Text>
                <Controller 
                  control={control} 
                  name="direccion" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput 
                      style={styles.input} 
                      placeholder="Ej. Av. Principal 123" 
                      value={value} 
                      onChangeText={onChange} 
                    />
                  )}
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              {isReadOnly ? (
                <CustomButton title="Editar Coro" variant="primary" onPress={() => setIsReadOnly(false)} style={{ flex: 1 }} />
              ) : (
                <>
                  <CustomButton title="Cancelar" variant="secondary" onPress={() => setModalVisible(false)} style={{flex: 1}} />
                  <CustomButton title="Guardar" variant="primary" onPress={handleSubmit(onSubmitCoro)} disabled={!isValid || !isDirty} style={{flex: 1}} />
                </>
              )}
            </View>

          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL DE CORREOS */}
      {selectedCoroForEmail && (
        <EmailManagerModal
          visible={isEmailModalVisible}
          onClose={() => {
            setIsEmailModalVisible(false);
            setSelectedCoroForEmail(null);
          }}
          onSave={handleSaveEmails}
          coroNombre={selectedCoroForEmail.nombre}
          initialEmails={(selectedCoroForEmail as any).correosNotificacion || []}
        />
      )}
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
  
  listContent: { padding: 24, paddingBottom: 120 },
  coroCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardIconBox: { width: 50, height: 50, borderRadius: 12, backgroundColor: '#fdf4ff', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  cardSubtitle: { fontSize: 13, color: '#64748b' },
  
  cardActionsGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mailBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', position: 'relative' },
  mailBtnActive: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' },
  mailBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#2563eb', borderRadius: 9, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
  mailBadgeText: { color: '#ffffff', fontSize: 10, fontWeight: '900' },
  dotsBtn: { padding: 8 },
  
  fabContainer: { position: 'absolute', bottom: 24, right: 24, zIndex: 999, elevation: 999 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: '#ffffff' },
  
  modalOverlayForm: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end', flexDirection: 'column' },
  modalContent: { width: '100%', backgroundColor: '#ffffff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%', shadowColor: '#000', shadowOffset: {width: 0, height: -10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  closeModalBtn: { position: 'absolute', top: 20, right: 20, width: 32, height: 32, backgroundColor: '#f1f5f9', borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 24, paddingRight: 30 },
  
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputError: { borderColor: '#ef4444' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 12 }
});