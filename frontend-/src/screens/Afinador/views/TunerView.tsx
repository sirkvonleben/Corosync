/**
 * @file TunerView.tsx
 * @description Vista del Afinador. Captura audio en tiempo real, procesa frecuencias y 
 * muestra visualmente la afinación utilizando íconos vectoriales y animaciones.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Animated, 
  PermissionsAndroid, 
  Platform, 
  Alert 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import LiveAudioStream from 'react-native-live-audio-stream';
import Pitchfinder from 'pitchfinder';
import { Buffer } from 'buffer';

// [C] Componentes, Hooks, Utils y Estilos internos
import { LoadingModal } from '../../../components/LoadingModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface TunerEngineReturn {
  isListening: boolean;
  isLoading: boolean;
  note: string;
  octave: string;
  needleRotation: Animated.AnimatedInterpolation<string>;
  toggleListening: () => Promise<void>;
}

// Constantes inmutables de configuración
const AUDIO_CONFIG = {
  SAMPLE_RATE: 44100,
  CHANNELS: 1,
  BITS_PER_SAMPLE: 16,
  AUDIO_SOURCE: 6,
  BUFFER_SIZE: 8192,
  THROTTLE_MS: 150,
  NOISE_THRESHOLD: 0.0025,
  MIN_FREQ: 60,
  MAX_FREQ: 1500,
  BASE_FREQ: 440,
} as const;

const PITCH_CONSTANTS = {
  NOTE_STRINGS: ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"],
  DEFAULT_NOTE: '--',
  DEFAULT_OCTAVE: '-',
} as const;

const TUNER_UI_CONFIG = {
  ARC_SEGMENTS: 11,
  MIN_ANGLE: -70,
  MAX_ANGLE: 70,
  ANIMATION_DURATION: 150,
  CALIBRATION_TIME_MS: 500,
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#94a3b8',
  TEXT_DARK: '#0f172a',
  BG_MAIN: '#ffffff',
  BORDER_LIGHT: '#f1f5f9',
  BORDER_DARK: '#e2e8f0',
  NEEDLE: '#fbbf24',
  ARC_ERROR: '#c2410c',
  ARC_WARN: '#f59e0b',
  ARC_PERFECT: '#fbbf24',
  ARC_DEFAULT: '#cbd5e1',
} as const;

const MESSAGES = {
  CALIBRATING: 'Calibrando motor de audio...',
  MIC_TITLE: 'Permiso de Micrófono',
  MIC_BODY: 'CoroSync necesita acceso a tu micrófono para afinar.',
  ERROR_TITLE: 'Error',
  ERROR_MIC: 'No se pudo iniciar el micrófono.',
  HELPER_LISTENING: 'Afinando... Pulsa el botón para detener',
  HELPER_IDLE: 'Presiona el micrófono para comenzar',
  ASK_LATER: 'Preguntar luego',
  CANCEL: 'Cancelar',
  ACCEPT: 'Aceptar',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/** Funciones matemáticas puras para procesamiento musical */
function getNoteNum(frequency: number): number {
  return Math.round(12 * (Math.log(frequency / AUDIO_CONFIG.BASE_FREQ) / Math.log(2))) + 69;
}

function getStandardFrequency(noteNum: number): number {
  return AUDIO_CONFIG.BASE_FREQ * Math.pow(2, (noteNum - 69) / 12);
}

function getCents(frequency: number, noteNum: number): number {
  return Math.floor(1200 * Math.log(frequency / getStandardFrequency(noteNum)) / Math.log(2));
}

/**
 * Solicita permisos de micrófono nativos en Android.
 */
async function requestMicPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: MESSAGES.MIC_TITLE,
          message: MESSAGES.MIC_BODY,
          buttonNeutral: MESSAGES.ASK_LATER,
          buttonNegative: MESSAGES.CANCEL,
          buttonPositive: MESSAGES.ACCEPT,
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      return false;
    }
  }
  return true;
}

/**
 * Custom Hook que encapsula el motor de procesamiento de audio, 
 * el algoritmo de pitch detection y el estado de la aguja.
 */
