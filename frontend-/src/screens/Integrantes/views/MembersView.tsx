/**
 * @file MembersView.tsx
 * @description Vista principal para la gestión del directorio de integrantes.
 * Implementa validaciones, saneamiento de entrada (ASVS V1.3.3 / V2.2.1) y suscripción On-Demand con Zustand.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Platform,
  Modal, TextInput, Switch, KeyboardAvoidingView, ScrollView
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, NavigationProp, useFocusEffect } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { useCoroStore } from '../../../store/useCoroStore'; // IMPORTACIÓN MAGISTRAL DE ZUSTAND
import { FilterChip } from '../../../components/FilterChip';
import { CustomButton } from '../../../components/CustomButton';
import { User, RolCalculado, CALCULATED_ROLES } from '../../../models/types';
import { ConfirmModal } from '../../../components/ConfirmModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
// Interfaces y Tipos
export interface Coro {
  id: string;
  nombre: string;
}

export interface MemberCardProps {
  user: User;
  onPress: () => void;
  onOptionsPress: (u: User) => void;
}

type AddUserFn = (user: Omit<User, 'id'>) => Promise<void>;
type UpdateUserFn = (id: string, user: Partial<User>) => Promise<void>;

// Esquema de validación ASVS V2.2.1
const memberSchema = z.object({
  nombreCompleto: z.string().min(4, 'Ingresa nombre y apellido').max(50, 'Máximo 50 caracteres'),
  fecha_nacimiento: z.string().regex(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/, 'Formato DD/MM/AAAA'),
  es_cantante: z.boolean(),
  es_musico: z.boolean(),
  instrumento: z.string().max(30, 'Máximo 30 caracteres').optional(),
  coro: z.string().optional(),
  correo: z.string().email('Ingresa un correo válido').max(100, 'Correo muy largo').or(z.literal('')),
  password: z.string().min(6, 'Debe tener mínimo 6 caracteres').max(50, 'Máximo 50 caracteres').or(z.literal('')),
});

export type MemberFormData = z.infer<typeof memberSchema>;

// Constantes inmutables
const APP_CONFIG = {
  DEFAULT_BIRTH_YEAR: 2000,
  DEFAULT_BIRTH_MONTH: 0,
  DEFAULT_BIRTH_DAY: 1,
  ACTIVE_OPACITY_HIGH: 0.8,
  ACTIVE_OPACITY_LOW: 0.9,
} as const;

const PAGINATION_CONFIG = {
  ITEMS_PER_PAGE: 5,
  INITIAL_PAGE: 1,
} as const;

const ROLES = {
  ALL: 'Todos',
  SINGERS: 'Cantantes',
  MUSICIANS: 'Músicos',
} as const;

const COLORS = {
  PRIMARY: '#2563eb', PRIMARY_LIGHT: '#eff6ff',
  TEXT_MAIN: '#1e293b', TEXT_MUTED: '#94a3b8', TEXT_SECONDARY: '#475569', TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc', BG_SURFACE: '#ffffff', BORDER: '#e2e8f0', BORDER_LIGHT: '#f1f5f9', BORDER_CHECKBOX: '#cbd5e1',
  ERROR_TEXT: '#ef4444', ERROR_BG: '#fef2f2', OVERLAY: 'rgba(15, 23, 42, 0.6)',
  TAGS: {
    MUSICIAN_BG: '#f0fdf4', MUSICIAN_BORDER: '#a2d29f', MUSICIAN_TEXT: '#16a34a',
    SINGER_BG: '#faf5ff', SINGER_BORDER: '#cbb6e1', SINGER_TEXT: '#9333ea',
    DEFAULT_BG: '#f1f5f9', AVATAR_BG: '#10b981',
  }
} as const;

const MESSAGES = {
  DELETE_TITLE: 'Eliminar',
  DELETE_BODY: '¿Deseas deshabilitar/eliminar a este integrante del coro?',
  DELETE_CONFIRM: 'Sí, eliminar',
  EMPTY_COROS: 'No hay coros creados.',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES
// ============================================================================

/**
 * 👇 ASVS V1.3.3: Saneamiento de Entrada 👇
 */
function sanitizeText(input?: string): string {
  if (!input) return '';
  return input.replace(/[<>]/g, '').trim();
}

