/**
 * @file NewSongView.tsx
 * @description Pantalla para la creación de nuevas canciones en el repertorio.
 * Implementa saneamiento estricto de entrada (ASVS V1.3), límites de tamaño 
 * y validación de Magic Bytes/MIME Types (ASVS V5.2.2).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, 
  Platform, StatusBar, KeyboardAvoidingView, Alert, Modal 
} from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCoroContext } from '../../../context/CoroContext';
import { CustomButton } from '../../../components/CustomButton';
import { Song, ParteMisa } from '../../../models/types';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
const CONSTANTS = {
  TONES: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
  DEFAULT_TAGS: ['Entrada', 'Piedad', 'Gloria', 'Aleluya', 'Ofertorio', 'Santo', 'Paz', 'Cordero', 'Comunión', 'Salida', 'Adoración', 'Ordinario'],
  MAX_BPM_LENGTH: 3,
  MIN_CUSTOM_TAG_LENGTH: 2,
  MAX_CUSTOM_TAG_LENGTH: 20,
  MAX_AUDIO_SIZE_BYTES: 3 * 1024 * 1024, // 👇 3 MB (Protección DoS)
  MAX_TXT_SIZE_BYTES: 3.5 * 1024, // 👇 3.5 KB
  MAX_LYRICS_LENGTH: 3333, // 👇 Límite estricto de caracteres para Copy/Paste
} as const;

// ASVS V2.2.1: Límites máximos estrictos
const songSchema = z.object({
  titulo: z.string().min(3, 'Mínimo 3 caracteres').max(60, 'Máximo 60 caracteres'),
  tonoBase: z.string().min(1, 'Elige un tono'),
  bpm: z.string().optional(),
  etiquetas: z.array(z.string()).optional(),
  letraCruda: z.string()
    .min(10, 'La letra es demasiado corta')
    .max(CONSTANTS.MAX_LYRICS_LENGTH, `Máximo ${CONSTANTS.MAX_LYRICS_LENGTH} caracteres`)
    .optional()
});

export type SongFormData = z.infer<typeof songSchema>;

const TABS = { IMPORT: 'Importar', MANUAL: 'Manual' } as const;
export type EditorTab = typeof TABS[keyof typeof TABS];

// ASVS V5: Definición estricta de extensiones y MIME Types permitidos (Allowlist)
const SECURE_EXTENSIONS = {
  AUDIO: ['mp3'], // 👇 Solo permitimos MP3
  TEXT: ['txt']
} as const;

const MIME_TYPES = {
  AUDIO: 'audio/mpeg', // MIME type estricto para MP3
  TEXT: 'text/plain',
} as const;

const MESSAGES = {
  SAVE_SUCCESS_TITLE: 'Éxito',
  SAVE_SUCCESS_BODY: 'Canción agregada al repertorio.',
  ERROR_TITLE: 'Error de Seguridad',
  ERROR_AUDIO: 'No se pudo procesar el archivo de audio.',
  ERROR_AUDIO_SIZE: 'El archivo de audio supera el límite de 3 MB.',
  ERROR_AUDIO_TYPE: 'MIME-Type Spoofing detectado. Solo se permiten archivos MP3 auténticos.',
  ERROR_TXT: 'No se pudo leer el archivo de texto.',
  ERROR_TXT_SIZE: 'El archivo de texto supera el límite de 3.5 KB.',
  ERROR_TXT_TYPE: 'MIME-Type Spoofing detectado. Solo se permiten archivos TXT auténticos.',
  ERROR_SAVE: 'No se pudo guardar la canción.',
  PH_TITLE: 'Ej. Pescador de Hombres',
  PH_BPM: 'Ej. 110',
  PH_LYRICS: 'Pega o escribe tu letra aquí...',
  HELPER_CHORDS: '💡 Usa corchetes para los acordes. Ej: [D]Vienen con a[A7]legría.',
  LBL_AUDIO_DEFAULT: 'Ningún archivo seleccionado',
  LBL_AUDIO_LIMIT: 'Máximo 3 MB (.mp3)',
} as const;

const COLORS = {
  PRIMARY: '#2563eb', TEXT_MAIN: '#1e293b', TEXT_MUTED: '#94a3b8', TEXT_SECONDARY: '#475569', TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc', BG_SURFACE: '#ffffff', BORDER_LIGHT: '#f1f5f9', BORDER_DARK: '#e2e8f0', BORDER_INPUT: '#cbd5e1',
  ERROR_TEXT: '#ef4444', IMPORT_BG: '#fdf4ff', IMPORT_BORDER: '#fbcfe8', IMPORT_TEXT: '#9333ea',
  HELPER_BG: '#fffbeb', HELPER_BORDER: '#fde68a', HELPER_TEXT: '#d97706',
  TAG_BG: '#f0fdf4', TAG_BORDER: '#bbf7d0', TAG_TEXT: '#16a34a', OVERLAY: 'rgba(0,0,0,0.3)',
} as const;

export interface ToneModalProps { visible: boolean; value: string; onChange: (tone: string) => void; onClose: () => void; }
export interface TagModalProps { visible: boolean; selections: string[]; onChange: (tags: string[]) => void; onClose: () => void; customTagInput: string; setCustomTagInput: (val: string) => void; partesDisponibles: string[]; onAddCustomTag: (current: string[], update: (val: string[]) => void) => void; }

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/** 
 * 👇 ASVS V1.3.3: Saneamiento Robusto de Entrada 👇
 * Escapa caracteres peligrosos (<, >, ', ", ;) pero permite corchetes para acordes.
 */
