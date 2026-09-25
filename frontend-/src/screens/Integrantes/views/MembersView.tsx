// frontend-snc/src/screens/Integrantes/views/MembersView.tsx

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform, Modal, TextInput, Switch, KeyboardAvoidingView, ScrollView } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Íconos Vectoriales de Expo
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';

import { useCoroContext } from '../../../context/CoroContext';
import { FilterChip } from '../../../components/FilterChip';
import { CustomButton } from '../../../components/CustomButton';
import { User } from '../../../models/types'; 

import { LoadingModal } from '../../../components/LoadingModal';
// 👇 IMPORTAMOS EL MODAL DE CONFIRMACIÓN 👇
import { ConfirmModal } from '../../../components/ConfirmModal';

const memberSchema = z.object({
  nombreCompleto: z.string().min(4, 'Ingresa nombre y apellido'),
  fecha_nacimiento: z.string().regex(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/, 'Formato DD/MM/AAAA'),
  es_cantante: z.boolean(),
  es_musico: z.boolean(),
  instrumento: z.string().optional(),
  coro: z.string().optional(),
  correo: z.string().email('Ingresa un correo válido').or(z.literal('')),
  password: z.string().min(6, 'Debe tener mínimo 6 caracteres').or(z.literal('')),
});

type MemberFormData = z.infer<typeof memberSchema>;

