// frontend-snc/src/screens/Eventos/views/NewEventView.tsx

import React, { useState, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, Platform, Modal, KeyboardAvoidingView, Switch } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigation, useRoute } from '@react-navigation/native'; 
import DateTimePicker from '@react-native-community/datetimepicker'; 
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Íconos Vectoriales de Expo
import { Ionicons } from '@expo/vector-icons';

import { TipoEvento, Coro } from '../../../models/types';
import { useCoroContext } from '../../../context/CoroContext'; 
import { CustomButton } from '../../../components/CustomButton';
import { EmailManagerModal } from '../../../components/EmailManagerModal'; 

const eventSchema = z.object({
  titulo: z.string().min(4, 'El título debe tener al menos 4 caracteres'),
  fecha: z.string().regex(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/, 'Usa formato DD/MM/AAAA'),
  hora: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Usa formato HH:MM'),
  coro: z.string().min(3, 'El coro es obligatorio'),
  descripcion: z.string().optional(), 
  tipo: z.enum(['Misa', 'Ensayo', 'Retiro']),
  tiempo_liturgico: z.string().optional(),
  convocados: z.array(z.string()).optional(),
  setlist: z.array(z.string()).optional(),
  notificar_autoridad: z.boolean().optional() 
});

type EventFormData = z.infer<typeof eventSchema>;

