/**
 * @file MembersView.tsx
 * @description Vista principal para la gestión del directorio de integrantes.
 * Permite buscar, filtrar, agregar, editar y eliminar miembros del coro.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useMemo, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, Platform, 
  Modal, TextInput, Switch, KeyboardAvoidingView, ScrollView 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { FilterChip } from '../../../components/FilterChip';
import { CustomButton } from '../../../components/CustomButton';
import { User } from '../../../models/types'; 
import { LoadingModal } from '../../../components/LoadingModal';
import { ConfirmModal } from '../../../components/ConfirmModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
// Configuración de validación Zod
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

export type MemberFormData = z.infer<typeof memberSchema>;

// Constantes inmutables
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
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#94a3b8',
  TEXT_SECONDARY: '#475569',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  BORDER: '#e2e8f0',
  BORDER_LIGHT: '#f1f5f9',
  BORDER_CHECKBOX: '#cbd5e1',
  ERROR_TEXT: '#ef4444',
  ERROR_BG: '#fef2f2',
  OVERLAY: 'rgba(15, 23, 42, 0.6)',
  TAGS: {
    MUSICIAN_BG: '#f0fdf4',
    MUSICIAN_BORDER: '#a2d29f',
    MUSICIAN_TEXT: '#16a34a',
    SINGER_BG: '#faf5ff',
    SINGER_BORDER: '#cbb6e1',
    SINGER_TEXT: '#9333ea',
    DEFAULT_BG: '#f1f5f9',
    AVATAR_BG: '#10b981',
  }
} as const;

const MESSAGES = {
  LOADING: 'Cargando integrantes...',
  DELETE_TITLE: 'Eliminar',
  DELETE_BODY: '¿Deseas deshabilitar/eliminar a este integrante del coro?',
  DELETE_CONFIRM: 'Sí, eliminar',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/** Genera las iniciales para el avatar del usuario */
function getAvatarProps(nombre: string, apellido: string) {
  const initials = `${nombre?.charAt(0) || ''}${apellido ? apellido.charAt(0) : ''}`.toUpperCase();
  return { initials, bgColor: COLORS.TAGS.AVATAR_BG }; 
}

/** Formatea objeto Date nativo a string DD/MM/YYYY */
function formatSelectedDate(date: Date): string {
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

/**
 * Hook para la gestión del retardo inicial simulado y recarga de sesión.
 */
function useMembersLoader(reloadSession?: () => Promise<void>) {
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const loadData = async () => {
        setIsLoading(true);
        if (reloadSession) await reloadSession();
        setTimeout(() => {
          if (isActive) setIsLoading(false);
        }, 500);
      };
      loadData();
      return () => { isActive = false; };
    }, [reloadSession])
  );

  return isLoading;
}

/**
 * Hook para manejar la lógica de filtrado de usuarios por rol y coro.
 */
