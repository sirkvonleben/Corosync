// frontend-snc/src/screens/Eventos/components/ManageMembersModal.tsx

import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  Modal,
  FlatList,
  SafeAreaView,
  TextInput,
  ScrollView
} from 'react-native';
import { useCoroStore } from '../../../store/useCoroStore';
import { User } from '../../../models/types'; 

interface ManageMembersModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ManageMembersModal = ({ visible, onClose }: ManageMembersModalProps) => {
  const allUsers = useCoroStore((state) => state.users);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 1. Nuevos estados para el Buscador y los Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Todos');

  const toggleUserSelection = (userId: string) => {
    if (selectedIds.includes(userId)) {
      setSelectedIds(selectedIds.filter(id => id !== userId));
    } else {
      setSelectedIds([...selectedIds, userId]);
    }
  };

  const getRoleIcon = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'músico': return '🎸';
      case 'cantante': return '🎤';
      case 'polivalente': return '⭐';
      default: return '👤';
    }
  };

  // 2. LÓGICA DE FILTRADO (Búsqueda + Chips combinados)
  const filteredUsers = useMemo(() => {
    return allUsers.filter((user) => {
      // a) Filtro por texto
      const fullName = `${user.nombre} ${user.apellido}`.toLowerCase();
      const matchesSearch = fullName.includes(searchQuery.toLowerCase());

      // b) Filtro por Chip de Rol (Aprovechamos tu tipo "rol_calculado")
      let matchesFilter = true;
      if (activeFilter !== 'Todos') {
        // Leemos 'rol_calculado' como prioridad, si no existe usamos 'rol' antiguo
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

  // Array de opciones para los chips de filtrado rápido
  const filterOptions = ['Todos', 'Cantante', 'Músico', 'Polivalente'];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          
          {/* HEADER DEL MODAL */}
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

          {/* 3. SECCIÓN DE BÚSQUEDA Y FILTROS RÁPIDOS */}
          <View style={styles.filterSection}>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar por nombre o apellido..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
            />
            
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScroll}
            >
              {filterOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.filterChip,
                    activeFilter === option && styles.filterChipActive
                  ]}
                  onPress={() => setActiveFilter(option)}
                >
                  <Text style={[
                    styles.filterChipText,
                    activeFilter === option && styles.filterChipTextActive
                  ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* LISTA VIRTUALIZADA */}
          <FlatList
            // Le pasamos la lista ya filtrada en lugar de 'allUsers'
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            renderItem={renderUserItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            // Estado por si la búsqueda no coincide con nadie
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateIcon}>🔍</Text>
                <Text style={styles.emptyStateText}>No se encontraron integrantes</Text>
              </View>
            }
          />

          {/* BOTTOM ACTION BAR */}
          <SafeAreaView style={styles.bottomBar}>
            <TouchableOpacity style={styles.btnSave} onPress={onClose}>
              <Text style={styles.btnSaveText}>Confirmar Selección</Text>
            </TouchableOpacity>
          </SafeAreaView>

        </View>
      </View>
    </Modal>
  );
};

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