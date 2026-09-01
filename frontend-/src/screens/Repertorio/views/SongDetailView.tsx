// frontend-snc/src/screens/Repertorio/views/SongDetailView.tsx

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, StatusBar, Switch, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Audio } from 'expo-av';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Song } from '../../../models/types';
import { useCoroContext } from '../../../context/CoroContext';

// Escala cromática para transposición matemática
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Función de transposición
const transposeChord = (chord: string, originalTone: string, targetTone: string) => {
  if (!originalTone || !targetTone || originalTone === targetTone) return chord;

  const originalIndex = NOTES.indexOf(originalTone);
  const targetIndex = NOTES.indexOf(targetTone);
  if (originalIndex === -1 || targetIndex === -1) return chord;

  const steps = targetIndex - originalIndex;

  // Separa la nota raíz (ej. "C#") de las extensiones (ej. "m7")
  const regex = /^([A-G]#?)(.*)$/;
  const match = chord.match(regex);
  if (!match) return chord; // Si no es un acorde válido, lo devuelve intacto

  const root = match[1];
  const extension = match[2];

  const rootIndex = NOTES.indexOf(root);
  if (rootIndex === -1) return chord;

  // Calculamos el nuevo índice de forma circular (módulo 12)
  let newIndex = (rootIndex + steps) % 12;
  if (newIndex < 0) newIndex += 12;

  return NOTES[newIndex] + extension;
};

export const SongDetailView = () => {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const song: Song = route.params?.song;
  const { role } = useCoroContext();

  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);

  const [showChords, setShowChords] = useState(true);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(1.0);
  
  const [currentTone, setCurrentTone] = useState(song?.tonoBase || 'C');
  const [showToneDropdown, setShowToneDropdown] = useState(false);

  // Reproductor de Audio
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Lógica de Autoscroll 
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    if (isAutoScrolling) {
      intervalId = setInterval(() => {
        scrollY.current += (scrollSpeed * 1.5); 
        scrollRef.current?.scrollTo({ y: scrollY.current, animated: false });
      }, 30); 
    }
    return () => { if (intervalId) clearInterval(intervalId); };
  }, [isAutoScrolling, scrollSpeed]);

  // Limpiar memoria de audio al salir
  useEffect(() => {
    return sound ? () => { sound.unloadAsync(); } : undefined;
  }, [sound]);

  // Lógica del Reproductor Real
  const toggleAudio = async () => {
    if (!song?.audioUrl) {
      Alert.alert('Audio no disponible', 'No hay pista de referencia adjunta.');
      return;
    }

    try {
      if (sound) {
        if (isPlayingAudio) { await sound.pauseAsync(); setIsPlayingAudio(false); } 
        else { await sound.playAsync(); setIsPlayingAudio(true); }
      } else {
        const { sound: newSound } = await Audio.Sound.createAsync({ uri: song.audioUrl });
        setSound(newSound);
        setIsPlayingAudio(true);
        await newSound.playAsync();
        
        // Detectar cuando termine de sonar
        newSound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) setIsPlayingAudio(false);
        });
      }
    } catch (error) { Alert.alert('Error', 'No se pudo reproducir el archivo.'); }
  };

  if (!song) return <SafeAreaView style={styles.safeArea}><Text>Error: Canción no encontrada</Text></SafeAreaView>;

  // Motor Dinámico de Renderizado
  const renderLyrics = () => {
    if (!song.letra) return null;
    const lines = song.letra.split('\n');

    return lines.map((line, lineIndex) => {
      if (line.trim().startsWith('CORO') || line.trim().startsWith('ESTROFA')) {
        return <Text key={lineIndex} style={styles.sectionMarker}>📑 {line.trim()}</Text>;
      }

      if (!showChords || !line.includes('[')) {
        const cleanLine = line.replace(/\[.*?\]/g, ''); 
        return <Text key={lineIndex} style={styles.plainTextLine}>{cleanLine || ' '}</Text>;
      }

      const words = line.split(' ');
      
      return (
        <View key={lineIndex} style={styles.lyricLineContainer}>
          {words.map((word, wordIndex) => {
            const chordMatch = word.match(/\[(.*?)\]/);
            const cleanWord = word.replace(/\[.*?\]/g, '');

            let displayChord = null;
            if (chordMatch) {
              // AQUÍ SUCEDE LA MAGIA DE TRANSPOSICIÓN
              displayChord = transposeChord(chordMatch[1], song.tonoBase || 'C', currentTone);
            }

            return (
              <View key={wordIndex} style={styles.lyricBlock}>
                {displayChord && <Text style={styles.chordText}>{displayChord}</Text>}
                <Text style={styles.lyricText}>{cleanWord} </Text>
              </View>
            );
          })}
        </View>
      );
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}><Text style={styles.backBtnIcon}>←</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.playBtn, isPlayingAudio && {backgroundColor: '#ef4444', shadowColor: '#ef4444'}]} onPress={toggleAudio}>
            <Text style={{color: 'white', fontSize: 18}}>{isPlayingAudio ? '⏸' : '▶'}</Text>
          </TouchableOpacity>
          <View style={{flex: 1}}/>
          <View style={styles.toggleContainer}>
            <Text style={styles.toggleLabel}>Acordes</Text>
            <Switch value={showChords} onValueChange={setShowChords} trackColor={{ false: '#cbd5e1', true: '#93c5fd' }} thumbColor={showChords ? '#2563eb' : '#f8fafc'} />
          </View>
        </View>

        <View style={styles.headerBottom}>
          <View style={{flex: 1}}>
            <Text style={styles.songTitle}>{song.titulo}</Text>
            <View style={{flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap'}}>
              {song.etiquetas?.map((tag, i) => (
                <View key={i} style={[styles.tagPill, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                  <Text style={[styles.tagText, { color: '#16a34a' }]}>{tag.toUpperCase()}</Text>
                </View>
              ))}
              {song.bpm && <View style={styles.bpmPill}><Text style={styles.bpmText}>{song.bpm} BPM</Text></View>}
            </View>
          </View>

          <View style={styles.toneSelector}>
            <Text style={styles.toneLabel}>TONO:</Text>
            <TouchableOpacity style={styles.dropdownBtn} onPress={() => setShowToneDropdown(!showToneDropdown)}>
               <Text style={styles.dropdownText}>{currentTone}</Text>
               <Text style={styles.dropdownIcon}>{showToneDropdown ? '⌃' : '⌄'}</Text>
            </TouchableOpacity>

            {/* Menú de Tonos Flotante Dinámico */}
            {showToneDropdown && (
              <View style={styles.floatingDropdown}>
                <ScrollView nestedScrollEnabled={true}>
                  {NOTES.map((t) => (
                    <TouchableOpacity key={t} style={styles.dropdownItem} onPress={() => { setCurrentTone(t); setShowToneDropdown(false); }}>
                      <Text style={[styles.dropdownItemText, currentTone === t && {color: '#2563eb', fontWeight: 'bold'}]}>{t}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </View>
      </View>

      <ScrollView 
        ref={scrollRef} 
        style={styles.documentBody} 
        contentContainerStyle={{paddingBottom: 250}}
        onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }} 
        scrollEventThrottle={16}
      >
        {renderLyrics()}
        <Text style={styles.endOfSong}>🎵 Fin de la canción</Text>
      </ScrollView>

      <View style={styles.teleprompterBar}>
        <TouchableOpacity style={[styles.autoScrollBtn, isAutoScrolling && styles.autoScrollBtnActive]} onPress={() => setIsAutoScrolling(!isAutoScrolling)}>
          <Text style={{color: 'white', marginRight: 8}}>{isAutoScrolling ? '⏸' : '⏬'}</Text>
          <Text style={styles.autoScrollBtnText}>Auto Scroll</Text>
        </TouchableOpacity>

        <View style={styles.speedController}>
          <TouchableOpacity style={styles.speedBtn} onPress={() => setScrollSpeed(prev => Math.max(0.5, prev - 0.25))}><Text style={styles.speedBtnText}>-</Text></TouchableOpacity>
          <Text style={styles.speedValue}>{scrollSpeed.toFixed(1)}x</Text>
          <TouchableOpacity style={styles.speedBtn} onPress={() => setScrollSpeed(prev => Math.min(3.0, prev + 0.25))}><Text style={styles.speedBtnText}>+</Text></TouchableOpacity>
        </View>
      </View>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', zIndex: 30, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 3 },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  backBtnIcon: { fontSize: 20, color: '#475569', fontWeight: 'bold' },
  playBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 4 },
  toggleContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0' },
  toggleLabel: { fontSize: 13, fontWeight: '600', color: '#1e293b', marginRight: 8 },
  headerBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  songTitle: { fontSize: 24, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  tagPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  tagText: { fontSize: 9, fontWeight: 'bold', letterSpacing: 0.5 },
  bpmPill: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  bpmText: { fontSize: 9, color: '#94a3b8', fontWeight: 'bold', letterSpacing: 0.5 },
  toneSelector: { alignItems: 'flex-end', zIndex: 40 },
  toneLabel: { fontSize: 10, fontWeight: 'bold', color: '#64748b', marginBottom: 4 },
  dropdownBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  dropdownText: { fontSize: 14, fontWeight: '700', color: '#1e293b', marginRight: 8 },
  dropdownIcon: { fontSize: 14, color: '#64748b' },
  floatingDropdown: { position: 'absolute', top: 50, right: 0, width: 80, maxHeight: 200, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5 },
  dropdownItem: { paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownItemText: { fontSize: 14, color: '#475569', textAlign: 'center' },
  
  // DOCUMENT BODY
  documentBody: { flex: 1, backgroundColor: '#f8fafc', paddingHorizontal: 24, paddingTop: 24, zIndex: 1 },
  sectionMarker: { fontSize: 13, fontWeight: '800', color: '#475569', letterSpacing: 1, marginTop: 24, marginBottom: 8 },
  plainTextLine: { fontSize: 18, color: '#1e293b', lineHeight: 28, fontWeight: '500' },
  lyricLineContainer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12, marginBottom: 12 },
  lyricBlock: { flexDirection: 'column', alignItems: 'flex-start' }, 
  chordText: { fontSize: 15, fontWeight: '800', color: '#2563eb', marginBottom: 2 }, 
  lyricText: { fontSize: 18, color: '#1e293b', fontWeight: '500' }, 
  endOfSong: { textAlign: 'center', marginTop: 60, color: '#94a3b8', fontSize: 13, fontWeight: '500', fontStyle: 'italic' },

  teleprompterBar: { position: 'absolute', bottom: 30, left: 24, right: 24, backgroundColor: '#0f172a', borderRadius: 16, flexDirection: 'row', padding: 12, justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.25, shadowRadius: 20, elevation: 10, zIndex: 20 },
  autoScrollBtn: { flexDirection: 'row', backgroundColor: '#2563eb', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  autoScrollBtnActive: { backgroundColor: '#ef4444' },
  autoScrollBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 15 },
  speedController: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', borderRadius: 12, padding: 4 },
  speedBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  speedBtnText: { color: '#ffffff', fontSize: 20, fontWeight: '300' },
  speedValue: { color: '#60a5fa', fontSize: 14, fontWeight: 'bold', width: 40, textAlign: 'center' }
});