function useTunerEngine(): TunerEngineReturn {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [note, setNote] = useState<string>(PITCH_CONSTANTS.DEFAULT_NOTE);
  const [octave, setOctave] = useState<string>(PITCH_CONSTANTS.DEFAULT_OCTAVE);
  
  const isListeningRef = useRef<boolean>(false);
  const needleAnim = useRef(new Animated.Value(0)).current;

  const resetUI = useCallback(() => {
    setNote(PITCH_CONSTANTS.DEFAULT_NOTE);
    setOctave(PITCH_CONSTANTS.DEFAULT_OCTAVE);
    Animated.spring(needleAnim, { toValue: 0, useNativeDriver: true }).start();
  }, [needleAnim]);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      const timer = setTimeout(() => setIsLoading(false), TUNER_UI_CONFIG.CALIBRATION_TIME_MS);

      return () => {
        clearTimeout(timer);
        try { LiveAudioStream.stop(); } catch (e) {} // <-- Protección para Expo Go
        setIsListening(false);
        isListeningRef.current = false;
        resetUI();
      };
    }, [resetUI])
  );

  useEffect(() => {
    const detectPitch = Pitchfinder.YIN({ sampleRate: AUDIO_CONFIG.SAMPLE_RATE });
    let lastProcessTime = 0;

    LiveAudioStream.on('data', (data: string) => {
      if (!isListeningRef.current) return;
      
      const now = Date.now();
      if (now - lastProcessTime < AUDIO_CONFIG.THROTTLE_MS) return;
      lastProcessTime = now;

      // Desacoplar el hilo de procesamiento con setTimeout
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
          if (rms < AUDIO_CONFIG.NOISE_THRESHOLD) return;

          const freq = detectPitch(float32Array);
          if (freq && freq > AUDIO_CONFIG.MIN_FREQ && freq < AUDIO_CONFIG.MAX_FREQ) {
            const midiNum = getNoteNum(freq);
            const currentNote = PITCH_CONSTANTS.NOTE_STRINGS[midiNum % 12];
            const currentOctave = Math.floor(midiNum / 12) - 1;
            const currentCents = getCents(freq, midiNum);
            
            setNote(currentNote);
            setOctave(currentOctave.toString());

            Animated.timing(needleAnim, {
              toValue: currentCents,
              duration: TUNER_UI_CONFIG.ANIMATION_DURATION,
              useNativeDriver: true
            }).start();
          }
        } catch (error) {
          // Fallo silencioso en el stream para no crashear el render loop
        }
      }, 0);
    });

    return () => { 
      try { LiveAudioStream.stop(); } catch (e) {} 
    };
  }, [needleAnim]);

  const toggleListening = async () => {
    if (!isListeningRef.current) {
      const hasPermission = await requestMicPermission();
      if (!hasPermission) return;

      try {
        LiveAudioStream.init({
          sampleRate: AUDIO_CONFIG.SAMPLE_RATE,
          channels: AUDIO_CONFIG.CHANNELS,
          bitsPerSample: AUDIO_CONFIG.BITS_PER_SAMPLE,
          audioSource: AUDIO_CONFIG.AUDIO_SOURCE,
          bufferSize: AUDIO_CONFIG.BUFFER_SIZE,
          wavFile: "",
        });
        LiveAudioStream.start();
        setIsListening(true);
        isListeningRef.current = true;
      } catch (error) {
        Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_MIC);
      }
    } else {
      try { LiveAudioStream.stop(); } catch (e) {}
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

  return { isListening, isLoading, note, octave, needleRotation, toggleListening };
}

/**
 * Subrutina visual para renderizar las marcas del arco del afinador.
 */
