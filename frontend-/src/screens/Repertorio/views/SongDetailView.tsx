// frontend-snc/src/screens/Repertorio/views/SongDetailView.tsx

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet,
  SafeAreaView,
  Linking,
  Alert,
  Switch
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import Slider from '@react-native-community/slider'; // <-- NUEVO: Importación del Slider oficial
import { useCoroStore } from '../../../store/useCoroStore';

export const SongDetailView = () => {
  const route = useRoute();
  const navigation = useNavigation();

  // Estados existentes
  const [showChords, setShowChords] = useState(true);

  // <-- NUEVO: Estados del Teleprompter
  const [isPlaying, setIsPlaying] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(3);

  const { songId } = (route.params as { songId?: string }) || {};

  const song = useCoroStore((state) => 
    state.songs.find((s) => s.id === songId)
  );

  const handleOpenLink = async () => {
    if (!song?.enlace) return;
    try {
      const supported = await Linking.canOpenURL(song.enlace);
      if (supported) {
        await Linking.openURL(song.enlace);
      } else {
        Alert.alert('Error', 'No se puede abrir este enlace.');
      }
    } catch (error) {
      Alert.alert('Error', 'Ocurrió un problema al intentar abrir el enlace.');
    }
  };

  const renderLyricsWithChords = (rawText: string) => {
    const lines = rawText.split('\n');
    
    return lines.map((line, lineIndex) => {
      if (line.trim() === '') {
        return <View key={`line-${lineIndex}`} style={styles.emptyLine} />;
      }

      const parts = line.split(/\[(.*?)\]/);
      const hasChords = parts.length > 1;

      if (!hasChords) {
        return (
          <View key={`line-${lineIndex}`} style={styles.lyricLine}>
            <Text style={styles.lyricText}>{line}</Text>
          </View>
        );
      }

      const chunks = [];
      chunks.push({ chord: '', text: parts[0] });
      
      for (let i = 1; i < parts.length; i += 2) {
        chunks.push({ chord: parts[i], text: parts[i + 1] || '' });
      }

      return (
        <View key={`line-${lineIndex}`} style={styles.lyricLine}>
          {chunks.map((chunk, chunkIndex) => (
            <View key={`chunk-${lineIndex}-${chunkIndex}`} style={styles.lyricChunk}>
              
              {/* LÓGICA SCRUM-61: Renderizado condicional del acorde */}
              {showChords && (
                <Text style={styles.chordText}>{chunk.chord}</Text>
              )}
              
              <Text style={styles.lyricText}>{chunk.text}</Text>
            </View>
          ))}
        </View>
      );
    });
  };

  if (!song) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnIcon}>←</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>😕</Text>
          <Text style={styles.errorTitle}>Canción no encontrada</Text>
          <Text style={styles.errorText}>No pudimos cargar los detalles de esta pieza.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {song.titulo}
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {song.autor || 'Autor desconocido'}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.mainScroll} 
        contentContainerStyle={styles.scrollContent} // <-- MODIFICADO EN STYLES
        showsVerticalScrollIndicator={false}
      >
        
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <View style={styles.metaBlock}>
              <View style={[styles.iconWrapper, { backgroundColor: '#eff6ff' }]}>
                <Text style={styles.metaIcon}>🎵</Text>
              </View>
              <View>
                <Text style={styles.metaLabel}>TONO</Text>
                <Text style={styles.metaValue}>{song.tono}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.metaBlock}>
              <View style={[styles.iconWrapper, { backgroundColor: '#fef2f2' }]}>
                <Text style={styles.metaIcon}>⏱️</Text>
              </View>
              <View>
                <Text style={styles.metaLabel}>TEMPO</Text>
                <Text style={styles.metaValue}>{song.bpm ? `${song.bpm} BPM` : '--'}</Text>
              </View>
            </View>
          </View>

          {song.enlace ? (
            <TouchableOpacity style={styles.actionButton} activeOpacity={0.8} onPress={handleOpenLink}>
              <Text style={styles.actionButtonIcon}>▶️</Text>
              <Text style={styles.actionButtonText}>Escuchar Referencia</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.lyricsContainer}>
          <View style={styles.toggleHeader}>
            <Text style={styles.lyricsTitle}>Letra y Acordes</Text>
            <View style={styles.switchWrapper}>
              <Text style={styles.switchLabel}>
                {showChords ? '🎸 Modo Músico' : '🎤 Modo Cantante'}
              </Text>
              <Switch
                value={showChords}
                onValueChange={setShowChords}
                trackColor={{ false: '#e2e8f0', true: '#bfdbfe' }}
                thumbColor={showChords ? '#2563eb' : '#94a3b8'}
              />
            </View>
          </View>

          <View style={styles.lyricsSheet}>
            {renderLyricsWithChords(song.letra)}
          </View>
        </View>

      </ScrollView>

      {/* <-- NUEVO: BARRA FLOTANTE DEL TELEPROMPTER --> */}
      <View style={styles.teleprompterBar}>
        <View style={styles.controlsRow}>
          {/* Botón Play / Pause */}
          <TouchableOpacity 
            style={[styles.controlBtn, isPlaying && styles.controlBtnActive]} 
            onPress={() => setIsPlaying(!isPlaying)}
            activeOpacity={0.7}
          >
            <Text style={[styles.controlIcon, isPlaying && styles.controlIconActive]}>
              {isPlaying ? '⏸' : '▶️'}
            </Text>
          </TouchableOpacity>

          {/* Botón Stop */}
          <TouchableOpacity 
            style={styles.controlBtn} 
            onPress={() => setIsPlaying(false)}
            activeOpacity={0.7}
          >
            <Text style={styles.controlIcon}>⏹</Text>
          </TouchableOpacity>
        </View>

        {/* Deslizador de Velocidad */}
        <View style={styles.sliderContainer}>
          <Text style={styles.speedEmoji}>🐢</Text>
          <Slider
            style={styles.slider}
            minimumValue={1}
            maximumValue={10}
            step={1}
            value={scrollSpeed}
            onValueChange={setScrollSpeed}
            minimumTrackTintColor="#2563eb"
            maximumTrackTintColor="#cbd5e1"
            thumbTintColor="#2563eb"
          />
          <Text style={styles.speedEmoji}>🐇</Text>
        </View>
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
  headerTextContainer: {
    flex: 1, 
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  mainScroll: {
    flex: 1,
  },
  // <-- MODIFICADO: Aumentamos paddingBottom de 40 a 160 para que el scroll pase por encima de la barra flotante
  scrollContent: {
    padding: 20,
    paddingBottom: 160, 
    gap: 24,
  },
  metaCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  metaBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metaIcon: {
    fontSize: 20,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 16,
  },
  actionButton: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    paddingVertical: 14,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionButtonIcon: {
    fontSize: 16,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  lyricsContainer: {
    flex: 1,
  },
  toggleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  switchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  lyricsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
  },
  lyricsSheet: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minHeight: 300,
  },
  emptyLine: {
    height: 24, 
  },
  lyricLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12, 
  },
  lyricChunk: {
    flexDirection: 'column',
  },
  chordText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2563eb',
    minHeight: 20, 
  },
  lyricText: {
    fontSize: 16,
    color: '#475569',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  // <-- NUEVOS ESTILOS: Barra del Teleprompter -->
  teleprompterBar: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  controlBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlBtnActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
  },
  controlIcon: {
    fontSize: 18,
  },
  controlIconActive: {
    color: '#2563eb',
  },
  sliderContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 16,
    gap: 8,
  },
  slider: {
    flex: 1,
    height: 40,
  },
  speedEmoji: {
    fontSize: 16,
    opacity: 0.7,
  }
});