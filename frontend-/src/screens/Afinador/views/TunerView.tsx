// frontend-snc/src/screens/Afinador/views/TunerView.tsx

// ============================================================================
// MÓDULO: TunerView (Afinador Calibrado con Íconos UI)
// DESCRIPCIÓN: Captura audio en tiempo real, filtra ruidos de fondo,
// procesa frecuencias con YIN y utiliza íconos vectoriales nativos.
// ============================================================================

// ----------------------------------------------------------------------------
// 1. IMPORTACIONES Y DEPENDENCIAS
// ----------------------------------------------------------------------------
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, PermissionsAndroid, Platform, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Íconos Vectoriales de Expo
import { Ionicons, Feather } from '@expo/vector-icons';

import LiveAudioStream from 'react-native-live-audio-stream';
import Pitchfinder from 'pitchfinder';
import { Buffer } from 'buffer';

// 👇 IMPORTAMOS EL MODAL DE CARGA 👇
import { LoadingModal } from '../../../components/LoadingModal';

// ----------------------------------------------------------------------------
// 2. CONSTANTES Y CONFIGURACIÓN
// ----------------------------------------------------------------------------
const NOTE_STRINGS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const THROTTLE_MS = 150;     
const NOISE_THRESHOLD = 0.0025; 

// ----------------------------------------------------------------------------
// 3. FUNCIONES UTILITARIAS (MATEMÁTICA MUSICAL)
// ----------------------------------------------------------------------------
const getNoteNum = (frequency: number) => Math.round(12 * (Math.log(frequency / 440) / Math.log(2))) + 69;
const getStandardFrequency = (noteNum: number) => 440 * Math.pow(2, (noteNum - 69) / 12);
const getCents = (frequency: number, noteNum: number) => Math.floor(1200 * Math.log(frequency / getStandardFrequency(noteNum)) / Math.log(2));

