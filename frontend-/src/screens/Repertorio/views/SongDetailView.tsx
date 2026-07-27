// frontend-snc/src/screens/Repertorio/views/SongDetailView.tsx

import React from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet,
  SafeAreaView,
  Linking,
  Alert
} from 'react-native';

export const SongDetailView = () => {
  const mockSong = {
    titulo: 'Pescador de Hombres',
    autor: 'Cesáreo Gabaráin',
    tono: 'Do Mayor (C)',
    bpm: '80',
    enlace: 'https://youtube.com',
    letra: 'Tú has [C]venido a la o[G]rilla,\nno has bus[Am]cado ni a sabios ni a [Em]ricos,\ntan [F]sólo quieres que [C]yo te si[G]ga.\n\nSe[C]ñor, me has mi[G]rado a los o[Am]jos,\nsonri[F]endo has [C]dicho mi nom[G]bre.',
  };

  const handleOpenLink = async () => {
    if (!mockSong.enlace) return;
    try {
      const supported = await Linking.canOpenURL(mockSong.enlace);
      if (supported) {
        await Linking.openURL(mockSong.enlace);
      } else {
        Alert.alert('Error', 'No se puede abrir este enlace.');
      }
    } catch (error) {
      Alert.alert('Error', 'Ocurrió un problema al intentar abrir el enlace.');
    }
  };

  // --- PARSEADOR DE ACORDES (Regex) ---
  const renderLyricsWithChords = (rawText: string) => {
    const lines = rawText.split('\n');
    
    return lines.map((line, lineIndex) => {
      // 1. Manejo de saltos de línea dobles (párrafos)
      if (line.trim() === '') {
        return <View key={`line-${lineIndex}`} style={styles.emptyLine} />;
      }

      // 2. Separar el texto usando Regex para capturar lo que está entre corchetes
      const parts = line.split(/\[(.*?)\]/);
      const hasChords = parts.length > 1;

      // 3. Si la línea no tiene acordes, renderizamos texto simple para optimizar memoria
      if (!hasChords) {
        return (
          <View key={`line-${lineIndex}`} style={styles.lyricLine}>
            <Text style={styles.lyricText}>{line}</Text>
          </View>
        );
      }

      // 4. Agrupar pares de { acorde, texto }
      const chunks = [];
      // El primer fragmento antes del primer acorde siempre es texto sin acorde asociado
      chunks.push({ chord: '', text: parts[0] });
      
      // Iterar en saltos de 2 (índice impar = acorde, índice par = texto correspondiente)
      for (let i = 1; i < parts.length; i += 2) {
        chunks.push({ chord: parts[i], text: parts[i + 1] || '' });
      }

      return (
        <View key={`line-${lineIndex}`} style={styles.lyricLine}>
          {chunks.map((chunk, chunkIndex) => (
            <View key={`chunk-${lineIndex}-${chunkIndex}`} style={styles.lyricChunk}>
              <Text style={styles.chordText}>{chunk.chord}</Text>
              <Text style={styles.lyricText}>{chunk.text}</Text>
            </View>
          ))}
        </View>
      );
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      
      {/* NAVEGACIÓN SUPERIOR */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn}>
            <Text style={styles.backBtnIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {mockSong.titulo}
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {mockSong.autor || 'Autor desconocido'}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.mainScroll} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        
        {/* CABECERA PREMIUM DE METADATOS */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <View style={styles.metaBlock}>
              <View style={[styles.iconWrapper, { backgroundColor: '#eff6ff' }]}>
                <Text style={styles.metaIcon}>🎵</Text>
              </View>
              <View>
                <Text style={styles.metaLabel}>TONO</Text>
                <Text style={styles.metaValue}>{mockSong.tono}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.metaBlock}>
              <View style={[styles.iconWrapper, { backgroundColor: '#fef2f2' }]}>
                <Text style={styles.metaIcon}>⏱️</Text>
              </View>
              <View>
                <Text style={styles.metaLabel}>TEMPO</Text>
                <Text style={styles.metaValue}>{mockSong.bpm ? `${mockSong.bpm} BPM` : '--'}</Text>
              </View>
            </View>
          </View>

          {mockSong.enlace ? (
            <TouchableOpacity style={styles.actionButton} activeOpacity={0.8} onPress={handleOpenLink}>
              <Text style={styles.actionButtonIcon}>▶️</Text>
              <Text style={styles.actionButtonText}>Escuchar Referencia</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* ÁREA DE LETRA Y ACORDES */}
        <View style={styles.lyricsContainer}>
          <Text style={styles.lyricsTitle}>Letra y Acordes</Text>
          <View style={styles.lyricsSheet}>
            {/* Llamada al motor de renderizado */}
            {renderLyricsWithChords(mockSong.letra)}
          </View>
        </View>

      </ScrollView>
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
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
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
  lyricsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  lyricsSheet: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minHeight: 300,
  },
  // --- Nuevos estilos para el parseador ---
  emptyLine: {
    height: 24, 
  },
  lyricLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12, // Separación entre versos
  },
  lyricChunk: {
    flexDirection: 'column',
  },
  chordText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2563eb', // Azul premium para destacar el acorde
    minHeight: 20, // Ocupa su espacio en vertical incluso si la palabra actual no lleva acorde
  },
  lyricText: {
    fontSize: 16,
    color: '#475569',
    fontWeight: '500',
  },
});