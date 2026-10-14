/**
 * @file NewEventView.tsx
 * @description Pantalla para la creación y edición de eventos del coro. 
 * Gestiona el formulario completo, asignación de integrantes, repertorio y notificaciones.
 * Implementa validaciones y saneamiento de entrada según ASVS V1.3.3 y V2.2.1.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useMemo, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, ScrollView, 
  StyleSheet, Alert, Platform, Modal, KeyboardAvoidingView, Switch 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigation, useRoute, RouteProp, NavigationProp } from '@react-navigation/native'; 
import DateTimePicker from '@react-native-community/datetimepicker'; 
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { TipoEvento, Coro, CoroEvent, TiempoLiturgico, User, Song } from '../../../models/types';
import { useCoroContext } from '../../../context/CoroContext'; 
import { CustomButton } from '../../../components/CustomButton';
import { EmailManagerModal } from '../../../components/EmailManagerModal'; 

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface NewEventRouteParams {
  eventoToEdit?: CoroEvent;
}

export interface CoroWithEmails extends Coro {
  correosNotificacion?: string[];
}

interface TempStates {
  coro: string;
  tiempo: string;
  members: string[];
  songs: string[];
}

type ModalKeys = 'datePicker' | 'timePicker' | 'tiempo' | 'coro' | 'members' | 'songs' | 'emailManager';

const MESSAGES = {
  SAVE_SUCCESS: 'Evento guardado.',
  UPDATE_SUCCESS: 'Evento actualizado.',
  SAVE_ERROR: 'Hubo un problema guardando el evento.',
  NO_EMAILS_TITLE: 'Faltan destinatarios',
  NO_EMAILS_BODY: 'Este coro no tiene correos asignados. Para encender esta opción, primero debes agregar al menos un correo.',
  ERROR_TITLE: 'Error',
  ERROR_UPDATE_EMAILS: 'No se pudieron actualizar los correos.',
  SUCCESS_TITLE: 'Éxito',
  PLACEHOLDER_TITLE: 'Ej. Misa Dominical',
  PLACEHOLDER_DATE: 'dd/mm/aaaa',
  PLACEHOLDER_TIME: '--:--',
  PLACEHOLDER_CORO: 'Seleccionar coro...',
  PLACEHOLDER_DESC: 'Ej. Traer guitarras afinadas...',
  EMPTY_COROS: 'No hay coros creados.',
  EMPTY_MEMBERS: 'No hay integrantes en este coro.',
  EMPTY_SONGS: 'No tienes canciones. Créalas en Repertorio.',
} as const;

// ASVS V2.2.1: Agregados límites máximos estrictos para evitar abusos de payload
const eventSchema = z.object({
  titulo: z.string().min(4, 'Mínimo 4 caracteres').max(60, 'Máximo 60 caracteres'),
  fecha: z.string().regex(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/, 'Usa formato DD/MM/AAAA'),
  hora: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Usa formato HH:MM'),
  coro: z.string().min(3, 'El coro es obligatorio').max(100, 'Nombre muy largo'),
  descripcion: z.string().max(500, 'Máximo 500 caracteres permitidos').optional(), 
  tipo: z.enum(['Misa', 'Ensayo', 'Retiro']),
  tiempo_liturgico: z.string().optional(),
  convocados: z.array(z.string()).optional(),
  setlist: z.array(z.string()).optional(),
  notificar_autoridad: z.boolean().optional() 
});

export type EventFormData = z.infer<typeof eventSchema>;

const EVENT_OPTIONS: TipoEvento[] = ['Misa', 'Ensayo', 'Retiro'];

const LITURGICAL_OPTIONS = [
  { label: 'Tiempo Ordinario', value: 'ordinario' }, 
  { label: 'Cuaresma', value: 'cuaresma' },
  { label: 'Semana Santa', value: 'semana_santa' }, 
  { label: 'Pascua', value: 'pascua' },
  { label: 'Pentecostés', value: 'pentecostes' }, 
  { label: 'Adviento', value: 'adviento' },
  { label: 'Navidad', value: 'navidad' }, 
  { label: 'Epifanía', value: 'epifania' }
] as const;

const COLORS = {
  PRIMARY: '#2563eb', 
  PRIMARY_LIGHT: '#eff6ff', 
  PRIMARY_BORDER: '#bfdbfe',
  MISA: '#2563eb', 
  ENSAYO: '#9333ea', 
  RETIRO: '#d97706',
  TEXT_MAIN: '#1e293b', 
  TEXT_MUTED: '#94a3b8', 
  TEXT_SECONDARY: '#64748b', 
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc', 
  BG_SURFACE: '#ffffff', 
  BG_MUTED: '#f1f5f9',
  BORDER: '#e2e8f0', 
  ERROR_TEXT: '#ef4444', 
  ERROR_BG: '#fef2f2',
  OVERLAY: 'rgba(0,0,0,0.3)',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/** 
 * ASVS V1.3.3: Saneamiento de Entrada 
 * Elimina caracteres peligrosos para prevenir inyecciones XSS básicas 
 * en caso de que la data sea consumida luego por una web.
 */