// ----------------------------------------------------------------------------
// 4. COMPONENTE PRINCIPAL
// ----------------------------------------------------------------------------
export const TunerView = () => {
  const navigation = useNavigation<any>();
  
  const [isListening, setIsListening] = useState(false);
  const isListeningRef = useRef(false); 
  
  const [note, setNote] = useState('--');
  const [octave, setOctave] = useState('-');
  const [cents, setCents] = useState(0); 
  const needleAnim = useRef(new Animated.Value(0)).current;

  // 👇 ESTADO PARA CONTROLAR LA PANTALLA DE CARGA 👇
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      // Iniciamos la pantalla de carga para mantener la UX uniforme
      setIsLoading(true);
      setTimeout(() => setIsLoading(false), 500);

      return () => {
        LiveAudioStream.stop();
        setIsListening(false);
        isListeningRef.current = false;
        resetUI();
      };
    }, [])
  );

  useEffect(() => {
    const detectPitch = Pitchfinder.YIN({ sampleRate: 44100 });
    let lastProcessTime = 0; 

    LiveAudioStream.on('data', (data) => {
      if (!isListeningRef.current) return; 
      
      const now = Date.now();
      if (now - lastProcessTime < THROTTLE_MS) return; 
      lastProcessTime = now;

      setTimeout(() => {
        if (!isListeningRef.current) return; 

        try {
          const chunk = Buffer.from(data, 'base64');
          const float32Array = new Float32Array(chunk.length / 2);
          let rms = 0; 
          
          for (let i = 0; i < chunk.length; i += 2) {
            const val = chunk.readInt16LE(i) / 32768.0;
            float32Array[i / 2] = val;
            rms += val * val; 
          }

          rms = Math.sqrt(rms / float32Array.length);

          if (rms < NOISE_THRESHOLD) {
            return;
          }

          const freq = detectPitch(float32Array);

          if (freq && freq > 60 && freq < 1500) {
            const midiNum = getNoteNum(freq);
            const currentNote = NOTE_STRINGS[midiNum % 12];
            const currentOctave = Math.floor(midiNum / 12) - 1;
            const currentCents = getCents(freq, midiNum);
            
            setNote(currentNote);
            setOctave(currentOctave.toString());
            setCents(currentCents);

            Animated.timing(needleAnim, {
              toValue: currentCents,
              duration: 150, 
              useNativeDriver: true
            }).start();
          }
        } catch (error) {}
      }, 0);
    });

    return () => { LiveAudioStream.stop(); };
  }, []);

  const resetUI = () => {
    setNote('--');
    setOctave('-');
    setCents(0);
    Animated.spring(needleAnim, { toValue: 0, useNativeDriver: true }).start();
  };

  const requestMicPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Permiso de Micrófono',
            message: 'CoroSync necesita acceso a tu micrófono para afinar.',
            buttonNeutral: 'Preguntar luego',
            buttonNegative: 'Cancelar',
            buttonPositive: 'Aceptar',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) { return false; }
    }
    return true; 
  };

  const toggleListening = async () => {
    if (!isListeningRef.current) {
      const hasPermission = await requestMicPermission();
      if (!hasPermission) return;

      const options = {
        sampleRate: 44100, 
        channels: 1,       
        bitsPerSample: 16, 
        audioSource: 6,    
        bufferSize: 8192,  
        wavFile: ""        
      };
      
      try {
        LiveAudioStream.init(options);
        LiveAudioStream.start();
        setIsListening(true);
        isListeningRef.current = true;
      } catch (error) {
        Alert.alert("Error", "No se pudo iniciar el micrófono.");
      }
    } else {
      LiveAudioStream.stop();
      setIsListening(false);
      isListeningRef.current = false; 
      resetUI();
    }
  };

  const needleRotation = needleAnim.interpolate({
    inputRange: [-50, 0, 50],
    outputRange: ['-70deg', '0deg', '70deg'],
    extrapolate: 'clamp'
  });

  const renderArcSegments = () => {
    const segments = [];
    const angleStep = 140 / 10; 
    for (let i = 0; i < 11; i++) {
      const angle = -70 + (i * angleStep);
      let color = '#cbd5e1'; 
      if (i < 3) color = '#c2410c'; 
      else if (i < 5) color = '#f59e0b'; 
      else if (i === 5) color = '#fbbf24'; 
      else if (i < 8) color = '#fbbf24'; 
      
      segments.push(
        <View key={i} style={[styles.segmentContainer, { transform: [{ rotate: `${angle}deg` }] }]}>
          <View style={[styles.segmentTick, { backgroundColor: color }]} />
        </View>
      );
    }
    return segments;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      {/* 👇 INTEGRACIÓN DEL MODAL DE CARGA 👇 */}
      <LoadingModal visible={isLoading} message="Calibrando motor de audio..." />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color="white" />
              </View>
              <Text style={styles.appTitle}>CoroSync</Text>
            </View>
            <Text style={styles.sectionTitle}>Afinador</Text>
          </View>
          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
            <Feather name="menu" size={20} color="#1e293b" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.container}>
        <View style={styles.tunerBox}>
          <Text style={styles.flatText}>b</Text>
          <Text style={styles.sharpText}>#</Text>
          <View style={styles.arcWrapper}>
            {renderArcSegments()}
          </View>
          <Animated.View style={[styles.needleContainer, { transform: [{ rotate: needleRotation }] }]}>
            <View style={styles.needlePointer} />
          </Animated.View>
          <View style={styles.noteDisplay}>
            <Text style={styles.mainNote}>{note}</Text>
            <Text style={styles.octaveNumber}>{octave}</Text>
          </View>
        </View>

        <View style={styles.controlsArea}>
          <TouchableOpacity style={[styles.micButton, isListening && styles.micButtonActive]} onPress={toggleListening}>
            <Ionicons name={isListening ? "mic" : "mic-outline"} size={28} color={isListening ? '#ffffff' : '#3b82f6'} />
          </TouchableOpacity>
          <View style={styles.visualizerBars}>
            <View style={[styles.bar, { height: isListening ? 10 : 8, backgroundColor: '#94a3b8' }]} />
            <View style={[styles.bar, { height: isListening ? 18 : 8, backgroundColor: '#94a3b8' }]} />
            <View style={[styles.bar, { height: isListening ? 28 : 8, backgroundColor: '#cbd5e1' }]} />
            <View style={[styles.bar, { height: isListening ? 16 : 8, backgroundColor: '#cbd5e1' }]} />
            <View style={[styles.bar, { height: isListening ? 24 : 8, backgroundColor: '#e2e8f0' }]} />
          </View>
        </View>

        <Text style={styles.helperText}>
          {isListening ? 'Afinando... Pulsa el botón para detener' : 'Presiona el micrófono para comenzar'}
        </Text>
      </View>
    </SafeAreaView>
  );
};

// ----------------------------------------------------------------------------
// 5. ESTILOS
// ----------------------------------------------------------------------------
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: '#1e293b' },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  tunerBox: { width: 280, height: 200, alignItems: 'center', justifyContent: 'flex-end', position: 'relative', marginBottom: 60 },
  flatText: { position: 'absolute', left: -20, bottom: 20, fontSize: 24, color: '#94a3b8', fontStyle: 'italic' },
  sharpText: { position: 'absolute', right: -20, bottom: 20, fontSize: 24, color: '#94a3b8', fontStyle: 'italic' },
  arcWrapper: { position: 'absolute', bottom: 0, width: 280, height: 280, alignItems: 'center', justifyContent: 'center' },
  segmentContainer: { position: 'absolute', width: 280, height: 280, alignItems: 'center' },
  segmentTick: { width: 20, height: 8, borderRadius: 4, marginTop: 20 },
  needleContainer: { position: 'absolute', bottom: 0, width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  needlePointer: { width: 0, height: 0, backgroundColor: 'transparent', borderStyle: 'solid', borderLeftWidth: 10, borderRightWidth: 10, borderBottomWidth: 18, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#fbbf24', position: 'absolute', top: -10 },
  noteDisplay: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 20 },
  mainNote: { fontSize: 90, fontWeight: 'bold', color: '#0f172a', includeFontPadding: false },
  octaveNumber: { fontSize: 36, fontWeight: 'bold', color: '#0f172a', marginLeft: 4, marginBottom: 10 },
  controlsArea: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  micButton: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  micButtonActive: { backgroundColor: '#3b82f6', borderColor: '#2563eb' },
  visualizerBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 30 },
  bar: { width: 8, borderRadius: 4 },
  helperText: { marginTop: 40, fontSize: 14, color: '#64748b', fontWeight: '500', textAlign: 'center' }
});