// frontend-snc/src/screens/Repertorio/views/RepertoryView.tsx

import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCoroContext } from '../../../context/CoroContext';
import { FilterChip } from '../../../components/FilterChip';
import { ParteMisa, Song } from '../../../models/types';

export const RepertoryView = () => {
  const navigation = useNavigation<any>();
  const { state } = useCoroContext();
  const allSongs = state.songs || [];

  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState('Todos');

  const filtrosLiturgicos: ('Todos' | ParteMisa)[] = ['Todos', 'Entrada', 'Piedad', 'Gloria', 'Aleluya', 'Comunión', 'Salida', 'Adoración', 'Ordinario'];

  // 👇 FILTRADO Y BÚSQUEDA (Sin paginación) 👇
  const filteredSongs = useMemo(() => {
    let result = allSongs;
    
    // 1. Filtrar por etiqueta litúrgica
    if (activeFilter !== 'Todos') {
      result = result.filter(song => song.etiquetas?.includes(activeFilter as ParteMisa));
    }
    
    // 2. Filtrar por texto de búsqueda (Título o Tono)
    if (searchText.trim() !== '') {
      const lowerSearch = searchText.toLowerCase();
      result = result.filter(song => 
        song.titulo.toLowerCase().includes(lowerSearch) || 
        (song.tonoBase && song.tonoBase.toLowerCase().includes(lowerSearch))
      );
    }
    
    // 3. Ordenar alfabéticamente
    return result.sort((a, b) => a.titulo.localeCompare(b.titulo));
  }, [allSongs, activeFilter, searchText]);

  const renderSongCard = ({ item }: { item: Song }) => {
    const tags = item.etiquetas || [];
    return (
      <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={() => navigation.navigate('SongDetail', { song: item })}>
        <View style={styles.cardHeader}>
          <Text style={styles.songTitle} numberOfLines={1}>{item.titulo}</Text>
          <View style={styles.tonePill}>
            <Text style={styles.toneLabel}>Tono: </Text>
            <Text style={styles.toneValue}>{item.tonoBase || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.tagsContainer}>
            {tags.map((tag, index) => (
              <View key={index} style={styles.tagPill}>
                <Text style={styles.tagText}>{tag.toUpperCase()}</Text>
              </View>
            ))}
          </View>
          <View style={styles.bpmPill}>
            <Text style={styles.bpmText}>{item.bpm || '--'} BPM</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    // 👇 EDGES protege el notch superior, pero deja que el contenido llegue hasta el fondo 👇
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <View style={styles.logoIconBg}><Text style={styles.logoIconText}>🎵</Text></View>
            <Text style={styles.headerTitle}>CoroSync</Text>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput 
            style={styles.searchInput} 
            placeholder="Buscar canción, tono o etiqueta..." 
            placeholderTextColor="#94a3b8" 
            value={searchText} 
            onChangeText={setSearchText} 
          />
          {searchText !== '' && (
            <TouchableOpacity onPress={() => setSearchText('')} style={{padding: 8}}>
              <Text style={styles.clearSearchIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
          {filtrosLiturgicos.map((filter) => (
            <FilterChip key={filter} label={filter} isActive={activeFilter === filter} onPress={() => setActiveFilter(filter)} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>REPERTORIO GUARDADO</Text>
        <Text style={styles.listCount}>{filteredSongs.length} temas</Text>
      </View>

      <FlatList 
        data={filteredSongs} // Usamos toda la lista filtrada
        keyExtractor={(item) => item.id} 
        renderItem={renderSongCard} 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎵</Text>
            <Text style={styles.emptyText}>No se encontraron canciones.</Text>
          </View>
        }
      />
      
      {/* 
        EL BOTÓN FLOTANTE (+) Y LA BARRA DE PAGINACIÓN SE HAN ELIMINADO DE ESTE ARCHIVO.
        Ahora el botón vive globalmente en AppRouter.tsx 
      */}
    </SafeAreaView>
  );
};

// ==========================================
// ESTILOS ORGANIZADOS
// ==========================================
const styles = StyleSheet.create({
  // 1. Estructura Base y Cabecera
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  headerTitle: { fontSize: 26, fontWeight: 'bold', color: '#1e293b' },
  
  logoIconBg: { backgroundColor: '#2563eb', padding: 8, borderRadius: 10, marginRight: 10 },
  logoIconText: { fontSize: 16, color: 'white' },

  // 2. Barra de Búsqueda
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 12, marginBottom: 16 },
  searchIcon: { fontSize: 16, color: '#94a3b8', marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: '#1e293b' },
  clearSearchIcon: { color: '#94a3b8', fontSize: 16 },

  // 3. Filtros Horizontales y Contadores
  filtersContainer: { gap: 8 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24, marginTop: 24, marginBottom: 12 },
  listTitle: { fontSize: 12, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 },
  listCount: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  
  // 4. Lista Principal
  // paddingBottom: 130 garantiza espacio para que el FAB no tape la última canción
  listContent: { paddingHorizontal: 24, paddingBottom: 130 }, 
  
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  emptyIcon: { fontSize: 64, marginBottom: 16, opacity: 0.3 },
  emptyText: { color: '#64748b', fontSize: 16, fontWeight: '600' },

  // 5. Tarjetas de Canción (Song Cards)
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  songTitle: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginRight: 12 },
  
  tonePill: { flexDirection: 'row', backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  toneLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '500' },
  toneValue: { fontSize: 11, color: '#334155', fontWeight: 'bold' },
  
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tagsContainer: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 },
  tagPill: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  tagText: { color: '#16a34a', fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  
  bpmPill: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  bpmText: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold', letterSpacing: 0.5 },
});