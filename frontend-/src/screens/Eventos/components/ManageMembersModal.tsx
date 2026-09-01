// frontend-snc/src/screens/Eventos/components/ManageMembersModal.tsx

import React, { useState, useMemo, useEffect } from 'react'; // Agregamos useEffect
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  ScrollView
} from 'react-native';
import { useCoroStore } from '../../../store/useCoroStore';
import { User } from '../../../models/types'; 

interface ManageMembersModalProps {
  visible: boolean;
  onClose: () => void;
  eventId: string; // 1. Descomentamos y hacemos obligatorio el ID del evento
}

export const ManageMembersModal = ({ visible, onClose, eventId }: ManageMembersModalProps) => {
  // 2. Extraemos el estado global y la nueva acción
  const allUsers = useCoroStore((state) => state.users);
  const events = useCoroStore((state) => state.events);
  const updateEventMembers = useCoroStore((state) => state.updateEventMembers);
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Todos');

  // 3. EFECTO DE INICIALIZACIÓN: Cuando se abre el modal, cargamos los convocados actuales
  useEffect(() => {
    if (visible && eventId) {
      const currentEvent = events.find(e => e.id === eventId);
      if (currentEvent && currentEvent.convocados) {
        setSelectedIds(currentEvent.convocados);
      }
      // Limpiamos los filtros al abrir el modal
      setSearchQuery('');
      setActiveFilter('Todos');
    }
  }, [visible, eventId, events]);

  // 4. FUNCIÓN DE CONFIRMACIÓN (Despacho a Zustand)
  const handleConfirm = () => {
    updateEventMembers(eventId, selectedIds);
    onClose();
  };

  const toggleUserSelection = (userId: string) => {
    if (selectedIds.includes(userId)) {
      setSelectedIds(selectedIds.filter(id => id !== userId));
    } else {
      setSelectedIds([...selectedIds, userId]);
    }
  };

  // ... (getRoleIcon y filteredUsers se mantienen igual) ...
  const getRoleIcon = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'músico': return '🎸';
      case 'cantante': return '🎤';
      case 'polivalente': return '⭐';
      default: return '👤';
    }
  };
  const insets = useSafeAreaInsets();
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

  const renderUserItem = ({ item }: { item: User }) => {
    const isSelected = selectedIds.includes(item.id);
    const displayRole = item.rol_calculado || item.rol || 'Integrante';

    return (
      <TouchableOpacity 
        style={[styles.userRow, isSelected && styles.userRowSelected]} 
        activeOpacity={0.7}
        onPress={() => toggleUserSelection(item.id)}
      >
        <View style={styles.userInfo}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{getRoleIcon(displayRole)}</Text>
          </View>
          <View>
            <Text style={styles.userName}>{item.nombre} {item.apellido}</Text>
            <Text style={styles.userRole}>{displayRole}</Text>
          </View>
        </View>

        <View style={[styles.checkbox, isSelected && styles.checkboxActive]}>
          {isSelected && <Text style={styles.checkIcon}>✓</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  const filterOptions = ['Todos', 'Cantante', 'Músico', 'Polivalente'];

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      {/* ... (El resto del renderizado hasta llegar al botón final) ... */}
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Gestionar Convocados</Text>
              <Text style={styles.modalSubtitle}>
                {selectedIds.length} integrantes seleccionados
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.filterSection}>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar por nombre o apellido..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
            />
            
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
              {filterOptions.map((option) => (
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

          <FlatList
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            renderItem={renderUserItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateIcon}>🔍</Text>
                <Text style={styles.emptyStateText}>No se encontraron integrantes</Text>
              </View>
            }
          />

          <SafeAreaView style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
            {/* 5. VINCULAMOS LA FUNCIÓN handleConfirm AL BOTÓN */}
            <TouchableOpacity style={styles.btnSave} onPress={handleConfirm}>
              <Text style={styles.btnSaveText}>Confirmar Selección</Text>
            </TouchableOpacity>
          </SafeAreaView>

        </View>
      </View>
    </Modal>
  );
};

// ... (Aquí se mantienen todos tus const styles = StyleSheet.create({...}))

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end', 
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%', // Ligeramente más alto para acomodar el buscador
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
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e293b',
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    backgroundColor: '#f1f5f9',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#64748b',
  },
  // Nuevos estilos para la sección de Filtros
  filterSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 16,
  },
  searchInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1e293b',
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
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  filterChipTextActive: {
    color: '#2563eb',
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
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    marginBottom: 12,
  },
  userRowSelected: {
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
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
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 20,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  userRole: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  checkIcon: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateIcon: {
    fontSize: 32,
    marginBottom: 12,
    opacity: 0.5,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  bottomBar: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#ffffff',
  },
  btnSave: {
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  btnSaveText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 15,
  },
});