function useMembersFilters(allUsers: User[], allCoros: any[]) {
  // 👇 CORRECCIÓN: Tipado explícito <string> para evitar error de superposición
  const [activeFilter, setActiveFilter] = useState<string>(ROLES.ALL);

  const filters = useMemo(() => {
    const baseFilters = [ROLES.ALL, ROLES.SINGERS, ROLES.MUSICIANS];
    const churchFilters = allCoros.map(i => i.nombre);
    return [...baseFilters, ...churchFilters];
  }, [allCoros]);

  const filteredUsers = useMemo(() => {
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

/** Hook para gestionar la paginación local de la lista. */
function useMembersPagination(filteredUsers: User[], resetDependency: any) {
  // 👇 CORRECCIÓN: Tipado explícito <number> para evitar el error de SetStateAction<1>
  const [currentPage, setCurrentPage] = useState<number>(PAGINATION_CONFIG.INITIAL_PAGE);

  React.useEffect(() => {
    setCurrentPage(PAGINATION_CONFIG.INITIAL_PAGE);
  }, [resetDependency]);

  const totalPages = Math.ceil(filteredUsers.length / PAGINATION_CONFIG.ITEMS_PER_PAGE) || 1;
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * PAGINATION_CONFIG.ITEMS_PER_PAGE, 
    currentPage * PAGINATION_CONFIG.ITEMS_PER_PAGE
  );

  const goNext = () => setCurrentPage(p => Math.min(p + 1, totalPages));
  const goPrev = () => setCurrentPage(p => Math.max(p - 1, 1));

  return { currentPage, totalPages, paginatedUsers, goNext, goPrev };
}

/**
 * Hook orquestador del CRUD (Alta, Baja, Modificación) a través de RHF.
 */
function useMemberForm(addUser: any, updateUser: any) {
  const [isModalVisible, setModalVisible] = useState(false);
  const [memberToEdit, setMemberToEdit] = useState<User | null>(null);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [dateObj, setDateObj] = useState(new Date(2000, 0, 1));

  const form = useForm<MemberFormData>({
    resolver: zodResolver(memberSchema), 
    mode: 'onChange',
    defaultValues: { 
      nombreCompleto: '', fecha_nacimiento: '', es_cantante: false, 
      es_musico: false, instrumento: '', coro: '', correo: '', password: '' 
    }
  });

  const handleOpenNew = () => {
    setMemberToEdit(null); 
    setDateObj(new Date(2000, 0, 1)); 
    setIsReadOnly(false);
    form.reset({ 
      nombreCompleto: '', fecha_nacimiento: '', es_cantante: false, 
      es_musico: false, instrumento: '', coro: '', correo: '', password: '' 
    });
    setModalVisible(true);
  };

  const handleOpenEdit = (user: User) => {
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
  };

  const onSubmit = async (data: MemberFormData) => {
    const [nombre, ...apellidos] = data.nombreCompleto.trim().split(' ');
    const [dia, mes, anio] = data.fecha_nacimiento.split('/');
    const fechaDB = `${anio}-${mes}-${dia}`;

    let rolCalculadoText = 'Ninguno';
    if(data.es_cantante && data.es_musico) rolCalculadoText = 'Músico y Cantante';
    else if(data.es_cantante) rolCalculadoText = 'Cantante';
    else if(data.es_musico) rolCalculadoText = 'Músico';

    const userPayload: Partial<User> = {
      nombre: nombre || '', 
      apellido: apellidos.join(' ') || '', 
      fecha_nacimiento: fechaDB,
      es_cantante: data.es_cantante, 
      es_musico: data.es_musico,
      rol_calculado: rolCalculadoText as any, // aserción temporal si el tipo es literal
      instrumento: data.es_musico ? data.instrumento : null,
      coro: data.coro || null,
      correo: data.correo || undefined, // undefined en lugar de null para validaciones estrictas
      password: data.password || undefined
    };

    if (memberToEdit) await updateUser(memberToEdit.id, userPayload);
    else await addUser(userPayload);
    
    setModalVisible(false); 
    form.reset();
  };

  return { 
    isModalVisible, setModalVisible, 
    memberToEdit, isReadOnly, setIsReadOnly, 
    dateObj, setDateObj, 
    form, handleOpenNew, handleOpenEdit, onSubmit 
  };
}

/**
 * Subcomponente puro: Tarjeta visual de un integrante en la lista.
 */
function MemberCard({ 
  user, 
  onPress, 
  onOptionsPress 
}: { 
  user: User, 
  onPress: () => void, 
  onOptionsPress: (u: User) => void 
}) {
  const { initials, bgColor } = getAvatarProps(user.nombre, user.apellido);

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={onPress}>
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

      <TouchableOpacity style={styles.dotsBtn} onPress={(e) => { e.stopPropagation(); onOptionsPress(user); }}>
        <Ionicons name="ellipsis-vertical" size={20} color={COLORS.TEXT_MUTED} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function MembersView() {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation<NavigationProp<any>>();
  const insets = useSafeAreaInsets(); 
  
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCoroModal, setShowCoroModal] = useState(false); 
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<User | null>(null);

  // B. Orquestación / Hooks de Dominio
  const { state, addUser, updateUser, deleteUser, reloadSession } = useCoroContext(); 
  const allUsers = state?.users || [];
  const allCoros = state?.coros || []; 

  const isLoading = useMembersLoader(reloadSession);
  
  const { activeFilter, setActiveFilter, filters, filteredUsers } = useMembersFilters(allUsers, allCoros);
  const { currentPage, totalPages, paginatedUsers, goNext, goPrev } = useMembersPagination(filteredUsers, activeFilter);

  const { 
    isModalVisible, setModalVisible, 
    memberToEdit, isReadOnly, setIsReadOnly, 
    dateObj, setDateObj, 
    form, handleOpenNew, handleOpenEdit, onSubmit 
  } = useMemberForm(addUser, updateUser);

  const { control, handleSubmit, watch, formState: { errors, isValid, isDirty } } = form;
  const watchMusico = watch('es_musico');

  // C. Orquestación de Eventos (Handlers)
  const executeDelete = () => {
    if (memberToDelete) {
      deleteUser(memberToDelete.id);
      setMemberToDelete(null);
    }
    setIsDeleteModalVisible(false);
  };

  const showOptions = (user: User) => {
    setMemberToDelete(user);
    setIsDeleteModalVisible(true);
  };

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Utilizamos el componente global LoadingModal en lugar de un render condicional completo
  // para evitar problemas de re-renderizado de la vista de navegación base.

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message={MESSAGES.LOADING} />

      {/* Modal de Eliminación */}
      <ConfirmModal 
        visible={isDeleteModalVisible}
        title={memberToDelete ? `${memberToDelete.nombre} ${memberToDelete.apellido}` : MESSAGES.DELETE_TITLE}
        message={MESSAGES.DELETE_BODY}
        confirmText={MESSAGES.DELETE_CONFIRM}
        onCancel={() => setIsDeleteModalVisible(false)}
        onConfirm={executeDelete}
      />

      {/* Header Principal */}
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

        {/* Scroll de Filtros Horizontales */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
          {filters.map((filter) => (
            <FilterChip 
              key={filter} 
              label={filter} 
              isActive={activeFilter === filter} 
              onPress={() => setActiveFilter(filter)} 
            />
          ))}
        </ScrollView>
      </View>

      {/* Lista Paginada de Miembros */}
      <FlatList 
        data={paginatedUsers} 
        keyExtractor={(item) => item.id} 
        renderItem={({ item }) => (
          <MemberCard user={item} onPress={() => handleOpenEdit(item)} onOptionsPress={showOptions} />
        )}
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
      />

      {/* Barra de Paginación */}
      <View style={[styles.paginationBar, { paddingBottom: Math.max(insets.bottom + 10, 50) }]}>
        <TouchableOpacity 
          style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]} 
          disabled={currentPage === 1}
          onPress={goPrev}
        >
          <Text style={[styles.pageBtnText, currentPage === 1 && { color: COLORS.TEXT_MUTED }]}>Anterior</Text>
        </TouchableOpacity>
        
        <Text style={styles.pageInfoText}>Página {currentPage} de {totalPages}</Text>
        
        <TouchableOpacity 
          style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]} 
          disabled={currentPage === totalPages}
          onPress={goNext}
        >
          <Text style={[styles.pageBtnText, currentPage === totalPages && { color: COLORS.TEXT_MUTED }]}>Siguiente</Text>
        </TouchableOpacity>
      </View>

      {/* Botón FAB Global para Crear */}
      <TouchableOpacity 
        style={[styles.fabContainer, { bottom: insets.bottom + 70 }]} 
        activeOpacity={0.9} 
        onPress={handleOpenNew}
      >
        <View style={styles.fab}>
          <Feather name="plus" size={32} color={COLORS.TEXT_LIGHT} />
        </View>
      </TouchableOpacity>

      {/* Modal de Creación / Edición Completo */}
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
                
                {/* Campos Básicos */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>NOMBRE Y APELLIDO</Text>
                  <Controller control={control} name="nombreCompleto" render={({ field: { onChange, value } }) => (
                    <View style={[styles.inputWithIcon, errors.nombreCompleto && styles.inputError]}>
                      <Ionicons name="person-outline" size={18} color={COLORS.TEXT_MUTED} style={styles.iconMarginRight} />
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
                          <Text style={[styles.inputBorderLess, !value && styles.placeholderText]}>
                            {value || 'Seleccionar coro...'}
                          </Text>
                        </View>
                        <Ionicons name="chevron-down" size={18} color={COLORS.TEXT_MUTED} />
                      </TouchableOpacity>

                      {/* Sub-modal Selección de Coro */}
                      <Modal visible={showCoroModal} transparent animationType="fade">
                        <TouchableOpacity style={styles.modalOverlayCoro} activeOpacity={1} onPress={() => setShowCoroModal(false)}>
                          <View style={styles.dropdownMenu}>
                            {allCoros.length === 0 ? (
                              <Text style={styles.emptyCoroText}>No hay coros creados.</Text>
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

                {/* Bloque: Credenciales de Acceso */}
                <View style={styles.credentialsBox}>
                  <Text style={styles.credentialsTitle}>CREDENCIALES DE ACCESO</Text>
                  
                  <Text style={styles.label}>CORREO ELECTRÓNICO</Text>
                  <Controller control={control} name="correo" render={({ field: { onChange, value } }) => (
                    <TextInput style={[styles.input, styles.inputMargin]} placeholder="ejemplo@corosync.com" autoCapitalize="none" keyboardType="email-address" value={value} onChangeText={onChange} />
                  )}/>

                  <Text style={styles.label}>CONTRASEÑA TEMPORAL</Text>
                  <Controller control={control} name="password" render={({ field: { onChange, value } }) => (
                    <TextInput style={styles.input} placeholder="Mínimo 6 caracteres" value={value} onChangeText={onChange} />
                  )}/>
                </View>

                {/* Bloque: Roles Musicales */}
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
                          <TextInput style={styles.instrumentInput} placeholder="Ej. Guitarra" value={value} onChangeText={onChange} />
                      )}/>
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