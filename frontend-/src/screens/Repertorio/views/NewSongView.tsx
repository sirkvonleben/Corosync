// frontend-snc/src/screens/Repertorio/views/NewSongView.tsx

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
import { useCoroStore } from '../../../store/useCoroStore';

// 1. Esquema de Validación con Zod
const songSchema = z.object({
  titulo: z.string().min(2, 'El título es obligatorio'),
  autor: z.string().optional(),
  tono: z.string().min(1, 'Especifica el tono (Ej. C, Do)'),
  bpm: z.string().optional(),
  // Permite que el enlace esté vacío, pero si tiene texto, exige que sea una URL válida
  enlace: z.union([z.literal(''), z.string().url('Debe ser una URL válida (http://...)')]).optional(),
  letra: z.string().min(10, 'La letra/acordes no puede estar vacía (mín. 10 caracteres)'),
});

type SongFormData = z.infer<typeof songSchema>;

export const NewSongView = () => {
  // 2. Conexión con la acción del store global de Zustand
  const addSong = useCoroStore((state) => state.addSong);

  // 3. Configuración de react-hook-form
  const { 
    control, 
    handleSubmit, 
    reset,
    formState: { errors } 
  } = useForm<SongFormData>({
    resolver: zodResolver(songSchema),
    defaultValues: {
      titulo: '',
      autor: '',
      tono: '',
      bpm: '',
      enlace: '',
      letra: '',
    },
  });

  // 4. Función de Envío
  const onSubmit = (data: SongFormData) => {
    addSong({
      titulo: data.titulo,
      autor: data.autor,
      tono: data.tono,
      bpm: data.bpm,
      enlace: data.enlace,
      letra: data.letra,
    });

    Alert.alert('Éxito', 'La canción se agregó al repertorio correctamente.');
    reset();
    
    // A futuro: navigation.goBack() para volver a la lista de repertorio
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      
      {/* HEADER FIJO */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn} onPress={() => reset()}>
            <Text style={styles.backBtnIcon}>←</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Nueva Canción</Text>
            <Text style={styles.headerSubtitle}>Agregar al repertorio</Text>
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
            <Text style={styles.cardIcon}>🎵</Text>
            <Text style={styles.cardTitle}>Datos Generales</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Título de la canción *</Text>
            <Controller
              control={control}
              name="titulo"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  style={[styles.input, errors.titulo && styles.inputError]}
                  placeholder="Ej. Pescador de Hombres"
                  placeholderTextColor="#94a3b8"
                  value={value}
                  onChangeText={onChange}
                />
              )}
            />
            {errors.titulo && <Text style={styles.errorText}>{errors.titulo.message}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Autor / Compositor</Text>
            <Controller
              control={control}
              name="autor"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="Ej. Cesáreo Gabaráin"
                  placeholderTextColor="#94a3b8"
                  value={value}
                  onChangeText={onChange}
                />
              )}
            />
          </View>
        </View>

        {/* TARJETA 2: Detalles Técnicos */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>🎛️</Text>
            <Text style={styles.cardTitle}>Ficha Técnica</Text>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Tono Original *</Text>
              <Controller
                control={control}
                name="tono"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[styles.input, errors.tono && styles.inputError]}
                    placeholder="Ej. Do Mayor, C"
                    placeholderTextColor="#94a3b8"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.tono && <Text style={styles.errorText}>{errors.tono.message}</Text>}
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Tempo (BPM)</Text>
              <Controller
                control={control}
                name="bpm"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. 80"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Enlace de Referencia (Audio)</Text>
            <Controller
              control={control}
              name="enlace"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  style={[styles.input, errors.enlace && styles.inputError]}
                  placeholder="YouTube, Spotify, etc."
                  placeholderTextColor="#94a3b8"
                  keyboardType="url"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                />
              )}
            />
            {errors.enlace && <Text style={styles.errorText}>{errors.enlace.message}</Text>}
          </View>
        </View>

        {/* TARJETA 3: Letra y Acordes */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>📝</Text>
            <Text style={styles.cardTitle}>Letra y Acordes *</Text>
          </View>
          
          <Text style={styles.helperText}>
            Escribe o pega la letra de la canción. Para añadir acordes, envuélvelos en corchetes justo antes de la sílaba correspondiente. Ej: Tú has [C]venido a la o[G]rilla.
          </Text>

          <View style={styles.inputGroup}>
            <Controller
              control={control}
              name="letra"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  style={[styles.input, styles.textArea, errors.letra && styles.inputError]}
                  placeholder="Introduce la letra completa aquí..."
                  placeholderTextColor="#94a3b8"
                  multiline={true}
                  numberOfLines={10}
                  textAlignVertical="top"
                  value={value}
                  onChangeText={onChange}
                />
              )}
            />
            {errors.letra && <Text style={styles.errorText}>{errors.letra.message}</Text>}
          </View>
        </View>

      </ScrollView>

      {/* BOTTOM ACTION BAR */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.btnCancel} onPress={() => reset()}>
          <Text style={styles.btnCancelText}>Cancelar</Text>
        </TouchableOpacity>

        {/* handleSubmit envuelve a nuestra función onSubmit */}
        <TouchableOpacity style={styles.btnSave} onPress={handleSubmit(onSubmit)}>
          <Text style={styles.btnSaveText}>✓ Guardar Canción</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnIcon: {
    fontSize: 20,
    color: '#475569',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
    gap: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 12,
    marginBottom: 16,
    gap: 8,
  },
  cardIcon: {
    fontSize: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 16,
    lineHeight: 18,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '600',
  },
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
    marginLeft: 4,
  },
  textArea: {
    minHeight: 200,
    paddingTop: 16,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 10,
  },
  btnCancel: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancelText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 15,
  },
  btnSave: {
    flex: 2,
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  btnSaveText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 15,
  },
});