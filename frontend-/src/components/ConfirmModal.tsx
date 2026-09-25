// frontend-snc/src/components/ConfirmModal.tsx

import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
}

export const ConfirmModal = ({ 
  visible, 
  title, 
  message, 
  onCancel, 
  onConfirm, 
  confirmText = 'Sí, continuar', 
  cancelText = 'No, cancelar',
  isDestructive = true 
}: ConfirmModalProps) => {
  
  const iconColor = isDestructive ? '#d97706' : '#2563eb';
  const iconBg = isDestructive ? '#fffbeb' : '#eff6ff';
  const confirmBtnColor = isDestructive ? '#ef4444' : '#2563eb';

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          
          <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
            <Ionicons 
              name={isDestructive ? "warning-outline" : "information-circle-outline"} 
              size={32} 
              color={iconColor} 
            />
          </View>
          
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          
          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.btnCancel} onPress={onCancel}>
              <Text style={styles.btnCancelText}>{cancelText}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.btnConfirm, { backgroundColor: confirmBtnColor }]} 
              onPress={() => {
                onConfirm();
                onCancel(); // Cerramos el modal tras confirmar
              }}
            >
              <Text style={styles.btnConfirmText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
          
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(15, 23, 42, 0.6)', 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 24 
  },
  modalContent: { 
    width: '100%', 
    backgroundColor: '#ffffff', 
    borderRadius: 24, 
    padding: 24, 
    alignItems: 'center', 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 10 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 20, 
    elevation: 15 
  },
  iconContainer: { 
    width: 64, 
    height: 64, 
    borderRadius: 32, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 16 
  },
  modalTitle: { 
    fontSize: 22, 
    fontWeight: '900', 
    color: '#1e293b', 
    marginBottom: 8, 
    textAlign: 'center' 
  },
  modalMessage: { 
    fontSize: 15, 
    color: '#475569', 
    textAlign: 'center', 
    marginBottom: 24, 
    lineHeight: 22 
  },
  modalActions: { 
    flexDirection: 'row', 
    gap: 12, 
    width: '100%' 
  },
  btnCancel: { 
    flex: 1, 
    backgroundColor: '#f1f5f9', 
    paddingVertical: 14, 
    borderRadius: 14, 
    alignItems: 'center' 
  },
  btnCancelText: { 
    color: '#334155', 
    fontWeight: '700', 
    fontSize: 15 
  },
  btnConfirm: { 
    flex: 1, 
    paddingVertical: 14, 
    borderRadius: 14, 
    alignItems: 'center', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 8, 
    elevation: 4 
  },
  btnConfirmText: { 
    color: '#ffffff', 
    fontWeight: '800', 
    fontSize: 15 
  },
});