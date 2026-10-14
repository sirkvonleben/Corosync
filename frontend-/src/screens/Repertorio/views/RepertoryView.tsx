/**
 * @file RepertoryView.tsx
 * @description Vista del catálogo de canciones. Permite a los usuarios buscar, 
 * filtrar y gestionar el repertorio musical del coro.
 * Implementa suscripción On-Demand y Debounce en búsqueda para optimización de UI.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useMemo, useEffect } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  TextInput, ScrollView 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { FilterChip } from '../../../components/FilterChip';
import { ParteMisa, Song } from '../../../models/types';
import { ConfirmModal } from '../../../components/ConfirmModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
const ROLES = {
  DIRECTOR: 'director',
} as const;

const LITURGICAL_FILTERS: ('Todos' | ParteMisa)[] = [
  'Todos', 'Entrada', 'Piedad', 'Gloria', 'Aleluya', 
  'Comunión', 'Salida', 'Adoración', 'Ordinario'
];

const UI_CONFIG = {
  DEBOUNCE_DELAY_MS: 300,
  INITIAL_FETCH_LIMIT: 100, // Trae máximo 100 canciones iniciales
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#94a3b8',
  TEXT_SECONDARY: '#334155',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc',
  BG_SURFACE: '#ffffff',
  BG_MUTED: '#f1f5f9',
  BORDER_LIGHT: '#f1f5f9',
  BORDER_DARK: '#e2e8f0',
  ICON_EMPTY: '#cbd5e1',
  TAG_BG: '#f0fdf4',
  TAG_BORDER: '#bbf7d0',
  TAG_TEXT: '#16a34a',
} as const;

const MESSAGES = {
  DELETE_TITLE: 'Eliminar Canción',
  DELETE_PREFIX: '¿Estás seguro de que deseas eliminar',
  DELETE_SUFFIX: 'del repertorio?',
  DELETE_CONFIRM: 'Sí, eliminar',
  APP_NAME: 'CoroSync',
  SECTION_TITLE: 'Repertorio',
  SEARCH_PLACEHOLDER: 'Buscar canción, tono o etiqueta...',
  LIST_TITLE: 'REPERTORIO GUARDADO',
  EMPTY_STATE: 'No se encontraron canciones.',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/**
 * Hook utilitario para retrasar el cálculo de búsqueda.
 * Evita bloqueos en la interfaz cuando el usuario escribe muy rápido.
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Hook que encapsula la lógica de búsqueda y filtrado de canciones.
 * Aplica Debounce para optimizar el rendimiento.
 */
function useRepertoryFilters(allSongs: Song[]) {
  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('Todos');
  
  // Aplicamos debounce al texto de búsqueda para no forzar re-renders por cada letra
  const debouncedSearchTerm = useDebounce(searchText, UI_CONFIG.DEBOUNCE_DELAY_MS);

  const filteredSongs = useMemo(() => {
    let result = allSongs;
    
    if (activeFilter !== 'Todos') {
      result = result.filter(song => song.etiquetas?.includes(activeFilter as ParteMisa));
    }
    
    if (debouncedSearchTerm.trim() !== '') {
      const lowerSearch = debouncedSearchTerm.toLowerCase();
      result = result.filter(song => 
        song.titulo.toLowerCase().includes(lowerSearch) || 
        (song.tonoBase && song.tonoBase.toLowerCase().includes(lowerSearch))
      );
    }
    
    return result.sort((a, b) => a.titulo.localeCompare(b.titulo));
  }, [allSongs, activeFilter, debouncedSearchTerm]);

  return { searchText, setSearchText, activeFilter, setActiveFilter, filteredSongs };
}

/**
 * Subcomponente Puro: Tarjeta visual de la canción.
 */