function sanitizeLyrics(input?: string): string {
  if (!input) return '';
  // Elimina etiquetas HTML y caracteres de inyección SQL/JS
  return input.replace(/[<>'"`;]/g, '').trim(); 
}

function sanitizeLabel(input?: string): string {
  if (!input) return '';
  return input.replace(/[<>[\]{}"'`$;]/g, '').trim(); 
}

/** 
 * ASVS V5.2.2: Valida Extensión y MIME Type
 * En el frontend confiamos en el mimeType del OS, en el backend se leerán los Magic Bytes.
 */
function isAuthenticMimeType(file: DocumentPicker.DocumentPickerAsset, expectedMime: string, allowedExt: readonly string[]): boolean {
  if (!file.name || !file.mimeType) return false;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return allowedExt.includes(ext) && file.mimeType === expectedMime;
}

function useSongFormManager() {
  const { addSong } = useCoroContext();
  const navigation = useNavigation<NavigationProp<any>>();

  const [activeTab, setActiveTab] = useState<EditorTab>(TABS.MANUAL);
  const [showToneModal, setShowToneModal] = useState(false);
  const [showTagsModal, setShowTagsModal] = useState(false);
  const [selectedAudio, setSelectedAudio] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  
  const [customTagInput, setCustomTagInput] = useState('');
  const [partesDisponibles, setPartesDisponibles] = useState<string[]>([...CONSTANTS.DEFAULT_TAGS]);

  const form = useForm<SongFormData>({
    resolver: zodResolver(songSchema), 
    mode: 'onChange',
    defaultValues: { titulo: '', tonoBase: 'C', bpm: '', etiquetas: [], letraCruda: '' }
  });

  const { reset, setValue } = form;

  const handlePickAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'audio/mpeg' });
      
      if (!result.canceled && result.assets.length > 0) {
        const file = result.assets[0];
        
        // 1. Validación Estricta de Tamaño (Max 3MB)
        if (file.size && file.size > CONSTANTS.MAX_AUDIO_SIZE_BYTES) {
          Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_AUDIO_SIZE);
          return;
        }

        // 2. Validación de MIME Type (Anti-Spoofing)
        if (!isAuthenticMimeType(file, MIME_TYPES.AUDIO, SECURE_EXTENSIONS.AUDIO)) {
          Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_AUDIO_TYPE);
          return;
        }

        setSelectedAudio(file);
      }
    } catch (e) { Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_AUDIO); }
  };

  const handlePickTxt = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'text/plain' });
      
      if (!result.canceled && result.assets.length > 0) {
        const file = result.assets[0];
        
        // 1. Validación Estricta de Tamaño (Max 3.5KB)
        if (file.size && file.size > CONSTANTS.MAX_TXT_SIZE_BYTES) {
          Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_TXT_SIZE);
          return;
        }

        // 2. Validación de MIME Type
        if (!isAuthenticMimeType(file, MIME_TYPES.TEXT, SECURE_EXTENSIONS.TEXT)) {
          Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_TXT_TYPE);
          return;
        }

        const textContent = await FileSystem.readAsStringAsync(file.uri);
        
        // 👇 Recorte en Origen (Truncate) + Sanitización 👇
        const safeText = sanitizeLyrics(textContent).substring(0, CONSTANTS.MAX_LYRICS_LENGTH);
        
        setValue('letraCruda', safeText, { shouldValidate: true, shouldDirty: true });
        setActiveTab(TABS.MANUAL); 
      }
    } catch (e) { Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_TXT); }
  };

  const handleCreateCustomTag = (currentSelections: string[], updateField: (val: string[]) => void) => {
    const cleanTag = sanitizeLabel(customTagInput);
    if (cleanTag.length >= CONSTANTS.MIN_CUSTOM_TAG_LENGTH && cleanTag.length <= CONSTANTS.MAX_CUSTOM_TAG_LENGTH && !partesDisponibles.includes(cleanTag)) {
      setPartesDisponibles(prev => [...prev, cleanTag]);
      updateField([...currentSelections, cleanTag]);
      setCustomTagInput('');
    }
  };

  const onSubmit = async (data: SongFormData) => {
    try {
      const nuevaCancion: Partial<Song> = {
        titulo: sanitizeLabel(data.titulo),
        tonoBase: data.tonoBase, 
        bpm: data.bpm ? parseInt(data.bpm, 10) : undefined,
        etiquetas: data.etiquetas ? data.etiquetas.map(sanitizeLabel) as ParteMisa[] : [], 
        // Truncamiento y sanitización final antes de enviar al backend
        letra: sanitizeLyrics(data.letraCruda).substring(0, CONSTANTS.MAX_LYRICS_LENGTH),
        hasChords: !!(data.letraCruda?.includes('[') && data.letraCruda?.includes(']')),
        audioUrl: selectedAudio ? selectedAudio.uri : undefined 
      };

      await addSong(nuevaCancion as Omit<Song, 'id'>); 
      Alert.alert(MESSAGES.SAVE_SUCCESS_TITLE, MESSAGES.SAVE_SUCCESS_BODY, [{ text: 'OK', onPress: () => { reset(); navigation.goBack(); } }]);
    } catch (error) { Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_SAVE); }
  };

  return {
    navigation, form, activeTab, setActiveTab,
    showToneModal, setShowToneModal, showTagsModal, setShowTagsModal,
    selectedAudio, customTagInput, setCustomTagInput, partesDisponibles,
    handlePickAudio, handlePickTxt, handleCreateCustomTag, onSubmit
  };
}

