// frontend-snc/src/screens/Repertorio/views/NewSongView.tsx

import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Platform, StatusBar, KeyboardAvoidingView, Alert, Modal } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCoroContext } from '../../../context/CoroContext';
import { CustomButton } from '../../../components/CustomButton';

const songSchema = z.object({
  titulo: z.string().min(3, 'Mínimo 3 caracteres'),
  tonoBase: z.string().min(1, 'Elige un tono'),
  bpm: z.string().optional(),
  etiquetas: z.array(z.string()).optional(),
  letraCruda: z.string().min(10, 'La letra es demasiado corta').optional()
});

type SongFormData = z.infer<typeof songSchema>;

export const NewSongView = () => {
  const navigation = useNavigation<any>();
  const { addSong } = useCoroContext();

  const [activeTab, setActiveTab] = useState<'Importar' | 'Manual'>('Manual');
  const [showToneModal, setShowToneModal] = useState(false);
  const [showTagsModal, setShowTagsModal] = useState(false);
  
  const [selectedAudio, setSelectedAudio] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  // Estado para crear etiquetas personalizadas
  const [customTagInput, setCustomTagInput] = useState('');
  const [partesDisponibles, setPartesDisponibles] = useState(['Entrada', 'Piedad', 'Gloria', 'Aleluya', 'Ofertorio', 'Santo', 'Paz', 'Cordero', 'Comunión', 'Salida', 'Adoración', 'Ordinario']);

  const tones = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const { control, handleSubmit, reset, formState: { errors, isValid }, setValue, watch } = useForm<SongFormData>({
    resolver: zodResolver(songSchema), mode: 'onChange',
    defaultValues: { titulo: '', tonoBase: 'C', bpm: '', etiquetas: [], letraCruda: '' }
  });

  const selectedTags = watch('etiquetas') || [];

  const handlePickAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['audio/mpeg', 'audio/wav', 'audio/*'] });
      if (!result.canceled && result.assets.length > 0) setSelectedAudio(result.assets[0]);
    } catch (e) { Alert.alert('Error', 'No se pudo seleccionar el audio'); }
  };

  const handlePickTxt = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'text/plain' });
      if (!result.canceled && result.assets.length > 0) {
        const textContent = await FileSystem.readAsStringAsync(result.assets[0].uri);
        setValue('letraCruda', textContent, { shouldValidate: true, shouldDirty: true });
        setActiveTab('Manual'); 
      }
    } catch (e) { Alert.alert('Error', 'No se pudo leer el archivo de texto.'); }
  };

  const onSubmit = async (data: SongFormData) => {
    try {
      const nuevaCancion: any = {
        titulo: data.titulo,
        tonoBase: data.tonoBase, 
        bpm: data.bpm ? parseInt(data.bpm) : null,
        etiquetas: data.etiquetas || [],
        letra: data.letraCruda || '',
        hasChords: data.letraCruda?.includes('[') && data.letraCruda?.includes(']') ? true : false,
        audioUrl: selectedAudio ? selectedAudio.uri : null 
      };

      await addSong(nuevaCancion); 
      Alert.alert('Éxito', 'Canción agregada al repertorio.', [{ text: 'OK', onPress: () => { reset(); navigation.goBack(); } }]);
    } catch (error) { Alert.alert('Error', 'No se pudo guardar la canción.'); }
  };