function sanitizeText(input?: string): string {
  if (!input) return '';
  return input.replace(/[<>]/g, '').trim(); 
}

function formatSelectedDate(date: Date): string {
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${d}/${m}/${date.getFullYear()}`;
}

function formatSelectedTime(date: Date): string {
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

function getAvatarInitials(nombre: string, apellido?: string): string {
  return `${nombre?.charAt(0) || ''}${apellido ? apellido.charAt(0) : ''}`.toUpperCase();
}

function getSemanticColor(tipo: string): string {
  if (tipo === 'Misa') return COLORS.MISA; 
  if (tipo === 'Ensayo') return COLORS.ENSAYO; 
  return COLORS.RETIRO; 
}

/**
 * Hook principal que orquesta la lógica de negocio, validaciones y estado local
 * de la vista del Evento.
 */
function useEventFormManager(eventoToEdit?: CoroEvent) {
  const { addEvent, updateEvent, updateCoro, state, role } = useCoroContext();
  const navigation = useNavigation<NavigationProp<any>>();

  const allCoros = (state?.coros || []) as CoroWithEmails[];
  const allUsers = (state?.users || []) as User[];
  const allSongs = (state?.songs || []) as Song[];

  const isEditing = !!eventoToEdit;
  const [isReadOnly, setIsReadOnly] = useState(isEditing || role === 'integrante');

  // Inicialización de Fecha
  let initialDate = new Date();
  if (isEditing && eventoToEdit?.fecha) {
    const [year, month, day] = eventoToEdit.fecha.split('-');
    initialDate = new Date(Number(year), Number(month) - 1, Number(day));
  }
  const [dateObj, setDateObj] = useState(initialDate);

  // Estados de Modales y Temporales
  const [modals, setModals] = useState<Record<ModalKeys, boolean>>({
    datePicker: false, timePicker: false, tiempo: false,
    coro: false, members: false, songs: false, emailManager: false,
  });

  const toggleModal = (key: ModalKeys, value: boolean) => {
    setModals(prev => ({ ...prev, [key]: value }));
  };

  const [tempStates, setTempStates] = useState<TempStates>({
    coro: '', tiempo: '', members: [], songs: [],
  });

  const updateTempState = <K extends keyof TempStates>(key: K, value: TempStates[K]) => {
    setTempStates(prev => ({ ...prev, [key]: value }));
  };

  // Configuración de RHF
  const defaultValues: EventFormData = isEditing && eventoToEdit ? {
    titulo: eventoToEdit.titulo, 
    fecha: eventoToEdit.fecha ? eventoToEdit.fecha.split('-').reverse().join('/') : '',
    hora: eventoToEdit.hora, 
    coro: eventoToEdit.coro || '', 
    descripcion: eventoToEdit.descripcion || '', 
    tipo: eventoToEdit.tipo || 'Misa', 
    tiempo_liturgico: eventoToEdit.tiempo_liturgico || '',
    convocados: eventoToEdit.convocados || [], 
    setlist: eventoToEdit.setlist || [],
    notificar_autoridad: false
  } : {
    titulo: '', fecha: '', hora: '', coro: '', descripcion: '', tipo: 'Misa', 
    tiempo_liturgico: 'ordinario', convocados: [], setlist: [], notificar_autoridad: false
  };

  const form = useForm<EventFormData>({
    resolver: zodResolver(eventSchema), 
    mode: 'onChange', 
    defaultValues
  });

  const { watch, setValue, reset } = form;

  const coroNombreSeleccionado = watch('coro');
  const convocadosWatch = watch('convocados') || [];
  const setlistWatch = watch('setlist') || [];
  const isSwitchOn = watch('notificar_autoridad');

  // Relaciones Computadas
  const coroObjSeleccionado = useMemo(() => {
    return allCoros.find(c => c.nombre === coroNombreSeleccionado) || null;
  }, [allCoros, coroNombreSeleccionado]);

  const correosDelCoro = coroObjSeleccionado?.correosNotificacion || [];
  const tieneCorreosConfigurados = correosDelCoro.length > 0;

  const availableMembers = useMemo(() => {
    if (!coroNombreSeleccionado) return allUsers;
    return allUsers.filter(u => u.coro === coroNombreSeleccionado);
  }, [allUsers, coroNombreSeleccionado]);

  const validConvocados = useMemo(() => {
    return convocadosWatch.filter(id => availableMembers.some(u => u.id === id));
  }, [convocadosWatch, availableMembers]);

  // Reglas de Negocio
  useEffect(() => {
    if (!tieneCorreosConfigurados && isSwitchOn) {
      setValue('notificar_autoridad', false);
    }
  }, [tieneCorreosConfigurados, coroNombreSeleccionado, isSwitchOn, setValue]);

  // Handlers Principales
  const onSubmit = async (data: EventFormData) => { 
    try {
      const [dia, mes, anio] = data.fecha.split('/');
      const fechaDB = `${anio}-${mes}-${dia}`;
      const convocadosLimpios = (data.convocados || []).filter(id => availableMembers.some(u => u.id === id));

      const eventoPayload: Partial<CoroEvent> = {
        titulo: sanitizeText(data.titulo), 
        fecha: fechaDB, 
        hora: data.hora, 
        coro: data.coro, 
        descripcion: sanitizeText(data.descripcion), 
        tipo: data.tipo,
        convocados: convocadosLimpios, 
        setlist: data.setlist || [],
        notificarAutoridad: data.notificar_autoridad, 
        destinatariosNotificacion: data.notificar_autoridad ? correosDelCoro : [],
        notificacionEnviada: false,
        tiempo_liturgico: (data.tiempo_liturgico as TiempoLiturgico) || null,
      };

      if (isEditing && eventoToEdit) {
        await updateEvent(eventoToEdit.id, eventoPayload);
      } else {
        eventoPayload.createdAt = new Date().toISOString();
        await addEvent(eventoPayload as Omit<CoroEvent, 'id'>);
      }

      Alert.alert(MESSAGES.SUCCESS_TITLE, isEditing ? MESSAGES.UPDATE_SUCCESS : MESSAGES.SAVE_SUCCESS, [
        { text: 'OK', onPress: () => { reset(); navigation.goBack(); } }
      ]);
    } catch (error) { 
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.SAVE_ERROR); 
    }
  };

  const handleSaveEmailsInSitu = async (updatedEmails: string[]) => {
    if (!coroObjSeleccionado) return;
    try {
      await updateCoro(coroObjSeleccionado.id, {
        ...coroObjSeleccionado,
        correosNotificacion: updatedEmails,
      } as CoroWithEmails);
      toggleModal('emailManager', false);
      if(updatedEmails.length > 0) setValue('notificar_autoridad', true, { shouldDirty: true });
    } catch (error) {
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_UPDATE_EMAILS);
    }
  };

  const interceptMissingEmails = () => {
    Alert.alert(MESSAGES.NO_EMAILS_TITLE, MESSAGES.NO_EMAILS_BODY, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Añadir correo ahora', onPress: () => toggleModal('emailManager', true) }
    ]);
  };

  return {
    form, role, navigation, allCoros, allSongs, allUsers,
    isEditing, isReadOnly, setIsReadOnly,
    modals, toggleModal, tempStates, updateTempState,
    dateObj, setDateObj, coroObjSeleccionado, tieneCorreosConfigurados, correosDelCoro,
    availableMembers, validConvocados, setlistWatch,
    onSubmit, handleSaveEmailsInSitu, interceptMissingEmails
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function NewEventView() {
  // A. Estado de Interfaz (Local)
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<Record<string, NewEventRouteParams>, string>>();
  const { eventoToEdit } = route.params || {};

  // B. Orquestación / Hooks de Dominio
  const {
   form: { control, handleSubmit, setValue, watch, formState: { errors, isValid, isDirty } },
    role, navigation, allCoros, allSongs, allUsers,
    isEditing, isReadOnly, setIsReadOnly,
    modals, toggleModal, tempStates, updateTempState,
    dateObj, setDateObj, coroObjSeleccionado, tieneCorreosConfigurados, correosDelCoro,
    availableMembers, validConvocados, setlistWatch,
    onSubmit, handleSaveEmailsInSitu, interceptMissingEmails
  } = useEventFormManager(eventoToEdit);

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flexOne} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={20} color={COLORS.TEXT_SECONDARY} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>
                {isEditing ? (isReadOnly ? 'Detalles del Evento' : 'Editar Evento') : 'Nuevo Evento'}
              </Text>
              <Text style={styles.headerSubtitle}>Planificación de Calendario</Text>
            </View>
          </View>
        </View>

        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View pointerEvents={isReadOnly ? 'none' : 'auto'} style={{ opacity: isReadOnly ? 0.9 : 1 }}>
            
            {/* BLOQUE 1: DATOS BÁSICOS */}
            <View style={styles.card}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>TÍTULO DEL EVENTO</Text>
                <Controller control={control} name="titulo" render={({ field: { onChange, value } }) => (
                  <TextInput 
                    style={[styles.input, errors.titulo && styles.inputError]} 
                    placeholder={MESSAGES.PLACEHOLDER_TITLE} 
                    placeholderTextColor={COLORS.TEXT_MUTED} 
                    value={value} 
                    onChangeText={onChange} 
                    maxLength={60} 
                  />
                )} />
                {errors.titulo && <Text style={styles.errorText}>{errors.titulo.message}</Text>}
              </View>

              <View style={[styles.row, { marginBottom: 16 }]}>
                <View style={styles.flexItemWithMargin}>
                  <Controller control={control} name="fecha" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={[styles.inputWithIcon, errors.fecha && styles.inputError]} onPress={() => toggleModal('datePicker', true)}>
                        <Text style={[styles.inputBorderLess, !value && { color: COLORS.TEXT_MUTED }]}>{value || MESSAGES.PLACEHOLDER_DATE}</Text>
                        <Ionicons name="calendar-outline" size={18} color={COLORS.TEXT_MUTED} />
                      </TouchableOpacity>
                      {modals.datePicker && (
                        <DateTimePicker 
                          value={dateObj} mode="date" display="default" 
                          onChange={(_, selectedDate) => { 
                            toggleModal('datePicker', false); 
                            if (selectedDate) { setDateObj(selectedDate); onChange(formatSelectedDate(selectedDate)); } 
                          }} 
                        />
                      )}
                    </>
                  )} />
                </View>
                
                <View style={styles.flexOne}>
                  <Controller control={control} name="hora" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={[styles.inputWithIcon, errors.hora && styles.inputError]} onPress={() => toggleModal('timePicker', true)}>
                        <Text style={[styles.inputBorderLess, !value && { color: COLORS.TEXT_MUTED }]}>{value || MESSAGES.PLACEHOLDER_TIME}</Text>
                        <Ionicons name="time-outline" size={18} color={COLORS.TEXT_MUTED} />
                      </TouchableOpacity>
                      {modals.timePicker && (
                        <DateTimePicker 
                          value={dateObj} mode="time" display="default" 
                          onChange={(_, selectedDate) => { 
                            toggleModal('timePicker', false); 
                            if (selectedDate) { setDateObj(selectedDate); onChange(formatSelectedTime(selectedDate)); } 
                          }} 
                        />
                      )}
                    </>
                  )} />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CORO ASIGNADO</Text>
                <Controller control={control} name="coro" render={({ field: { onChange, value } }) => (
                  <TouchableOpacity style={[styles.dropdownButton, errors.coro && styles.inputError]} onPress={() => { updateTempState('coro', value || ''); toggleModal('coro', true); }}>
                    <View style={styles.dropdownInner}>
                      <Ionicons name="people-outline" size={18} color={COLORS.TEXT_MUTED} style={styles.iconRight} />
                      <Text style={[styles.inputBorderLess, !value && styles.placeholderText]}>{value || MESSAGES.PLACEHOLDER_CORO}</Text>
                    </View>
                    <Ionicons name="chevron-down" size={18} color={COLORS.TEXT_MUTED} />
                  </TouchableOpacity>
                )} />
                {errors.coro && <Text style={styles.errorText}>{errors.coro.message}</Text>}
              </View>

              {/* NOTIFICACIONES A LA PARROQUIA */}
              {coroObjSeleccionado && (
                <View style={styles.switchContainer}>
                  <View style={styles.switchTextCol}>
                    <View style={styles.switchTitleRow}>
                      <Ionicons name="notifications" size={14} color={COLORS.TEXT_MAIN} style={styles.iconRight} />
                      <Text style={styles.switchTitle}>Notificar a la parroquia</Text>
                    </View>
                    <Text style={styles.switchSubtitle}>
                      {tieneCorreosConfigurados ? `${correosDelCoro.length} destinatario(s) configurado(s)` : MESSAGES.NO_EMAILS_BODY}
                    </Text>
                  </View>
                  
                  <View style={styles.switchActionCol}>
                    <Controller control={control} name="notificar_autoridad" render={({ field: { onChange, value } }) => (
                      <View style={styles.switchRelativeBlock}>
                        <Switch
                          trackColor={{ false: COLORS.BORDER, true: COLORS.PRIMARY_BORDER }}
                          thumbColor={value ? COLORS.PRIMARY : '#f4f3f4'}
                          ios_backgroundColor={COLORS.BORDER}
                          onValueChange={onChange}
                          value={value}
                          disabled={!tieneCorreosConfigurados} 
                        />
                        {!tieneCorreosConfigurados && (
                          <TouchableOpacity 
                            style={styles.switchInterceptorBlock} 
                            activeOpacity={1}
                            onPress={interceptMissingEmails}
                          />
                        )}
                      </View>
                    )} />
                  </View>
                </View>
              )}

              <View style={[styles.inputGroup, styles.marginTop16]}>
                <Text style={styles.label}>DESCRIPCIÓN Y NOTAS</Text>
                <Controller control={control} name="descripcion" render={({ field: { onChange, value } }) => (
                  <TextInput 
                    style={styles.textArea} placeholder={MESSAGES.PLACEHOLDER_DESC} 
                    placeholderTextColor={COLORS.TEXT_MUTED} value={value} 
                    onChangeText={onChange} multiline={true} numberOfLines={4} 
                    maxLength={500}
                  />
                )} />
                {errors.descripcion && <Text style={styles.errorText}>{errors.descripcion.message}</Text>}
              </View>
            </View>

            {/* BLOQUE 2: ASIGNACIONES Y REPERTORIO */}
            <View style={styles.card}>
              <View style={styles.cardHeaderTitle}>
                <Ionicons name="person-outline" size={18} color={COLORS.TEXT_MAIN} style={styles.iconRight} />
                <Text style={styles.cardHeaderTitleText}>Asignaciones</Text>
              </View>

              <View style={styles.inputGroup}>
                <View style={styles.rowLabelBetween}>
                  <Text style={styles.label}>INTEGRANTES CONVOCADOS</Text>
                  {validConvocados.length > 0 && <Text style={styles.counterTextBlue}>{validConvocados.length} seleccionados</Text>}
                </View>
                
                <Controller control={control} name="convocados" render={({ field: { onChange, value } }) => (
                  <View style={styles.avatarRow}>
                    {validConvocados.slice(0, 5).map((id, index) => {
                      const user = allUsers.find(u => u.id === id);
                      if (!user) return null;
                      const avatarColors = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6'];
                      return (
                        <View key={id} style={[styles.overlapAvatar, {backgroundColor: avatarColors[index % avatarColors.length], left: index * -10, zIndex: 5 - index}]}>
                          <Text style={styles.avatarText}>{getAvatarInitials(user.nombre, user.apellido)}</Text>
                        </View>
                      );
                    })}
                    <TouchableOpacity 
                      style={[styles.overlapAddBtn, {left: validConvocados.length > 0 ? (Math.min(validConvocados.length, 5) * -10) : 0}]} 
                      onPress={() => { updateTempState('members', value || []); toggleModal('members', true); }}
                    >
                      <Ionicons name="add" size={20} color={COLORS.TEXT_MUTED} />
                    </TouchableOpacity>
                  </View>
                )} />
              </View>

              <View style={[styles.inputGroup, styles.marginTop16]}>
                <View style={styles.rowLabelBetween}>
                  <Text style={styles.label}>REPERTORIO (CANCIONES)</Text>
                  {setlistWatch.length > 0 && <Text style={styles.counterTextPurple}>{setlistWatch.length} temas</Text>}
                </View>

                <Controller control={control} name="setlist" render={({ field: { onChange, value } }) => {
                  const seleccionesFinales = value || [];
                  return (
                    <View style={styles.gap8}>
                      {seleccionesFinales.map((songId) => {
                        const song = allSongs.find(s => s.id === songId);
                        if(!song) return null;
                        return (
                          <View key={songId} style={styles.songPill}>
                            <View style={styles.songPillLeft}>
                              <Ionicons name="musical-notes" size={16} color={COLORS.TEXT_MUTED} style={styles.iconRight} />
                              <Text style={styles.songPillText}>{song.titulo}</Text>
                            </View>
                            <TouchableOpacity onPress={() => onChange(seleccionesFinales.filter(id => id !== songId))}>
                              <Ionicons name="close" size={18} color={COLORS.TEXT_MUTED} />
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                      <TouchableOpacity style={styles.addSongBtn} onPress={() => { updateTempState('songs', seleccionesFinales); toggleModal('songs', true); }}>
                        <Text style={styles.addSongBtnText}>+ Agregar Canción</Text>
                      </TouchableOpacity>
                    </View>
                  );
                }}/>
              </View>
            </View>

            {/* BLOQUE 3: CONTEXTO LITÚRGICO */}
            <View style={styles.card}>
              <View style={styles.cardHeaderTitle}>
                <Ionicons name="business-outline" size={18} color={COLORS.TEXT_MAIN} style={styles.iconRight} />
                <Text style={styles.cardHeaderTitleText}>Contexto Litúrgico</Text>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>TIEMPO (TEMPORADA)</Text>
                <Controller control={control} name="tiempo_liturgico" render={({ field: { onChange, value } }) => {
                  const selectedOption = LITURGICAL_OPTIONS.find(t => t.value === value);
                  return (
                    <TouchableOpacity style={styles.dropdownButton} onPress={() => { updateTempState('tiempo', value || ''); toggleModal('tiempo', true); }}>
                      <Text style={[styles.inputBorderLess, !value && styles.placeholderText]}>{selectedOption ? selectedOption.label : 'Seleccionar...'}</Text>
                      <Ionicons name="chevron-down" size={18} color={COLORS.TEXT_MUTED} />
                    </TouchableOpacity>
                  );
                }} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>TIPO DE EVENTO</Text>
                <Controller control={control} name="tipo" render={({ field: { onChange, value } }) => (
                  <View style={styles.segmentedControl}>
                    {EVENT_OPTIONS.map((opcion) => {
                      const isSelected = value === opcion;
                      return (
                        <TouchableOpacity key={opcion} onPress={() => onChange(opcion)} style={[styles.segmentBtn, isSelected && styles.segmentBtnSelected]}>
                          <Text style={[styles.segmentBtnText, isSelected && { color: getSemanticColor(opcion) }]}>{opcion}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )} />
              </View>
            </View>
                
          </View>
        </ScrollView>
                
        {/* BOTONERA INFERIOR FIJA */}
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
          {isReadOnly ? (
            role === 'director' ? (
              <CustomButton title="Editar Evento" variant="primary" onPress={() => setIsReadOnly(false)} style={styles.flexOne} />
            ) : (
              <CustomButton title="Cerrar" variant="secondary" onPress={() => navigation.goBack()} style={styles.flexOne} />
            )
          ) : (
            <>
              <CustomButton title="Cancelar" variant="secondary" onPress={() => { navigation.goBack(); }} style={styles.flexOne} />
              <CustomButton 
                title={isEditing ? "Guardar Cambios" : "Agendar Evento"} 
                variant="primary" 
                onPress={handleSubmit(onSubmit)} 
                disabled={!isValid || !isDirty} 
                style={styles.flexTwo} 
              />
            </>
          )}
        </View>

        {/* ============================================================================ */}
        {/* MODALES HOISTED AL ROOT DEL COMPONENTE */}
        {/* ============================================================================ */}

        <Modal visible={modals.coro} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.dropdownMenu, styles.modalSizeRestriction]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitleText}>Seleccionar Coro</Text>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                {allCoros.length === 0 ? (
                  <Text style={styles.modalEmptyText}>{MESSAGES.EMPTY_COROS}</Text>
                ) : (
                  allCoros.map((coro) => {
                    const isSelected = tempStates.coro === coro.nombre;
                    return (
                      <TouchableOpacity key={coro.id} style={styles.dropdownItemRow} onPress={() => updateTempState('coro', coro.nombre)}>
                        <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemSelectedText]}>{coro.nombre}</Text>
                        {isSelected && <Ionicons name="checkmark" size={18} color={COLORS.PRIMARY} />}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
              <View style={styles.modalFooter}>
                <CustomButton title="Cancelar" variant="secondary" onPress={() => toggleModal('coro', false)} style={styles.flexOne} />
                <CustomButton title="Guardar" variant="primary" onPress={() => { setValue('coro', tempStates.coro, {shouldDirty: true, shouldValidate: true}); toggleModal('coro', false); }} style={styles.flexOne} />
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={modals.tiempo} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.dropdownMenu, styles.modalSizeRestriction]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitleText}>Tiempo Litúrgico</Text>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                {LITURGICAL_OPTIONS.map((opt) => {
                  const isSelected = tempStates.tiempo === opt.value;
                  return (
                    <TouchableOpacity key={opt.value} style={styles.dropdownItemRow} onPress={() => updateTempState('tiempo', opt.value)}>
                      <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemSelectedText]}>{opt.label}</Text>
                      {isSelected && <Ionicons name="checkmark" size={18} color={COLORS.PRIMARY} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <View style={styles.modalFooter}>
                <CustomButton title="Cancelar" variant="secondary" onPress={() => toggleModal('tiempo', false)} style={styles.flexOne} />
                <CustomButton title="Guardar" variant="primary" onPress={() => { setValue('tiempo_liturgico', tempStates.tiempo, {shouldDirty: true}); toggleModal('tiempo', false); }} style={styles.flexOne} />
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={modals.members} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.dropdownMenu, styles.modalSizeRestriction]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitleText}>Seleccionar Integrantes</Text>
                <Text style={styles.modalSubtitleText}>Filtrado por: {watch('coro') || 'Todos los coros'}</Text>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                {availableMembers.length === 0 ? (
                  <Text style={styles.modalEmptyText}>{MESSAGES.EMPTY_MEMBERS}</Text>
                ) : (
                  availableMembers.map((user) => {
                    const isSelected = tempStates.members.includes(user.id);
                    return (
                      <TouchableOpacity 
                        key={user.id} 
                        style={styles.dropdownItemRow} 
                        onPress={() => {
                          if (isSelected) updateTempState('members', tempStates.members.filter(id => id !== user.id));
                          else updateTempState('members', [...tempStates.members, user.id]);
                        }}
                      >
                        <Text style={[styles.dropdownItemText, isSelected && styles.dropdownItemSelectedText]}>{user.nombre} {user.apellido}</Text>
                        {isSelected && <Ionicons name="checkmark" size={18} color={COLORS.PRIMARY} />}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
              <View style={styles.modalFooter}>
                <CustomButton title="Cancelar" variant="secondary" onPress={() => toggleModal('members', false)} style={styles.flexOne} />
                <CustomButton title="Guardar" variant="primary" onPress={() => { setValue('convocados', tempStates.members, {shouldDirty: true}); toggleModal('members', false); }} style={styles.flexOne} />
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={modals.songs} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.dropdownMenu, styles.modalSizeRestriction]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitleText}>Seleccionar Repertorio</Text>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                {allSongs.length === 0 ? (
                  <Text style={styles.modalEmptyText}>{MESSAGES.EMPTY_SONGS}</Text>
                ) : (
                  allSongs.map((song) => {
                    const isSelected = tempStates.songs.includes(song.id);
                    return (
                      <TouchableOpacity 
                        key={song.id} 
                        style={styles.dropdownItemRow} 
                        onPress={() => { 
                          if (isSelected) updateTempState('songs', tempStates.songs.filter(id => id !== song.id)); 
                          else updateTempState('songs', [...tempStates.songs, song.id]); 
                        }}
                      >
                        <Text style={[styles.dropdownItemText, isSelected && { color: COLORS.ENSAYO, fontWeight: 'bold' }]}>{song.titulo}</Text>
                        {isSelected && <Ionicons name="checkmark" size={18} color={COLORS.ENSAYO} />}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
              <View style={styles.modalFooter}>
                <CustomButton title="Cancelar" variant="secondary" onPress={() => toggleModal('songs', false)} style={styles.flexOne} />
                <CustomButton title="Guardar" variant="primary" onPress={() => { setValue('setlist', tempStates.songs, {shouldDirty: true}); toggleModal('songs', false); }} style={styles.flexOne} />
              </View>
            </View>
          </View>
        </Modal>

        {coroObjSeleccionado && (
          <EmailManagerModal
            visible={modals.emailManager}
            onClose={() => toggleModal('emailManager', false)}
            onSave={handleSaveEmailsInSitu}
            coroNombre={coroObjSeleccionado.nombre}
            initialEmails={coroObjSeleccionado.correosNotificacion || []}
          />
        )}

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  flexTwo: { flex: 2 },
  flexItemWithMargin: { flex: 1, marginRight: 12 },
  gap8: { gap: 8 },
  marginTop16: { marginTop: 16 },
  
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER, zIndex: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.BG_MUTED, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, fontWeight: '600', color: COLORS.TEXT_MUTED },
  
  mainScroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 130 },
  card: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 20, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: COLORS.BORDER, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeaderTitle: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BG_MUTED, paddingBottom: 12 },
  cardHeaderTitleText: { fontSize: 16, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowLabelBetween: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_SECONDARY, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  
  input: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  placeholderText: { color: COLORS.TEXT_MUTED, paddingVertical: 0 },
  textArea: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '500', minHeight: 100, textAlignVertical: 'top' }, 
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  dropdownInner: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  
  inputError: { borderColor: COLORS.ERROR_TEXT, backgroundColor: COLORS.ERROR_BG },
  errorText: { color: COLORS.ERROR_TEXT, fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  
  segmentedControl: { flexDirection: 'row', backgroundColor: COLORS.BG_MAIN, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: COLORS.BORDER },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnSelected: { backgroundColor: COLORS.BG_SURFACE, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.TEXT_SECONDARY },
  
  bottomBar: { flexDirection: 'row', padding: 16, backgroundColor: COLORS.BG_SURFACE, borderTopWidth: 1, borderTopColor: COLORS.BORDER, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 },
  
  avatarRow: { flexDirection: 'row', alignItems: 'center' },
  overlapAvatar: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: COLORS.BG_SURFACE, position: 'relative' },
  avatarText: { color: COLORS.TEXT_LIGHT, fontSize: 12, fontWeight: 'bold' },
  overlapAddBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: COLORS.BORDER, backgroundColor: COLORS.BG_MAIN, borderStyle: 'dashed', position: 'relative' },
  
  songPill: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  songPillLeft: { flexDirection: 'row', alignItems: 'center' },
  songPillText: { color: COLORS.TEXT_MAIN, fontWeight: '600' },
  addSongBtn: { alignItems: 'center', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER, borderStyle: 'dashed', paddingVertical: 12, borderRadius: 12 },
  addSongBtnText: { color: COLORS.TEXT_SECONDARY, fontWeight: '600' },
  
  switchContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: 12, padding: 16, marginBottom: 16, marginTop: -8 },
  switchTextCol: { flex: 1, paddingRight: 16 },
  switchTitleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  switchTitle: { fontSize: 14, fontWeight: '700', color: COLORS.TEXT_MAIN },
  switchSubtitle: { fontSize: 12, color: COLORS.TEXT_SECONDARY },
  switchActionCol: { justifyContent: 'center', alignItems: 'flex-end' },
  switchRelativeBlock: { position: 'relative' },
  switchInterceptorBlock: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 },
  
  counterTextBlue: { fontSize: 11, color: COLORS.PRIMARY, fontWeight: 'bold' },
  counterTextPurple: { fontSize: 11, color: COLORS.ENSAYO, fontWeight: 'bold' },
  iconRight: { marginRight: 10 },

  // Estilos Comunes de Modales
  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 },
  dropdownMenu: { width: '80%', backgroundColor: COLORS.BG_SURFACE, borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  modalSizeRestriction: { maxHeight: '70%', paddingBottom: 0 },
  modalHeader: { padding: 16, borderBottomWidth: 1, borderColor: COLORS.BG_MUTED },
  modalTitleText: { fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  modalSubtitleText: { fontSize: 12, color: COLORS.TEXT_SECONDARY },
  dropdownItemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BG_MUTED },
  dropdownItemText: { fontSize: 15, color: COLORS.TEXT_SECONDARY, fontWeight: '500' },
  dropdownItemSelectedText: { color: COLORS.PRIMARY, fontWeight: 'bold' },
  modalFooter: { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: COLORS.BG_MUTED, backgroundColor: COLORS.BG_SURFACE },
  modalEmptyText: { padding: 20, textAlign: 'center', color: COLORS.TEXT_MUTED },
});