// frontend-snc/src/screens/Eventos/views/NewEventView.tsx

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet,
  SafeAreaView,
  Alert,
  Platform,
  StatusBar,
  KeyboardAvoidingView // <-- IMPORTADO PARA CONTROLAR EL TECLADO
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigation } from '@react-navigation/native'; 
import DateTimePicker from '@react-native-community/datetimepicker'; 

import { TiempoLiturgico, TipoEvento, ParteMisa } from '../../../models/types';
import { useCoroContext } from '../../../context/CoroContext'; 
import { CustomButton } from '../../../components/CustomButton';

const eventSchema = z.object({
  titulo: z.string().min(4, 'El título debe tener al menos 4 caracteres'),
  fecha: z.string().regex(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/, 'Usa formato DD/MM/AAAA'),
  hora: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Usa formato HH:MM'),
  lugar: z.string().min(3, 'El lugar es obligatorio'),
  tipo: z.enum(['Misa', 'Ensayo', 'Retiro']),
  tiempo_liturgico: z.enum([
    'ordinario', 'cuaresma', 'semana_santa', 'pascua', 
    'pentecostes', 'adviento', 'navidad', 'epifania', ''
  ]).optional(),
  partes_misa: z.array(z.string()).optional(), 
});

type EventFormData = z.infer<typeof eventSchema>;

