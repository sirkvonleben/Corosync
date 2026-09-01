// frontend-snc/src/screens/Integrantes/views/MembersView.tsx

import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform, StatusBar, Modal, TextInput, Switch, KeyboardAvoidingView, ScrollView, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCoroContext } from '../../../context/CoroContext';
import { FilterChip } from '../../../components/FilterChip';
import { CustomButton } from '../../../components/CustomButton';
import { User } from '../../../models/types'; 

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
  const insets = useSafeAreaInsets(); 
  const { state, addUser, updateUser, deleteUser } = useCoroContext(); 
  const allUsers = state.users || [];
  const allCoros = state.coros || []; 

  const [activeFilter, setActiveFilter] = useState('Todos');
  const [isModalVisible, setModalVisible] = useState(false);
  const [showCoroModal, setShowCoroModal] = useState(false); 
  const [memberToEdit, setMemberToEdit] = useState<User | null>(null); 
  const [isReadOnly, setIsReadOnly] = useState(false);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateObj, setDateObj] = useState(new Date(2000, 0, 1));

  // 👇 LÓGICA DE PAGINACIÓN 👇
  const ITEMS_PER_PAGE = 5;
  const [currentPage, setCurrentPage] = useState(1);

  // Reiniciar la página a 1 cuando se cambia de filtro o cambia la cantidad de usuarios
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, allUsers.length]);

  const filters = useMemo(() => {
    const baseFilters = ['Todos', 'Cantantes', 'Músicos'];
    const churchFilters = allCoros.map(i => i.nombre);
    return [...baseFilters, ...churchFilters];
  }, [allCoros]);

  // 👇 FILTRADO Y ORDENAMIENTO ALFABÉTICO 👇
  const filteredUsers = useMemo(() => {
    let result = allUsers;
    if (activeFilter === 'Cantantes') result = result.filter(u => u.es_cantante);
    else if (activeFilter === 'Músicos') result = result.filter(u => u.es_musico);
    else if (activeFilter !== 'Todos') result = result.filter(u => u.coro === activeFilter);
    
    // Ordenamiento Alfabético
    return result.sort((a, b) => {
      const nameA = `${a.nombre} ${a.apellido}`.trim().toLowerCase();
      const nameB = `${b.nombre} ${b.apellido}`.trim().toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [allUsers, activeFilter]);

  // Cálculos de Paginación
  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE) || 1;
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const { control, handleSubmit, reset, watch, formState: { errors, isValid, isDirty } } = useForm<MemberFormData>({
    resolver: zodResolver(memberSchema), mode: 'onChange',
    defaultValues: { nombreCompleto: '', fecha_nacimiento: '', es_cantante: false, es_musico: false, instrumento: '', coro: '', correo: '', password: '' }
  });

  const watchCantante = watch('es_cantante');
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
    Alert.alert(`${user.nombre} ${user.apellido}`, '¿Deseas deshabilitar/eliminar a este integrante?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', onPress: () => deleteUser(user.id), style: 'destructive' }
    ]);
  };

  const onSubmit = async (data: MemberFormData) => {
    const [nombre, ...apellidos] = data.nombreCompleto.trim().split(' ');
    const [dia, mes, anio] = data.fecha_nacimiento.split('/');
    const fechaDB = `${anio}-${mes}-${dia}`;

    // Ya no dependemos de "Polivalente"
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
    return { initials, bgColor: '#10b981' }; // Color fijo verde como en tu imagen
  };

  // 👇 NUEVO RENDERIZADO DE CARD TIPO "image_8245b1.png" 👇
  const renderMemberCard = ({ item }: { item: any }) => {
    const { initials, bgColor } = getAvatarProps(item.nombre, item.apellido);

    return (
      <TouchableOpacity 
        style={styles.card} 
        activeOpacity={0.8}
        onPress={() => handleOpenEdit(item)} 
      >
        {/* Botón de Tacho / Eliminar */}
        <TouchableOpacity style={styles.deleteBtn} onPress={(e) => { e.stopPropagation(); showOptions(item); }}>
          <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>

        <View style={[styles.avatar, { backgroundColor: bgColor }]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        
        <View style={styles.cardContent}>
          <Text style={styles.memberName}>{item.nombre} {item.apellido}</Text>
          <Text style={styles.memberDate}>🎂 {item.fecha_nacimiento}</Text>
          
          {/* Fila de Etiquetas */}
          <View style={styles.tagsContainer}>
            {item.es_musico && (
              <View style={[styles.roleTag, { backgroundColor: '#f0fdf4', borderColor: '#a2d29f' }]}>
                <Text style={[styles.roleTagText, { color: '#16a34a' }]}>🎵 MÚSICO</Text>
              </View>
            )}
            
            {item.es_cantante && (
              <View style={[styles.roleTag, { backgroundColor: '#faf5ff', borderColor: '#cbb6e1' }]}>
                <Text style={[styles.roleTagText, { color: '#9333ea' }]}>🎤 CANTANTE</Text>
              </View>
            )}

            {item.coro && (
              <View style={[styles.instrumentTag, {backgroundColor: '#f1f5f9'}]}>
                <Text style={styles.instrumentTagText}>🏛️ {item.coro}</Text>
              </View>
            )}
          </View>

          {/* Fila del Instrumento separada */}
          {item.es_musico && item.instrumento && (
            <View style={[styles.instrumentTag, { alignSelf: 'flex-start', marginTop: 6 }]}>
              <Text style={styles.instrumentTagText}>🎸 {item.instrumento}</Text>
            </View>
          )}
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

      <FlatList 
        data={paginatedUsers} // Usamos la data paginada
        keyExtractor={(item) => item.id} 
        renderItem={renderMemberCard} 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
      />

      {/* BARRA DE PAGINACIÓN */}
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

      {/* 👇 BOTÓN FLOTANTE (Subido para no tapar la paginación) 👇 */}
      <TouchableOpacity 
        style={[styles.fabContainer, { bottom: insets.bottom + 70 }]} 
        activeOpacity={0.9} 
        onPress={handleOpenNew}
      >
        <View style={styles.fab}><Text style={styles.fabText}>+</Text></View>
      </TouchableOpacity>

      <Modal visible={isModalVisible} transparent={true} animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}><Text style={{color: '#64748b', fontWeight: 'bold'}}>✕</Text></TouchableOpacity>

            <Text style={styles.modalTitle}>{memberToEdit ? (isReadOnly ? 'Detalles de Integrante' : 'Editar Integrante') : 'Nuevo Integrante'}</Text>
            
            <ScrollView showsVerticalScrollIndicator={false}>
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

// frontend-snc/src/screens/Integrantes/views/MembersView.tsx

const styles = StyleSheet.create({
  // ==========================================
  // 1. ESTRUCTURA BASE Y CABECERA (HEADER)
  // ==========================================
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 16 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b' },
  
  // Botón de retroceso (Flecha)
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  backBtnIcon: { fontSize: 20, color: '#475569', fontWeight: 'bold' },
  
  // Contenedor de las pastillas de filtros (Todos, Cantantes, etc.)
  filtersContainer: { gap: 8, paddingRight: 24 },

  // ==========================================
  // 2. LISTA PRINCIPAL Y TARJETAS DE INTEGRANTES
  // ==========================================
  // paddingBottom: 120 evita que las últimas tarjetas queden ocultas bajo la barra de paginación
  listContent: { padding: 24, paddingBottom: 120 }, 
  
  // Contenedor principal de cada integrante
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'flex-start', borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, position: 'relative' },
  cardContent: { flex: 1, paddingRight: 24 }, // paddingRight evita que el texto se superponga con el botón de eliminar
  
  // Textos de la tarjeta
  memberName: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  memberDate: { fontSize: 13, color: '#94a3b8', marginBottom: 12 },

  // Avatar circular con iniciales
  avatar: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginRight: 16, marginTop: 4 },
  avatarText: { color: '#ffffff', fontSize: 24, fontWeight: 'bold', letterSpacing: 1 },

  // Botón de Eliminar (Tacho de basura en la esquina de la tarjeta)
  deleteBtn: { position: 'absolute', top: 12, right: 12, backgroundColor: '#fef2f2', padding: 6, borderRadius: 8, borderWidth: 1, borderColor: '#fee2e2', zIndex: 10 },
  deleteIcon: { fontSize: 14 },

  // ==========================================
  // 3. ETIQUETAS (TAGS) DENTRO DE LAS TARJETAS
  // ==========================================
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  
  // Etiqueta de Rol (Cantante/Músico)
  roleTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  roleTagText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  
  // Etiqueta de Instrumento o Coro asignado
  instrumentTag: { backgroundColor: '#f1f5f9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  instrumentTagText: { fontSize: 10, fontWeight: '600', color: '#475569' },

  // ==========================================
  // 4. BARRA DE PAGINACIÓN (Anterior / Siguiente)
  // ==========================================
  paginationBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingTop: 24, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 50 },
  pageBtn: { paddingVertical: 13, paddingHorizontal: 16, backgroundColor: '#f1f5f9', borderRadius: 8 },
  pageBtnDisabled: { backgroundColor: '#f8fafc', opacity: 0.5 }, // Estilo cuando no se puede hacer clic
  pageBtnText: { fontSize: 13, fontWeight: '700', color: '#2563eb' },
  pageInfoText: { fontSize: 13, fontWeight: '600', color: '#475569' },

  // ==========================================
  // 5. BOTÓN FLOTANTE (+)
  // ==========================================
  fabContainer: { position: 'absolute', right: 24, zIndex: 999, elevation: 999 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: '#ffffff' },
  fabText: { color: '#ffffff', fontSize: 32, fontWeight: '300', marginTop: -2 },

  // ==========================================
  // 6. MODAL (FORMULARIO DE CREACIÓN/EDICIÓN)
  // ==========================================
  // Fondo oscuro semitransparente
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#ffffff', borderRadius: 24, padding: 24, maxHeight: '90%', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 24, paddingRight: 30 },
  closeModalBtn: { position: 'absolute', top: 20, right: 20, width: 32, height: 32, backgroundColor: '#f1f5f9', borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 }, // Contenedor de botones Guardar/Cancelar

  // Elementos de formulario (Inputs)
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputError: { borderColor: '#ef4444' }, // Borde rojo cuando hay error de validación
  iconInside: { fontSize: 16, color: '#94a3b8' },

  // Caja de Roles y Switches (Cantante / Músico)
  rolesBox: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 16, padding: 16, marginBottom: 24 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  switchLabel: { fontSize: 15, fontWeight: '600', color: '#475569' },

  // Selector de Coro (Dropdown dentro del Modal)
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  dropdownMenu: { width: '80%', backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemSelected: { backgroundColor: '#eff6ff' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' },
});