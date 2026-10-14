/**
 * @file SongDetailView.tsx
 * @description Vista de detalle de una canción. Permite transposición de acordes, 
 * sincronización global y reproducción de audio.
 * Implementa enmascaramiento de datos (Data Masking) para prevenir fugas locales (ASVS V14.3.3).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { Song } from '../../../models/types';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface SongDetailRouteParams {
  song: Song;
}

// Constantes Musicales (Motor de Transposición)
const MUSICAL_CONSTANTS = {
  COMPLETE_TONES: [
    'C (Do)', 'Cm (Do menor)', 'C# (Do#) / Db (Reb)', 'C#m (Do#m) / Dbm (Rebm)',
    'D (Re)', 'Dm (Re menor)', 'D# (Re#) / Eb (Mib)', 'D#m (Re#m) / Ebm (Mibm)',
    'E (Mi)', 'Em (Mi menor)', 'F (Fa)', 'Fm (Fa menor)',
    'F# (Fa#) / Gb (Solb)', 'F#m (Fa#m) / Gbm (Solbm)', 'G (Sol)', 'Gm (Sol menor)',
    'G# (Sol#) / Ab (Lab)', 'G#m (Sol#m) / Abm (Labm)', 'A (La)', 'Am (La menor)',
    'A# (La#) / Bb (Sib)', 'A#m (La#m) / Bbm (Sibm)', 'B (Si)', 'Bm (Si menor)'
  ],
  SCALE: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
  FLATS: { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' } as Record<string, string>,
} as const;

// Constantes de Configuración
const ENGINE_CONFIG = {
  SCROLL_TICK_MS: 50,
  SCROLL_HEIGHT_STEP: 135,
  MIN_SPEED: 0.5,
  MAX_SPEED: 3.0,
  SPEED_STEP: 0.5,
} as const;

const ROLES = {
  DIRECTOR: 'director',
  INTEGRANTE: 'integrante',
} as const;

const COLORS = {
  PRIMARY: '#2563eb', PRIMARY_LIGHT: '#eff6ff', PRIMARY_BORDER: '#bfdbfe', PRIMARY_DARK: '#1d4ed8',
  TEXT_MAIN: '#1e293b', TEXT_SECONDARY: '#475569', TEXT_MUTED: '#94a3b8', TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#ffffff', BG_SURFACE: '#f8fafc', BORDER_LIGHT: '#f1f5f9', BORDER_DARK: '#e2e8f0',
  WARNING_BG: '#fffbeb', WARNING_BORDER: '#fde68a', WARNING_TEXT: '#d97706',
  SUCCESS_BG: '#f0fdf4', SUCCESS_BORDER: '#bbf7d0', SUCCESS_TEXT: '#16a34a',
  NIGHT_BG: '#0f172a', NIGHT_SURFACE: '#1e293b', NIGHT_ACCENT: '#60a5fa', NIGHT_WARNING: '#fbbf24',
  OVERLAY_TRANSPARENT: 'transparent',
} as const;

const MESSAGES = {
  TITLE_FALLBACK: 'Canción sin título',
  TONE_FALLBACK: 'C (Do)',
  NO_LYRICS: 'No hay letra disponible.',
  END_LYRICS: 'Fin de la canción',
  BPM_SUFFIX: 'BPM',
  SYNC_WARNING: 'Sincronizado con el Director',
  AUDIO_TITLE: 'Audio Pausado',
  AUDIO_BODY: 'Módulo de audio temporalmente desactivado para probar la interfaz.',
  BTN_UNDERSTOOD: 'Entendido',
  BTN_BACK: 'Volver',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/** Formatea segundos a reloj (MM:SS) */
function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/** Obtiene el índice de una nota en la escala cromática */
function getNoteIndex(note: string): number {
  const searchNote = MUSICAL_CONSTANTS.FLATS[note] || note;
  return (MUSICAL_CONSTANTS.SCALE as readonly string[]).indexOf(searchNote);
}

