// frontend-snc/src/screens/Eventos/views/NewEventView.tsx

import React from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet,
  SafeAreaView,
  Alert
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// Importaciones de Modelos y Contexto
import { TiempoLiturgico, TipoEvento, ParteMisa } from '../../../models/types';
import { useCoroContext } from '../../../context/CoroContext'; 

// <-- NUEVO: Importaciones de Componentes Reutilizables (UI)
import { CustomButton } from '../../../components/CustomButton';
import { FilterChip } from '../../../components/FilterChip';

// 1. Esquema de Validación Zod
const eventSchema = z.object({
  titulo: z.string().min(4, 'El título debe tener al menos 4 caracteres'),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato inválido. Usa YYYY-MM-DD'),
  hora: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato inválido. Usa HH:MM'),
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

  const tiemposLiturgicos: { label: string, value: TiempoLiturgico }[] = [
    { label: 'Ordinario', value: 'ordinario' },
    { label: 'Cuaresma', value: 'cuaresma' },
    { label: 'Sem. Santa', value: 'semana_santa' },
    { label: 'Pascua', value: 'pascua' },
    { label: 'Adviento', value: 'adviento' },
    { label: 'Navidad', value: 'navidad' },
  ];

  const partesDisponibles: ParteMisa[] = [
    'Entrada', 'Piedad', 'Gloria', 'Aleluya', 
    'Comunión', 'Salida', 'Adoración', 'Ordinario'
  ];

  const getSemanticColor = (tipo: string) => {
    if (tipo === 'Misa') return '#2563eb'; 
    if (tipo === 'Ensayo') return '#9333ea'; 
    return '#d97706'; 
  };

  const onSubmit = async (data: EventFormData) => { 
    await addEvent({
      titulo: data.titulo,
      fecha: data.fecha,
      hora: data.hora,
      lugar: data.lugar,
      tipo: data.tipo,
      tiempo_liturgico: data.tiempo_liturgico ? (data.tiempo_liturgico as TiempoLiturgico) : undefined,
      partes_misa: data.tipo === 'Misa' ? (data.partes_misa as ParteMisa[]) : [], 
      convocados: [], 
      setlist: [],    
    });

    Alert.alert('Éxito', 'El evento se guardó en la nube correctamente.');
    reset();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn}>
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
      >
        {/* TARJETA 1: Datos Generales */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>ℹ️</Text>
            <Text style={styles.cardTitle}>Datos Generales</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Título del Evento</Text>
            <Controller
              control={control}
              name="titulo"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  style={[styles.input, errors.titulo && styles.inputError]} 
                  placeholder="Ej. Misa Dominical, Retiro..."
                  placeholderTextColor="#94a3b8"
                  value={value}
                  onChangeText={onChange}
                />
              )}
            />
            {errors.titulo && <Text style={styles.errorText}>{errors.titulo.message}</Text>}
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Fecha</Text>
              <Controller
                control={control}
                name="fecha"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[styles.input, errors.fecha && styles.inputError]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#94a3b8"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.fecha && <Text style={styles.errorText}>{errors.fecha.message}</Text>}
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Hora</Text>
              <Controller
                control={control}
                name="hora"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[styles.input, errors.hora && styles.inputError]}
                    placeholder="HH:MM"
                    placeholderTextColor="#94a3b8"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.hora && <Text style={styles.errorText}>{errors.hora.message}</Text>}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Lugar</Text>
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
            {errors.lugar && <Text style={styles.errorText}>{errors.lugar.message}</Text>}
          </View>
        </View>

        {/* TARJETA 2: Contexto Litúrgico */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>⛪</Text>
            <Text style={styles.cardTitle}>Contexto Litúrgico</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tipo de Evento</Text>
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

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tiempo (Temporada)</Text>
            <Controller
              control={control}
              name="tiempo_liturgico"
              render={({ field: { onChange, value } }) => (
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  style={styles.chipsScroll}
                  contentContainerStyle={{ gap: 8 }} // Añadimos gap para separar los chips
                >
                  {tiemposLiturgicos.map((item) => (
                    /* <-- NUEVO: Componente Reutilizable FilterChip --> */
                    <FilterChip
                      key={item.value}
                      label={item.label}
                      isActive={value === item.value}
                      onPress={() => onChange(item.value)}
                    />
                  ))}
                </ScrollView>
              )}
            />
          </View>

          {/* LÓGICA CONDICIONAL: Solo renderiza si es "Misa" */}
          {tipoEventoSeleccionado === 'Misa' && (
            <View style={styles.liturgyPartsContainer}>
              <Text style={styles.label}>Estructura (Partes de la Misa)</Text>
              <Text style={styles.helperText}>Selecciona los momentos que requerirán acompañamiento musical.</Text>
              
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
                            style={[styles.partChip, isSelected && styles.partChipSelected]}
                          >
                            <Text style={[styles.partChipText, isSelected && styles.partChipTextSelected]}>
                              {isSelected ? '✓ ' : ''}{parte}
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

        </View>
      </ScrollView>

      {/* <-- NUEVO: Uso de CustomButton en la barra inferior --> */}
      <View style={styles.bottomBar}>
        <CustomButton 
          title="Cancelar" 
          variant="secondary" 
          onPress={() => reset()} 
          style={{ flex: 1 }} 
        />

        <CustomButton 
          title="✓ Agendar Evento" 
          variant="primary" 
          onPress={handleSubmit(onSubmit)} 
          disabled={!isValid || !isDirty} 
          style={{ flex: 2 }} 
        />
      </View>
    </SafeAreaView>
  );
};

// Estilos completamente limpios sin residuos de componentes extraídos
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', zIndex: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  backBtnIcon: { fontSize: 20, color: '#475569', fontWeight: 'bold' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#1e293b', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, fontWeight: '600', color: '#94a3b8' },
  mainScroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100, gap: 20 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 12, marginBottom: 16, gap: 8 },
  cardIcon: { fontSize: 16 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  helperText: { fontSize: 12, color: '#94a3b8', marginBottom: 12 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  inputError: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  errorText: { color: '#ef4444', fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  chipsScroll: { flexDirection: 'row', marginTop: 4 },
  segmentedControl: { flexDirection: 'row', backgroundColor: '#f1f5f9', padding: 4, borderRadius: 12, marginTop: 4 },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnSelected: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentBtnText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  liturgyPartsContainer: { marginTop: 8, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  wrapContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  partChip: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8 },
  partChipSelected: { backgroundColor: '#f0fdf4', borderColor: '#86efac' },
  partChipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  partChipTextSelected: { color: '#166534', fontWeight: '700' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', padding: 16, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 },
});