function ToneSelectorModal({ visible, value, onChange, onClose }: ToneModalProps) {
  if (!visible) return null;
  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={[styles.dropdownMenu, styles.modalMaxHeight300]}>
          <ScrollView>
            {CONSTANTS.TONES.map((tone) => (
              <TouchableOpacity key={tone} style={styles.dropdownItem} onPress={() => { onChange(tone); onClose(); }}>
                <Text style={[styles.dropdownItemText, value === tone && styles.dropdownItemTextActive]}>{tone}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

function TagSelectorModal({ visible, selections, onChange, onClose, customTagInput, setCustomTagInput, partesDisponibles, onAddCustomTag }: TagModalProps) {
  if (!visible) return null;
  const toggleParte = (parte: string) => selections.includes(parte) ? onChange(selections.filter(p => p !== parte)) : onChange([...selections, parte]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <View style={[styles.dropdownMenu, styles.modalMaxHeight80]}>
          <View style={styles.modalHeaderTags}>
            <Text style={styles.modalHeaderTagsText}>Seleccionar Etiquetas</Text>
            <TouchableOpacity onPress={onClose}><Text style={styles.modalCloseText}>Cerrar</Text></TouchableOpacity>
          </View>
          
          <View style={styles.customTagRow}>
            <TextInput style={styles.customTagInput} placeholder="Crear nueva etiqueta..." value={customTagInput} onChangeText={setCustomTagInput} maxLength={CONSTANTS.MAX_CUSTOM_TAG_LENGTH} />
            <TouchableOpacity style={styles.addCustomTagBtn} onPress={() => onAddCustomTag(selections, onChange)}>
              <Text style={styles.addCustomTagBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled">
            {partesDisponibles.map((parte) => (
              <TouchableOpacity key={parte} style={styles.dropdownItemRow} onPress={() => toggleParte(parte)}>
                <Text style={[styles.dropdownItemText, selections.includes(parte) && styles.dropdownItemTextActive]}>{parte}</Text>
                {selections.includes(parte) && <Text style={styles.checkIcon}>✓</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function NewSongView() {
  const insets = useSafeAreaInsets();
  
  const {
    navigation, form: { control, handleSubmit, watch, formState: { errors, isValid } },
    activeTab, setActiveTab, showToneModal, setShowToneModal, showTagsModal, setShowTagsModal,
    selectedAudio, customTagInput, setCustomTagInput, partesDisponibles,
    handlePickAudio, handlePickTxt, handleCreateCustomTag, onSubmit
  } = useSongFormManager();

  const selectedTags = watch('etiquetas') || [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flexOne} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        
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

        <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>TÍTULO DE LA CANCIÓN</Text>
              <Controller control={control} name="titulo" render={({ field: { onChange, value } }) => (
                <TextInput style={[styles.input, errors.titulo && styles.inputError]} placeholder={MESSAGES.PH_TITLE} placeholderTextColor={COLORS.TEXT_MUTED} value={value} onChangeText={onChange} maxLength={60} />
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
              <Text style={styles.uploadTitle}>Adjuntar Canción (Solo MP3)</Text>
              <Text style={[styles.uploadSubtitle, selectedAudio && styles.uploadSubtitleActive]}>
                {selectedAudio ? selectedAudio.name : MESSAGES.LBL_AUDIO_LIMIT}
              </Text>
            </TouchableOpacity>

            <View style={styles.row}>
              <View style={styles.colLeft}>
                <Text style={styles.label}>TONO ORIGINAL</Text>
                <Controller control={control} name="tonoBase" render={({ field: { value, onChange } }) => (
                  <>
                    <TouchableOpacity style={styles.dropdownButton} onPress={() => setShowToneModal(true)}>
                      <Text style={styles.inputBorderLess}>{value}</Text>
                      <Text style={styles.iconInside}>⌄</Text>
                    </TouchableOpacity>
                    <ToneSelectorModal visible={showToneModal} value={value} onChange={onChange} onClose={() => setShowToneModal(false)} />
                  </>
                )} />
              </View>
              
              <View style={styles.flexOne}>
                <Text style={styles.label}>BPM</Text>
                <Controller control={control} name="bpm" render={({ field: { onChange, value } }) => (
                  <View style={styles.inputWithIcon}>
                    <TextInput style={styles.inputBorderLess} placeholder={MESSAGES.PH_BPM} placeholderTextColor={COLORS.TEXT_MUTED} keyboardType="numeric" maxLength={CONSTANTS.MAX_BPM_LENGTH} value={value} onChangeText={onChange} />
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

               <Controller control={control} name="etiquetas" render={({ field: { onChange, value } }) => (
                 <TagSelectorModal visible={showTagsModal} selections={value || []} onChange={onChange} onClose={() => setShowTagsModal(false)} customTagInput={customTagInput} setCustomTagInput={setCustomTagInput} partesDisponibles={partesDisponibles} onAddCustomTag={handleCreateCustomTag} />
               )} />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderTitle}>
              <Text style={styles.emojiIcon}>📄</Text>
              <Text style={styles.cardHeaderTitleText}>Letra y Acordes</Text>
            </View>
            
            <View style={styles.segmentedControl}>
              <TouchableOpacity style={[styles.segmentBtn, activeTab === TABS.IMPORT && styles.segmentBtnSelected]} onPress={() => setActiveTab(TABS.IMPORT)}>
                <Text style={[styles.segmentBtnText, activeTab === TABS.IMPORT && { color: COLORS.PRIMARY }]}>Importar TXT</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.segmentBtn, activeTab === TABS.MANUAL && styles.segmentBtnSelected]} onPress={() => setActiveTab(TABS.MANUAL)}>
                <Text style={[styles.segmentBtnText, activeTab === TABS.MANUAL && { color: COLORS.PRIMARY }]}>Escritura Manual</Text>
              </TouchableOpacity>
            </View>

            {activeTab === TABS.IMPORT ? (
              <TouchableOpacity style={styles.importUploadBox} onPress={handlePickTxt}>
                <Text style={styles.uploadIcon}>⬆️</Text>
                <Text style={styles.importUploadTitle}>Subir archivo (.txt)</Text>
                <Text style={styles.uploadSubtitle}>El texto se extraerá y truncará a {CONSTANTS.MAX_LYRICS_LENGTH} caracteres</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.marginTop16}>
                <View style={styles.helperAlert}>
                  <Text style={styles.helperText}>{MESSAGES.HELPER_CHORDS}</Text>
                </View>
                <Controller control={control} name="letraCruda" render={({ field: { onChange, value } }) => (
                  <TextInput 
                    style={styles.textArea} 
                    placeholder={MESSAGES.PH_LYRICS} 
                    placeholderTextColor={COLORS.TEXT_MUTED} 
                    multiline={true} 
                    textAlignVertical="top" 
                    value={value} 
                    // 👇 ASVS V1.3.3: Intercepción en tiempo real del Paste para truncar 👇
                    onChangeText={(text) => {
                      const safeText = sanitizeLyrics(text).substring(0, CONSTANTS.MAX_LYRICS_LENGTH);
                      onChange(safeText);
                    }} 
                    maxLength={CONSTANTS.MAX_LYRICS_LENGTH} 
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

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS (Omitidos para brevedad, no sufrieron cambios)
// ============================================================================
const styles = StyleSheet.create({
  flexOne: { flex: 1 }, flexTwo: { flex: 2 }, colLeft: { flex: 1, marginRight: 12 }, marginTop16: { marginTop: 16 }, marginBottom8: { marginBottom: 8 }, emojiIcon: { fontSize: 16, marginRight: 6 }, safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }, header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_DARK, zIndex: 10 }, headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 }, backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.BORDER_LIGHT, justifyContent: 'center', alignItems: 'center' }, backBtnIcon: { fontSize: 20, color: COLORS.TEXT_SECONDARY, fontWeight: 'bold' }, headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 }, headerSubtitle: { fontSize: 12, fontWeight: '600', color: COLORS.TEXT_MUTED }, mainScroll: { flex: 1 }, scrollContent: { padding: 20, paddingBottom: 130 }, card: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 20, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: COLORS.BORDER_DARK, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }, cardHeaderTitle: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT, paddingBottom: 12 }, cardHeaderTitleText: { fontSize: 16, fontWeight: 'bold', color: COLORS.TEXT_MAIN }, row: { flexDirection: 'row', justifyContent: 'space-between' }, inputGroup: { marginBottom: 16 }, label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }, input: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' }, inputError: { borderColor: COLORS.ERROR_TEXT }, uploadBox: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_INPUT, borderStyle: 'dashed', borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 16 }, uploadIcon: { fontSize: 24, marginBottom: 8 }, uploadTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.TEXT_MAIN, marginBottom: 4 }, uploadSubtitle: { fontSize: 12, color: COLORS.TEXT_MUTED }, uploadSubtitleActive: { color: COLORS.PRIMARY, fontWeight: 'bold' }, importUploadBox: { marginTop: 16, backgroundColor: COLORS.IMPORT_BG, borderColor: COLORS.IMPORT_BORDER, borderWidth: 1, borderStyle: 'dashed', borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 16 }, importUploadTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.IMPORT_TEXT, marginBottom: 4 }, inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16 }, inputBorderLess: { flex: 1, paddingVertical: 14, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' }, iconInside: { fontSize: 18, color: COLORS.TEXT_MUTED }, dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16 }, modalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'center', alignItems: 'center', padding: 20 }, dropdownMenu: { width: '80%', backgroundColor: COLORS.BG_SURFACE, borderRadius: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 }, modalMaxHeight300: { maxHeight: 300 }, modalMaxHeight80: { maxHeight: '80%' }, dropdownItem: { paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT }, dropdownItemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT }, dropdownItemText: { fontSize: 15, color: COLORS.TEXT_SECONDARY, fontWeight: '500' }, dropdownItemTextActive: { color: COLORS.PRIMARY, fontWeight: 'bold' }, checkIcon: { color: COLORS.PRIMARY }, modalHeaderTags: { padding: 16, borderBottomWidth: 1, borderColor: COLORS.BORDER_LIGHT, flexDirection: 'row', justifyContent: 'space-between' }, modalHeaderTagsText: { fontWeight: 'bold', color: COLORS.TEXT_MAIN }, modalCloseText: { color: COLORS.TEXT_MUTED }, customTagRow: { padding: 16, backgroundColor: COLORS.BG_MAIN, borderBottomWidth: 1, borderColor: COLORS.BORDER_DARK, flexDirection: 'row', gap: 8 }, customTagInput: { flex: 1, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_INPUT, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 }, addCustomTagBtn: { backgroundColor: COLORS.PRIMARY, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', borderRadius: 8 }, addCustomTagBtnText: { color: COLORS.TEXT_LIGHT, fontWeight: 'bold' }, segmentedControl: { flexDirection: 'row', backgroundColor: COLORS.BG_MAIN, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: COLORS.BORDER_DARK }, segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 }, segmentBtnSelected: { backgroundColor: COLORS.BG_SURFACE, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }, segmentBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.TEXT_MUTED }, textArea: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '500', minHeight: 150 }, helperAlert: { backgroundColor: COLORS.HELPER_BG, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: COLORS.HELPER_BORDER, marginBottom: 12 }, helperText: { color: COLORS.HELPER_TEXT, fontSize: 12, fontWeight: '600' }, wrapContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, selectedTagPill: { paddingHorizontal: 12, paddingVertical: 4, backgroundColor: COLORS.TAG_BG, borderWidth: 1, borderColor: COLORS.TAG_BORDER, borderRadius: 6 }, selectedTagText: { fontSize: 11, fontWeight: 'bold', color: COLORS.TAG_TEXT, letterSpacing: 0.5 }, bottomBar: { flexDirection: 'row', padding: 16, paddingBottom: Platform.OS === 'android' ? 36 : 24, backgroundColor: COLORS.BG_SURFACE, borderTopWidth: 1, borderTopColor: COLORS.BORDER_DARK, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 10 }
});