function SongCard({ 
  item, role, onPress, onDeletePress 
}: { 
  item: Song; role: string | null; onPress: () => void; onDeletePress: () => void; 
}) {
  const tags = item.etiquetas || [];
  
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={onPress}>
      <View style={styles.cardHeader}>
        <View style={styles.titleContainer}>
          <Text style={styles.songTitle} numberOfLines={1}>{item.titulo}</Text>
          <View style={styles.tonePill}>
            <Text style={styles.toneLabel}>Tono: </Text>
            <Text style={styles.toneValue}>{item.tonoBase || 'N/A'}</Text>
          </View>
        </View>
        
        {role === ROLES.DIRECTOR && (
          <TouchableOpacity 
            style={styles.dotsBtn} 
            onPress={(e) => { e.stopPropagation(); onDeletePress(); }}
          >
            <Ionicons name="ellipsis-vertical" size={20} color={COLORS.TEXT_MUTED} />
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
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function RepertoryView() {
  const navigation = useNavigation<NavigationProp<any>>();
  const insets = useSafeAreaInsets();
  
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [songToDelete, setSongToDelete] = useState<{ id: string; titulo: string } | null>(null);

  // 👇 Obtenemos subscribeToSongs de nuestro contexto optimizado 👇
  const { state, role, deleteSong, subscribeToSongs } = useCoroContext();
  const allSongs = state?.songs || [];

  // 👇 Efecto de Suscripción On-Demand 👇
  useEffect(() => {
    // Al montar la pantalla, pedimos 100 canciones. 
    // Como activamos Caché Local, esto casi siempre costará 0 lecturas en la nube.
    const unsubscribe = subscribeToSongs(UI_CONFIG.INITIAL_FETCH_LIMIT);
    
    // Al salir de la vista, limpiamos el listener
    return () => unsubscribe();
  }, [subscribeToSongs]);
  
  const { 
    searchText, setSearchText, activeFilter, setActiveFilter, filteredSongs 
  } = useRepertoryFilters(allSongs);

  const executeDelete = () => {
    if (songToDelete) {
      deleteSong(songToDelete.id);
      setSongToDelete(null);
    }
    setIsDeleteModalVisible(false);
  };

  const handleOpenDelete = (item: Song) => {
    setSongToDelete({ id: item.id, titulo: item.titulo });
    setIsDeleteModalVisible(true);
  };

  const handleNavigateDetail = (item: Song) => {
    navigation.navigate('SongDetail', { song: item });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <ConfirmModal 
        visible={isDeleteModalVisible}
        title={MESSAGES.DELETE_TITLE}
        message={`${MESSAGES.DELETE_PREFIX} "${songToDelete?.titulo}" ${MESSAGES.DELETE_SUFFIX}`}
        confirmText={MESSAGES.DELETE_CONFIRM}
        onCancel={() => setIsDeleteModalVisible(false)}
        onConfirm={executeDelete}
      />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIconBg}>
                <Ionicons name="musical-notes" size={16} color={COLORS.TEXT_LIGHT} />
              </View>
              <Text style={styles.appTitle}>{MESSAGES.APP_NAME}</Text>
            </View>
            <Text style={styles.sectionTitle}>{MESSAGES.SECTION_TITLE}</Text>
          </View>

          <TouchableOpacity style={styles.hamburgerBtn} onPress={() => (navigation as any).openDrawer()}>
            <Feather name="menu" size={20} color={COLORS.TEXT_MAIN} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color={COLORS.TEXT_MUTED} style={styles.searchIcon} />
          <TextInput 
            style={styles.searchInput} 
            placeholder={MESSAGES.SEARCH_PLACEHOLDER} 
            placeholderTextColor={COLORS.TEXT_MUTED} 
            value={searchText} 
            onChangeText={setSearchText} 
          />
          {searchText !== '' && (
            <TouchableOpacity onPress={() => setSearchText('')} style={styles.clearSearchBtn}>
              <Ionicons name="close-circle" size={18} color={COLORS.TEXT_MUTED} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
          {LITURGICAL_FILTERS.map((filter) => (
            <FilterChip 
              key={filter} 
              label={filter} 
              isActive={activeFilter === filter} 
              onPress={() => setActiveFilter(filter)} 
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>{MESSAGES.LIST_TITLE}</Text>
        <Text style={styles.listCount}>{filteredSongs.length} temas</Text>
      </View>

      <FlatList 
        data={filteredSongs} 
        keyExtractor={(item) => item.id} 
        renderItem={({ item }) => (
          <SongCard 
            item={item} 
            role={role} 
            onPress={() => handleNavigateDetail(item)} 
            onDeletePress={() => handleOpenDelete(item)} 
          />
        )} 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="musical-notes-outline" size={64} color={COLORS.ICON_EMPTY} style={styles.emptyIcon} />
            <Text style={styles.emptyText}>{MESSAGES.EMPTY_STATE}</Text>
          </View>
        }
      />

      {role === ROLES.DIRECTOR && (
        <TouchableOpacity 
          style={[styles.globalFab, { bottom: insets.bottom + 24 }]} 
          activeOpacity={0.9}
          onPress={() => navigation.navigate('NewSong')}
        >
          <Feather name="plus" size={32} color={COLORS.TEXT_LIGHT} />
        </TouchableOpacity>
      )}

    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, zIndex: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: COLORS.PRIMARY, padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 12, marginBottom: 16 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN },
  clearSearchBtn: { padding: 8 },
  
  filtersContainer: { gap: 8 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24, marginTop: 24, marginBottom: 12 },
  listTitle: { fontSize: 12, fontWeight: '800', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 0.5 },
  listCount: { fontSize: 12, color: COLORS.TEXT_MUTED, fontWeight: '600' },
  listContent: { paddingHorizontal: 24, paddingBottom: 130 }, 
  
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  emptyIcon: { marginBottom: 16 },
  emptyText: { color: COLORS.TEXT_MUTED, fontSize: 16, fontWeight: '600' },
  
  card: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.BORDER_DARK, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  titleContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingRight: 10 },
  songTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  tonePill: { flexDirection: 'row', backgroundColor: COLORS.BG_MUTED, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  toneLabel: { fontSize: 11, color: COLORS.TEXT_MUTED, fontWeight: '500' },
  toneValue: { fontSize: 11, color: COLORS.TEXT_SECONDARY, fontWeight: 'bold' },
  dotsBtn: { padding: 4, marginLeft: 'auto' },
  
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tagsContainer: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 },
  tagPill: { backgroundColor: COLORS.TAG_BG, borderColor: COLORS.TAG_BORDER, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  tagText: { color: COLORS.TAG_TEXT, fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  bpmPill: { backgroundColor: COLORS.BG_MUTED, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  bpmText: { fontSize: 10, color: COLORS.TEXT_MUTED, fontWeight: 'bold', letterSpacing: 0.5 },
  
  globalFab: { position: 'absolute', right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.PRIMARY, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.PRIMARY, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: COLORS.TEXT_LIGHT, zIndex: 9999 },
});