export const NewEventView = () => {
  const { addEvent, updateEvent, updateCoro, state, role } = useCoroContext();
  const allCoros = state.coros || [];
  const allUsers = state.users || [];
  const allSongs = state.songs || []; 
  
  const navigation = useNavigation(); 
  const route = useRoute<any>(); 
  const insets = useSafeAreaInsets();

  const { eventoToEdit } = route.params || {};
  const isEditing = !!eventoToEdit;
  const [isReadOnly, setIsReadOnly] = useState(isEditing || role === 'integrante');

  let initialDate = new Date();
  if (isEditing && eventoToEdit.fecha) {
    const [year, month, day] = eventoToEdit.fecha.split('-');
    initialDate = new Date(Number(year), Number(month) - 1, Number(day));
  }

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  const [showTiempoModal, setShowTiempoModal] = useState(false);
  const [showCoroModal, setShowCoroModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showSongsModal, setShowSongsModal] = useState(false);
  
  const [showEmailManager, setShowEmailManager] = useState(false);
  
  const [dateObj, setDateObj] = useState(initialDate);

  const [tempMembers, setTempMembers] = useState<string[]>([]);
  const [tempSongs, setTempSongs] = useState<string[]>([]);
  const [tempCoro, setTempCoro] = useState<string>('');
  const [tempTiempo, setTempTiempo] = useState<string>('');

  const defaultValues: EventFormData = isEditing ? {
    titulo: eventoToEdit.titulo, fecha: eventoToEdit.fecha ? eventoToEdit.fecha.split('-').reverse().join('/') : '',
    hora: eventoToEdit.hora, coro: eventoToEdit.coro || '', descripcion: eventoToEdit.descripcion || '', 
    tipo: eventoToEdit.tipo || 'Misa', tiempo_liturgico: eventoToEdit.tiempo_liturgico || '',
    convocados: eventoToEdit.convocados || [], setlist: eventoToEdit.setlist || [],
    notificar_autoridad: false
  } : {
    titulo: '', fecha: '', hora: '', coro: '', descripcion: '', tipo: 'Misa', tiempo_liturgico: 'ordinario', convocados: [], setlist: [],
    notificar_autoridad: false
  };

  const { control, handleSubmit, reset, watch, setValue, formState: { errors, isValid, isDirty } } = useForm<EventFormData>({
    resolver: zodResolver(eventSchema), mode: 'onChange', defaultValues
  });

  const tipoEventoSeleccionado = watch('tipo');
  const coroNombreSeleccionado = watch('coro');
  const convocadosWatch = watch('convocados') || [];
  const setlistWatch = watch('setlist') || [];
  const isSwitchOn = watch('notificar_autoridad');

  const coroObjSeleccionado = useMemo(() => {
    return allCoros.find(c => c.nombre === coroNombreSeleccionado) || null;
  }, [allCoros, coroNombreSeleccionado]);

  const correosDelCoro = (coroObjSeleccionado as any)?.correosNotificacion || [];
  const tieneCorreosConfigurados = correosDelCoro.length > 0;

  React.useEffect(() => {
    if (!tieneCorreosConfigurados && isSwitchOn) {
      setValue('notificar_autoridad', false);
    }
  }, [tieneCorreosConfigurados, coroNombreSeleccionado]);


  const availableMembers = useMemo(() => {
    if (!coroNombreSeleccionado) return allUsers;
    return allUsers.filter(u => u.coro === coroNombreSeleccionado);
  }, [allUsers, coroNombreSeleccionado]);

  const validConvocados = useMemo(() => {
    return convocadosWatch.filter(id => availableMembers.some(u => u.id === id));
  }, [convocadosWatch, availableMembers]);

  const tiemposOptions = [
    { label: 'Tiempo Ordinario', value: 'ordinario' }, { label: 'Cuaresma', value: 'cuaresma' },
    { label: 'Semana Santa', value: 'semana_santa' }, { label: 'Pascua', value: 'pascua' },
    { label: 'Pentecostés', value: 'pentecostes' }, { label: 'Adviento', value: 'adviento' },
    { label: 'Navidad', value: 'navidad' }, { label: 'Epifanía', value: 'epifania' }
  ];

  const getSemanticColor = (tipo: string) => {
    if (tipo === 'Misa') return '#2563eb'; 
    if (tipo === 'Ensayo') return '#9333ea'; 
    return '#d97706'; 
  };

  const formatSelectedDate = (date: Date) => {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${d}/${m}/${date.getFullYear()}`;
  };

  const formatSelectedTime = (date: Date) => {
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const onSubmit = async (data: EventFormData) => { 
    try {
      const [dia, mes, anio] = data.fecha.split('/');
      const fechaDB = `${anio}-${mes}-${dia}`;
      const convocadosLimpios = (data.convocados || []).filter(id => availableMembers.some(u => u.id === id));

      const eventoPayload: any = {
        titulo: data.titulo, fecha: fechaDB, hora: data.hora, coro: data.coro, descripcion: data.descripcion || '', tipo: data.tipo,
        convocados: convocadosLimpios, setlist: data.setlist || [],
        notificarAutoridad: data.notificar_autoridad, 
        destinatariosNotificacion: data.notificar_autoridad ? correosDelCoro : [],
        notificacionEnviada: false,
        createdAt: new Date().toISOString()
      };

      if (data.tiempo_liturgico) eventoPayload.tiempo_liturgico = data.tiempo_liturgico;
      else eventoPayload.tiempo_liturgico = null;

      if (isEditing) await updateEvent(eventoToEdit.id, eventoPayload);
      else await addEvent(eventoPayload);

      Alert.alert('Éxito', isEditing ? 'Evento actualizado.' : 'Evento guardado.', [{ text: 'OK', onPress: () => { reset(); navigation.goBack(); } }]);
    } catch (error) { Alert.alert('Error', `Hubo un problema guardando el evento.`); }
  };

  const getAvatarInitials = (nombre: string, apellido: string) => {
    return `${nombre?.charAt(0) || ''}${apellido ? apellido.charAt(0) : ''}`.toUpperCase();
  };

  const handleSaveEmailsInSitu = async (updatedEmails: string[]) => {
    if (!coroObjSeleccionado) return;
    try {
      await updateCoro(coroObjSeleccionado.id, {
        ...coroObjSeleccionado,
        correosNotificacion: updatedEmails,
      } as any);
      setShowEmailManager(false);
      if(updatedEmails.length > 0) setValue('notificar_autoridad', true, { shouldDirty: true });
    } catch (error) {
      Alert.alert('Error', 'No se pudieron actualizar los correos.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={20} color="#475569" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>{isEditing ? (isReadOnly ? 'Detalles del Evento' : 'Editar Evento') : 'Nuevo Evento'}</Text>
              <Text style={styles.headerSubtitle}>Planificación de Calendario</Text>
            </View>
          </View>
        </View>

        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          <View pointerEvents={isReadOnly ? 'none' : 'auto'} style={{ opacity: isReadOnly ? 0.9 : 1 }}>
            
            <View style={styles.card}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>TÍTULO DEL EVENTO</Text>
                <Controller control={control} name="titulo" render={({ field: { onChange, value } }) => (
                  <TextInput style={[styles.input, errors.titulo && styles.inputError]} placeholder="Ej. Misa Dominical" placeholderTextColor="#94a3b8" value={value} onChangeText={onChange} />
                )} />
                {errors.titulo && <Text style={styles.errorText}>{errors.titulo.message}</Text>}
              </View>

              <View style={[styles.row, { marginBottom: 16 }]}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Controller control={control} name="fecha" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={[styles.inputWithIcon, errors.fecha && styles.inputError]} onPress={() => setShowDatePicker(true)}>
                        <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8' }]}>{value || 'dd/mm/aaaa'}</Text>
                        <Ionicons name="calendar-outline" size={18} color="#94a3b8" />
                      </TouchableOpacity>
                      {showDatePicker && (<DateTimePicker value={dateObj} mode="date" display="default" onChange={(event, selectedDate) => { setShowDatePicker(false); if (selectedDate) { setDateObj(selectedDate); onChange(formatSelectedDate(selectedDate)); } }} />)}
                    </>
                  )} />
                </View>
                <View style={{ flex: 1 }}>
                  <Controller control={control} name="hora" render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity style={[styles.inputWithIcon, errors.hora && styles.inputError]} onPress={() => setShowTimePicker(true)}>
                        <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8' }]}>{value || '--:--'}</Text>
                        <Ionicons name="time-outline" size={18} color="#94a3b8" />
                      </TouchableOpacity>
                      {showTimePicker && (<DateTimePicker value={dateObj} mode="time" display="default" onChange={(event, selectedDate) => { setShowTimePicker(false); if (selectedDate) { setDateObj(selectedDate); onChange(formatSelectedTime(selectedDate)); } }} />)}
                    </>
                  )} />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CORO ASIGNADO</Text>
                <Controller control={control} name="coro" render={({ field: { onChange, value } }) => (
                  <>
                    <TouchableOpacity style={[styles.dropdownButton, errors.coro && styles.inputError]} onPress={() => { setTempCoro(value || ''); setShowCoroModal(true); }}>
                      <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
                        <Ionicons name="people-outline" size={18} color="#94a3b8" style={{marginRight: 10}} />
                        <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8', paddingVertical: 0 }]}>{value || 'Seleccionar coro...'}</Text>
                      </View>
                      <Ionicons name="chevron-down" size={18} color="#94a3b8" />
                    </TouchableOpacity>

                    <Modal visible={showCoroModal} transparent animationType="fade">
                      <View style={styles.modalOverlay}>
                        <View style={[styles.dropdownMenu, {maxHeight: '70%', paddingBottom: 0}]}>
                          <View style={{padding: 16, borderBottomWidth: 1, borderColor: '#f1f5f9'}}>
                            <Text style={{fontWeight: 'bold', color: '#1e293b'}}>Seleccionar Coro</Text>
                          </View>
                          <ScrollView showsVerticalScrollIndicator={false}>
                            {allCoros.length === 0 ? (
                              <Text style={{padding: 20, textAlign: 'center', color: '#94a3b8'}}>No hay coros creados.</Text>
                            ) : (
                              allCoros.map((coro, index) => {
                                const isSelected = tempCoro === coro.nombre;
                                return (
                                  <TouchableOpacity key={coro.id} style={[styles.dropdownItem, {flexDirection: 'row', justifyContent: 'space-between'}]} onPress={() => setTempCoro(coro.nombre)}>
                                    <Text style={[styles.dropdownItemText, isSelected && { color: '#2563eb', fontWeight: 'bold' }]}>{coro.nombre}</Text>
                                    {isSelected && <Ionicons name="checkmark" size={18} color="#2563eb" />}
                                  </TouchableOpacity>
                                );
                              })
                            )}
                          </ScrollView>
                          <View style={styles.modalFooter}>
                            <CustomButton title="Cancelar" variant="secondary" onPress={() => setShowCoroModal(false)} style={{flex: 1}} />
                            <CustomButton title="Guardar" variant="primary" onPress={() => { onChange(tempCoro); setShowCoroModal(false); }} style={{flex: 1}} />
                          </View>
                        </View>
                      </View>
                    </Modal>
                  </>
                )} />
                {errors.coro && <Text style={styles.errorText}>{errors.coro.message}</Text>}
              </View>

              {/* 👇 SWITCH DINÁMICO DE NOTIFICACIONES 👇 */}
              {coroNombreSeleccionado && coroObjSeleccionado && (
                <View style={styles.switchContainer}>
                  <View style={styles.switchTextCol}>
                    <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 2}}>
                      <Ionicons name="notifications" size={14} color="#1e293b" style={{marginRight: 6}} />
                      <Text style={styles.switchTitle}>
                        Notificar a la parroquia
                      </Text>
                    </View>
                    <Text style={styles.switchSubtitle}>
                      {tieneCorreosConfigurados 
                        ? `${correosDelCoro.length} destinatario(s) configurado(s)` 
                        : 'Este coro no tiene correos asignados.'
                      }
                    </Text>
                  </View>
                  
                  <View style={styles.switchActionCol}>
                    <Controller control={control} name="notificar_autoridad" render={({ field: { onChange, value } }) => (
                      <View style={{position: 'relative'}}>
                        <Switch
                          trackColor={{ false: '#e2e8f0', true: '#bfdbfe' }}
                          thumbColor={value ? '#2563eb' : '#f4f3f4'}
                          ios_backgroundColor="#e2e8f0"
                          onValueChange={onChange}
                          value={value}
                          disabled={!tieneCorreosConfigurados} 
                        />
                        {!tieneCorreosConfigurados && (
                          <TouchableOpacity 
                            style={styles.switchInterceptorBlock} 
                            activeOpacity={1}
                            onPress={() => {
                              Alert.alert(
                                'Faltan destinatarios',
                                'Este coro no tiene correos asignados. Para encender esta opción, primero debes agregar al menos un correo.',
                                [
                                  { text: 'Cancelar', style: 'cancel' },
                                  { text: 'Añadir correo ahora', onPress: () => setShowEmailManager(true) }
                                ]
                              );
                            }}
                          />
                        )}
                      </View>
                    )} />
                  </View>
                </View>
              )}

              <View style={[styles.inputGroup, { marginTop: 16 }]}>
                <Text style={styles.label}>DESCRIPCIÓN Y NOTAS</Text>
                <Controller control={control} name="descripcion" render={({ field: { onChange, value } }) => (
                  <TextInput style={styles.textArea} placeholder="Ej. Traer guitarras afinadas..." placeholderTextColor="#94a3b8" value={value} onChangeText={onChange} multiline={true} numberOfLines={4} />
                )} />
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderTitle}>
                <Ionicons name="person-outline" size={18} color="#1e293b" style={{marginRight: 6}} />
                <Text style={styles.cardHeaderTitleText}>Asignaciones</Text>
              </View>

              <View style={styles.inputGroup}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8}}>
                  <Text style={styles.label}>INTEGRANTES CONVOCADOS</Text>
                  {validConvocados.length > 0 && <Text style={{fontSize: 11, color: '#2563eb', fontWeight: 'bold'}}>{validConvocados.length} seleccionados</Text>}
                </View>
                
                <Controller control={control} name="convocados" render={({ field: { onChange, value } }) => {
                  return (
                    <>
                      <View style={{flexDirection: 'row', alignItems: 'center'}}>
                        {validConvocados.slice(0, 5).map((id, index) => {
                          const user = allUsers.find(u => u.id === id);
                          if (!user) return null;
                          const colors = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6'];
                          return (
                            <View key={id} style={[styles.overlapAvatar, {backgroundColor: colors[index % colors.length], left: index * -10, zIndex: 5 - index}]}>
                              <Text style={{color: '#fff', fontSize: 12, fontWeight: 'bold'}}>{getAvatarInitials(user.nombre, user.apellido)}</Text>
                            </View>
                          );
                        })}
                        <TouchableOpacity 
                          style={[styles.overlapAddBtn, {left: validConvocados.length > 0 ? (Math.min(validConvocados.length, 5) * -10) : 0}]} 
                          onPress={() => { setTempMembers(value || []); setShowMembersModal(true); }}
                        >
                          <Ionicons name="add" size={20} color="#94a3b8" />
                        </TouchableOpacity>
                      </View>

                      <Modal visible={showMembersModal} transparent animationType="fade">
                        <View style={styles.modalOverlay}>
                          <View style={[styles.dropdownMenu, {maxHeight: '70%', paddingBottom: 0}]}>
                            <View style={{padding: 16, borderBottomWidth: 1, borderColor: '#f1f5f9'}}>
                              <Text style={{fontWeight: 'bold', color: '#1e293b'}}>Seleccionar Integrantes</Text>
                              <Text style={{fontSize: 12, color: '#64748b'}}>Filtrado por: {coroNombreSeleccionado || 'Todos los coros'}</Text>
                            </View>
                            <ScrollView showsVerticalScrollIndicator={false}>
                              {availableMembers.length === 0 ? (
                                <Text style={{padding: 20, textAlign: 'center', color: '#94a3b8'}}>No hay integrantes en este coro.</Text>
                              ) : (
                                availableMembers.map((user) => {
                                  const isSelected = tempMembers.includes(user.id);
                                  return (
                                    <TouchableOpacity 
                                      key={user.id} 
                                      style={[styles.dropdownItem, {flexDirection: 'row', justifyContent: 'space-between'}]} 
                                      onPress={() => {
                                        if (isSelected) setTempMembers(tempMembers.filter(id => id !== user.id));
                                        else setTempMembers([...tempMembers, user.id]);
                                      }}
                                    >
                                      <Text style={[styles.dropdownItemText, isSelected && { color: '#2563eb', fontWeight: 'bold' }]}>{user.nombre} {user.apellido}</Text>
                                      {isSelected && <Ionicons name="checkmark" size={18} color="#2563eb" />}
                                    </TouchableOpacity>
                                  );
                                })
                              )}
                            </ScrollView>
                            <View style={styles.modalFooter}>
                              <CustomButton title="Cancelar" variant="secondary" onPress={() => setShowMembersModal(false)} style={{flex: 1}} />
                              <CustomButton title="Guardar" variant="primary" onPress={() => { onChange(tempMembers); setShowMembersModal(false); }} style={{flex: 1}} />
                            </View>
                          </View>
                        </View>
                      </Modal>
                    </>
                  );
                }}/>
              </View>

              <View style={[styles.inputGroup, {marginTop: 16}]}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8}}>
                  <Text style={styles.label}>REPERTORIO (CANCIONES)</Text>
                  {setlistWatch.length > 0 && <Text style={{fontSize: 11, color: '#9333ea', fontWeight: 'bold'}}>{setlistWatch.length} temas</Text>}
                </View>

                <Controller control={control} name="setlist" render={({ field: { onChange, value } }) => {
                  const seleccionesFinales = value || [];
                  return (
                    <>
                      <View style={{gap: 8}}>
                        {seleccionesFinales.map((songId) => {
                          const song = allSongs.find(s => s.id === songId);
                          if(!song) return null;
                          return (
                            <View key={songId} style={styles.songPill}>
                              <View style={{flexDirection: 'row', alignItems: 'center'}}>
                                <Ionicons name="musical-notes" size={16} color="#94a3b8" style={{marginRight: 8}} />
                                <Text style={{color: '#334155', fontWeight: '600'}}>{song.titulo}</Text>
                              </View>
                              <TouchableOpacity onPress={() => onChange(seleccionesFinales.filter(id => id !== songId))}>
                                <Ionicons name="close" size={18} color="#94a3b8" />
                              </TouchableOpacity>
                            </View>
                          );
                        })}
                        <TouchableOpacity style={styles.addSongBtn} onPress={() => { setTempSongs(seleccionesFinales); setShowSongsModal(true); }}>
                          <Text style={{color: '#64748b', fontWeight: '600'}}>+ Agregar Canción</Text>
                        </TouchableOpacity>
                      </View>

                      <Modal visible={showSongsModal} transparent animationType="fade">
                        <View style={styles.modalOverlay}>
                          <View style={[styles.dropdownMenu, {maxHeight: '70%', paddingBottom: 0}]}>
                            <View style={{padding: 16, borderBottomWidth: 1, borderColor: '#f1f5f9'}}>
                              <Text style={{fontWeight: 'bold', color: '#1e293b'}}>Seleccionar Repertorio</Text>
                            </View>
                            <ScrollView showsVerticalScrollIndicator={false}>
                              {allSongs.length === 0 ? (
                                <Text style={{padding: 20, textAlign: 'center', color: '#94a3b8'}}>No tienes canciones. Créalas en Repertorio.</Text>
                              ) : (
                                allSongs.map((song) => {
                                  const isSelected = tempSongs.includes(song.id);
                                  return (
                                    <TouchableOpacity 
                                      key={song.id} 
                                      style={[styles.dropdownItem, {flexDirection: 'row', justifyContent: 'space-between'}]} 
                                      onPress={() => { 
                                        if (isSelected) setTempSongs(tempSongs.filter(id => id !== song.id)); 
                                        else setTempSongs([...tempSongs, song.id]); 
                                      }}
                                    >
                                      <Text style={[styles.dropdownItemText, isSelected && { color: '#9333ea', fontWeight: 'bold' }]}>{song.titulo}</Text>
                                      {isSelected && <Ionicons name="checkmark" size={18} color="#9333ea" />}
                                    </TouchableOpacity>
                                  );
                                })
                              )}
                            </ScrollView>
                            <View style={styles.modalFooter}>
                              <CustomButton title="Cancelar" variant="secondary" onPress={() => setShowSongsModal(false)} style={{flex: 1}} />
                              <CustomButton title="Guardar" variant="primary" onPress={() => { onChange(tempSongs); setShowSongsModal(false); }} style={{flex: 1}} />
                            </View>
                          </View>
                        </View>
                      </Modal>
                    </>
                  );
                }}/>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderTitle}>
                <Ionicons name="business-outline" size={18} color="#1e293b" style={{marginRight: 6}} />
                <Text style={styles.cardHeaderTitleText}>Contexto Litúrgico</Text>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>TIEMPO (TEMPORADA)</Text>
                <Controller control={control} name="tiempo_liturgico" render={({ field: { onChange, value } }) => {
                  const selectedOption = tiemposOptions.find(t => t.value === value);
                  return (
                    <>
                      <TouchableOpacity style={styles.dropdownButton} onPress={() => { setTempTiempo(value || ''); setShowTiempoModal(true); }}>
                        <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8', paddingVertical: 0 }]}>{selectedOption ? selectedOption.label : 'Seleccionar...'}</Text>
                        <Ionicons name="chevron-down" size={18} color="#94a3b8" />
                      </TouchableOpacity>

                      <Modal visible={showTiempoModal} transparent animationType="fade">
                        <View style={styles.modalOverlay}>
                          <View style={[styles.dropdownMenu, {maxHeight: '70%', paddingBottom: 0}]}>
                            <View style={{padding: 16, borderBottomWidth: 1, borderColor: '#f1f5f9'}}>
                              <Text style={{fontWeight: 'bold', color: '#1e293b'}}>Tiempo Litúrgico</Text>
                            </View>
                            <ScrollView showsVerticalScrollIndicator={false}>
                              {tiemposOptions.map((opt) => {
                                const isSelected = tempTiempo === opt.value;
                                return (
                                  <TouchableOpacity key={opt.value} style={[styles.dropdownItem, {flexDirection: 'row', justifyContent: 'space-between'}]} onPress={() => setTempTiempo(opt.value)}>
                                    <Text style={[styles.dropdownItemText, isSelected && { color: '#2563eb', fontWeight: 'bold' }]}>{opt.label}</Text>
                                    {isSelected && <Ionicons name="checkmark" size={18} color="#2563eb" />}
                                  </TouchableOpacity>
                                );
                              })}
                            </ScrollView>
                            <View style={styles.modalFooter}>
                              <CustomButton title="Cancelar" variant="secondary" onPress={() => setShowTiempoModal(false)} style={{flex: 1}} />
                              <CustomButton title="Guardar" variant="primary" onPress={() => { onChange(tempTiempo); setShowTiempoModal(false); }} style={{flex: 1}} />
                            </View>
                          </View>
                        </View>
                      </Modal>
                    </>
                  );
                }} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>TIPO DE EVENTO</Text>
                <Controller control={control} name="tipo" render={({ field: { onChange, value } }) => (
                  <View style={styles.segmentedControl}>
                    {(['Misa', 'Ensayo', 'Retiro'] as TipoEvento[]).map((opcion) => {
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
                
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
          {isReadOnly ? (
            role === 'director' ? (
              <CustomButton title="Editar Evento" variant="primary" onPress={() => setIsReadOnly(false)} style={{ flex: 1 }} />
            ) : (
              <CustomButton title="Cerrar" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
            )
          ) : (
            <>
              <CustomButton title="Cancelar" variant="secondary" onPress={() => { reset(); navigation.goBack(); }} style={{ flex: 1 }} />
              <CustomButton title={isEditing ? "Guardar Cambios" : "Agendar Evento"} variant="primary" onPress={handleSubmit(onSubmit)} disabled={!isValid || !isDirty} style={{ flex: 2 }} />
            </>
          )}
        </View>

        {coroObjSeleccionado && (
          <EmailManagerModal
            visible={showEmailManager}
            onClose={() => setShowEmailManager(false)}
            onSave={handleSaveEmailsInSitu}
            coroNombre={coroObjSeleccionado.nombre}
            initialEmails={(coroObjSeleccionado as any).correosNotificacion || []}
          />
        )}

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', zIndex: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#1e293b', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, fontWeight: '600', color: '#94a3b8' },
  mainScroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 130 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeaderTitle: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 12 },
  cardHeaderTitleText: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  textArea: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '500', minHeight: 100, textAlignVertical: 'top' }, 
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  dropdownMenu: { width: '80%', backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemSelected: { backgroundColor: '#eff6ff' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' },
  modalFooter: { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: '#f1f5f9', backgroundColor: '#ffffff' },
  inputError: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  errorText: { color: '#ef4444', fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  segmentedControl: { flexDirection: 'row', backgroundColor: '#f8fafc', padding: 4, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnSelected: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentBtnText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  bottomBar: { flexDirection: 'row', padding: 16, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 },
  overlapAvatar: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#ffffff', position: 'relative' },
  overlapAddBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#f8fafc', borderStyle: 'dashed', position: 'relative' },
  songPill: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  addSongBtn: { alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed', paddingVertical: 12, borderRadius: 12 },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    marginTop: -8 
  },
  switchTextCol: { flex: 1, paddingRight: 16 },
  switchTitle: { fontSize: 14, fontWeight: '700', color: '#1e293b', marginBottom: 2 },
  switchSubtitle: { fontSize: 12, color: '#64748b' },
  switchActionCol: { justifyContent: 'center', alignItems: 'flex-end' },
  switchInterceptorBlock: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }
});