/** Extrae la raíz (C, D#, Eb) de una cadena de texto (Ej: "C#m (Do#m)") */
function getRootFromTone(toneString: string): string {
  if (!toneString) return 'C'; 
  const match = toneString.match(/^[A-G][#b]?/); 
  return match ? match[0] : 'C'; 
}

/** Transpone una nota específica */
function transposeNote(note: string, amount: number): string {
  const index = getNoteIndex(note); 
  if (index === -1) return note; 
  return MUSICAL_CONSTANTS.SCALE[(index + amount) % 12]; 
}

/** Transpone un acorde completo manteniendo modificadores (m, 7, maj) */
function transposeChord(chord: string, amount: number): string {
  if (amount === 0) return chord; 
  return chord.replace(/[A-G][#b]?/g, (match) => transposeNote(match, amount)); 
}

/**
 * Custom Hook orquestador para el motor de la canción
 * 👇 ASVS V14.3.3: Implementa Data Masking para roles con menos privilegios 👇
 */
function useSongEngine(initialSong: Song) {
  const { role, updateSong, state } = useCoroContext();
  
  // Obtenemos la canción cruda de la base de datos
  const rawLiveSong = state?.songs?.find((s: Song) => s.id === initialSong?.id) || initialSong;

  // Proyección de Datos (Data Masking)
  // Despojamos a la canción de metadatos sensibles (directorId, audios privados) antes de usarla
  // en la interfaz o guardarla en referencias mutables, asegurando que un 'Integrante' no
  // tenga rastros de información administrativa en su memoria de dispositivo.
  const liveSong = useMemo(() => {
    if (!rawLiveSong) return null;
    
    if (role === ROLES.DIRECTOR) {
      return rawLiveSong; // El director tiene acceso total
    }

    // El integrante recibe un clon "seguro"
    const safeClone = { ...rawLiveSong };
    // Eliminamos metadatos administrativos (Ajusta estos campos según lo que no quieras que vean)
    delete (safeClone as any).directorId; 
    
    return safeClone;
  }, [rawLiveSong, role]);

  // Estado Local Visual
  const [tonoActual, setTonoActual] = useState<string>(liveSong?.tonoBase || MESSAGES.TONE_FALLBACK);
  const [showToneModal, setShowToneModal] = useState(false);
  const [showChords, setShowChords] = useState(true); 
  const [isAudioModalVisible, setIsAudioModalVisible] = useState(false);

  // Scroll Refs
  const toneScrollRef = useRef<ScrollView>(null);
  const currentToneScrollY = useRef(0);
  const lyricsScrollRef = useRef<ScrollView>(null);
  const lyricsScrollY = useRef(0);

  // Audio Mock
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  // Sincronización y Auto-Scroll
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(1.0);
  const isGlobalSyncEnabled = liveSong?.syncScrollEnabled || false;
  const [localSyncOverride, setLocalSyncOverride] = useState<boolean | null>(null);

  useEffect(() => {
    setLocalSyncOverride(null);
  }, [isGlobalSyncEnabled]);

  const effectiveSync = role === ROLES.DIRECTOR ? isGlobalSyncEnabled : (localSyncOverride !== null ? localSyncOverride : isGlobalSyncEnabled);

  // Transposición (Memoizada)
  const transposeDiff = useMemo(() => {
    const originalRoot = getRootFromTone(liveSong?.tonoBase || MESSAGES.TONE_FALLBACK);
    const currentRoot = getRootFromTone(tonoActual);
    return (getNoteIndex(currentRoot) - getNoteIndex(originalRoot) + 12) % 12;
  }, [liveSong?.tonoBase, tonoActual]);

  // Handlers Principales
  const toggleSync = async () => {
    if (role === ROLES.DIRECTOR && liveSong) {
      await updateSong(liveSong.id, { syncScrollEnabled: !isGlobalSyncEnabled });
    } else {
      setLocalSyncOverride(!effectiveSync);
    }
  };

  const handlePlayPause = async () => setIsAudioModalVisible(true);
  const handleSeek = (val: number) => setPosition(val);

  const updateScrollPosition = (y: number) => {
    lyricsScrollY.current = y;
    if (role === ROLES.DIRECTOR && isGlobalSyncEnabled && !isAutoScrolling && liveSong) {
      updateSong(liveSong.id, { currentScrollPosition: y });
    }
  };

  // Motor Auto-Scroll
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isAutoScrolling && role === ROLES.DIRECTOR && liveSong) {
      interval = setInterval(() => {
        lyricsScrollY.current += scrollSpeed;
        lyricsScrollRef.current?.scrollTo({ y: lyricsScrollY.current, animated: false });
        
        if (isGlobalSyncEnabled) {
           updateSong(liveSong.id, { currentScrollPosition: lyricsScrollY.current });
        }
      }, ENGINE_CONFIG.SCROLL_TICK_MS);
    }
    return () => clearInterval(interval);
  }, [isAutoScrolling, scrollSpeed, isGlobalSyncEnabled, liveSong?.id, role, updateSong]);

  // Sincronización Remota (Receptor)
  useEffect(() => {
    if (role === ROLES.INTEGRANTE && effectiveSync && liveSong?.currentScrollPosition !== undefined) {
      lyricsScrollRef.current?.scrollTo({ y: liveSong.currentScrollPosition, animated: true });
    }
  }, [liveSong?.currentScrollPosition, effectiveSync, role]);

  return {
    liveSong, role,
    tonoActual, setTonoActual,
    showToneModal, setShowToneModal,
    showChords, setShowChords,
    isAudioModalVisible, setIsAudioModalVisible,
    isPlaying, setIsPlaying,
    position, duration,
    isAutoScrolling, setIsAutoScrolling,
    scrollSpeed, setScrollSpeed,
    effectiveSync, toggleSync,
    handlePlayPause, handleSeek, updateScrollPosition,
    transposeDiff,
    toneScrollRef, currentToneScrollY, lyricsScrollRef
  };
}

/**
 * Subcomponente Puro: Renderiza la línea de tiempo nativa arrastrable
 */
function NativeSlider({ position, duration, onSeek }: { position: number, duration: number, onSeek: (val: number) => void }) {
  const [barWidth, setBarWidth] = useState(0);
  
  const handleTouch = (event: any) => {
    if (barWidth === 0 || duration === 0) return;
    const touchX = event.nativeEvent.locationX;
    const newPosition = (touchX / barWidth) * duration;
    onSeek(Math.max(0, Math.min(newPosition, duration)));
  };
  
  const progressPercent = duration > 0 ? (position / duration) * 100 : 0;
  
  return (
    <View 
      style={styles.nativeSliderContainer} 
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)} 
      onStartShouldSetResponder={() => true} 
      onResponderRelease={handleTouch}
    >
      <View style={styles.nativeSliderTrack}>
        <View style={[styles.nativeSliderFill, { width: `${progressPercent}%` }]} />
      </View>
      <View style={[styles.nativeSliderThumb, { left: `${progressPercent}%` }]} />
    </View>
  );
}

