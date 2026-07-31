// frontend-snc/src/screens/Integrantes/views/MembersView.tsx

import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, Platform, StatusBar, Modal, TextInput, Switch, KeyboardAvoidingView, ScrollView, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DateTimePicker from '@react-native-community/datetimepicker';

import { useCoroContext } from '../../../context/CoroContext';
import { FilterChip } from '../../../components/FilterChip';
import { CustomButton } from '../../../components/CustomButton';
import { User } from '../../../models/types'; 

// 👇 AÑADIDO: Correo y Password al esquema 👇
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
  const navigation = useNavigation();
  const { state, addUser, updateUser, deleteUser } = useCoroContext(); 
  const allUsers = state.users || [];
  const allCoros = state.coros || []; 

  const [activeFilter, setActiveFilter] = useState('Todos');
  const [isModalVisible, setModalVisible] = useState(false);
  const [showCoroModal, setShowCoroModal] = useState(false); 
  const [memberToEdit, setMemberToEdit] = useState<User | null>(null); 
  
  // 👇 NUEVO: Estado de Solo Lectura para Integrantes 👇
  const [isReadOnly, setIsReadOnly] = useState(false);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateObj, setDateObj] = useState(new Date(2000, 0, 1));

  const filters = useMemo(() => {
    const baseFilters = ['Todos', 'Cantantes', 'Músicos', 'Polivalentes'];
    const churchFilters = allCoros.map(i => i.nombre);
    return [...baseFilters, ...churchFilters];
  }, [allCoros]);

  const filteredUsers = useMemo(() => {
    if (activeFilter === 'Todos') return allUsers;
    if (activeFilter === 'Cantantes') return allUsers.filter(u => u.rol_calculado === 'Cantante');
    if (activeFilter === 'Músicos') return allUsers.filter(u => u.rol_calculado === 'Músico');
    if (activeFilter === 'Polivalentes') return allUsers.filter(u => u.rol_calculado === 'Polivalente');
    return allUsers.filter(u => u.coro === activeFilter);
  }, [allUsers, activeFilter]);

  const { control, handleSubmit, reset, watch, formState: { errors, isValid, isDirty } } = useForm<MemberFormData>({
    resolver: zodResolver(memberSchema), mode: 'onChange',
    defaultValues: { nombreCompleto: '', fecha_nacimiento: '', es_cantante: false, es_musico: false, instrumento: '', coro: '', correo: '', password: '' }
  });

  const watchCantante = watch('es_cantante');
  const watchMusico = watch('es_musico');

  const getDynamicRole = () => {
    if (watchCantante && watchMusico) return 'POLIVALENTE';
    if (watchCantante) return 'CANTANTE';
    if (watchMusico) return 'MÚSICO';
    return 'NINGUNO';
  };
  const dynamicRole = getDynamicRole();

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
    setIsReadOnly(true); // Iniciamos en Modo Lectura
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
    Alert.alert(`${user.nombre} ${user.apellido}`, '¿Deseas eliminar este integrante?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', onPress: () => deleteUser(user.id), style: 'destructive' }
    ]);
  };

  const onSubmit = async (data: MemberFormData) => {
    const [nombre, ...apellidos] = data.nombreCompleto.trim().split(' ');
    const [dia, mes, anio] = data.fecha_nacimiento.split('/');
    const fechaDB = `${anio}-${mes}-${dia}`;

    const userPayload: any = {
      nombre: nombre || '', apellido: apellidos.join(' ') || '', fecha_nacimiento: fechaDB,
      es_cantante: data.es_cantante, es_musico: data.es_musico,
      rol_calculado: dynamicRole.charAt(0) + dynamicRole.slice(1).toLowerCase(),
      instrumento: data.es_musico ? data.instrumento : null,
      coro: data.coro || null,
      correo: data.correo || null,
      password: data.password || null
    };

    if (memberToEdit) await updateUser(memberToEdit.id, userPayload);
    else await addUser(userPayload);
    
    setModalVisible(false); reset();
  };

  const getAvatarProps = (nombre: string, apellido: string, rol: string) => {
    const initials = `${nombre?.charAt(0) || ''}${apellido ? apellido.charAt(0) : ''}`.toUpperCase();
    let bgColor = '#3b82f6'; if (rol === 'Cantante') bgColor = '#ec4899'; if (rol === 'Músico') bgColor = '#10b981'; 
    return { initials, bgColor };
  };

  const renderMemberCard = ({ item }: { item: any }) => {
    const { initials, bgColor } = getAvatarProps(item.nombre, item.apellido, item.rol_calculado);
    let pillColor = '#94a3b8'; let pillBg = '#f1f5f9'; let pillBorder = '#cbd5e1'; let icon = '';

    if (item.rol_calculado === 'Polivalente') { pillColor = '#d97706'; pillBg = '#fffbeb'; pillBorder = '#fcd34d'; } 
    else if (item.rol_calculado === 'Cantante') { pillColor = '#9333ea'; pillBg = '#faf5ff'; pillBorder = '#e9d5ff'; icon = '🎤 '; } 
    else if (item.rol_calculado === 'Músico') { pillColor = '#16a34a'; pillBg = '#f0fdf4'; pillBorder = '#bbf7d0'; icon = '🎵 '; }

    return (
      <TouchableOpacity 
        style={styles.card} 
        activeOpacity={0.8}
        onPress={() => handleOpenEdit(item)} // Tocar abre el modo lectura
        onLongPress={() => showOptions(item)} // Mantener abre Eliminar
        delayLongPress={500}
      >
        <View style={[styles.avatar, { backgroundColor: bgColor }]}><Text style={styles.avatarText}>{initials}</Text></View>
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={styles.memberName}>{item.nombre} {item.apellido}</Text>
          </View>
          <Text style={styles.memberDate}>🎂 {item.fecha_nacimiento}</Text>
          
          <View style={styles.tagsContainer}>
            <View style={[styles.roleTag, { backgroundColor: pillBg, borderColor: pillBorder }]}>
              <Text style={[styles.roleTagText, { color: pillColor }]}>{icon}{item.rol_calculado.toUpperCase()}</Text>
            </View>
            {item.coro && (
              <View style={[styles.instrumentTag, {backgroundColor: '#f1f5f9'}]}>
                <Text style={styles.instrumentTagText}>🏛️ {item.coro}</Text>
              </View>
            )}
            {item.instrumento && (
              <View style={styles.instrumentTag}>
                <Text style={styles.instrumentTagText}>🎸 {item.instrumento}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}><Text style={styles.backBtnIcon}>←</Text></TouchableOpacity>
          <Text style={styles.headerTitle}>Integrantes</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
          {filters.map((filter) => (
            <FilterChip key={filter} label={filter} isActive={activeFilter === filter} onPress={() => setActiveFilter(filter)} />
          ))}
        </ScrollView>
      </View>

      <FlatList data={filteredUsers} keyExtractor={(item) => item.id} renderItem={renderMemberCard} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} />

      <TouchableOpacity style={styles.fabContainer} activeOpacity={0.9} onPress={handleOpenNew}>
        <View style={styles.fab}><Text style={styles.fabText}>+</Text></View>
      </TouchableOpacity>

      <Modal visible={isModalVisible} transparent={true} animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}><Text style={{color: '#64748b', fontWeight: 'bold'}}>✕</Text></TouchableOpacity>

            <Text style={styles.modalTitle}>{memberToEdit ? (isReadOnly ? 'Detalles de Integrante' : 'Editar Integrante') : 'Nuevo Integrante'}</Text>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* 👇 ENVOLVEMOS EL FORMULARIO PARA BLOQUEARLO 👇 */}
              <View pointerEvents={isReadOnly ? 'none' : 'auto'} style={{ opacity: isReadOnly ? 0.9 : 1 }}>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>NOMBRE Y APELLIDO</Text>
                  <Controller control={control} name="nombreCompleto" render={({ field: { onChange, value } }) => (
                    <View style={[styles.inputWithIcon, errors.nombreCompleto && styles.inputError]}>
                      <Text style={styles.iconInside}>👤</Text>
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
                        <Text style={styles.iconInside}>📅</Text>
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
                          <Text style={[styles.iconInside, {marginRight: 10}]}>🏛️</Text>
                          <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8', paddingVertical: 0 }]}>
                            {value || 'Seleccionar coro...'}
                          </Text>
                        </View>
                        <Text style={styles.iconInside}>⌄</Text>
                      </TouchableOpacity>

                      <Modal visible={showCoroModal} transparent animationType="fade">
                        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowCoroModal(false)}>
                          <View style={styles.dropdownMenu}>
                            {allCoros.length === 0 ? (
                              <Text style={{padding: 20, textAlign: 'center', color: '#94a3b8'}}>No hay coros creados.</Text>
                            ) : (
                              allCoros.map((coro, index) => (
                                <TouchableOpacity key={coro.id} style={[styles.dropdownItem, value === coro.nombre && styles.dropdownItemSelected, index === allCoros.length - 1 && {borderBottomWidth: 0}]} onPress={() => { onChange(coro.nombre); setShowCoroModal(false); }}>
                                  <Text style={[styles.dropdownItemText, value === coro.nombre && { color: '#2563eb', fontWeight: 'bold' }]}>{coro.nombre}</Text>
                                </TouchableOpacity>
                              ))
                            )}
                          </View>
                        </TouchableOpacity>
                      </Modal>
                    </>
                  )} />
                </View>

                {/* 👇 NUEVO: CREDENCIALES DE ACCESO 👇 */}
                <View style={[styles.rolesBox, { backgroundColor: '#f8fafc', padding: 16, marginBottom: 16 }]}>
                  <Text style={{fontSize: 12, fontWeight: 'bold', color: '#2563eb', marginBottom: 12}}>CREDENCIALES DE ACCESO (APP INTEGRANTES)</Text>
                  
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
                    <Text style={styles.switchLabel}>🎤 ¿Es Cantante?</Text>
                    <Controller control={control} name="es_cantante" render={({ field: { onChange, value } }) => (
                      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#cbd5e1', true: '#93c5fd' }} thumbColor={value ? '#2563eb' : '#f8fafc'} />
                    )}/>
                  </View>
                  <View style={styles.switchRow}>
                    <Text style={styles.switchLabel}>🎵 ¿Es Músico?</Text>
                    <Controller control={control} name="es_musico" render={({ field: { onChange, value } }) => (
                      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#cbd5e1', true: '#93c5fd' }} thumbColor={value ? '#2563eb' : '#f8fafc'} />
                    )}/>
                  </View>

                  <View style={styles.dynamicRolePill}><Text style={styles.dynamicRoleText}>⭐ ROL ASIGNADO: {dynamicRole}</Text></View>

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

              <View style={styles.modalActions}>
                {isReadOnly ? (
                  <CustomButton title="✏️ Editar Integrante" variant="primary" onPress={() => setIsReadOnly(false)} style={{ flex: 1 }} />
                ) : (
                  <>
                    <CustomButton title="Cancelar" variant="secondary" onPress={() => setModalVisible(false)} style={{flex: 1}} />
                    <CustomButton title={memberToEdit ? "Guardar Cambios" : "Agregar"} variant="primary" onPress={handleSubmit(onSubmit)} disabled={!isValid || !isDirty} style={{flex: 1}} />
                  </>
                )}
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  backBtnIcon: { fontSize: 20, color: '#475569', fontWeight: 'bold' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b' },
  filtersContainer: { gap: 8, paddingRight: 24 },
  listContent: { padding: 24, paddingBottom: 120 },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  avatar: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  avatarText: { color: '#ffffff', fontSize: 20, fontWeight: 'bold', letterSpacing: 1 },
  cardContent: { flex: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  memberName: { fontSize: 17, fontWeight: 'bold', color: '#1e293b' },
  memberDate: { fontSize: 13, color: '#94a3b8', marginBottom: 10 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  roleTagText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  instrumentTag: { backgroundColor: '#f1f5f9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  instrumentTagText: { fontSize: 10, fontWeight: '600', color: '#475569' },
  fabContainer: { position: 'absolute', bottom: 40, alignSelf: 'center', zIndex: 20 },
  fab: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8 },
  fabText: { color: '#ffffff', fontSize: 36, fontWeight: '300', marginTop: -4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#ffffff', borderRadius: 24, padding: 24, maxHeight: '90%', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  closeModalBtn: { position: 'absolute', top: 20, right: 20, width: 32, height: 32, backgroundColor: '#f1f5f9', borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: 8 },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  iconInside: { fontSize: 16, color: '#94a3b8' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputError: { borderColor: '#ef4444' },
  rolesBox: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, padding: 16, marginBottom: 24 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  switchLabel: { fontSize: 15, fontWeight: '600', color: '#475569' },
  dynamicRolePill: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fcd34d', paddingVertical: 6, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  dynamicRoleText: { color: '#d97706', fontSize: 11, fontWeight: 'bold', letterSpacing: 0.5 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  dropdownMenu: { width: '80%', backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemSelected: { backgroundColor: '#eff6ff' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' },
});