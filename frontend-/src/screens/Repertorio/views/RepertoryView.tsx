// frontend-snc/src/screens/Repertorio/views/RepertoryView.tsx

import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ScrollView, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useCoroContext } from '../../../context/CoroContext';
import { FilterChip } from '../../../components/FilterChip';
import { ParteMisa, Song } from '../../../models/types';

import { LoadingModal } from '../../../components/LoadingModal';
// 👇 IMPORTAMOS EL MODAL DE CONFIRMACIÓN 👇
import { ConfirmModal } from '../../../components/ConfirmModal';

export const RepertoryView = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  
  const { state, role, deleteSong, reloadSession } = useCoroContext();
  const allSongs = state.songs || [];

  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState('Todos');

  const [isLoading, setIsLoading] = useState(true);

  // 👇 ESTADOS PARA EL MODAL DE ELIMINACIÓN 👇
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [songToDelete, setSongToDelete] = useState<{ id: string; titulo: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        setIsLoading(true);
        if (reloadSession) await reloadSession();
        setTimeout(() => setIsLoading(false), 500);
      };
      loadData();
    }, [])
  );

  const filtrosLiturgicos: ('Todos' | ParteMisa)[] = ['Todos', 'Entrada', 'Piedad', 'Gloria', 'Aleluya', 'Comunión', 'Salida', 'Adoración', 'Ordinario'];

  const filteredSongs = useMemo(() => {
    let result = allSongs;
    
    if (activeFilter !== 'Todos') {
      result = result.filter(song => song.etiquetas?.includes(activeFilter as ParteMisa));
    }
    
    if (searchText.trim() !== '') {
      const lowerSearch = searchText.toLowerCase();
      result = result.filter(song => 
        song.titulo.toLowerCase().includes(lowerSearch) || 
        (song.tonoBase && song.tonoBase.toLowerCase().includes(lowerSearch))
      );
    }
    
    return result.sort((a, b) => a.titulo.localeCompare(b.titulo));
  }, [allSongs, activeFilter, searchText]);

  // 👇 FUNCIÓN PARA EJECUTAR LA ELIMINACIÓN DESDE EL MODAL 👇
  const executeDelete = () => {
    if (songToDelete) {
      deleteSong(songToDelete.id);
      setSongToDelete(null);
    }
  };

  const renderSongCard = ({ item }: { item: Song }) => {
    const tags = item.etiquetas || [];
    return (
      <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={() => navigation.navigate('SongDetail', { song: item })}>
        <View style={styles.cardHeader}>
          <View style={styles.titleContainer}>
            <Text style={styles.songTitle} numberOfLines={1}>{item.titulo}</Text>
            <View style={styles.tonePill}>
              <Text style={styles.toneLabel}>Tono: </Text>
              <Text style={styles.toneValue}>{item.tonoBase || 'N/A'}</Text>
            </View>
          </View>
          
          {role === 'director' && (
            <TouchableOpacity 
              style={styles.dotsBtn} 
              onPress={(e) => {
                e.stopPropagation(); 
                // 👇 LLAMAMOS AL NUEVO MODAL EN LUGAR DE ALERT.ALERT 👇
                setSongToDelete({ id: item.id, titulo: item.titulo });
                setIsDeleteModalVisible(true);
              }}
            >
              <Ionicons name="ellipsis-vertical" size={20} color="#94a3b8" />
            </TouchableOpacity>
          )}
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
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <LoadingModal visible={isLoading} message="Cargando repertorio..." />

      {/* 👇 MODAL DE ELIMINACIÓN MODERNO 👇 */}
      <ConfirmModal 
        visible={isDeleteModalVisible}
        title="Eliminar Canción"
        message={`¿Estás seguro de que deseas eliminar "${songToDelete?.titulo}" del repertorio?`}
        confirmText="Sí, eliminar"
        onCancel={() => setIsDeleteModalVisible(false)}
        onConfirm={executeDelete}
      />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color="white" />
              </View>
              <Text style={styles.appTitle}>CoroSync</Text>
            </View>
            <Text style={styles.sectionTitle}>Repertorio</Text>
          </View>

          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => navigation.openDrawer()}>
            <Feather name="menu" size={20} color="#1e293b" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
          <TextInput 
            style={styles.searchInput} 
            placeholder="Buscar canción, tono o etiqueta..." 
            placeholderTextColor="#94a3b8" 
            value={searchText} 
            onChangeText={setSearchText} 
          />
          {searchText !== '' && (
            <TouchableOpacity onPress={() => setSearchText('')} style={{padding: 8}}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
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
        data={filteredSongs} 
        keyExtractor={(item) => item.id} 
        renderItem={renderSongCard} 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="musical-notes-outline" size={64} color="#cbd5e1" style={{ marginBottom: 16 }} />
            <Text style={styles.emptyText}>No se encontraron canciones.</Text>
          </View>
        }
      />

      {role === 'director' && (
        <TouchableOpacity 
          style={[styles.globalFab, { bottom: insets.bottom + 24 }]} 
          activeOpacity={0.9}
          onPress={() => navigation.navigate('NewSong')}
        >
          <Feather name="plus" size={32} color="white" />
        </TouchableOpacity>
      )}

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: '#ffffff', zIndex: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: '#2563eb', padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: '#1e293b' },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 12, marginBottom: 16 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: '#1e293b' },
  filtersContainer: { gap: 8 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24, marginTop: 24, marginBottom: 12 },
  listTitle: { fontSize: 12, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 },
  listCount: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  listContent: { paddingHorizontal: 24, paddingBottom: 130 }, 
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  emptyText: { color: '#64748b', fontSize: 16, fontWeight: '600' },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  titleContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingRight: 10 },
  songTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  tonePill: { flexDirection: 'row', backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  toneLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '500' },
  toneValue: { fontSize: 11, color: '#334155', fontWeight: 'bold' },
  dotsBtn: { padding: 4, marginLeft: 'auto' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tagsContainer: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 },
  tagPill: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  tagText: { color: '#16a34a', fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  bpmPill: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  bpmText: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold', letterSpacing: 0.5 },
  globalFab: { position: 'absolute', right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: '#ffffff', zIndex: 9999 },
});