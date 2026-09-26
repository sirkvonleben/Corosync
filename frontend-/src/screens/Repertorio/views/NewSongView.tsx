/**
 * @file NewSongView.tsx
 * @description Pantalla para la creación de nuevas canciones en el repertorio.
 * Permite definir tono, BPM, etiquetas, cargar audio e importar letra desde texto o archivo TXT.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, 
  Platform, StatusBar, KeyboardAvoidingView, Alert, Modal 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { CustomButton } from '../../../components/CustomButton';
import { Song } from '../../../models/types';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
const songSchema = z.object({
  titulo: z.string().min(3, 'Mínimo 3 caracteres'),
  tonoBase: z.string().min(1, 'Elige un tono'),
  bpm: z.string().optional(),
  etiquetas: z.array(z.string()).optional(),
  letraCruda: z.string().min(10, 'La letra es demasiado corta').optional()
});

export type SongFormData = z.infer<typeof songSchema>;
export type EditorTab = 'Importar' | 'Manual';

const CONSTANTS = {
  TONES: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
  DEFAULT_TAGS: ['Entrada', 'Piedad', 'Gloria', 'Aleluya', 'Ofertorio', 'Santo', 'Paz', 'Cordero', 'Comunión', 'Salida', 'Adoración', 'Ordinario'],
  MAX_BPM_LENGTH: 3,
  MIN_CUSTOM_TAG_LENGTH: 2,
} as const;

const MESSAGES = {
  SAVE_SUCCESS_TITLE: 'Éxito',
  SAVE_SUCCESS_BODY: 'Canción agregada al repertorio.',
  ERROR_TITLE: 'Error',
  ERROR_AUDIO: 'No se pudo seleccionar el audio.',
  ERROR_TXT: 'No se pudo leer el archivo de texto.',
  ERROR_SAVE: 'No se pudo guardar la canción.',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#94a3b8',
  TEXT_SECONDARY: '#475569',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  BORDER_LIGHT: '#f1f5f9',
  BORDER_DARK: '#e2e8f0',
  BORDER_INPUT: '#cbd5e1',
  ERROR_TEXT: '#ef4444',
  IMPORT_BG: '#fdf4ff',
  IMPORT_BORDER: '#fbcfe8',
  IMPORT_TEXT: '#9333ea',
  HELPER_BG: '#fffbeb',
  HELPER_BORDER: '#fde68a',
  HELPER_TEXT: '#d97706',
  TAG_BG: '#f0fdf4',
  TAG_BORDER: '#bbf7d0',
  TAG_TEXT: '#16a34a',
  OVERLAY: 'rgba(0,0,0,0.3)',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Custom Hook orquestador para manejar los formularios, modales, archivos y Firebase.
 */