export const MembersView = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets(); 
  
  const { state, addUser, updateUser, deleteUser, reloadSession } = useCoroContext(); 
  const allUsers = state.users || [];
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

  const [activeFilter, setActiveFilter] = useState('Todos');
  const [isModalVisible, setModalVisible] = useState(false);
  const [showCoroModal, setShowCoroModal] = useState(false); 
  const [memberToEdit, setMemberToEdit] = useState<User | null>(null); 
  const [isReadOnly, setIsReadOnly] = useState(false);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateObj, setDateObj] = useState(new Date(2000, 0, 1));

  // 👇 ESTADOS PARA EL NUEVO MODAL DE ELIMINACIÓN 👇
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<User | null>(null);

  const ITEMS_PER_PAGE = 5;
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, allUsers.length]);

  const filters = useMemo(() => {
    const baseFilters = ['Todos', 'Cantantes', 'Músicos'];
    const churchFilters = allCoros.map(i => i.nombre);
    return [...baseFilters, ...churchFilters];
  }, [allCoros]);

  const filteredUsers = useMemo(() => {
    let result = allUsers;
    if (activeFilter === 'Cantantes') result = result.filter(u => u.es_cantante);
    else if (activeFilter === 'Músicos') result = result.filter(u => u.es_musico);
    else if (activeFilter !== 'Todos') result = result.filter(u => u.coro === activeFilter);
    
    return result.sort((a, b) => {
      const nameA = `${a.nombre} ${a.apellido}`.trim().toLowerCase();
      const nameB = `${b.nombre} ${b.apellido}`.trim().toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [allUsers, activeFilter]);

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE) || 1;
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const { control, handleSubmit, reset, watch, formState: { errors, isValid, isDirty } } = useForm<MemberFormData>({
    resolver: zodResolver(memberSchema), mode: 'onChange',
    defaultValues: { nombreCompleto: '', fecha_nacimiento: '', es_cantante: false, es_musico: false, instrumento: '', coro: '', correo: '', password: '' }
  });

  const watchMusico = watch('es_musico');

  const formatSelectedDate = (date: Date) => {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
  };

  const handleOpenNew = () => {
    setMemberToEdit(null); setDateObj(new Date(2000, 0, 1)); setIsReadOnly(false);
    reset({ nombreCompleto: '', fecha_nacimiento: '', es_cantante: false, es_musico: false, instrumento: '', coro: '', correo: '', password: '' });
    setModalVisible(true);
  };

  const handleOpenEdit = (user: any) => {
    setMemberToEdit(user);
    setIsReadOnly(true); 
    let dateStr = '';
    if (user.fecha_nacimiento) {
      const [year, month, day] = user.fecha_nacimiento.split('-');
      setDateObj(new Date(Number(year), Number(month) - 1, Number(day)));
      dateStr = `${day}/${month}/${year}`;
    }
    reset({
      nombreCompleto: `${user.nombre} ${user.apellido}`.trim(), fecha_nacimiento: dateStr,
      es_cantante: user.es_cantante, es_musico: user.es_musico, instrumento: user.instrumento || '', 
      coro: user.coro || '', correo: user.correo || '', password: user.password || ''
    });
    setModalVisible(true);
  };

  const showOptions = (user: User) => {
    setMemberToDelete(user);
    setIsDeleteModalVisible(true);
  };

  const executeDelete = () => {
    if (memberToDelete) {
      deleteUser(memberToDelete.id);
      setMemberToDelete(null);
    }
  };

  const onSubmit = async (data: MemberFormData) => {
    const [nombre, ...apellidos] = data.nombreCompleto.trim().split(' ');
    const [dia, mes, anio] = data.fecha_nacimiento.split('/');
    const fechaDB = `${anio}-${mes}-${dia}`;

    let rolCalculadoText = 'Ninguno';
    if(data.es_cantante && data.es_musico) rolCalculadoText = 'Músico y Cantante';
    else if(data.es_cantante) rolCalculadoText = 'Cantante';
    else if(data.es_musico) rolCalculadoText = 'Músico';

    const userPayload: any = {
      nombre: nombre || '', apellido: apellidos.join(' ') || '', fecha_nacimiento: fechaDB,
      es_cantante: data.es_cantante, es_musico: data.es_musico,
      rol_calculado: rolCalculadoText, 
      instrumento: data.es_musico ? data.instrumento : null,
      coro: data.coro || null,
      correo: data.correo || null,
      password: data.password || null
    };

    if (memberToEdit) await updateUser(memberToEdit.id, userPayload);
    else await addUser(userPayload);
    
    setModalVisible(false); reset();
  };

  const getAvatarProps = (nombre: string, apellido: string) => {
    const initials = `${nombre?.charAt(0) || ''}${apellido ? apellido.charAt(0) : ''}`.toUpperCase();
    return { initials, bgColor: '#10b981' }; 
  };

  const renderMemberCard = ({ item }: { item: any }) => {
    const { initials, bgColor } = getAvatarProps(item.nombre, item.apellido);

    return (
      <TouchableOpacity 
        style={styles.card} 
        activeOpacity={0.8}
        onPress={() => handleOpenEdit(item)} 
      >
        <View style={[styles.avatar, { backgroundColor: bgColor }]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        
        <View style={styles.cardContent}>
          <Text style={styles.memberName}>{item.nombre} {item.apellido}</Text>
          
          <View style={styles.dateRow}>
            <Ionicons name="gift-outline" size={14} color="#94a3b8" style={{ marginRight: 6 }} />
            <Text style={styles.memberDate}>{item.fecha_nacimiento}</Text>
          </View>
          
          <View style={styles.tagsContainer}>
            {item.es_musico && (
              <View style={[styles.roleTag, { backgroundColor: '#f0fdf4', borderColor: '#a2d29f' }]}>
                <Ionicons name="musical-notes" size={12} color="#16a34a" style={{ marginRight: 4 }} />
                <Text style={[styles.roleTagText, { color: '#16a34a' }]}>MÚSICO</Text>
              </View>
            )}
            {item.es_cantante && (
              <View style={[styles.roleTag, { backgroundColor: '#faf5ff', borderColor: '#cbb6e1' }]}>
                <Ionicons name="mic" size={12} color="#9333ea" style={{ marginRight: 4 }} />
                <Text style={[styles.roleTagText, { color: '#9333ea' }]}>CANTANTE</Text>
              </View>
            )}
            {item.coro && (
              <View style={[styles.instrumentTag, {backgroundColor: '#f1f5f9'}]}>
                <Ionicons name="business-outline" size={12} color="#475569" style={{ marginRight: 4 }} />
                <Text style={styles.instrumentTagText}>{item.coro}</Text>
              </View>
            )}
          </View>

          {item.es_musico && item.instrumento && (
            <View style={[styles.instrumentTag, { alignSelf: 'flex-start', marginTop: 6 }]}>
              <MaterialCommunityIcons name="guitar-acoustic" size={14} color="#475569" style={{ marginRight: 4 }} />
              <Text style={styles.instrumentTagText}>{item.instrumento}</Text>
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.dotsBtn} onPress={(e) => { e.stopPropagation(); showOptions(item); }}>
          <Ionicons name="ellipsis-vertical" size={20} color="#94a3b8" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message="Cargando integrantes..." />

      {/* 👇 MODAL DE ELIMINACIÓN MODERNO 👇 */}
      <ConfirmModal 
        visible={isDeleteModalVisible}
        title={memberToDelete ? `${memberToDelete.nombre} ${memberToDelete.apellido}` : 'Eliminar'}
        message="¿Deseas deshabilitar/eliminar a este integrante del coro?"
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
            <Text style={styles.sectionTitle}>Integrantes</Text>
          </View>

          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
            <Feather name="menu" size={20} color="#1e293b" />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
          {filters.map((filter) => (
            <FilterChip key={filter} label={filter} isActive={activeFilter === filter} onPress={() => setActiveFilter(filter)} />
          ))}
        </ScrollView>
      </View>

      <FlatList 
        data={paginatedUsers} 
        keyExtractor={(item) => item.id} 
        renderItem={renderMemberCard} 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
      />

      <View style={[styles.paginationBar, { paddingBottom: Math.max(insets.bottom + 10, 50) }]}>
        <TouchableOpacity 
          style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]} 
          disabled={currentPage === 1}
          onPress={() => setCurrentPage(p => p - 1)}
        >
          <Text style={[styles.pageBtnText, currentPage === 1 && { color: '#94a3b8' }]}>Anterior</Text>
        </TouchableOpacity>
        
        <Text style={styles.pageInfoText}>Página {currentPage} de {totalPages}</Text>
        
        <TouchableOpacity 
          style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]} 
          disabled={currentPage === totalPages}
          onPress={() => setCurrentPage(p => p + 1)}
        >
          <Text style={[styles.pageBtnText, currentPage === totalPages && { color: '#94a3b8' }]}>Siguiente</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={[styles.fabContainer, { bottom: insets.bottom + 70 }]} 
        activeOpacity={0.9} 
        onPress={handleOpenNew}
      >
        <View style={styles.fab}>
          <Feather name="plus" size={32} color="white" />
        </View>
      </TouchableOpacity>

      {/* MODAL DE EDICIÓN / CREACIÓN */}
      <Modal visible={isModalVisible} transparent={true} animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={20} color="#64748b" />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>{memberToEdit ? (isReadOnly ? 'Detalles de Integrante' : 'Editar Integrante') : 'Nuevo Integrante'}</Text>
            
            <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1, marginBottom: 16 }}>
              <View pointerEvents={isReadOnly ? 'none' : 'auto'} style={{ opacity: isReadOnly ? 0.9 : 1 }}>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>NOMBRE Y APELLIDO</Text>
                  <Controller control={control} name="nombreCompleto" render={({ field: { onChange, value } }) => (
                    <View style={[styles.inputWithIcon, errors.nombreCompleto && styles.inputError]}>
                      <Ionicons name="person-outline" size={18} color="#94a3b8" style={{ marginRight: 10 }} />
                      <TextInput style={styles.inputBorderLess} placeholder="Ej. Juan Pérez" value={value} onChangeText={onChange} />
                    </View>
                  )}/>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>FECHA DE NACIMIENTO</Text>
                  <Controller control={control} name="fecha_nacimiento" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={[styles.inputWithIcon, errors.fecha_nacimiento && styles.inputError]} onPress={() => setShowDatePicker(true)}>
                        <TextInput style={styles.inputBorderLess} placeholder="DD/MM/AAAA" value={value} editable={false} pointerEvents="none" />
                        <Ionicons name="calendar-outline" size={18} color="#94a3b8" />
                      </TouchableOpacity>
                      {showDatePicker && (
                        <DateTimePicker value={dateObj} mode="date" display="default" onChange={(e, selectedDate) => { setShowDatePicker(false); if (selectedDate) { setDateObj(selectedDate); onChange(formatSelectedDate(selectedDate)); } }}/>
                      )}
                    </>
                  )}/>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>CORO ASIGNADO</Text>
                  <Controller control={control} name="coro" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowCoroModal(true)}>
                        <View style={{flexDirection: 'row', alignItems: 'center'}}>
                          <Ionicons name="business-outline" size={18} color="#94a3b8" style={{ marginRight: 10 }} />
                          <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8', paddingVertical: 0 }]}>
                            {value || 'Seleccionar coro...'}
                          </Text>
                        </View>
                        <Ionicons name="chevron-down" size={18} color="#94a3b8" />
                      </TouchableOpacity>

                      <Modal visible={showCoroModal} transparent animationType="fade">
                        <TouchableOpacity style={styles.modalOverlayCoro} activeOpacity={1} onPress={() => setShowCoroModal(false)}>
                          <View style={styles.dropdownMenu}>
                            {allCoros.length === 0 ? (
                              <Text style={{padding: 20, textAlign: 'center', color: '#94a3b8'}}>No hay coros creados.</Text>
                            ) : (
                              allCoros.map((coro, index) => (
                                <TouchableOpacity key={coro.id} style={[styles.dropdownItem, value === coro.nombre && styles.dropdownItemSelected, index === allCoros.length - 1 && {borderBottomWidth: 0}]} onPress={() => { onChange(coro.nombre); setShowCoroModal(false); }}>
                                  <Text style={[styles.dropdownItemText, value === coro.nombre && { color: '#2563eb', fontWeight: 'bold' }]}>{coro.nombre}</Text>
                                  {value === coro.nombre && <Ionicons name="checkmark" size={18} color="#2563eb" />}
                                </TouchableOpacity>
                              ))
                            )}
                          </View>
                        </TouchableOpacity>
                      </Modal>
                    </>
                  )} />
                </View>

                <View style={[styles.rolesBox, { backgroundColor: '#f8fafc', padding: 16, marginBottom: 16 }]}>
                  <Text style={{fontSize: 12, fontWeight: 'bold', color: '#2563eb', marginBottom: 12}}>CREDENCIALES DE ACCESO</Text>
                  
                  <Text style={styles.label}>CORREO ELECTRÓNICO</Text>
                  <Controller control={control} name="correo" render={({ field: { onChange, value } }) => (
                    <TextInput style={[styles.input, {marginBottom: 12}]} placeholder="ejemplo@corosync.com" autoCapitalize="none" keyboardType="email-address" value={value} onChangeText={onChange} />
                  )}/>

                  <Text style={styles.label}>CONTRASEÑA TEMPORAL</Text>
                  <Controller control={control} name="password" render={({ field: { onChange, value } }) => (
                    <TextInput style={styles.input} placeholder="Mínimo 6 caracteres" value={value} onChangeText={onChange} />
                  )}/>
                </View>

                <View style={styles.rolesBox}>
                  <View style={styles.switchRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="mic-outline" size={18} color="#475569" style={{ marginRight: 8 }} />
                      <Text style={styles.switchLabel}>¿Es Cantante?</Text>
                    </View>
                    <Controller control={control} name="es_cantante" render={({ field: { onChange, value } }) => (
                      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#cbd5e1', true: '#93c5fd' }} thumbColor={value ? '#2563eb' : '#f8fafc'} />
                    )}/>
                  </View>
                  <View style={styles.switchRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="musical-notes-outline" size={18} color="#475569" style={{ marginRight: 8 }} />
                      <Text style={styles.switchLabel}>¿Es Músico?</Text>
                    </View>
                    <Controller control={control} name="es_musico" render={({ field: { onChange, value } }) => (
                      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#cbd5e1', true: '#93c5fd' }} thumbColor={value ? '#2563eb' : '#f8fafc'} />
                    )}/>
                  </View>

                  {watchMusico && (
                    <View style={{marginTop: 16}}>
                      <Text style={[styles.label, {fontSize: 10}]}>¿QUÉ INSTRUMENTO TOCA?</Text>
                      <Controller control={control} name="instrumento" render={({ field: { onChange, value } }) => (
                          <TextInput style={[styles.inputBorderLess, {borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8}]} placeholder="Ej. Guitarra" value={value} onChangeText={onChange} />
                      )}/>
                    </View>
                  )}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              {isReadOnly ? (
                <CustomButton title="Editar Integrante" variant="primary" onPress={() => setIsReadOnly(false)} style={{ flex: 1 }} />
              ) : (
                <>
                  <CustomButton title="Cancelar" variant="secondary" onPress={() => setModalVisible(false)} style={{flex: 1}} />
                  <CustomButton title={memberToEdit ? "Guardar Cambios" : "Agregar"} variant="primary" onPress={handleSubmit(onSubmit)} disabled={!isValid || !isDirty} style={{flex: 1}} />
                </>
              )}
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
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: '#1e293b' },
  
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },

  filtersContainer: { gap: 8, paddingRight: 24 },

  listContent: { padding: 24, paddingBottom: 120 }, 
  
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, position: 'relative' },
  cardContent: { flex: 1, paddingRight: 10 }, 
  
  memberName: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  memberDate: { fontSize: 13, color: '#94a3b8' },

  avatar: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  avatarText: { color: '#ffffff', fontSize: 24, fontWeight: 'bold', letterSpacing: 1 },

  dotsBtn: { padding: 8, justifyContent: 'center', alignItems: 'center' },

  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  roleTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  roleTagText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  instrumentTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  instrumentTagText: { fontSize: 10, fontWeight: '600', color: '#475569' },

  paginationBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingTop: 24, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 50 },
  pageBtn: { paddingVertical: 13, paddingHorizontal: 16, backgroundColor: '#f1f5f9', borderRadius: 8 },
  pageBtnDisabled: { backgroundColor: '#f8fafc', opacity: 0.5 }, 
  pageBtnText: { fontSize: 13, fontWeight: '700', color: '#2563eb' },
  pageInfoText: { fontSize: 13, fontWeight: '600', color: '#475569' },

  fabContainer: { position: 'absolute', right: 24, zIndex: 999, elevation: 999 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: '#ffffff' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'flex-end', flexDirection: 'row' },
  modalOverlayCoro: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#ffffff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%', shadowColor: '#000', shadowOffset: {width: 0, height: -10}, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 20, paddingRight: 30 },
  closeModalBtn: { position: 'absolute', top: 20, right: 20, width: 32, height: 32, backgroundColor: '#f1f5f9', borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 4 }, 

  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputError: { borderColor: '#ef4444' }, 

  rolesBox: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, padding: 16, marginBottom: 24 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  switchLabel: { fontSize: 15, fontWeight: '600', color: '#475569' },

  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  dropdownMenu: { width: '80%', backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemSelected: { backgroundColor: '#eff6ff' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' },
});