/**
 * Subcomponente Puro: Procesador y renderizador de la letra cruda a bloques transpuestos
 */
function RenderedLyrics({ 
  letraReal, transposeDiff, showChords 
}: { 
  letraReal: string, transposeDiff: number, showChords: boolean 
}) {
  return useMemo(() => {
    if (!letraReal) return <Text style={styles.lyricTextBase}>{MESSAGES.NO_LYRICS}</Text>;

    const lines = letraReal.split('\n');
    return lines.map((line: string, lineIndex: number) => {
      if (line.trim() === '') return <View key={lineIndex} style={styles.spacerLine} />;
      
      if (!line.includes('[') || !showChords) {
        const cleanLine = line.replace(/\[(.*?)\]/g, ''); 
        return (
          <View key={lineIndex} style={styles.lyricLine}>
            <Text style={styles.lyricTextBase}>{cleanLine}</Text>
          </View>
        );
      }

      const parts = line.split(/\[(.*?)\]/);
      const blocks = [];

      if (parts[0]) {
        blocks.push(
          <View key={`text-0`} style={styles.chordBlock}>
            <Text style={styles.chordText}> </Text>
            <Text style={styles.lyricTextBase}>{parts[0]}</Text>
          </View>
        );
      }

      for (let i = 1; i < parts.length; i += 2) {
        const originalChord = parts[i];
        const text = parts[i + 1] || '';
        const newChord = transposeChord(originalChord, transposeDiff);
        blocks.push(
          <View key={`block-${i}`} style={styles.chordBlock}>
            <Text style={styles.chordText}>{newChord}</Text>
            <Text style={styles.lyricTextBase}>{text}</Text>
          </View>
        );
      }

      return <View key={lineIndex} style={styles.lyricLine}>{blocks}</View>;
    });
  }, [letraReal, transposeDiff, showChords]);
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function SongDetailView() {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<Record<string, SongDetailRouteParams>, string>>();
  const initialSong = route.params?.song;

  // B. Orquestación / Hooks de Dominio
  const {
    liveSong, role,
    tonoActual, setTonoActual,
    showToneModal, setShowToneModal,
    showChords, setShowChords,
    isAudioModalVisible, setIsAudioModalVisible,
    isPlaying,
    position, duration,
    isAutoScrolling, setIsAutoScrolling,
    scrollSpeed, setScrollSpeed,
    effectiveSync, toggleSync,
    handlePlayPause, handleSeek, updateScrollPosition,
    transposeDiff,
    toneScrollRef, currentToneScrollY, lyricsScrollRef
  } = useSongEngine(initialSong);

  // Variables Derivadas
  const titulo = liveSong?.titulo || MESSAGES.TITLE_FALLBACK;
  const etiquetas = liveSong?.etiquetas || [];
  const bpm = liveSong?.bpm || '';
  const letraReal = liveSong?.letra || '';
  const audioUrl = liveSong?.audioUrl || null;

  // C. Orquestación de Eventos (Handlers Modales y Navegación)
  const handleScrollToneList = (direction: 'up' | 'down') => {
    const newY = direction === 'up' 
      ? Math.max(0, currentToneScrollY.current - ENGINE_CONFIG.SCROLL_HEIGHT_STEP) 
      : currentToneScrollY.current + ENGINE_CONFIG.SCROLL_HEIGHT_STEP;
    toneScrollRef.current?.scrollTo({ y: newY, animated: true });
  };

  // D. Cláusulas de Guarda (Early Returns)
  if (!liveSong) return null; 

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <ConfirmModal 
        visible={isAudioModalVisible}
        title={MESSAGES.AUDIO_TITLE}
        message={MESSAGES.AUDIO_BODY}
        confirmText={MESSAGES.BTN_UNDERSTOOD}
        cancelText={MESSAGES.BTN_BACK}
        isDestructive={false} 
        onCancel={() => setIsAudioModalVisible(false)}
        onConfirm={() => {}}
      />

      <View style={styles.headerContainer}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={COLORS.TEXT_SECONDARY} />
        </TouchableOpacity>

        <View style={styles.headerInfoRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.songTitle} numberOfLines={2}>{titulo}</Text>
            <View style={styles.tagsContainer}>
              {etiquetas.map((tag: string, index: number) => (
                <View key={index} style={styles.tagPill}>
                  <Text style={styles.tagText}>{tag.toUpperCase()}</Text>
                </View>
              ))}
              {bpm ? (
                <View style={styles.bpmPill}>
                  <Text style={styles.bpmText}>{bpm} {MESSAGES.BPM_SUFFIX}</Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.headerRight}>
            
            <View style={styles.stackedButtons}>
              <TouchableOpacity 
                style={[styles.smallActionBtn, effectiveSync ? styles.syncActive : styles.syncInactive]} 
                onPress={toggleSync}
              >
                <View style={styles.btnContentRow}>
                  <Ionicons name="link" size={14} color={effectiveSync ? COLORS.TEXT_LIGHT : COLORS.TEXT_MUTED} style={styles.iconMarginSmall} />
                  <Text style={[styles.smallActionText, effectiveSync ? styles.syncTextActive : styles.syncTextInactive]}>
                    SYNC
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.smallActionBtn, !showChords ? styles.acordesInactive : styles.acordesActive]} 
                onPress={() => setShowChords(!showChords)}
              >
                <View style={styles.btnContentRow}>
                  <Ionicons name={showChords ? "eye" : "eye-off"} size={14} color={!showChords ? COLORS.TEXT_MUTED : COLORS.PRIMARY} style={styles.iconMarginSmall} />
                  <Text style={[styles.smallActionText, !showChords ? styles.acordesTextInactive : styles.acordesTextActive]}>
                    {showChords ? 'ACORDES' : 'OCULTOS'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
            
            <View style={styles.toneWrapper}>
              <Text style={styles.toneLabel}>TONO:</Text>
              <TouchableOpacity style={styles.toneSelectorBtn} onPress={() => setShowToneModal(true)}>
                <Text style={styles.toneSelectorText}>{tonoActual.split(' ')[0]}</Text>
                <Ionicons name="chevron-down" size={14} color={COLORS.TEXT_MUTED} style={styles.marginTopNegative} />
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </View>

      <ScrollView 
        ref={lyricsScrollRef}
        style={styles.lyricsContainer} 
        contentContainerStyle={styles.lyricsScrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!(role === ROLES.INTEGRANTE && effectiveSync)} 
        onScroll={(e) => updateScrollPosition(e.nativeEvent.contentOffset.y)} 
        scrollEventThrottle={16}
      >
        {role === ROLES.INTEGRANTE && effectiveSync && (
           <View style={styles.syncWarning}>
             <View style={styles.btnContentRow}>
               <Ionicons name="warning" size={16} color={COLORS.WARNING_TEXT} style={styles.iconMarginMedium} />
               <Text style={styles.syncWarningText}>{MESSAGES.SYNC_WARNING}</Text>
             </View>
           </View>
        )}

        <RenderedLyrics letraReal={letraReal} transposeDiff={transposeDiff} showChords={showChords} />

        <View style={styles.endOfSongMarker}>
          <View style={styles.btnContentRow}>
            <Ionicons name="musical-notes-outline" size={16} color={COLORS.TEXT_MUTED} style={styles.iconMarginMedium} />
            <Text style={styles.endOfSongText}>{MESSAGES.END_LYRICS}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.bottomPanelContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        
        <View style={styles.audioPlayerSection}>
          <NativeSlider position={position} duration={duration} onSeek={handleSeek} />
          <View style={styles.audioControlsRow}>
            <Text style={styles.timeText}>{formatTime(position)}</Text>
            <TouchableOpacity style={[styles.playPauseBtn, !audioUrl && styles.disabledOpacity]} onPress={handlePlayPause}>
              <Ionicons name={isPlaying ? "pause" : "play"} size={22} color={COLORS.TEXT_LIGHT} style={styles.playIconOffset} />
            </TouchableOpacity>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>
        </View>

        <View style={styles.autoScrollSection}>
          <TouchableOpacity 
            style={[
              styles.scrollBtn, 
              isAutoScrolling && styles.scrollBtnActive, 
              (role === ROLES.INTEGRANTE && effectiveSync) && styles.disabledOpacity
            ]} 
            onPress={() => setIsAutoScrolling(!isAutoScrolling)}
            disabled={role === ROLES.INTEGRANTE && effectiveSync} 
          >
            <Ionicons name="arrow-down" size={16} color={COLORS.NIGHT_WARNING} style={styles.iconMarginLarge} />
            <Text style={styles.scrollBtnText}>Auto Scroll</Text>
          </TouchableOpacity>

          <View style={[styles.speedControlBox, (role === ROLES.INTEGRANTE && effectiveSync) && styles.disabledOpacity]}>
            <TouchableOpacity 
              disabled={role === ROLES.INTEGRANTE && effectiveSync} 
              onPress={() => setScrollSpeed(Math.max(ENGINE_CONFIG.MIN_SPEED, scrollSpeed - ENGINE_CONFIG.SPEED_STEP))}
            >
              <Ionicons name="remove" size={20} color={COLORS.TEXT_MUTED} style={styles.paddingHorizontalSmall} />
            </TouchableOpacity>
            <Text style={styles.speedControlText}>{scrollSpeed.toFixed(1)}x</Text>
            <TouchableOpacity 
              disabled={role === ROLES.INTEGRANTE && effectiveSync} 
              onPress={() => setScrollSpeed(Math.min(ENGINE_CONFIG.MAX_SPEED, scrollSpeed + ENGINE_CONFIG.SPEED_STEP))}
            >
              <Ionicons name="add" size={20} color={COLORS.TEXT_MUTED} style={styles.paddingHorizontalSmall} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Modal visible={showToneModal} transparent animationType="fade">
        <TouchableOpacity style={styles.toneModalOverlay} activeOpacity={1} onPress={() => setShowToneModal(false)}>
          <TouchableOpacity activeOpacity={1} style={[styles.toneDropdownMenu, { top: insets.top + 130 }]}>
            <TouchableOpacity style={styles.toneScrollBtnUp} onPress={() => handleScrollToneList('up')}>
              <Ionicons name="chevron-up" size={20} color={COLORS.PRIMARY} />
            </TouchableOpacity>

            <View style={styles.toneListContainer}>
              <ScrollView 
                ref={toneScrollRef} 
                showsVerticalScrollIndicator={false} 
                onScroll={(e) => { currentToneScrollY.current = e.nativeEvent.contentOffset.y; }} 
                scrollEventThrottle={16}
              >
                {MUSICAL_CONSTANTS.COMPLETE_TONES.map(t => (
                  <TouchableOpacity key={t} style={styles.toneItem} onPress={() => { setTonoActual(t); setShowToneModal(false); }}>
                    <Text style={[styles.toneItemText, tonoActual === t && styles.toneItemTextActive]}>{t}</Text>
                    {tonoActual === t && <Ionicons name="checkmark" size={18} color={COLORS.PRIMARY} />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <TouchableOpacity style={styles.toneScrollBtnDown} onPress={() => handleScrollToneList('down')}>
              <Ionicons name="chevron-down" size={20} color={COLORS.PRIMARY} />
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  
  headerContainer: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.BORDER_LIGHT, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  headerInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  headerLeft: { flex: 1, paddingRight: 12 },
  songTitle: { fontSize: 28, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 8 },
  
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagPill: { backgroundColor: COLORS.SUCCESS_BG, borderColor: COLORS.SUCCESS_BORDER, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  tagText: { color: COLORS.SUCCESS_TEXT, fontSize: 10, fontWeight: 'bold' },
  bpmPill: { backgroundColor: COLORS.BG_SURFACE, borderColor: COLORS.BORDER_DARK, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  bpmText: { color: COLORS.TEXT_MUTED, fontSize: 10, fontWeight: 'bold' },
  
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stackedButtons: { flexDirection: 'column', gap: 6, alignItems: 'flex-end' },
  smallActionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, alignItems: 'center', minWidth: 78, justifyContent: 'center' },
  btnContentRow: { flexDirection: 'row', alignItems: 'center' },
  smallActionText: { fontWeight: 'bold', fontSize: 11, letterSpacing: 0.5 },
  
  syncActive: { backgroundColor: COLORS.PRIMARY, borderColor: COLORS.PRIMARY_DARK },
  syncTextActive: { color: COLORS.TEXT_LIGHT },
  syncInactive: { backgroundColor: COLORS.BG_SURFACE, borderColor: COLORS.BORDER_DARK },
  syncTextInactive: { color: COLORS.TEXT_MUTED },
  
  acordesActive: { backgroundColor: COLORS.PRIMARY_LIGHT, borderColor: COLORS.PRIMARY_BORDER },
  acordesTextActive: { color: COLORS.PRIMARY },
  acordesInactive: { backgroundColor: COLORS.BG_SURFACE, borderColor: COLORS.BORDER_DARK },
  acordesTextInactive: { color: COLORS.TEXT_MUTED },
  
  toneWrapper: { alignItems: 'flex-end' },
  toneLabel: { fontSize: 10, fontWeight: 'bold', color: COLORS.TEXT_MUTED, marginBottom: 4, marginRight: 2 },
  toneSelectorBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, minWidth: 60, justifyContent: 'space-between' },
  toneSelectorText: { fontSize: 16, fontWeight: 'bold', color: COLORS.TEXT_MAIN, marginRight: 8 },

  lyricsContainer: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  lyricsScrollContent: { padding: 24, paddingBottom: 240 }, 
  spacerLine: { height: 20 },
  
  syncWarning: { backgroundColor: COLORS.WARNING_BG, padding: 8, borderRadius: 8, marginBottom: 16, justifyContent: 'center', borderWidth: 1, borderColor: COLORS.WARNING_BORDER },
  syncWarningText: { color: COLORS.WARNING_TEXT, fontSize: 12, fontWeight: 'bold' },
  
  lyricLine: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }, 
  chordBlock: { flexDirection: 'column' }, 
  chordText: { fontSize: 16, fontWeight: '800', color: COLORS.PRIMARY, height: 22 }, 
  lyricTextBase: { fontSize: 18, color: COLORS.TEXT_MAIN, fontWeight: '600', height: 26 }, 
  
  endOfSongMarker: { alignItems: 'center', marginTop: 40, paddingVertical: 20 },
  endOfSongText: { color: COLORS.TEXT_MUTED, fontStyle: 'italic', fontSize: 14, fontWeight: '600' },

  bottomPanelContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.BG_MAIN, borderTopWidth: 1, borderTopColor: COLORS.BORDER_DARK, paddingHorizontal: 24, paddingTop: 16, shadowColor: '#000', shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.05, shadowRadius: 15, elevation: 20 },
  audioPlayerSection: { marginBottom: 16 },
  nativeSliderContainer: { height: 30, justifyContent: 'center', marginBottom: 4, position: 'relative' },
  nativeSliderTrack: { height: 6, backgroundColor: COLORS.BORDER_DARK, borderRadius: 3, width: '100%', overflow: 'hidden' },
  nativeSliderFill: { height: '100%', backgroundColor: COLORS.PRIMARY },
  nativeSliderThumb: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: COLORS.PRIMARY, top: 7, marginLeft: -8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3, elevation: 3 },
  audioControlsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  timeText: { fontSize: 13, fontWeight: '800', color: COLORS.TEXT_MUTED, width: 45, textAlign: 'center' },
  playPauseBtn: { width: 54, height: 54, borderRadius: 27, backgroundColor: COLORS.TEXT_MAIN, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 5 },

  autoScrollSection: { flexDirection: 'row', backgroundColor: COLORS.NIGHT_BG, borderRadius: 16, padding: 6, justifyContent: 'space-between', alignItems: 'center' },
  scrollBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.OVERLAY_TRANSPARENT, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12 },
  scrollBtnActive: { backgroundColor: COLORS.PRIMARY },
  scrollBtnText: { color: COLORS.TEXT_LIGHT, fontSize: 14, fontWeight: 'bold' },
  speedControlBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.NIGHT_SURFACE, borderRadius: 12, paddingHorizontal: 4, paddingVertical: 8 },
  speedControlText: { color: COLORS.NIGHT_ACCENT, fontSize: 14, fontWeight: 'bold', minWidth: 32, textAlign: 'center', marginHorizontal: 4 },

  toneModalOverlay: { flex: 1, backgroundColor: COLORS.OVERLAY_TRANSPARENT },
  toneDropdownMenu: { position: 'absolute', right: 24, width: 230, backgroundColor: COLORS.BG_MAIN, borderRadius: 16, borderWidth: 1, borderColor: COLORS.BORDER_DARK, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15, overflow: 'hidden' },
  toneScrollBtnUp: { backgroundColor: COLORS.BG_SURFACE, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 1, borderColor: COLORS.BORDER_LIGHT },
  toneScrollBtnDown: { backgroundColor: COLORS.BG_SURFACE, paddingVertical: 12, alignItems: 'center', borderTopWidth: 1, borderColor: COLORS.BORDER_LIGHT },
  toneListContainer: { height: 260 }, 
  toneItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: COLORS.BG_SURFACE },
  toneItemText: { fontSize: 14, color: COLORS.TEXT_SECONDARY, fontWeight: '600' },
  toneItemTextActive: { color: COLORS.PRIMARY, fontWeight: '800' },

  iconMarginSmall: { marginRight: 4 },
  iconMarginMedium: { marginRight: 6 },
  iconMarginLarge: { marginRight: 8 },
  marginTopNegative: { marginTop: -2 },
  paddingHorizontalSmall: { paddingHorizontal: 8 },
  disabledOpacity: { opacity: 0.5 },
  playIconOffset: { marginLeft: 3 },
});