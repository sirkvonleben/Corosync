/**
 * @file ManageMembersModal.tsx
 * @description Modal para gestionar la convocatoria de integrantes a un evento específico.
 * Permite buscar, filtrar por rol y seleccionar múltiples usuarios.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useMemo, useEffect, useCallback, ComponentProps } from 'react'; 
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  ScrollView,
  ListRenderItem
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroStore } from '../../../store/useCoroStore';
import { User } from '../../../models/types'; 

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface ManageMembersModalProps {
  visible: boolean;
  onClose: () => void;
  eventId: string; 
}

export const FILTER_OPTIONS = ['Todos', 'Cantante', 'Músico', 'Polivalente'] as const;
export type FilterOption = typeof FILTER_OPTIONS[number];

// Tipado estricto inferido para los íconos
export type IoniconsName = ComponentProps<typeof Ionicons>['name'];

interface UseManageMembersReturn {
  selectedIds: string[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeFilter: FilterOption;
  setActiveFilter: (f: FilterOption) => void;
  filteredUsers: User[];
  toggleUserSelection: (id: string) => void;
  handleConfirm: () => void;
}

// Constantes y Magic Strings inmutables
const UI_TEXT = {
  TITLE: 'Gestionar Convocados',
  SUBTITLE_SUFFIX: 'integrantes seleccionados',
  SEARCH_PLACEHOLDER: 'Buscar por nombre o apellido...',
  EMPTY_SEARCH: 'No se encontraron integrantes',
  CONFIRM_BTN: 'Confirmar Selección',
  DEFAULT_ROLE: 'Integrante',
} as const;

const ICONS = {
  MUSICIAN: 'musical-notes',
  SINGER: 'mic',
  POLYVALENT: 'star',
  DEFAULT: 'person',
  CHECK: 'checkmark',
  CLOSE: 'close',
  SEARCH: 'search',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  PRIMARY_BORDER: '#bfdbfe',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#94a3b8',
  TEXT_SECONDARY: '#64748b',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#ffffff',
  BG_INPUT: '#f8fafc',
  BG_MUTED: '#f1f5f9',
  BORDER: '#e2e8f0',
  BORDER_CHECKBOX: '#cbd5e1',
  OVERLAY: 'rgba(15, 23, 42, 0.4)',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/**
 * Subrutina pura que devuelve el nombre del ícono correspondiente a un rol.
 */
function getRoleIconName(role?: string): IoniconsName {
  switch (role?.toLowerCase()) {
    case 'músico': return ICONS.MUSICIAN;
    case 'cantante': return ICONS.SINGER;
    case 'polivalente': return ICONS.POLYVALENT;
    default: return ICONS.DEFAULT;
  }
}

/**
 * Custom Hook que encapsula la sincronización con el estado global, el filtrado 
 * en tiempo real de usuarios y la gestión de la selección.
 */