export const NewEventView = () => {
  const { addEvent } = useCoroContext();
  const navigation = useNavigation(); 

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [dateObj, setDateObj] = useState(new Date());

  const { 
    control, 
    handleSubmit, 
    reset,
    watch,
    formState: { errors, isValid, isDirty } 
  } = useForm<EventFormData>({
    resolver: zodResolver(eventSchema),
    mode: 'onChange', 
    defaultValues: {
      titulo: '',
      fecha: '',
      hora: '',
      lugar: 'Parroquia Principal',
      tipo: 'Misa', 
      tiempo_liturgico: '',
      partes_misa: [], 
    },
  });

  const tipoEventoSeleccionado = watch('tipo');

  const partesDisponibles: ParteMisa[] = [
    'Entrada', 'Piedad', 'Gloria', 'Aleluya', 
    'Comunión', 'Salida', 'Adoración', 'Ordinario'
  ];

  const getSemanticColor = (tipo: string) => {
    if (tipo === 'Misa') return '#2563eb'; 
    if (tipo === 'Ensayo') return '#9333ea'; 
    return '#d97706'; 
  };

  const formatSelectedDate = (date: Date) => {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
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

      const eventoPayload: any = {
        titulo: data.titulo,
        fecha: fechaDB,
        hora: data.hora,
        lugar: data.lugar,
        tipo: data.tipo,
        partes_misa: data.tipo === 'Misa' ? (data.partes_misa as ParteMisa[]) : [], 
        convocados: ['usr-1'], 
        setlist: [],    
      };

      if (data.tiempo_liturgico) {
        eventoPayload.tiempo_liturgico = data.tiempo_liturgico;
      } else {
        eventoPayload.tiempo_liturgico = null;
      }

      await addEvent(eventoPayload);

      Alert.alert('Éxito', 'El evento se guardó en la nube correctamente.', [
        { text: 'OK', onPress: () => {
            reset();
            navigation.goBack(); 
        }}
      ]);
      
    } catch (error) {
      console.error("Error:", error);
      Alert.alert('Error', 'Hubo un problema guardando el evento.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 
        El KeyboardAvoidingView envuelve el contenido para que el teclado 
        no tape los campos que estás escribiendo. 
      */}
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.backBtnIcon}>←</Text>
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Nuevo Evento</Text>
              <Text style={styles.headerSubtitle}>Planificación de Calendario</Text>
            </View>
          </View>
        </View>

        <ScrollView 
          style={styles.mainScroll} 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled" // Permite cerrar el teclado al tocar fuera
        >
          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>TÍTULO DEL EVENTO</Text>
              <Controller
                control={control}
                name="titulo"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[styles.input, errors.titulo && styles.inputError]} 
                    placeholder="Ej. Misa Dominical"
                    placeholderTextColor="#94a3b8"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.titulo && <Text style={styles.errorText}>{errors.titulo.message}</Text>}
            </View>

            <View style={[styles.row, { marginBottom: 16 }]}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Controller
                  control={control}
                  name="fecha"
                  render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity 
                        style={[styles.inputWithIcon, errors.fecha && styles.inputError]}
                        onPress={() => setShowDatePicker(true)}
                      >
                        <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8' }]}>
                          {value || 'dd/mm/aaaa'}
                        </Text>
                        <Text style={styles.iconInside}>📅</Text>
                      </TouchableOpacity>
                      
                      {showDatePicker && (
                        <DateTimePicker
                          value={dateObj}
                          mode="date"
                          display="default"
                          onChange={(event, selectedDate) => {
                            setShowDatePicker(false);
                            if (selectedDate) {
                              setDateObj(selectedDate);
                              onChange(formatSelectedDate(selectedDate));
                            }
                          }}
                        />
                      )}
                    </>
                  )}
                />
                {errors.fecha && <Text style={styles.errorText}>{errors.fecha.message}</Text>}
              </View>
              
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="hora"
                  render={({ field: { onChange, value } }) => (
                    <>
                      <TouchableOpacity 
                        style={[styles.inputWithIcon, errors.hora && styles.inputError]}
                        onPress={() => setShowTimePicker(true)}
                      >
                        <Text style={[styles.inputBorderLess, !value && { color: '#94a3b8' }]}>
                          {value || '--:--'}
                        </Text>
                        <Text style={styles.iconInside}>🕒</Text>
                      </TouchableOpacity>

                      {showTimePicker && (
                        <DateTimePicker
                          value={dateObj}
                          mode="time"
                          display="default"
                          onChange={(event, selectedDate) => {
                            setShowTimePicker(false);
                            if (selectedDate) {
                              setDateObj(selectedDate);
                              onChange(formatSelectedTime(selectedDate));
                            }
                          }}
                        />
                      )}
                    </>
                  )}
                />
                {errors.hora && <Text style={styles.errorText}>{errors.hora.message}</Text>}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>TIPO DE EVENTO</Text>
              <Controller
                control={control}
                name="tipo"
                render={({ field: { onChange, value } }) => (
                  <View style={styles.segmentedControl}>
                    {(['Misa', 'Ensayo', 'Retiro'] as TipoEvento[]).map((opcion) => {
                      const isSelected = value === opcion;
                      return (
                        <TouchableOpacity
                          key={opcion}
                          onPress={() => onChange(opcion)}
                          style={[styles.segmentBtn, isSelected && styles.segmentBtnSelected]}
                        >
                          <Text 
                            style={[
                              styles.segmentBtnText, 
                              isSelected && { color: getSemanticColor(opcion) }
                            ]}
                          >
                            {opcion}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              />
            </View>

            {tipoEventoSeleccionado === 'Misa' && (
              <View style={styles.liturgyPartsContainer}>
                <Text style={styles.label}>PARTES A CUBRIR</Text>
                
                <Controller
                  control={control}
                  name="partes_misa"
                  render={({ field: { onChange, value } }) => {
                    const selecciones = value || [];

                    const toggleParte = (parte: string) => {
                      if (selecciones.includes(parte)) {
                        onChange(selecciones.filter((p) => p !== parte));
                      } else {
                        onChange([...selecciones, parte]);
                      }
                    };

                    return (
                      <View style={styles.wrapContainer}>
                        {partesDisponibles.map((parte) => {
                          const isSelected = selecciones.includes(parte);
                          return (
                            <TouchableOpacity
                              key={parte}
                              onPress={() => toggleParte(parte)}
                              style={[
                                styles.partChip, 
                                isSelected && { backgroundColor: '#2563eb', borderColor: '#2563eb' }
                              ]}
                            >
                              <Text style={[styles.partChipText, isSelected && { color: '#ffffff' }]}>
                                {parte}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    );
                  }}
                />
              </View>
            )}

            <View style={[styles.inputGroup, { marginTop: 20 }]}>
              <Text style={styles.label}>LUGAR (OPCIONAL)</Text>
              <Controller
                control={control}
                name="lugar"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[styles.input, errors.lugar && styles.inputError]}
                    placeholder="Ej. Parroquia Principal"
                    placeholderTextColor="#94a3b8"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <CustomButton 
            title="Cancelar" 
            variant="secondary" 
            onPress={() => {
              reset();
              navigation.goBack(); 
            }} 
            style={{ flex: 1 }} 
          />
          <CustomButton 
            title="📅 Agendar Evento" 
            variant="primary" 
            onPress={handleSubmit(onSubmit)} 
            disabled={!isValid || !isDirty} 
            style={{ flex: 2 }} 
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  // Se agregó el paddingTop aquí también para alinear con el Dashboard
  safeArea: { flex: 1, backgroundColor: '#f8fafc', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', zIndex: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  backBtnIcon: { fontSize: 20, color: '#475569', fontWeight: 'bold' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#1e293b', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, fontWeight: '600', color: '#94a3b8' },
  mainScroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  iconInside: { fontSize: 16, color: '#64748b' },
  inputError: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  errorText: { color: '#ef4444', fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  segmentedControl: { flexDirection: 'row', backgroundColor: '#f8fafc', padding: 4, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnSelected: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentBtnText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  liturgyPartsContainer: { marginTop: 8, paddingTop: 16 },
  wrapContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  partChip: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 20 },
  partChipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  bottomBar: { flexDirection: 'row', padding: 16, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 },
});