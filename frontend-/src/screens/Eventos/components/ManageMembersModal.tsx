// frontend-snc/src/screens/Eventos/components/ManageMembersModal.tsx

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet,
  Modal,
  FlatList,
  SafeAreaView
} from 'react-native';
import { useCoroStore } from '../../../store/useCoroStore';
import { User } from '../../../models/types';

interface ManageMembersModalProps {
  visible: boolean;
  onClose: () => void;
  // eventId: string; // Lo usaremos en la Sub-tarea de Integración
}

export const ManageMembersModal = ({ visible, onClose }: ManageMembersModalProps) => {
  // 1. Extraemos la lista global de usuarios desde Zustand
  const allUsers = useCoroStore((state) => state.users);

  // 2. Estado local temporal para manejar los Checkboxes (IDs de usuarios seleccionados)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 3. Función para alternar el checkbox
  const toggleUserSelection = (userId: string) => {
    if (selectedIds.includes(userId)) {
      setSelectedIds(selectedIds.filter(id => id !== userId));
    } else {
      setSelectedIds([...selectedIds, userId]);
    }
  };

  // Helper para asignar un icono visual según el rol (Músico, Cantante, Polivalente)
  const getRoleIcon = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'músico': return '🎸';
      case 'cantante': return '🎤';
      case 'polivalente': return '⭐';
      default: return '👤';
    }
  };

  // 4. Renderizado individual de cada integrante en la FlatList
  const renderUserItem = ({ item }: { item: User }) => {
    const isSelected = selectedIds.includes(item.id);

    return (
      <TouchableOpacity 
        style={[styles.userRow, isSelected && styles.userRowSelected]} 
        activeOpacity={0.7}
        onPress={() => toggleUserSelection(item.id)}
      >
        <View style={styles.userInfo}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{getRoleIcon(item.rol)}</Text>
          </View>
          <View>
            <Text style={styles.userName}>{item.nombre} {item.apellido}</Text>
            <Text style={styles.userRole}>{item.rol || 'Integrante'}</Text>
          </View>
        </View>

        {/* Custom Checkbox Nativo */}
        <View style={[styles.checkbox, isSelected && styles.checkboxActive]}>
          {isSelected && <Text style={styles.checkIcon}>✓</Text>}
        </View>
      </TouchableOpacity>
    );
  };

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

          {/* LISTA VIRTUALIZADA DE INTEGRANTES */}
          <FlatList
            data={allUsers}
            keyExtractor={(item) => item.id}
            renderItem={renderUserItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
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
    backgroundColor: 'rgba(15, 23, 42, 0.4)', // Fondo oscuro semitransparente
    justifyContent: 'flex-end', // Empuja el modal hacia abajo (Bottom Sheet)
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '80%', // Ocupa el 80% de la pantalla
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
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  // Estilos de la fila (Card individual)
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
  // Estilos del Checkbox Custom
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