function useManageMembers(
  eventId: string, 
  visible: boolean, 
  onClose: () => void
): UseManageMembersReturn {
  const allUsers = useCoroStore((state) => state.users);
  const events = useCoroStore((state) => state.events);
  const updateEventMembers = useCoroStore((state) => state.updateEventMembers);
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterOption>('Todos');

  useEffect(() => {
    if (visible && eventId) {
      const currentEvent = events.find(e => e.id === eventId);
      if (currentEvent && currentEvent.convocados) {
        setSelectedIds(currentEvent.convocados);
      }
      setSearchQuery('');
      setActiveFilter('Todos');
    }
  }, [visible, eventId, events]);

  const filteredUsers = useMemo(() => {
    return allUsers.filter((user) => {
      const fullName = `${user.nombre} ${user.apellido}`.toLowerCase();
      const matchesSearch = fullName.includes(searchQuery.toLowerCase());

      let matchesFilter = true;
      if (activeFilter !== 'Todos') {
        const userRole = user.rol_calculado || user.rol || '';
        matchesFilter = userRole.toLowerCase() === activeFilter.toLowerCase();
      }

      return matchesSearch && matchesFilter;
    });
  }, [allUsers, searchQuery, activeFilter]);

  const toggleUserSelection = (userId: string) => {
    setSelectedIds(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleConfirm = () => {
    updateEventMembers(eventId, selectedIds);
    onClose();
  };

  return {
    selectedIds,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    filteredUsers,
    toggleUserSelection,
    handleConfirm
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function ManageMembersModal({ visible, onClose, eventId }: ManageMembersModalProps) {
  // A. Estado de Interfaz (Local)
  const insets = useSafeAreaInsets();

  // B. Orquestación / Hooks de Dominio
  const {
    selectedIds,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    filteredUsers,
    toggleUserSelection,
    handleConfirm
  } = useManageMembers(eventId, visible, onClose);

  // C. Orquestación de Eventos (Handlers)
  // Utiliza useCallback para mantener estable la referencia del renderItem
  const renderUserItem: ListRenderItem<User> = useCallback(({ item }) => {
    const isSelected = selectedIds.includes(item.id);
    const displayRole = item.rol_calculado || item.rol || UI_TEXT.DEFAULT_ROLE;
    const iconName = getRoleIconName(displayRole);

    return (
      <TouchableOpacity 
        style={[styles.userRow, isSelected && styles.userRowSelected]} 
        activeOpacity={0.7}
        onPress={() => toggleUserSelection(item.id)}
      >
        <View style={styles.userInfo}>
          <View style={styles.avatarPlaceholder}>
            <Ionicons 
              name={iconName} 
              size={20} 
              color={isSelected ? COLORS.PRIMARY : COLORS.TEXT_SECONDARY} 
            />
          </View>
          <View>
            <Text style={styles.userName}>{item.nombre} {item.apellido}</Text>
            <Text style={styles.userRole}>{displayRole}</Text>
          </View>
        </View>

        <View style={[styles.checkbox, isSelected && styles.checkboxActive]}>
          {isSelected && <Ionicons name={ICONS.CHECK} size={16} color={COLORS.TEXT_LIGHT} />}
        </View>
      </TouchableOpacity>
    );
  }, [selectedIds, toggleUserSelection]);

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Modals nativos de React Native manejan su visibilidad sin Early Returns duros para no cortar la animación de salida.

  // E. Renderizado Principal (Happy Path)
  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          
          {/* Cabecera */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>{UI_TEXT.TITLE}</Text>
              <Text style={styles.modalSubtitle}>
                {selectedIds.length} {UI_TEXT.SUBTITLE_SUFFIX}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name={ICONS.CLOSE} size={20} color={COLORS.TEXT_SECONDARY} />
            </TouchableOpacity>
          </View>

          {/* Buscador y Filtros */}
          <View style={styles.filterSection}>
            <TextInput
              style={styles.searchInput}
              placeholder={UI_TEXT.SEARCH_PLACEHOLDER}
              placeholderTextColor={COLORS.TEXT_MUTED}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
            />
            
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
              {FILTER_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[styles.filterChip, activeFilter === option && styles.filterChipActive]}
                  onPress={() => setActiveFilter(option)}
                >
                  <Text style={[styles.filterChipText, activeFilter === option && styles.filterChipTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Lista de Usuarios */}
          <FlatList
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            renderItem={renderUserItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name={ICONS.SEARCH} size={48} color={COLORS.BORDER_CHECKBOX} style={styles.emptyIcon} />
                <Text style={styles.emptyStateText}>{UI_TEXT.EMPTY_SEARCH}</Text>
              </View>
            }
          />

          {/* Botón Guardar Responsivo al SafeArea */}
          <SafeAreaView style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
            <TouchableOpacity style={styles.btnSave} onPress={handleConfirm}>
              <Text style={styles.btnSaveText}>{UI_TEXT.CONFIRM_BTN}</Text>
            </TouchableOpacity>
          </SafeAreaView>

        </View>
      </View>
    </Modal>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.OVERLAY,
    justifyContent: 'flex-end', 
  },
  modalContent: {
    backgroundColor: COLORS.BG_MAIN,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%', 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BG_MUTED,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.TEXT_MAIN,
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.PRIMARY,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    backgroundColor: COLORS.BG_MUTED,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BG_MUTED,
    paddingBottom: 16,
  },
  searchInput: {
    backgroundColor: COLORS.BG_INPUT,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.TEXT_MAIN,
    fontWeight: '500',
    marginBottom: 16,
  },
  filterScroll: {
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.BG_MUTED,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
  },
  filterChipActive: {
    backgroundColor: COLORS.PRIMARY_LIGHT,
    borderColor: COLORS.PRIMARY_BORDER,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.TEXT_SECONDARY,
  },
  filterChipTextActive: {
    color: COLORS.PRIMARY,
    fontWeight: '700',
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: COLORS.BG_MAIN,
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: 16,
    marginBottom: 12,
  },
  userRowSelected: {
    borderColor: COLORS.PRIMARY_BORDER,
    backgroundColor: COLORS.PRIMARY_LIGHT,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.BG_MUTED,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.TEXT_MAIN,
  },
  userRole: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.TEXT_SECONDARY,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.BORDER_CHECKBOX,
    backgroundColor: COLORS.BG_MAIN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: COLORS.PRIMARY,
    borderColor: COLORS.PRIMARY,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyIcon: {
    marginBottom: 12,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.TEXT_SECONDARY,
    fontWeight: '500',
  },
  bottomBar: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.BG_MUTED,
    backgroundColor: COLORS.BG_MAIN,
  },
  btnSave: {
    backgroundColor: COLORS.PRIMARY,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  btnSaveText: {
    color: COLORS.TEXT_LIGHT,
    fontWeight: '800',
    fontSize: 15,
  },
});