function renderArcSegments(): React.ReactElement[] {
  const segments: React.ReactElement[] = [];
  const angleStep = (TUNER_UI_CONFIG.MAX_ANGLE - TUNER_UI_CONFIG.MIN_ANGLE) / (TUNER_UI_CONFIG.ARC_SEGMENTS - 1);
  
  for (let i = 0; i < TUNER_UI_CONFIG.ARC_SEGMENTS; i++) {
    const angle = TUNER_UI_CONFIG.MIN_ANGLE + (i * angleStep);
    let color: string = COLORS.ARC_DEFAULT;
    
    if (i < 3) color = COLORS.ARC_ERROR;
    else if (i < 5) color = COLORS.ARC_WARN;
    else if (i === 5) color = COLORS.ARC_PERFECT;
    else if (i < 8) color = COLORS.ARC_WARN;
    
    segments.push(
      <View key={i} style={[styles.segmentContainer, { transform: [{ rotate: `${angle}deg` }] }]}>
        <View style={[styles.segmentTick, { backgroundColor: color }]} />
      </View>
    );
  }
  return segments;
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function TunerView() {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation<NavigationProp<any>>();

  // B. Orquestación / Hooks de Dominio
  const { 
    isListening, 
    isLoading, 
    note, 
    octave, 
    needleRotation, 
    toggleListening 
  } = useTunerEngine();

  // C. Orquestación de Eventos (Handlers)
  const handleOpenDrawer = () => (navigation as any).openDrawer(); // Adaptado a convención de navegación

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Devolvemos el contenedor principal con el modal activado para evitar parpadeos bruscos
  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingModal visible={true} message={MESSAGES.CALIBRATING} />
      </SafeAreaView>
    );
  }

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      {/* HEADER SUPERIOR */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color={COLORS.BG_MAIN} />
              </View>
              <Text style={styles.appTitle}>CoroSync</Text>
            </View>
            <Text style={styles.sectionTitle}>Afinador</Text>
          </View>
          <TouchableOpacity 
            style={styles.hamburgerBtn} 
            onPress={handleOpenDrawer}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={20} color={COLORS.TEXT_MAIN} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ZONA DEL AFINADOR */}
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

        {/* CONTROLES Y VISUALIZADOR */}
        <View style={styles.controlsArea}>
          <TouchableOpacity 
            style={[styles.micButton, isListening && styles.micButtonActive]} 
            onPress={toggleListening}
            activeOpacity={0.8}
          >
            <Ionicons 
              name={isListening ? "mic" : "mic-outline"} 
              size={28} 
              color={isListening ? COLORS.BG_MAIN : COLORS.PRIMARY} 
            />
          </TouchableOpacity>
          
          <View style={styles.visualizerBars}>
            <View style={[styles.bar, { height: isListening ? 10 : 8, backgroundColor: COLORS.TEXT_MUTED }]} />
            <View style={[styles.bar, { height: isListening ? 18 : 8, backgroundColor: COLORS.TEXT_MUTED }]} />
            <View style={[styles.bar, { height: isListening ? 28 : 8, backgroundColor: COLORS.ARC_DEFAULT }]} />
            <View style={[styles.bar, { height: isListening ? 16 : 8, backgroundColor: COLORS.ARC_DEFAULT }]} />
            <View style={[styles.bar, { height: isListening ? 24 : 8, backgroundColor: COLORS.BORDER_DARK }]} />
          </View>
        </View>

        <Text style={styles.helperText}>
          {isListening ? MESSAGES.HELPER_LISTENING : MESSAGES.HELPER_IDLE}
        </Text>
      </View>
    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_MAIN, zIndex: 10, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: COLORS.PRIMARY, padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  tunerBox: { width: 280, height: 200, alignItems: 'center', justifyContent: 'flex-end', position: 'relative', marginBottom: 60 },
  flatText: { position: 'absolute', left: -20, bottom: 20, fontSize: 24, color: COLORS.TEXT_MUTED, fontStyle: 'italic' },
  sharpText: { position: 'absolute', right: -20, bottom: 20, fontSize: 24, color: COLORS.TEXT_MUTED, fontStyle: 'italic' },
  arcWrapper: { position: 'absolute', bottom: 0, width: 280, height: 280, alignItems: 'center', justifyContent: 'center' },
  segmentContainer: { position: 'absolute', width: 280, height: 280, alignItems: 'center' },
  segmentTick: { width: 20, height: 8, borderRadius: 4, marginTop: 20 },
  needleContainer: { position: 'absolute', bottom: 0, width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  needlePointer: { width: 0, height: 0, backgroundColor: 'transparent', borderStyle: 'solid', borderLeftWidth: 10, borderRightWidth: 10, borderBottomWidth: 18, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: COLORS.NEEDLE, position: 'absolute', top: -10 },
  noteDisplay: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 20 },
  mainNote: { fontSize: 90, fontWeight: 'bold', color: COLORS.TEXT_DARK, includeFontPadding: false },
  octaveNumber: { fontSize: 36, fontWeight: 'bold', color: COLORS.TEXT_DARK, marginLeft: 4, marginBottom: 10 },
  controlsArea: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  micButton: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.BG_MAIN, borderWidth: 2, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  micButtonActive: { backgroundColor: COLORS.PRIMARY, borderColor: COLORS.PRIMARY },
  visualizerBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 30 },
  bar: { width: 8, borderRadius: 4 },
  helperText: { marginTop: 40, fontSize: 14, color: COLORS.TEXT_MUTED, fontWeight: '500', textAlign: 'center' }
});