function getAvatarProps(nombre: string, apellido: string): { initials: string; bgColor: string } {
  const initials = `${nombre?.charAt(0) || ''}${apellido ? apellido.charAt(0) : ''}`.toUpperCase();
  return { initials, bgColor: COLORS.TAGS.AVATAR_BG };
}

function formatSelectedDate(date: Date): string {
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

function useMembersFilters(allUsers: User[], allCoros: Coro[]) {
  const [activeFilter, setActiveFilter] = useState<string>(ROLES.ALL);

  const filters = useMemo(function calculateFilters() {
    const baseFilters = [ROLES.ALL, ROLES.SINGERS, ROLES.MUSICIANS];
    const churchFilters = allCoros.map(i => i.nombre);
    return [...baseFilters, ...churchFilters];
  }, [allCoros]);

  const filteredUsers = useMemo(function calculateFilteredUsers() {
    let result = allUsers;
    if (activeFilter === ROLES.SINGERS) result = result.filter(u => u.es_cantante);
    else if (activeFilter === ROLES.MUSICIANS) result = result.filter(u => u.es_musico);
    else if (activeFilter !== ROLES.ALL) result = result.filter(u => u.coro === activeFilter);
    
    return result.sort((a, b) => {
      const nameA = `${a.nombre} ${a.apellido}`.trim().toLowerCase();
      const nameB = `${b.nombre} ${b.apellido}`.trim().toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [allUsers, activeFilter]);

  return { activeFilter, setActiveFilter, filters, filteredUsers };
}

function useMembersPagination(filteredUsers: User[], resetDependency: string) {
  const [currentPage, setCurrentPage] = useState<number>(PAGINATION_CONFIG.INITIAL_PAGE);

  useEffect(function resetPagination() {
    setCurrentPage(PAGINATION_CONFIG.INITIAL_PAGE);
  }, [resetDependency]);

  const totalPages = Math.ceil(filteredUsers.length / PAGINATION_CONFIG.ITEMS_PER_PAGE) || 1;
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * PAGINATION_CONFIG.ITEMS_PER_PAGE,
    currentPage * PAGINATION_CONFIG.ITEMS_PER_PAGE
  );

  function goNext() { setCurrentPage(p => Math.min(p + 1, totalPages)); }
  function goPrev() { setCurrentPage(p => Math.max(p - 1, 1)); }

  return { currentPage, totalPages, paginatedUsers, goNext, goPrev };
}

function useMemberForm(addUser: AddUserFn, updateUser: UpdateUserFn, reloadData: () => Promise<void>) {
  const [isModalVisible, setModalVisible] = useState<boolean>(false);
  const [memberToEdit, setMemberToEdit] = useState<User | null>(null);
  const [isReadOnly, setIsReadOnly] = useState<boolean>(false);
  const [dateObj, setDateObj] = useState<Date>(
    new Date(APP_CONFIG.DEFAULT_BIRTH_YEAR, APP_CONFIG.DEFAULT_BIRTH_MONTH, APP_CONFIG.DEFAULT_BIRTH_DAY)
  );

  const form = useForm<MemberFormData>({
    resolver: zodResolver(memberSchema),
    mode: 'onChange',
    defaultValues: {
      nombreCompleto: '', fecha_nacimiento: '', es_cantante: false,
      es_musico: false, instrumento: '', coro: '', correo: '', password: ''
    }
  });

  function handleOpenNew() {
    setMemberToEdit(null);
    setDateObj(new Date(APP_CONFIG.DEFAULT_BIRTH_YEAR, APP_CONFIG.DEFAULT_BIRTH_MONTH, APP_CONFIG.DEFAULT_BIRTH_DAY));
    setIsReadOnly(false);
    form.reset({
      nombreCompleto: '', fecha_nacimiento: '', es_cantante: false,
      es_musico: false, instrumento: '', coro: '', correo: '', password: ''
    });
    setModalVisible(true);
  }

  function handleOpenEdit(user: User) {
    setMemberToEdit(user);
    setIsReadOnly(true);
    let dateStr = '';
    
    if (user.fecha_nacimiento) {
      const [year, month, day] = user.fecha_nacimiento.split('-');
      setDateObj(new Date(Number(year), Number(month) - 1, Number(day)));
      dateStr = `${day}/${month}/${year}`;
    }
    
    form.reset({
      nombreCompleto: `${user.nombre} ${user.apellido}`.trim(),
      fecha_nacimiento: dateStr,
      es_cantante: user.es_cantante,
      es_musico: user.es_musico,
      instrumento: user.instrumento || '',
      coro: user.coro || '',
      correo: user.correo || '',
      password: user.password || ''
    });
    setModalVisible(true);
  }

  async function onSubmit(data: MemberFormData) {
    const safeNombreCompleto = sanitizeText(data.nombreCompleto);
    const [nombre, ...apellidos] = safeNombreCompleto.split(' ');
    
    const [dia, mes, anio] = data.fecha_nacimiento.split('/');
    const fechaDB = `${anio}-${mes}-${dia}`;

    let rolCalculadoText: RolCalculado | string = 'Ninguno';
    if(data.es_cantante && data.es_musico) rolCalculadoText = CALCULATED_ROLES.POLIVALENTE;
    else if(data.es_cantante) rolCalculadoText = CALCULATED_ROLES.CANTANTE;
    else if(data.es_musico) rolCalculadoText = CALCULATED_ROLES.MUSICO;

    const userPayload: Omit<User, 'id'> = {
      nombre: nombre || '',
      apellido: apellidos.join(' ') || '',
      fecha_nacimiento: fechaDB,
      es_cantante: data.es_cantante,
      es_musico: data.es_musico,
      rol_calculado: rolCalculadoText as RolCalculado,
      rol: 'Integrante',
      instrumento: data.es_musico ? sanitizeText(data.instrumento) : null,
      coro: data.coro || null,
      correo: data.correo || undefined,
      password: data.password || undefined
    };

    // 1. Guardamos en la nube (Mantiene tu lógica funcional)
    if (memberToEdit) await updateUser(memberToEdit.id, userPayload);
    else await addUser(userPayload);
    
    // 2. Pedimos a Zustand que descargue lo que acabamos de guardar
    await reloadData();
    
    setModalVisible(false);
    form.reset();
  }

  return { isModalVisible, setModalVisible, memberToEdit, isReadOnly, setIsReadOnly, dateObj, setDateObj, form, handleOpenNew, handleOpenEdit, onSubmit };
}

function MemberCard({ user, onPress, onOptionsPress }: MemberCardProps): React.ReactElement {
  const { initials, bgColor } = getAvatarProps(user.nombre, user.apellido);

  function handleOptionsPress(e: any) {
    e.stopPropagation();
    onOptionsPress(user);
  }

  return (
    <TouchableOpacity style={styles.card} activeOpacity={APP_CONFIG.ACTIVE_OPACITY_HIGH} onPress={onPress}>
      <View style={[styles.avatar, { backgroundColor: bgColor }]}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>
      
      <View style={styles.cardContent}>
        <Text style={styles.memberName}>{user.nombre} {user.apellido}</Text>
        
        <View style={styles.dateRow}>
          <Ionicons name="gift-outline" size={14} color={COLORS.TEXT_MUTED} style={styles.iconMargin} />
          <Text style={styles.memberDate}>{user.fecha_nacimiento}</Text>
        </View>
        
        <View style={styles.tagsContainer}>
          {user.es_musico && (
            <View style={[styles.roleTag, styles.musicianTag]}>
              <Ionicons name="musical-notes" size={12} color={COLORS.TAGS.MUSICIAN_TEXT} style={styles.iconMargin} />
              <Text style={[styles.roleTagText, { color: COLORS.TAGS.MUSICIAN_TEXT }]}>MÚSICO</Text>
            </View>
          )}
          {user.es_cantante && (
            <View style={[styles.roleTag, styles.singerTag]}>
              <Ionicons name="mic" size={12} color={COLORS.TAGS.SINGER_TEXT} style={styles.iconMargin} />
              <Text style={[styles.roleTagText, { color: COLORS.TAGS.SINGER_TEXT }]}>CANTANTE</Text>
            </View>
          )}
          {user.coro && (
            <View style={[styles.instrumentTag, styles.defaultTag]}>
              <Ionicons name="business-outline" size={12} color={COLORS.TEXT_SECONDARY} style={styles.iconMargin} />
              <Text style={styles.instrumentTagText}>{user.coro}</Text>
            </View>
          )}
        </View>

        {user.es_musico && user.instrumento && (
          <View style={[styles.instrumentTag, styles.instrumentMargin]}>
            <MaterialCommunityIcons name="guitar-acoustic" size={14} color={COLORS.TEXT_SECONDARY} style={styles.iconMargin} />
            <Text style={styles.instrumentTagText}>{user.instrumento}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.dotsBtn} onPress={handleOptionsPress}>
        <Ionicons name="ellipsis-vertical" size={20} color={COLORS.TEXT_MUTED} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function MembersView(): React.ReactElement {
  const navigation = useNavigation<NavigationProp<any>>();
  const insets = useSafeAreaInsets();
  
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [showCoroModal, setShowCoroModal] = useState<boolean>(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState<boolean>(false);
  const [memberToDelete, setMemberToDelete] = useState<User | null>(null);

  // Mantenemos esto SOLO para mutar los datos (Add/Update/Delete)
  const { addUser, updateUser, deleteUser } = useCoroContext();
  
  // ==========================================
  // CONEXIÓN A ZUSTAND PARA DESCARGAR DATOS
  // ==========================================
  const allUsers = useCoroStore(state => state.users) as User[];
  const allCoros = useCoroStore(state => state.coros) as Coro[];
  const fetchUsers = useCoroStore(state => state.fetchUsers);
  const fetchCoros = useCoroStore(state => state.fetchCoros);

  // Descargar datos automáticamente cuando se abre la pestaña
  useFocusEffect(
    useCallback(() => {
      fetchUsers();
      fetchCoros();
    }, [])
  );
  // ==========================================

  const { activeFilter, setActiveFilter, filters, filteredUsers } = useMembersFilters(allUsers, allCoros);
  const { currentPage, totalPages, paginatedUsers, goNext, goPrev } = useMembersPagination(filteredUsers, activeFilter);

  const {
    isModalVisible, setModalVisible, memberToEdit, isReadOnly, setIsReadOnly,
    dateObj, setDateObj, form, handleOpenNew, handleOpenEdit, onSubmit
  } = useMemberForm(addUser, updateUser, fetchUsers); // Le pasamos fetchUsers para recargar al crear

  const { control, formState: { errors, isValid, isDirty }, watch } = form;
  const watchMusico = watch('es_musico');

  async function executeDelete() {
    if (memberToDelete) {
      await deleteUser(memberToDelete.id);
      await fetchUsers(); // Recargamos tras borrar
      setMemberToDelete(null);
    }
    setIsDeleteModalVisible(false);
  }

  function showOptions(user: User) {
    setMemberToDelete(user);
    setIsDeleteModalVisible(true);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <ConfirmModal
        visible={isDeleteModalVisible}
        title={memberToDelete ? `${memberToDelete.nombre} ${memberToDelete.apellido}` : MESSAGES.DELETE_TITLE}
        message={MESSAGES.DELETE_BODY}
        confirmText={MESSAGES.DELETE_CONFIRM}
        onCancel={() => setIsDeleteModalVisible(false)}
        onConfirm={executeDelete}
      />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color={COLORS.TEXT_LIGHT} />
              </View>
              <Text style={styles.appTitle}>CoroSync</Text>
            </View>
            <Text style={styles.sectionTitle}>Integrantes</Text>
          </View>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => (navigation as any).openDrawer()}>
            <Feather name="menu" size={20} color={COLORS.TEXT_MAIN} />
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
        renderItem={({ item }) => (
          <MemberCard user={item} onPress={() => handleOpenEdit(item)} onOptionsPress={showOptions} />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      <View style={[styles.paginationBar, { paddingBottom: Math.max(insets.bottom + 10, 50) }]}>
        <TouchableOpacity style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]} disabled={currentPage === 1} onPress={goPrev}>
          <Text style={[styles.pageBtnText, currentPage === 1 && { color: COLORS.TEXT_MUTED }]}>Anterior</Text>
        </TouchableOpacity>
        
        <Text style={styles.pageInfoText}>Página {currentPage} de {totalPages}</Text>
        
        <TouchableOpacity style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]} disabled={currentPage === totalPages} onPress={goNext}>
          <Text style={[styles.pageBtnText, currentPage === totalPages && { color: COLORS.TEXT_MUTED }]}>Siguiente</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={[styles.fabContainer, { bottom: insets.bottom + 70 }]} activeOpacity={APP_CONFIG.ACTIVE_OPACITY_LOW} onPress={handleOpenNew}>
        <View style={styles.fab}>
          <Feather name="plus" size={32} color={COLORS.TEXT_LIGHT} />
        </View>
      </TouchableOpacity>

      <Modal visible={isModalVisible} transparent={true} animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={20} color={COLORS.TEXT_SECONDARY} />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>
              {memberToEdit ? (isReadOnly ? 'Detalles de Integrante' : 'Editar Integrante') : 'Nuevo Integrante'}
            </Text>
            
            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScrollBody}>
              <View pointerEvents={isReadOnly ? 'none' : 'auto'} style={{ opacity: isReadOnly ? 0.9 : 1 }}>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>NOMBRE Y APELLIDO</Text>
                  <Controller control={control} name="nombreCompleto" render={({ field: { onChange, value } }) => (
                    <View style={[styles.inputWithIcon, errors.nombreCompleto && styles.inputError]}>
                      <Ionicons name="person-outline" size={18} color={COLORS.TEXT_MUTED} style={styles.iconMarginRight} />
                      <TextInput
                        style={styles.inputBorderLess}
                        placeholder="Ej. Juan Pérez"
                        value={value}
                        onChangeText={onChange}
                        maxLength={50}
                      />
                    </View>
                  )}/>
                  {errors.nombreCompleto && <Text style={styles.errorText}>{errors.nombreCompleto.message}</Text>}
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>FECHA DE NACIMIENTO</Text>
                  <Controller control={control} name="fecha_nacimiento" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={[styles.inputWithIcon, errors.fecha_nacimiento && styles.inputError]} onPress={() => setShowDatePicker(true)}>
                        <TextInput style={styles.inputBorderLess} placeholder="DD/MM/AAAA" value={value} editable={false} pointerEvents="none" />
                        <Ionicons name="calendar-outline" size={18} color={COLORS.TEXT_MUTED} />
                      </TouchableOpacity>
                      {showDatePicker && (
                        <DateTimePicker
                          value={dateObj} mode="date" display="default"
                          onChange={(_, selectedDate) => {
                            setShowDatePicker(false);
                            if (selectedDate) { setDateObj(selectedDate); onChange(formatSelectedDate(selectedDate)); }
                          }}
                        />
                      )}
                    </>
                  )}/>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>CORO ASIGNADO</Text>
                  <Controller control={control} name="coro" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowCoroModal(true)}>
                        <View style={styles.dropdownInner}>
                          <Ionicons name="business-outline" size={18} color={COLORS.TEXT_MUTED} style={styles.iconMarginRight} />
                          <Text style={[styles.inputBorderLess, !value && styles.placeholderText]}>{value || 'Seleccionar coro...'}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={18} color={COLORS.TEXT_MUTED} />
                      </TouchableOpacity>

                      <Modal visible={showCoroModal} transparent animationType="fade">
                        <TouchableOpacity style={styles.modalOverlayCoro} activeOpacity={1} onPress={() => setShowCoroModal(false)}>
                          <View style={styles.dropdownMenu}>
                            {allCoros.length === 0 ? (
                              <Text style={styles.emptyCoroText}>{MESSAGES.EMPTY_COROS}</Text>
                            ) : (
                              allCoros.map((coro, index) => (
                                <TouchableOpacity
                                  key={coro.id}
                                  style={[styles.dropdownItem, value === coro.nombre && styles.dropdownItemSelected, index === allCoros.length - 1 && {borderBottomWidth: 0}]}
                                  onPress={() => { onChange(coro.nombre); setShowCoroModal(false); }}
                                >
                                  <Text style={[styles.dropdownItemText, value === coro.nombre && styles.dropdownItemSelectedText]}>{coro.nombre}</Text>
                                  {value === coro.nombre && <Ionicons name="checkmark" size={18} color={COLORS.PRIMARY} />}
                                </TouchableOpacity>
                              ))
                            )}
                          </View>
                        </TouchableOpacity>
                      </Modal>
                    </>
                  )} />
                </View>

                <View style={styles.credentialsBox}>
                  <Text style={styles.credentialsTitle}>CREDENCIALES DE ACCESO</Text>
                  
                  <Text style={styles.label}>CORREO ELECTRÓNICO</Text>
                  <Controller control={control} name="correo" render={({ field: { onChange, value } }) => (
                    <TextInput
                      style={[styles.input, styles.inputMargin, errors.correo && styles.inputError]}
                      placeholder="ejemplo@corosync.com"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={value}
                      onChangeText={onChange}
                      maxLength={100}
                    />
                  )}/>
                  {errors.correo && <Text style={styles.errorText}>{errors.correo.message}</Text>}

                  <Text style={styles.label}>CONTRASEÑA TEMPORAL</Text>
                  <Controller control={control} name="password" render={({ field: { onChange, value } }) => (
                    <TextInput
                      style={[styles.input, errors.password && styles.inputError]}
                      placeholder="Mínimo 6 caracteres"
                      value={value}
                      onChangeText={onChange}
                      maxLength={50}
                    />
                  )}/>
                  {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
                </View>

                <View style={styles.rolesBox}>
                  <View style={styles.switchRow}>
                    <View style={styles.switchLabelBox}>
                      <Ionicons name="mic-outline" size={18} color={COLORS.TEXT_SECONDARY} style={styles.iconMargin} />
                      <Text style={styles.switchLabelText}>¿Es Cantante?</Text>
                    </View>
                    <Controller control={control} name="es_cantante" render={({ field: { onChange, value } }) => (
                      <Switch value={value} onValueChange={onChange} trackColor={{ false: COLORS.BORDER_CHECKBOX, true: '#93c5fd' }} thumbColor={value ? COLORS.PRIMARY : COLORS.BG_MAIN} />
                    )}/>
                  </View>
                  
                  <View style={styles.switchRow}>
                    <View style={styles.switchLabelBox}>
                      <Ionicons name="musical-notes-outline" size={18} color={COLORS.TEXT_SECONDARY} style={styles.iconMargin} />
                      <Text style={styles.switchLabelText}>¿Es Músico?</Text>
                    </View>
                    <Controller control={control} name="es_musico" render={({ field: { onChange, value } }) => (
                      <Switch value={value} onValueChange={onChange} trackColor={{ false: COLORS.BORDER_CHECKBOX, true: '#93c5fd' }} thumbColor={value ? COLORS.PRIMARY : COLORS.BG_MAIN} />
                    )}/>
                  </View>

                  {watchMusico && (
                    <View style={styles.instrumentGroup}>
                      <Text style={[styles.label, styles.instrumentLabel]}>¿QUÉ INSTRUMENTO TOCA?</Text>
                      <Controller control={control} name="instrumento" render={({ field: { onChange, value } }) => (
                          <TextInput
                            style={[styles.instrumentInput, errors.instrumento && styles.inputError]}
                            placeholder="Ej. Guitarra"
                            value={value}
                            onChangeText={onChange}
                            maxLength={30}
                          />
                      )}/>
                      {errors.instrumento && <Text style={styles.errorText}>{errors.instrumento.message}</Text>}
                    </View>
                  )}
                </View>

              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              {isReadOnly ? (
                <CustomButton title="Editar Integrante" variant="primary" onPress={() => setIsReadOnly(false)} style={styles.flexOne} />
              ) : (
                <>
                  <CustomButton title="Cancelar" variant="secondary" onPress={() => setModalVisible(false)} style={styles.flexOne} />
                  <CustomButton title={memberToEdit ? "Guardar Cambios" : "Agregar"} variant="primary" onPress={form.handleSubmit(onSubmit)} disabled={!isValid || !isDirty} style={styles.flexOne} />
                </>
              )}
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
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: COLORS.PRIMARY, padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },

  filtersContainer: { gap: 8, paddingRight: 24 },
  listContent: { padding: 24, paddingBottom: 120 },
  
  card: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.BORDER_LIGHT, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, position: 'relative' },
  cardContent: { flex: 1, paddingRight: 10 },
  
  memberName: { fontSize: 18, fontWeight: 'bold', color: COLORS.TEXT_MAIN, marginBottom: 4 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  memberDate: { fontSize: 13, color: COLORS.TEXT_MUTED },

  avatar: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  avatarText: { color: COLORS.TEXT_LIGHT, fontSize: 24, fontWeight: 'bold', letterSpacing: 1 },

  dotsBtn: { padding: 8, justifyContent: 'center', alignItems: 'center' },

  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  roleTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  roleTagText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  
  musicianTag: { backgroundColor: COLORS.TAGS.MUSICIAN_BG, borderColor: COLORS.TAGS.MUSICIAN_BORDER },
  singerTag: { backgroundColor: COLORS.TAGS.SINGER_BG, borderColor: COLORS.TAGS.SINGER_BORDER },
  
  instrumentTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: COLORS.BORDER },
  defaultTag: { backgroundColor: COLORS.TAGS.DEFAULT_BG },
  instrumentTagText: { fontSize: 10, fontWeight: '600', color: COLORS.TEXT_SECONDARY },
  instrumentMargin: { alignSelf: 'flex-start', marginTop: 6 },

  iconMargin: { marginRight: 4 },
  iconMarginRight: { marginRight: 10 },

  paginationBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.BG_SURFACE, borderTopWidth: 1, borderTopColor: COLORS.BORDER, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingTop: 24, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 50 },
  pageBtn: { paddingVertical: 13, paddingHorizontal: 16, backgroundColor: COLORS.BORDER_LIGHT, borderRadius: 8 },
  pageBtnDisabled: { backgroundColor: COLORS.BG_MAIN, opacity: 0.5 },
  pageBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.PRIMARY },
  pageInfoText: { fontSize: 13, fontWeight: '600', color: COLORS.TEXT_SECONDARY },

  fabContainer: { position: 'absolute', right: 24, zIndex: 999, elevation: 999 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.PRIMARY, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.PRIMARY, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: COLORS.TEXT_LIGHT },

  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'flex-end', flexDirection: 'row' },
  modalOverlayCoro: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: COLORS.BG_SURFACE, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%', shadowColor: '#000', shadowOffset: {width: 0, height: -10}, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 20, paddingRight: 30 },
  closeModalBtn: { position: 'absolute', top: 20, right: 20, width: 32, height: 32, backgroundColor: COLORS.BORDER_LIGHT, borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  modalScrollBody: { flexShrink: 1, marginBottom: 16 },

  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_SECONDARY, textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  inputError: { borderColor: COLORS.ERROR_TEXT },
  inputMargin: { marginBottom: 12 },
  
  errorText: { color: COLORS.ERROR_TEXT, fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },

  rolesBox: { backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 16, padding: 16, marginBottom: 24 },
  credentialsBox: { backgroundColor: COLORS.BG_MAIN, padding: 16, marginBottom: 16, borderRadius: 16 },
  credentialsTitle: { fontSize: 12, fontWeight: 'bold', color: COLORS.PRIMARY, marginBottom: 12 },
  
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  switchLabelBox: { flexDirection: 'row', alignItems: 'center' },
  switchLabelText: { fontSize: 15, fontWeight: '600', color: COLORS.TEXT_SECONDARY },

  instrumentGroup: { marginTop: 16 },
  instrumentLabel: { fontSize: 10 },
  instrumentInput: { flex: 1, paddingVertical: 8, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600', borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 8, paddingHorizontal: 12 },

  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  dropdownInner: { flexDirection: 'row', alignItems: 'center' },
  placeholderText: { color: COLORS.TEXT_MUTED, paddingVertical: 0 },
  dropdownMenu: { width: '80%', backgroundColor: COLORS.BG_SURFACE, borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  dropdownItemSelected: { backgroundColor: COLORS.PRIMARY_LIGHT },
  dropdownItemText: { fontSize: 15, color: COLORS.TEXT_SECONDARY, fontWeight: '500' },
  dropdownItemSelectedText: { color: COLORS.PRIMARY, fontWeight: 'bold' },
  emptyCoroText: { padding: 20, textAlign: 'center', color: COLORS.TEXT_MUTED },
});