const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}><Text style={styles.backBtnIcon}>←</Text></TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Nueva Canción</Text>
              <Text style={styles.headerSubtitle}>Repertorio General</Text>
            </View>
          </View>
        </View>

        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>TÍTULO DE LA CANCIÓN</Text>
              <Controller control={control} name="titulo" render={({ field: { onChange, value } }) => (
                <TextInput style={[styles.input, errors.titulo && styles.inputError]} placeholder="Ej. Pescador de Hombres" placeholderTextColor="#94a3b8" value={value} onChangeText={onChange} />
              )} />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderTitle}><Text style={{fontSize: 16, marginRight: 6}}>💿</Text><Text style={styles.cardHeaderTitleText}>Audio y Parámetros</Text></View>

            <TouchableOpacity style={styles.uploadBox} onPress={handlePickAudio}>
              <Text style={styles.uploadIcon}>⬆️</Text>
              <Text style={styles.uploadTitle}>Adjuntar Canción (MP3/WAV)</Text>
              <Text style={[styles.uploadSubtitle, selectedAudio && {color: '#2563eb', fontWeight: 'bold'}]}>
                {selectedAudio ? selectedAudio.name : 'Ningún archivo seleccionado'}
              </Text>
            </TouchableOpacity>

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={styles.label}>TONO ORIGINAL</Text>
                <Controller control={control} name="tonoBase" render={({ field: { onChange, value } }) => (
                  <>
                    <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowToneModal(true)}>
                      <Text style={styles.inputBorderLess}>{value}</Text>
                      <Text style={styles.iconInside}>⌄</Text>
                    </TouchableOpacity>
                    <Modal visible={showToneModal} transparent animationType="fade">
                      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowToneModal(false)}>
                        <View style={[styles.dropdownMenu, {maxHeight: 300}]}>
                          <ScrollView>
                            {tones.map((tone) => (
                              <TouchableOpacity key={tone} style={styles.dropdownItem} onPress={() => { onChange(tone); setShowToneModal(false); }}>
                                <Text style={[styles.dropdownItemText, value === tone && { color: '#2563eb', fontWeight: 'bold' }]}>{tone}</Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      </TouchableOpacity>
                    </Modal>
                  </>
                )} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>BPM</Text>
                <Controller control={control} name="bpm" render={({ field: { onChange, value } }) => (
                  <View style={styles.inputWithIcon}>
                    {/* 👇 LÍMITE DE 3 DÍGITOS APLICADO 👇 */}
                    <TextInput style={styles.inputBorderLess} placeholder="Ej. 110" placeholderTextColor="#94a3b8" keyboardType="numeric" maxLength={3} value={value} onChangeText={onChange} />
                  </View>
                )} />
              </View>
            </View>

            <View style={{marginTop: 16}}>
               <Text style={styles.label}>ETIQUETAS LITÚRGICAS (OPCIONAL)</Text>
               <TouchableOpacity style={[styles.dropdownButton, {marginBottom: 8}]} onPress={() => setShowTagsModal(true)}>
                  <Text style={[styles.inputBorderLess, selectedTags.length === 0 && {color: '#94a3b8'}]}>
                    {selectedTags.length > 0 ? `${selectedTags.length} seleccionadas` : 'Añadir etiquetas...'}
                  </Text>
                  <Text style={styles.iconInside}>+</Text>
               </TouchableOpacity>
               
               <View style={styles.wrapContainer}>
                  {selectedTags.map((tag) => (
                    <View key={tag} style={styles.selectedTagPill}><Text style={styles.selectedTagText}>{tag}</Text></View>
                  ))}
               </View>

               <Controller control={control} name="etiquetas" render={({ field: { onChange, value } }) => {
                  const selecciones = value || [];
                  const toggleParte = (parte: string) => selecciones.includes(parte) ? onChange(selecciones.filter(p => p !== parte)) : onChange([...selecciones, parte]);
                  
                  // Función para crear nueva etiqueta
                  const handleCreateCustomTag = () => {
                    const cleanTag = customTagInput.trim();
                    if (cleanTag.length > 2 && !partesDisponibles.includes(cleanTag)) {
                      setPartesDisponibles([...partesDisponibles, cleanTag]);
                      onChange([...selecciones, cleanTag]);
                      setCustomTagInput('');
                    }
                  };

                  return (
                    <Modal visible={showTagsModal} transparent animationType="fade">
                      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
                        <View style={[styles.dropdownMenu, {maxHeight: '80%'}]}>
                          <View style={{padding: 16, borderBottomWidth: 1, borderColor: '#f1f5f9', flexDirection: 'row', justifyContent: 'space-between'}}>
                            <Text style={{fontWeight: 'bold', color: '#1e293b'}}>Seleccionar Etiquetas</Text>
                            <TouchableOpacity onPress={() => setShowTagsModal(false)}><Text style={{color: '#94a3b8'}}>Cerrar</Text></TouchableOpacity>
                          </View>
                          
                          {/* 👇 INPUT PARA CREAR ETIQUETAS 👇 */}
                          <View style={{padding: 16, backgroundColor: '#f8fafc', borderBottomWidth: 1, borderColor: '#e2e8f0', flexDirection: 'row', gap: 8}}>
                            <TextInput style={styles.customTagInput} placeholder="Crear nueva etiqueta..." value={customTagInput} onChangeText={setCustomTagInput} />
                            <TouchableOpacity style={styles.addCustomTagBtn} onPress={handleCreateCustomTag}>
                              <Text style={{color: '#fff', fontWeight: 'bold'}}>+</Text>
                            </TouchableOpacity>
                          </View>

                          <ScrollView keyboardShouldPersistTaps="handled">
                            {partesDisponibles.map((parte) => (
                              <TouchableOpacity key={parte} style={[styles.dropdownItem, {flexDirection: 'row', justifyContent: 'space-between'}]} onPress={() => toggleParte(parte)}>
                                <Text style={[styles.dropdownItemText, selecciones.includes(parte) && { color: '#2563eb', fontWeight: 'bold' }]}>{parte}</Text>
                                {selecciones.includes(parte) && <Text style={{color: '#2563eb'}}>✓</Text>}
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      </KeyboardAvoidingView>
                    </Modal>
                  );
                }} />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderTitle}><Text style={{fontSize: 16, marginRight: 6}}>📄</Text><Text style={styles.cardHeaderTitleText}>Letra y Acordes</Text></View>
            <View style={styles.segmentedControl}>
              <TouchableOpacity style={[styles.segmentBtn, activeTab === 'Importar' && styles.segmentBtnSelected]} onPress={() => setActiveTab('Importar')}><Text style={[styles.segmentBtnText, activeTab === 'Importar' && { color: '#2563eb' }]}>Importar TXT</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.segmentBtn, activeTab === 'Manual' && styles.segmentBtnSelected]} onPress={() => setActiveTab('Manual')}><Text style={[styles.segmentBtnText, activeTab === 'Manual' && { color: '#2563eb' }]}>Escritura Manual</Text></TouchableOpacity>
            </View>

            {activeTab === 'Importar' ? (
              <TouchableOpacity style={[styles.uploadBox, {marginTop: 16, backgroundColor: '#fdf4ff', borderColor: '#fbcfe8'}]} onPress={handlePickTxt}>
                <Text style={styles.uploadIcon}>⬆️</Text>
                <Text style={[styles.uploadTitle, {color: '#9333ea'}]}>Subir archivo (.txt)</Text>
                <Text style={styles.uploadSubtitle}>El texto se extraerá y copiará al editor</Text>
              </TouchableOpacity>
            ) : (
              <View style={{marginTop: 16}}>
                <View style={styles.helperAlert}><Text style={styles.helperText}>💡 Usa corchetes para los acordes. Ej: [D]Vienen con a[A7]legría.</Text></View>
                <Controller control={control} name="letraCruda" render={({ field: { onChange, value } }) => (
                  <TextInput style={styles.textArea} placeholder="Pega o escribe tu letra aquí..." placeholderTextColor="#94a3b8" multiline={true} textAlignVertical="top" value={value} onChangeText={onChange} />
                )} />
              </View>
            )}
          </View>

        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
          <CustomButton title="Cancelar" variant="secondary" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
          <CustomButton title="✔️ Finalizar" variant="primary" onPress={handleSubmit(onSubmit)} disabled={!isValid} style={{ flex: 2 }} />
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', zIndex: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  backBtnIcon: { fontSize: 20, color: '#475569', fontWeight: 'bold' },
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
  inputError: { borderColor: '#ef4444' },
  uploadBox: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderStyle: 'dashed', borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 16 },
  uploadIcon: { fontSize: 24, marginBottom: 8 },
  uploadTitle: { fontSize: 15, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  uploadSubtitle: { fontSize: 12, color: '#94a3b8' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '600' },
  iconInside: { fontSize: 18, color: '#94a3b8' },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  dropdownMenu: { width: '80%', backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemText: { fontSize: 15, color: '#475569', fontWeight: '500' },
  customTagInput: { flex: 1, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 },
  addCustomTagBtn: { backgroundColor: '#2563eb', paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  segmentedControl: { flexDirection: 'row', backgroundColor: '#f8fafc', padding: 4, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnSelected: { backgroundColor: '#ffffff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentBtnText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  textArea: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1e293b', fontWeight: '500', minHeight: 150 }, 
  helperAlert: { backgroundColor: '#fffbeb', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#fde68a', marginBottom: 12 },
  helperText: { color: '#d97706', fontSize: 12, fontWeight: '600' },
  wrapContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  selectedTagPill: { paddingHorizontal: 12, paddingVertical: 4, backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 6 },
  selectedTagText: { fontSize: 11, fontWeight: 'bold', color: '#16a34a', letterSpacing: 0.5 },
  bottomBar: { flexDirection: 'row', padding: 16, paddingBottom: Platform.OS === 'android' ? 36 : 24, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 }
});