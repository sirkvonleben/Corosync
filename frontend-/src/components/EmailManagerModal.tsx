// frontend-snc/src/components/EmailManagerModal.tsx

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  TextInput, 
  FlatList,
  KeyboardAvoidingView,
  Platform
} from 'react-native';

interface EmailManagerModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (emails: string[]) => void;
  coroNombre: string;
  initialEmails?: string[]; // Correos que ya tenga el coro en la base de datos
}
export interface Coro {
  id: string;
  nombre: string;
  direccion?: string;
  parroquia?: string;
  correosNotificacion?: string[]; // 👉 Lista de correos del coro
}

export const EmailManagerModal: React.FC<EmailManagerModalProps> = ({ 
  visible, 
  onClose, 
  onSave, 
  coroNombre,
  initialEmails = [] 
}) => {
  const [emails, setEmails] = useState<string[]>(initialEmails);
  const [newEmail, setNewEmail] = useState('');
  
  // Expresión regular para validar formato de correo (ej: nombre@dominio.com)
  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Cada vez que se abra el modal, reseteamos la lista con los datos reales del coro
  useEffect(() => {
    if (visible) {
      setEmails(initialEmails);
      setNewEmail('');
    }
  }, [visible, initialEmails]);

  const handleAddEmail = () => {
    const trimmedEmail = newEmail.trim().toLowerCase();
    
    // Validaciones: Que sea válido y que no esté repetido
    if (isValidEmail(trimmedEmail) && !emails.includes(trimmedEmail)) {
      setEmails([...emails, trimmedEmail]);
      setNewEmail(''); // Limpiamos el input
    }
  };

  const handleRemoveEmail = (emailToRemove: string) => {
    setEmails(emails.filter(email => email !== emailToRemove));
  };

  const handleSave = () => {
    onSave(emails); // Le enviamos la nueva lista a la pantalla padre
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          {/* CABECERA */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Correos institucionales</Text>
              <Text style={styles.subtitle}>{coroNombre}</Text>
            </View>
            <TouchableOpacity style={styles.closeBtnIcon} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* INPUT PARA AGREGAR NUEVO CORREO */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Añadir nuevo correo..."
              placeholderTextColor="#94a3b8"
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {/* El botón cambia de color si el correo es válido */}
            <TouchableOpacity 
              style={[styles.addBtn, isValidEmail(newEmail.trim()) ? styles.addBtnActive : styles.addBtnDisabled]} 
              onPress={handleAddEmail}
              disabled={!isValidEmail(newEmail.trim())}
            >
              <Text style={styles.addBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          {/* LISTA DE CORREOS ACTUALES */}
          <View style={styles.listContainer}>
            {emails.length === 0 ? (
              <Text style={styles.emptyText}>No hay correos registrados para este coro.</Text>
            ) : (
              <FlatList
                data={emails}
                keyExtractor={(item) => item}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <View style={styles.emailItemRow}>
                    <Text style={styles.emailText}>{item}</Text>
                    <TouchableOpacity 
                      style={styles.deleteBtn} 
                      onPress={() => handleRemoveEmail(item)}
                    >
                      <Text style={styles.deleteBtnText}>x</Text>
                    </TouchableOpacity>
                  </View>
                )}
              />
            )}
          </View>

          {/* BOTONES DE ACCIÓN */}
          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Guardar</Text>
            </TouchableOpacity>
          </View>

        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)', // Fondo oscuro semitransparente
    justifyContent: 'flex-end', // Lo pegamos abajo para evitar problemas de "Modal inception"
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%', // No ocupa toda la pantalla, se ve elegante
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4, fontWeight: '500' },
  closeBtnIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  closeBtnText: { color: '#64748b', fontSize: 16, fontWeight: '900' },
  
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  textInput: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#1e293b',
    backgroundColor: '#f8fafc',
  },
  addBtn: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnActive: { backgroundColor: '#2563eb' },
  addBtnDisabled: { backgroundColor: '#cbd5e1' }, // Gris si el formato está mal
  addBtnText: { color: '#ffffff', fontSize: 24, fontWeight: '600', marginTop: -2 },

  listContainer: {
    minHeight: 150,
    maxHeight: 250,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  emptyText: { textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', marginTop: 40 },
  emailItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  emailText: { fontSize: 15, color: '#1e293b', fontWeight: '600' },
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 4 },
  deleteBtnText: { color: '#ef4444', fontSize: 18, fontWeight: '900' }, // Rojo vibrante

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 16,
  },
  cancelBtn: { flex: 1, height: 50, borderRadius: 12, borderWidth: 1, borderColor: '#cbd5e1', justifyContent: 'center', alignItems: 'center' },
  cancelBtnText: { color: '#475569', fontSize: 16, fontWeight: '700' },
  saveBtn: { flex: 1, height: 50, borderRadius: 12, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center' },
  saveBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
});