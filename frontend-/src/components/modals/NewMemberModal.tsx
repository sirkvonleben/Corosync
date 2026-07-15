// frontend-snc/src/components/modals/NewMemberModal.tsx

import React, { useState } from 'react';
import { 
  Modal, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Switch, 
  StyleSheet 
} from 'react-native';
import { BlurView } from 'expo-blur';

interface NewMemberModalProps {
  visible: boolean;
  onClose: () => void;
}

export const NewMemberModal = ({ visible, onClose }: NewMemberModalProps) => {
  const [nombre, setNombre] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [esCantante, setEsCantante] = useState(false);
  const [esMusico, setEsMusico] = useState(false);
  
  // Nuevo estado para el instrumento
  const [instrumento, setInstrumento] = useState('');

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <BlurView intensity={20} tint="dark" style={styles.overlay}>
        <View style={styles.modalPanel}>
          
          <View style={styles.header}>
            <Text style={styles.title}>Nuevo Integrante</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            
            {/* Cargador de Foto de Perfil */}
            <View style={styles.photoUploadContainer}>
              <TouchableOpacity style={styles.photoUploadCircle}>
                <Text style={styles.photoUploadIcon}>📷</Text>
                <Text style={styles.photoUploadText}>SUBIR</Text>
              </TouchableOpacity>
            </View>

            {/* Input Nombre */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nombre y Apellido</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Juan Pérez"
                placeholderTextColor="#94a3b8"
                value={nombre}
                onChangeText={setNombre}
              />
            </View>

            {/* Input Fecha de Nacimiento */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Fecha de Nacimiento</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#94a3b8"
                value={fechaNacimiento}
                onChangeText={setFechaNacimiento}
              />
            </View>

            {/* Contenedor Interactivo de Roles */}
            <View style={styles.togglesContainer}>
              
              <View style={styles.toggleRow}>
                <View style={styles.toggleLabelGroup}>
                  <View style={[styles.iconBox, { backgroundColor: '#f3e8ff' }]}>
                    <Text style={{fontSize: 12}}>🎤</Text>
                  </View>
                  <Text style={styles.toggleLabel}>¿Es Cantante?</Text>
                </View>
                <Switch
                  value={esCantante}
                  onValueChange={setEsCantante}
                  trackColor={{ false: '#cbd5e1', true: '#3b82f6' }}
                  thumbColor="#ffffff"
                />
              </View>
              
              <View style={styles.toggleRow}>
                <View style={styles.toggleLabelGroup}>
                  <View style={[styles.iconBox, { backgroundColor: '#d1fae5' }]}>
                    <Text style={{fontSize: 12}}>🎸</Text>
                  </View>
                  <Text style={styles.toggleLabel}>¿Es Músico?</Text>
                </View>
                <Switch
                  value={esMusico}
                  onValueChange={setEsMusico}
                  trackColor={{ false: '#cbd5e1', true: '#3b82f6' }}
                  thumbColor="#ffffff"
                />
              </View>

              {/* LÓGICA CONDICIONAL 1: Etiqueta Polivalente */}
              {(esCantante && esMusico) && (
                <View style={styles.badgePolivalente}>
                  <Text style={styles.badgeText}>⭐ Rol asignado: Polivalente</Text>
                </View>
              )}

              {/* LÓGICA CONDICIONAL 2: Input de Instrumento */}
              {esMusico && (
                <View style={styles.instrumentContainer}>
                  <Text style={styles.label}>¿Qué instrumento toca?</Text>
                  <TextInput
                    style={styles.inputInstrument}
                    placeholder="Ej. Guitarra, Piano, Cajón..."
                    placeholderTextColor="#94a3b8"
                    value={instrumento}
                    onChangeText={setInstrumento}
                  />
                </View>
              )}

            </View>

          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.btnCancel} onPress={onClose}>
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnSave}>
              <Text style={styles.btnSaveText}>Guardar</Text>
            </TouchableOpacity>
          </View>

        </View>
      </BlurView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 16,
  },
  modalPanel: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e293b',
  },
  closeBtn: {
    width: 32,
    height: 32,
    backgroundColor: '#f1f5f9',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#64748b',
    fontSize: 16,
    fontWeight: 'bold',
  },
  form: {
    marginBottom: 24,
  },
  photoUploadContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  photoUploadCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#60a5fa',
    borderStyle: 'dashed',
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoUploadIcon: {
    fontSize: 24,
    marginBottom: 2,
  },
  photoUploadText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3b82f6',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '600',
  },
  togglesContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    gap: 16, 
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  // Nuevos estilos para la lógica condicional
  badgePolivalente: {
    backgroundColor: '#fef3c7', // ámbar muy claro
    borderColor: '#fde68a', // borde ámbar
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: -4, // Ajuste sutil para acercarlo a los toggles
  },
  badgeText: {
    color: '#b45309', // texto ámbar oscuro
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  instrumentContainer: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  inputInstrument: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1e293b',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    alignItems: 'center',
  },
  btnCancelText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 15,
  },
  btnSave: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  btnSaveText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
});