function useSongFormManager() {
  const { addSong } = useCoroContext();
  const navigation = useNavigation<NavigationProp<any>>();

  // Estado Local de Interfaz
  const [activeTab, setActiveTab] = useState<EditorTab>('Manual');
  const [showToneModal, setShowToneModal] = useState(false);
  const [showTagsModal, setShowTagsModal] = useState(false);
  const [selectedAudio, setSelectedAudio] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  
  const [customTagInput, setCustomTagInput] = useState('');
  const [partesDisponibles, setPartesDisponibles] = useState<string[]>([...CONSTANTS.DEFAULT_TAGS]);

  // Hook Form
  const form = useForm<SongFormData>({
    resolver: zodResolver(songSchema), 
    mode: 'onChange',
    defaultValues: { titulo: '', tonoBase: 'C', bpm: '', etiquetas: [], letraCruda: '' }
  });

  const { reset, setValue } = form;

  // Handlers de Archivos
  const handlePickAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['audio/mpeg', 'audio/wav', 'audio/*'] });
      if (!result.canceled && result.assets.length > 0) {
        setSelectedAudio(result.assets[0]);
      }
    } catch (e) { 
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_AUDIO); 
    }
  };

  const handlePickTxt = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'text/plain' });
      if (!result.canceled && result.assets.length > 0) {
        const textContent = await FileSystem.readAsStringAsync(result.assets[0].uri);
        setValue('letraCruda', textContent, { shouldValidate: true, shouldDirty: true });
        setActiveTab('Manual'); 
      }
    } catch (e) { 
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_TXT); 
    }
  };

  const handleCreateCustomTag = (currentSelections: string[], updateField: (val: string[]) => void) => {
    const cleanTag = customTagInput.trim();
    if (cleanTag.length > CONSTANTS.MIN_CUSTOM_TAG_LENGTH && !partesDisponibles.includes(cleanTag)) {
      setPartesDisponibles(prev => [...prev, cleanTag]);
      updateField([...currentSelections, cleanTag]);
      setCustomTagInput('');
    }
  };

  // Submit Handler
  const onSubmit = async (data: SongFormData) => {
    try {
      const nuevaCancion: Partial<Song> = {
        titulo: data.titulo,
        tonoBase: data.tonoBase, 
        bpm: data.bpm ? parseInt(data.bpm, 10) : undefined,
        etiquetas: data.etiquetas as any, 
        letra: data.letraCruda || '',
        hasChords: !!(data.letraCruda?.includes('[') && data.letraCruda?.includes(']')),
        audioUrl: selectedAudio ? selectedAudio.uri : undefined 
      };

      // Cast Omit requerido si la interfaz Song exige el ID (lo crea Firebase)
      await addSong(nuevaCancion as Omit<Song, 'id'>); 
      
      Alert.alert(MESSAGES.SAVE_SUCCESS_TITLE, MESSAGES.SAVE_SUCCESS_BODY, [
        { text: 'OK', onPress: () => { reset(); navigation.goBack(); } }
      ]);
    } catch (error) { 
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_SAVE); 
    }
  };

  return {
    navigation,
    form,
    activeTab, setActiveTab,
    showToneModal, setShowToneModal,
    showTagsModal, setShowTagsModal,
    selectedAudio,
    customTagInput, setCustomTagInput,
    partesDisponibles,
    handlePickAudio,
    handlePickTxt,
    handleCreateCustomTag,
    onSubmit
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function NewSongView() {
  // A. Estado de Interfaz (Local)
  const insets = useSafeAreaInsets();

  // B. Orquestación / Hooks de Dominio
  const {
    navigation,
    form: { control, handleSubmit, watch, formState: { errors, isValid } },
    activeTab, setActiveTab,
    showToneModal, setShowToneModal,
    showTagsModal, setShowTagsModal,
    selectedAudio,
    customTagInput, setCustomTagInput,
    partesDisponibles,
    handlePickAudio,
    handlePickTxt,
    handleCreateCustomTag,
    onSubmit
  } = useSongFormManager();

  const selectedTags = watch('etiquetas') || [];

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Pantalla basada puramente en estado local, no requiere early returns asíncronos.

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flexOne} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
        {/* CABECERA */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.backBtnIcon}>←</Text>
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Nueva Canción</Text>
              <Text style={styles.headerSubtitle}>Repertorio General</Text>
            </View>
          </View>
        </View>

        {/* CONTENIDO SCROLLEABLE */}
        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>TÍTULO DE LA CANCIÓN</Text>
              <Controller control={control} name="titulo" render={({ field: { onChange, value } }) => (
                <TextInput 
                  style={[styles.input, errors.titulo && styles.inputError]} 
                  placeholder="Ej. Pescador de Hombres" 
                  placeholderTextColor={COLORS.TEXT_MUTED} 
                  value={value} 
                  onChangeText={onChange} 
                />
              )} />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderTitle}>
              <Text style={styles.emojiIcon}>💿</Text>
              <Text style={styles.cardHeaderTitleText}>Audio y Parámetros</Text>
            </View>

            <TouchableOpacity style={styles.uploadBox} onPress={handlePickAudio}>
              <Text style={styles.uploadIcon}>⬆️</Text>
              <Text style={styles.uploadTitle}>Adjuntar Canción (MP3/WAV)</Text>
              <Text style={[styles.uploadSubtitle, selectedAudio && styles.uploadSubtitleActive]}>
                {selectedAudio ? selectedAudio.name : 'Ningún archivo seleccionado'}
              </Text>
            </TouchableOpacity>

            <View style={styles.row}>
              <View style={styles.colLeft}>
                <Text style={styles.label}>TONO ORIGINAL</Text>
                <Controller control={control} name="tonoBase" render={({ field: { value } }) => (
                  <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowToneModal(true)}>
                    <Text style={styles.inputBorderLess}>{value}</Text>
                    <Text style={styles.iconInside}>⌄</Text>
                  </TouchableOpacity>
                )} />
              </View>
              
              <View style={styles.flexOne}>
                <Text style={styles.label}>BPM</Text>
                <Controller control={control} name="bpm" render={({ field: { onChange, value } }) => (
                  <View style={styles.inputWithIcon}>
                    <TextInput 
                      style={styles.inputBorderLess} 
                      placeholder="Ej. 110" 
                      placeholderTextColor={COLORS.TEXT_MUTED} 
                      keyboardType="numeric" 
                      maxLength={CONSTANTS.MAX_BPM_LENGTH} 
                      value={value} 
                      onChangeText={onChange} 
                    />
                  </View>
                )} />
              </View>
            </View>

            <View style={styles.marginTop16}>
               <Text style={styles.label}>ETIQUETAS LITÚRGICAS (OPCIONAL)</Text>
               <TouchableOpacity style={[styles.dropdownButton, styles.marginBottom8]} onPress={() => setShowTagsModal(true)}>
                  <Text style={[styles.inputBorderLess, selectedTags.length === 0 && {color: COLORS.TEXT_MUTED}]}>
                    {selectedTags.length > 0 ? `${selectedTags.length} seleccionadas` : 'Añadir etiquetas...'}
                  </Text>
                  <Text style={styles.iconInside}>+</Text>
               </TouchableOpacity>
               
               <View style={styles.wrapContainer}>
                  {selectedTags.map((tag) => (
                    <View key={tag} style={styles.selectedTagPill}>
                      <Text style={styles.selectedTagText}>{tag}</Text>
                    </View>
                  ))}
               </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderTitle}>
              <Text style={styles.emojiIcon}>📄</Text>
              <Text style={styles.cardHeaderTitleText}>Letra y Acordes</Text>
            </View>
            
            <View style={styles.segmentedControl}>
              <TouchableOpacity style={[styles.segmentBtn, activeTab === 'Importar' && styles.segmentBtnSelected]} onPress={() => setActiveTab('Importar')}>
                <Text style={[styles.segmentBtnText, activeTab === 'Importar' && { color: COLORS.PRIMARY }]}>Importar TXT</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.segmentBtn, activeTab === 'Manual' && styles.segmentBtnSelected]} onPress={() => setActiveTab('Manual')}>
                <Text style={[styles.segmentBtnText, activeTab === 'Manual' && { color: COLORS.PRIMARY }]}>Escritura Manual</Text>
              </TouchableOpacity>
            </View>

            {activeTab === 'Importar' ? (
              <TouchableOpacity style={styles.importUploadBox} onPress={handlePickTxt}>
                <Text style={styles.uploadIcon}>⬆️</Text>
                <Text style={styles.importUploadTitle}>Subir archivo (.txt)</Text>
                <Text style={styles.uploadSubtitle}>El texto se extraerá y copiará al editor</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.marginTop16}>
                <View style={styles.helperAlert}>
                  <Text style={styles.helperText}>💡 Usa corchetes para los acordes. Ej: [D]Vienen con a[A7]legría.</Text>
                </View>
                <Controller control={control} name="letraCruda" render={({ field: { onChange, value } }) => (
                  <TextInput 
                    style={styles.textArea} 
                    placeholder="Pega o escribe tu letra aquí..." 
                    placeholderTextColor={COLORS.TEXT_MUTED} 
                    multiline={true} 
                    textAlignVertical="top" 
                    value={value} 
                    onChangeText={onChange} 
                  />
                )} />
              </View>
            )}
          </View>

        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
          <CustomButton title="Cancelar" variant="secondary" onPress={() => navigation.goBack()} style={styles.flexOne} />
          <CustomButton title="✔️ Finalizar" variant="primary" onPress={handleSubmit(onSubmit)} disabled={!isValid} style={styles.flexTwo} />
        </View>

        {/* ============================================================================ */}
        {/* MODALES HOISTED AL ROOT */}
        {/* ============================================================================ */}

        {/* Modal Tono */}
        <Modal visible={showToneModal} transparent animationType="fade">
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowToneModal(false)}>
            <View style={[styles.dropdownMenu, styles.modalMaxHeight300]}>
              <ScrollView>
                <Controller control={control} name="tonoBase" render={({ field: { onChange, value } }) => (
                  <>
                    {CONSTANTS.TONES.map((tone) => (
                      <TouchableOpacity key={tone} style={styles.dropdownItem} onPress={() => { onChange(tone); setShowToneModal(false); }}>
                        <Text style={[styles.dropdownItemText, value === tone && styles.dropdownItemTextActive]}>{tone}</Text>
                      </TouchableOpacity>
                    ))}
                  </>
                )} />
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Modal Etiquetas */}
        <Modal visible={showTagsModal} transparent animationType="fade">
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
            <View style={[styles.dropdownMenu, styles.modalMaxHeight80]}>
              <View style={styles.modalHeaderTags}>
                <Text style={styles.modalHeaderTagsText}>Seleccionar Etiquetas</Text>
                <TouchableOpacity onPress={() => setShowTagsModal(false)}>
                  <Text style={styles.modalCloseText}>Cerrar</Text>
                </TouchableOpacity>
              </View>
              
              <Controller control={control} name="etiquetas" render={({ field: { onChange, value } }) => {
                const selecciones = value || [];
                const toggleParte = (parte: string) => selecciones.includes(parte) ? onChange(selecciones.filter(p => p !== parte)) : onChange([...selecciones, parte]);
                
                return (
                  <>
                    <View style={styles.customTagRow}>
                      <TextInput 
                        style={styles.customTagInput} 
                        placeholder="Crear nueva etiqueta..." 
                        value={customTagInput} 
                        onChangeText={setCustomTagInput} 
                      />
                      <TouchableOpacity style={styles.addCustomTagBtn} onPress={() => handleCreateCustomTag(selecciones, onChange)}>
                        <Text style={styles.addCustomTagBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>

                    <ScrollView keyboardShouldPersistTaps="handled">
                      {partesDisponibles.map((parte) => (
                        <TouchableOpacity key={parte} style={styles.dropdownItemRow} onPress={() => toggleParte(parte)}>
                          <Text style={[styles.dropdownItemText, selecciones.includes(parte) && styles.dropdownItemTextActive]}>{parte}</Text>
                          {selecciones.includes(parte) && <Text style={styles.checkIcon}>✓</Text>}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </>
                );
              }} />
            </View>
          </KeyboardAvoidingView>
        </Modal>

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
  colLeft: { flex: 1, marginRight: 12 },
  marginTop16: { marginTop: 16 },
  marginBottom8: { marginBottom: 8 },
  emojiIcon: { fontSize: 16, marginRight: 6 },
  
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_DARK, zIndex: 10 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.BORDER_LIGHT, justifyContent: 'center', alignItems: 'center' },
  backBtnIcon: { fontSize: 20, color: COLORS.TEXT_SECONDARY, fontWeight: 'bold' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, fontWeight: '600', color: COLORS.TEXT_MUTED },
  
  mainScroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 130 },
  card: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 20, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: COLORS.BORDER_DARK, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeaderTitle: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT, paddingBottom: 12 },
  cardHeaderTitleText: { fontSize: 16, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  
  input: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  inputError: { borderColor: COLORS.ERROR_TEXT },
  
  uploadBox: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_INPUT, borderStyle: 'dashed', borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 16 },
  uploadIcon: { fontSize: 24, marginBottom: 8 },
  uploadTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.TEXT_MAIN, marginBottom: 4 },
  uploadSubtitle: { fontSize: 12, color: COLORS.TEXT_MUTED },
  uploadSubtitleActive: { color: COLORS.PRIMARY, fontWeight: 'bold' },
  
  importUploadBox: { marginTop: 16, backgroundColor: COLORS.IMPORT_BG, borderColor: COLORS.IMPORT_BORDER, borderWidth: 1, borderStyle: 'dashed', borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 16 },
  importUploadTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.IMPORT_TEXT, marginBottom: 4 },
  
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16 },
  inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  iconInside: { fontSize: 18, color: COLORS.TEXT_MUTED },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16 },
  
  modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 },
  dropdownMenu: { width: '80%', backgroundColor: COLORS.BG_SURFACE, borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  modalMaxHeight300: { maxHeight: 300 },
  modalMaxHeight80: { maxHeight: '80%' },
  
  dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  dropdownItemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  dropdownItemText: { fontSize: 15, color: COLORS.TEXT_SECONDARY, fontWeight: '500' },
  dropdownItemTextActive: { color: COLORS.PRIMARY, fontWeight: 'bold' },
  checkIcon: { color: COLORS.PRIMARY },
  
  modalHeaderTags: { padding: 16, borderBottomWidth: 1, borderColor: COLORS.BORDER_LIGHT, flexDirection: 'row', justifyContent: 'space-between' },
  modalHeaderTagsText: { fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  modalCloseText: { color: COLORS.TEXT_MUTED },
  
  customTagRow: { padding: 16, backgroundColor: COLORS.BG_MAIN, borderBottomWidth: 1, borderColor: COLORS.BORDER_DARK, flexDirection: 'row', gap: 8 },
  customTagInput: { flex: 1, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_INPUT, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 },
  addCustomTagBtn: { backgroundColor: COLORS.PRIMARY, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  addCustomTagBtnText: { color: COLORS.TEXT_LIGHT, fontWeight: 'bold' },
  
  segmentedControl: { flexDirection: 'row', backgroundColor: COLORS.BG_MAIN, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: COLORS.BORDER_DARK },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnSelected: { backgroundColor: COLORS.BG_SURFACE, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  segmentBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.TEXT_MUTED },
  
  textArea: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '500', minHeight: 150 }, 
  
  helperAlert: { backgroundColor: COLORS.HELPER_BG, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: COLORS.HELPER_BORDER, marginBottom: 12 },
  helperText: { color: COLORS.HELPER_TEXT, fontSize: 12, fontWeight: '600' },
  
  wrapContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  selectedTagPill: { paddingHorizontal: 12, paddingVertical: 4, backgroundColor: COLORS.TAG_BG, borderWidth: 1, borderColor: COLORS.TAG_BORDER, borderRadius: 6 },
  selectedTagText: { fontSize: 11, fontWeight: 'bold', color: COLORS.TAG_TEXT, letterSpacing: 0.5 },
  
  bottomBar: { flexDirection: 'row', padding: 16, backgroundColor: COLORS.BG_SURFACE, borderTopWidth: 1, borderTopColor: COLORS.BORDER_DARK, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 }
});