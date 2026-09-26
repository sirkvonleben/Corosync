/**
 * @file EmailManagerModal.tsx
 * @description Modal para la gestión (lectura, agregado y eliminación) de correos institucionales de un coro.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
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

// [B] Librerías de terceros (Vendor)
// (Sin dependencias externas requeridas)

// [C] Componentes, Hooks, Utils y Estilos internos
// (Sin dependencias internas requeridas)

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface EmailManagerModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (emails: string[]) => void;
  coroNombre: string;
  initialEmails?: string[];
}

export interface Coro {
  id: string;
  nombre: string;
  direccion?: string;
  parroquia?: string;
  correosNotificacion?: string[];
}

interface UseEmailManagerReturn {
  emails: string[];
  newEmail: string;
  isNewEmailValid: boolean;
  setNewEmail: React.Dispatch<React.SetStateAction<string>>;
  handleAddEmail: () => void;
  handleRemoveEmail: (emailToRemove: string) => void;
}

// Constantes inmutables
const CONFIG = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  BEHAVIOR_IOS: 'padding',
  BEHAVIOR_ANDROID: 'height',
  EMPTY_LIST_MSG: 'No hay correos registrados para este coro.',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  DISABLED: '#94a3b8',
  TEXT_MAIN: '#1e293b',
  TEXT_MUTED: '#64748b',
  TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#ffffff',
  BG_MUTED: '#f1f5f9',
  BG_INPUT: '#f8fafc',
  BORDER: '#cbd5e1',
  ERROR: '#ef4444',
  OVERLAY: 'rgba(15, 23, 42, 0.6)',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Función pura para validar el formato estándar de un correo electrónico.
 */
function isValidEmail(email: string): boolean {
  return CONFIG.EMAIL_REGEX.test(email);
}

/**
 * Custom Hook que encapsula el estado local y las reglas de negocio 
 * para la gestión de la lista de correos.
 */
function useEmailManager(visible: boolean, initialEmails: string[]): UseEmailManagerReturn {
  const [emails, setEmails] = useState<string[]>(initialEmails);
  const [newEmail, setNewEmail] = useState<string>('');

  // Sincronización con las props de entrada al abrir el modal
  useEffect(() => {
    if (visible) {
      setEmails(initialEmails);
      setNewEmail('');
    }
  }, [visible, initialEmails]);

  const cleanEmail = newEmail.trim().toLowerCase();
  const isNewEmailValid = isValidEmail(cleanEmail);

  const handleAddEmail = () => {
    if (isNewEmailValid && !emails.includes(cleanEmail)) {
      setEmails((prev) => [...prev, cleanEmail]);
      setNewEmail('');
    }
  };

  const handleRemoveEmail = (emailToRemove: string) => {
    setEmails((prev) => prev.filter((email) => email !== emailToRemove));
  };

  return {
    emails,
    newEmail,
    isNewEmailValid,
    setNewEmail,
    handleAddEmail,
    handleRemoveEmail,
  };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function EmailManagerModal({ 
  visible, 
  onClose, 
  onSave, 
  coroNombre,
  initialEmails = [] 
}: EmailManagerModalProps) {
  
  // A. Estado de Interfaz (Local)
  const keyboardBehavior = Platform.OS === 'ios' ? CONFIG.BEHAVIOR_IOS : CONFIG.BEHAVIOR_ANDROID;

  // B. Orquestación / Hooks de Dominio
  const {
    emails,
    newEmail,
    isNewEmailValid,
    setNewEmail,
    handleAddEmail,
    handleRemoveEmail,
  } = useEmailManager(visible, initialEmails);

  // C. Orquestación de Eventos (Handlers)
  const handleSave = () => {
    onSave(emails);
    onClose();
  };

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // (Nota: En los Modales de RN no desmontamos el root para evitar cortar animaciones, la prop `visible` se encarga).

  // E. Renderizado Principal (Happy Path)
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView 
          behavior={keyboardBehavior}
          style={styles.modalContainer}
        >
          {/* CABECERA */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Correos institucionales</Text>
              <Text style={styles.subtitle}>{coroNombre}</Text>
            </View>
            <TouchableOpacity style={styles.closeBtnIcon} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* INPUT PARA AGREGAR NUEVO CORREO */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Añadir nuevo correo..."
              placeholderTextColor={COLORS.TEXT_MUTED}
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity 
              style={[styles.addBtn, isNewEmailValid ? styles.addBtnActive : styles.addBtnDisabled]} 
              onPress={handleAddEmail}
              disabled={!isNewEmailValid}
              activeOpacity={0.7}
            >
              <Text style={styles.addBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          {/* LISTA DE CORREOS ACTUALES */}
          <View style={styles.listContainer}>
            {emails.length === 0 ? (
              <Text style={styles.emptyText}>{CONFIG.EMPTY_LIST_MSG}</Text>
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
                      activeOpacity={0.6}
                    >
                      <Text style={styles.deleteBtnText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                )}
              />
            )}
          </View>

          {/* BOTONES DE ACCIÓN */}
          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.7}>
              <Text style={styles.saveBtnText}>Guardar</Text>
            </TouchableOpacity>
          </View>

        </KeyboardAvoidingView>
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
  modalContainer: {
    backgroundColor: COLORS.BG_MAIN,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%', 
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.TEXT_MAIN },
  subtitle: { fontSize: 14, color: COLORS.TEXT_MUTED, marginTop: 4, fontWeight: '500' },
  closeBtnIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.BG_MUTED, justifyContent: 'center', alignItems: 'center' },
  closeBtnText: { color: COLORS.TEXT_MUTED, fontSize: 16, fontWeight: '900' },
  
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
    borderColor: COLORS.BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: COLORS.TEXT_MAIN,
    backgroundColor: COLORS.BG_INPUT,
  },
  addBtn: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnActive: { backgroundColor: COLORS.PRIMARY },
  addBtnDisabled: { backgroundColor: COLORS.DISABLED }, 
  addBtnText: { color: COLORS.TEXT_LIGHT, fontSize: 24, fontWeight: '600', marginTop: -2 },

  listContainer: {
    minHeight: 150,
    maxHeight: 250,
    borderTopWidth: 1,
    borderTopColor: COLORS.BG_MUTED,
    paddingTop: 10,
  },
  emptyText: { textAlign: 'center', color: COLORS.TEXT_MUTED, fontStyle: 'italic', marginTop: 40 },
  emailItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.BG_MUTED,
  },
  emailText: { fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 4 },
  deleteBtnText: { color: COLORS.ERROR, fontSize: 16, fontWeight: '900' }, 

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 16,
  },
  cancelBtn: { flex: 1, height: 50, borderRadius: 12, borderWidth: 1, borderColor: COLORS.BORDER, justifyContent: 'center', alignItems: 'center' },
  cancelBtnText: { color: COLORS.TEXT_MUTED, fontSize: 16, fontWeight: '700' },
  saveBtn: { flex: 1, height: 50, borderRadius: 12, backgroundColor: COLORS.PRIMARY, justifyContent: 'center', alignItems: 'center' },
  saveBtnText: { color: COLORS.TEXT_LIGHT, fontSize: 16, fontWeight: '700' },
});