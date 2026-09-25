// frontend-snc/src/screens/Repertorio/views/SongDetailView.tsx

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Íconos Vectoriales de Expo
import { Ionicons } from '@expo/vector-icons';

import { useCoroContext } from '../../../context/CoroContext';

// 👇 IMPORTAMOS EL MODAL DE CONFIRMACIÓN 👇
import { ConfirmModal } from '../../../components/ConfirmModal';

// Motor Transposer
const COMPLETE_TONES = [
  'C (Do)', 'Cm (Do menor)', 'C# (Do#) / Db (Reb)', 'C#m (Do#m) / Dbm (Rebm)',
  'D (Re)', 'Dm (Re menor)', 'D# (Re#) / Eb (Mib)', 'D#m (Re#m) / Ebm (Mibm)',
  'E (Mi)', 'Em (Mi menor)', 'F (Fa)', 'Fm (Fa menor)',
  'F# (Fa#) / Gb (Solb)', 'F#m (Fa#m) / Gbm (Solbm)', 'G (Sol)', 'Gm (Sol menor)',
  'G# (Sol#) / Ab (Lab)', 'G#m (Sol#m) / Abm (Labm)', 'A (La)', 'Am (La menor)',
  'A# (La#) / Bb (Sib)', 'A#m (La#m) / Bbm (Sibm)', 'B (Si)', 'Bm (Si menor)'
];
const SCALE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS: Record<string, string> = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' };
const getNoteIndex = (note: string) => SCALE.indexOf(FLATS[note] || note);
const getRootFromTone = (toneString: string) => { if (!toneString) return 'C'; const match = toneString.match(/^[A-G][#b]?/); return match ? match[0] : 'C'; };
const transposeNote = (note: string, amount: number) => { const index = getNoteIndex(note); if (index === -1) return note; return SCALE[(index + amount) % 12]; };
const transposeChord = (chord: string, amount: number) => { if (amount === 0) return chord; return chord.replace(/[A-G][#b]?/g, (match) => transposeNote(match, amount)); };

const NativeSlider = ({ position, duration, onSeek }: { position: number, duration: number, onSeek: (val: number) => void }) => {
  const [barWidth, setBarWidth] = useState(0);
  const handleTouch = (event: any) => {
    if (barWidth === 0 || duration === 0) return;
    const touchX = event.nativeEvent.locationX;
    const newPosition = (touchX / barWidth) * duration;
    onSeek(Math.max(0, Math.min(newPosition, duration)));
  };
  const progressPercent = duration > 0 ? (position / duration) * 100 : 0;
  return (
    <View style={styles.nativeSliderContainer} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)} onStartShouldSetResponder={() => true} onResponderRelease={handleTouch}>
      <View style={styles.nativeSliderTrack}><View style={[styles.nativeSliderFill, { width: `${progressPercent}%` }]} /></View>
      <View style={[styles.nativeSliderThumb, { left: `${progressPercent}%` }]} />
    </View>
  );
};

export const SongDetailView = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const route = useRoute<any>();
  
  const { role, updateSong, state } = useCoroContext();
  const initialSong = route.params?.song;
  
  const liveSong = state.songs.find(s => s.id === initialSong?.id) || initialSong;

  const titulo = liveSong?.titulo || 'Canción sin título';
  const etiquetas = liveSong?.etiquetas || [];
  const bpm = liveSong?.bpm || '';
  const letraReal = liveSong?.letra || '';
  const audioUrl = liveSong?.audioUrl || null; 

  const tonoOriginal = liveSong?.tonoBase || 'C (Do)';
  const [tonoActual, setTonoActual] = useState(tonoOriginal);
  const [showToneModal, setShowToneModal] = useState(false);
  const [showChords, setShowChords] = useState(true); 
  
  const toneScrollRef = useRef<ScrollView>(null);
  const currentToneScrollY = useRef(0);

  const [sound, setSound] = useState<any | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  const lyricsScrollRef = useRef<ScrollView>(null);
  const lyricsScrollY = useRef(0);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(1.0);

  // 👇 ESTADO PARA EL MODAL INFORMATIVO DE AUDIO 👇
  const [isAudioModalVisible, setIsAudioModalVisible] = useState(false);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const transposeDiff = useMemo(() => {
    const originalRoot = getRootFromTone(tonoOriginal);
    const currentRoot = getRootFromTone(tonoActual);
    return (getNoteIndex(currentRoot) - getNoteIndex(originalRoot) + 12) % 12;
  }, [tonoOriginal, tonoActual]);

  const isGlobalSyncEnabled = liveSong?.syncScrollEnabled || false;
  const [localSyncOverride, setLocalSyncOverride] = useState<boolean | null>(null);

  useEffect(() => {
    setLocalSyncOverride(null);
  }, [isGlobalSyncEnabled]);

  const effectiveSync = role === 'director' ? isGlobalSyncEnabled : (localSyncOverride !== null ? localSyncOverride : isGlobalSyncEnabled);

  const toggleSync = async () => {
    if (role === 'director') {
      await updateSong(liveSong.id, { syncScrollEnabled: !isGlobalSyncEnabled });
    } else {
      setLocalSyncOverride(!effectiveSync);
    }
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isAutoScrolling && role === 'director') {
      interval = setInterval(() => {
        lyricsScrollY.current += scrollSpeed;
        lyricsScrollRef.current?.scrollTo({ y: lyricsScrollY.current, animated: false });
        
        if(isGlobalSyncEnabled) {
           updateSong(liveSong.id, { currentScrollPosition: lyricsScrollY.current });
        }
      }, 50);
    }
    return () => clearInterval(interval);
  }, [isAutoScrolling, scrollSpeed, isGlobalSyncEnabled]);

  useEffect(() => {
    if (role === 'integrante' && effectiveSync && liveSong?.currentScrollPosition !== undefined) {
      lyricsScrollRef.current?.scrollTo({ y: liveSong.currentScrollPosition, animated: true });
    }
  }, [liveSong?.currentScrollPosition, effectiveSync, role]);

  // 👇 AHORA MOSTRAMOS EL NUEVO MODAL EN LUGAR DEL ALERT NATIVO 👇
  const handlePlayPause = async () => {
    setIsAudioModalVisible(true);
  };
  
  const handleSeek = async (val: number) => {};

  const renderedLyrics = useMemo(() => {
    if (!letraReal) return <Text style={styles.lyricTextBase}>No hay letra disponible.</Text>;

    const lines = letraReal.split('\n');
    return lines.map((line: string, lineIndex: number) => {
      if (line.trim() === '') return <View key={lineIndex} style={{ height: 20 }} />;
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

      if (parts[0]) blocks.push(<View key={`text-0`} style={styles.chordBlock}><Text style={styles.chordText}> </Text><Text style={styles.lyricTextBase}>{parts[0]}</Text></View>);

      for (let i = 1; i < parts.length; i += 2) {
        const originalChord = parts[i];
        const text = parts[i + 1] || '';
        const newChord = transposeChord(originalChord, transposeDiff);
        blocks.push(<View key={`block-${i}`} style={styles.chordBlock}><Text style={styles.chordText}>{newChord}</Text><Text style={styles.lyricTextBase}>{text}</Text></View>);
      }

      return <View key={lineIndex} style={styles.lyricLine}>{blocks}</View>;
    });
  }, [letraReal, transposeDiff, showChords]); 

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      {/* 👇 MODAL INFORMATIVO (AZUL) PARA AUDIO 👇 */}
      <ConfirmModal 
        visible={isAudioModalVisible}
        title="Audio Pausado"
        message="Módulo de audio temporalmente desactivado para probar la interfaz."
        confirmText="Entendido"
        cancelText="Volver"
        isDestructive={false} // Hace que el diseño sea azul/informativo
        onCancel={() => setIsAudioModalVisible(false)}
        onConfirm={() => {}}
      />

      <View style={styles.headerContainer}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#475569" />
        </TouchableOpacity>

        <View style={styles.headerInfoRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.songTitle} numberOfLines={2}>{titulo}</Text>
            <View style={styles.tagsContainer}>
              {etiquetas.map((tag: string, index: number) => (
                <View key={index} style={styles.tagPill}><Text style={styles.tagText}>{tag.toUpperCase()}</Text></View>
              ))}
              {bpm ? (<View style={styles.bpmPill}><Text style={styles.bpmText}>{bpm} BPM</Text></View>) : null}
            </View>
          </View>

          <View style={styles.headerRight}>
            
            <View style={styles.stackedButtons}>
              <TouchableOpacity 
                style={[styles.smallActionBtn, effectiveSync ? styles.syncActive : styles.syncInactive]} 
                onPress={toggleSync}
              >
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Ionicons name="link" size={14} color={effectiveSync ? '#ffffff' : '#94a3b8'} style={{marginRight: 4}} />
                  <Text style={[styles.smallActionText, effectiveSync ? styles.syncTextActive : styles.syncTextInactive]}>
                    SYNC
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.smallActionBtn, !showChords ? styles.acordesInactive : styles.acordesActive]} 
                onPress={() => setShowChords(!showChords)}
              >
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Ionicons name={showChords ? "eye" : "eye-off"} size={14} color={!showChords ? '#94a3b8' : '#2563eb'} style={{marginRight: 4}} />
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
                <Ionicons name="chevron-down" size={14} color="#64748b" style={{marginTop: -2}} />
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
        scrollEnabled={!(role === 'integrante' && effectiveSync)} 
        onScroll={(e) => { 
          if(role === 'director' && isGlobalSyncEnabled && !isAutoScrolling){
             lyricsScrollY.current = e.nativeEvent.contentOffset.y;
             updateSong(liveSong.id, { currentScrollPosition: lyricsScrollY.current });
          }
        }} 
        scrollEventThrottle={16}
      >
        {role === 'integrante' && effectiveSync && (
           <View style={styles.syncWarning}>
             <View style={{flexDirection: 'row', alignItems: 'center'}}>
               <Ionicons name="warning" size={16} color="#d97706" style={{marginRight: 6}} />
               <Text style={styles.syncWarningText}>Sincronizado con el Director</Text>
             </View>
           </View>
        )}

        {renderedLyrics}

        <View style={styles.endOfSongMarker}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Ionicons name="musical-notes-outline" size={16} color="#94a3b8" style={{marginRight: 6}} />
            <Text style={styles.endOfSongText}>Fin de la canción</Text>
          </View>
        </View>
      </ScrollView>

      {/* PANEL INFERIOR */}
      <View style={[styles.bottomPanelContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        
        <View style={styles.audioPlayerSection}>
          <NativeSlider position={position} duration={duration} onSeek={handleSeek} />
          <View style={styles.audioControlsRow}>
            <Text style={styles.timeText}>{formatTime(position)}</Text>
            <TouchableOpacity style={[styles.playPauseBtn, !audioUrl && {opacity: 0.5}]} onPress={handlePlayPause}>
              <Ionicons name={isPlaying ? "pause" : "play"} size={22} color="#ffffff" style={{marginLeft: isPlaying ? 0 : 3}} />
            </TouchableOpacity>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>
        </View>

        <View style={styles.autoScrollSection}>
          <TouchableOpacity 
            style={[styles.scrollBtn, isAutoScrolling && styles.scrollBtnActive, (role === 'integrante' && effectiveSync) && {opacity: 0.5}]} 
            onPress={() => setIsAutoScrolling(!isAutoScrolling)}
            disabled={role === 'integrante' && effectiveSync} 
          >
            <Ionicons name="arrow-down" size={16} color="#fbbf24" style={{marginRight: 8}} />
            <Text style={styles.scrollBtnText}>Auto Scroll</Text>
          </TouchableOpacity>

          <View style={[styles.speedControlBox, (role === 'integrante' && effectiveSync) && {opacity: 0.5}]}>
            <TouchableOpacity disabled={role === 'integrante' && effectiveSync} onPress={() => setScrollSpeed(Math.max(0.5, scrollSpeed - 0.5))}>
              <Ionicons name="remove" size={20} color="#94a3b8" style={{paddingHorizontal: 8}} />
            </TouchableOpacity>
            <Text style={styles.speedControlText}>{scrollSpeed.toFixed(1)}x</Text>
            <TouchableOpacity disabled={role === 'integrante' && effectiveSync} onPress={() => setScrollSpeed(Math.min(3.0, scrollSpeed + 0.5))}>
              <Ionicons name="add" size={20} color="#94a3b8" style={{paddingHorizontal: 8}} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* MODAL DEL SELECTOR DE TONOS */}
      <Modal visible={showToneModal} transparent animationType="fade">
        <TouchableOpacity style={styles.toneModalOverlay} activeOpacity={1} onPress={() => setShowToneModal(false)}>
          <TouchableOpacity activeOpacity={1} style={[styles.toneDropdownMenu, { top: insets.top + 130 }]}>
            <TouchableOpacity style={[styles.toneScrollBtn, { borderBottomWidth: 1, borderColor: '#f1f5f9' }]} onPress={() => { const newY = Math.max(0, currentToneScrollY.current - 135); toneScrollRef.current?.scrollTo({ y: newY, animated: true }); }}>
              <Ionicons name="chevron-up" size={20} color="#2563eb" />
            </TouchableOpacity>

            <View style={styles.toneListContainer}>
              <ScrollView ref={toneScrollRef} showsVerticalScrollIndicator={false} onScroll={(e) => { currentToneScrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}>
                {COMPLETE_TONES.map(t => (
                  <TouchableOpacity key={t} style={styles.toneItem} onPress={() => { setTonoActual(t); setShowToneModal(false); }}>
                    <Text style={[styles.toneItemText, tonoActual === t && styles.toneItemTextActive]}>{t}</Text>
                    {tonoActual === t && <Ionicons name="checkmark" size={18} color="#2563eb" />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <TouchableOpacity style={[styles.toneScrollBtn, { borderTopWidth: 1, borderColor: '#f1f5f9' }]} onPress={() => { const newY = currentToneScrollY.current + 135; toneScrollRef.current?.scrollTo({ y: newY, animated: true }); }}>
              <Ionicons name="chevron-down" size={20} color="#2563eb" />
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },

  headerContainer: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  headerInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  headerLeft: { flex: 1, paddingRight: 12 },
  songTitle: { fontSize: 28, fontWeight: '900', color: '#1e293b', marginBottom: 8 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagPill: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  tagText: { color: '#16a34a', fontSize: 10, fontWeight: 'bold' },
  bpmPill: { backgroundColor: '#f8fafc', borderColor: '#e2e8f0', borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  bpmText: { color: '#94a3b8', fontSize: 10, fontWeight: 'bold' },
  
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  
  stackedButtons: { flexDirection: 'column', gap: 6, alignItems: 'flex-end' },
  smallActionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, alignItems: 'center', minWidth: 78, justifyContent: 'center' },
  smallActionText: { fontWeight: 'bold', fontSize: 11, letterSpacing: 0.5 },
  
  syncActive: { backgroundColor: '#2563eb', borderColor: '#1d4ed8' },
  syncTextActive: { color: '#ffffff' },
  syncInactive: { backgroundColor: '#f8fafc', borderColor: '#e2e8f0' },
  syncTextInactive: { color: '#94a3b8' },
  
  acordesActive: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' },
  acordesTextActive: { color: '#2563eb' },
  acordesInactive: { backgroundColor: '#f8fafc', borderColor: '#e2e8f0' },
  acordesTextInactive: { color: '#94a3b8' },
  
  toneWrapper: { alignItems: 'flex-end' },
  toneLabel: { fontSize: 10, fontWeight: 'bold', color: '#64748b', marginBottom: 4, marginRight: 2 },
  toneSelectorBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, minWidth: 60, justifyContent: 'space-between' },
  toneSelectorText: { fontSize: 16, fontWeight: 'bold', color: '#1e293b', marginRight: 8 },

  lyricsContainer: { flex: 1, backgroundColor: '#ffffff' },
  lyricsScrollContent: { padding: 24, paddingBottom: 240 }, 
  syncWarning: { backgroundColor: '#fffbeb', padding: 8, borderRadius: 8, marginBottom: 16, justifyContent: 'center', borderWidth: 1, borderColor: '#fde68a' },
  syncWarningText: { color: '#d97706', fontSize: 12, fontWeight: 'bold' },
  
  lyricLine: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }, 
  chordBlock: { flexDirection: 'column' }, 
  chordText: { fontSize: 16, fontWeight: '800', color: '#2563eb', height: 22 }, 
  lyricTextBase: { fontSize: 18, color: '#1e293b', fontWeight: '600', height: 26 }, 
  
  endOfSongMarker: { alignItems: 'center', marginTop: 40, paddingVertical: 20 },
  endOfSongText: { color: '#94a3b8', fontStyle: 'italic', fontSize: 14, fontWeight: '600' },

  bottomPanelContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingHorizontal: 24, paddingTop: 16, shadowColor: '#000', shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.05, shadowRadius: 15, elevation: 20 },
  audioPlayerSection: { marginBottom: 16 },
  nativeSliderContainer: { height: 30, justifyContent: 'center', marginBottom: 4, position: 'relative' },
  nativeSliderTrack: { height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, width: '100%', overflow: 'hidden' },
  nativeSliderFill: { height: '100%', backgroundColor: '#2563eb' },
  nativeSliderThumb: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: '#2563eb', top: 7, marginLeft: -8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3, elevation: 3 },
  audioControlsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  timeText: { fontSize: 13, fontWeight: '800', color: '#64748b', width: 45, textAlign: 'center' },
  playPauseBtn: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#1e293b', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 5 },

  autoScrollSection: { flexDirection: 'row', backgroundColor: '#0f172a', borderRadius: 16, padding: 6, justifyContent: 'space-between', alignItems: 'center' },
  scrollBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12 },
  scrollBtnActive: { backgroundColor: '#2563eb' },
  scrollBtnText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold' },
  speedControlBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', borderRadius: 12, paddingHorizontal: 4, paddingVertical: 8 },
  speedControlText: { color: '#60a5fa', fontSize: 14, fontWeight: 'bold', minWidth: 32, textAlign: 'center', marginHorizontal: 4 },

  toneModalOverlay: { flex: 1, backgroundColor: 'transparent' },
  toneDropdownMenu: { position: 'absolute', right: 24, width: 230, backgroundColor: '#ffffff', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 15, overflow: 'hidden' },
  toneScrollBtn: { backgroundColor: '#f8fafc', paddingVertical: 12, alignItems: 'center' },
  toneListContainer: { height: 260 }, 
  toneItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#f8fafc' },
  toneItemText: { fontSize: 14, color: '#475569', fontWeight: '600' },
  toneItemTextActive: { color: '#2563eb', fontWeight: '800' }
});