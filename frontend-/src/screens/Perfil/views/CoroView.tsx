/**
 * @file CoroView.tsx
 * @description Vista principal para la gestión de coros. Permite visualizar,
 * crear, editar, eliminar coros y configurar sus correos de notificación.
 * Implementa saneamiento de entrada (ASVS V1.3) y límites de payload (ASVS V2.2).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Platform, 
  FlatList, Modal, TextInput, KeyboardAvoidingView, Alert 
} from 'react-native';

// [B] Librerías de terceros (Vendor)
import { useNavigation, useFocusEffect, NavigationProp } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { useCoroContext } from '../../../context/CoroContext';
import { CustomButton } from '../../../components/CustomButton';
import { Coro } from '../../../models/types';
import { EmailManagerModal } from '../../../components/EmailManagerModal';
import { LoadingModal } from '../../../components/LoadingModal';
import { ConfirmModal } from '../../../components/ConfirmModal';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface CoroWithEmails extends Coro {
  correosNotificacion?: string[];
}

export interface CoroCardProps {
  coro: CoroWithEmails;
  onPress: () => void;
  onEmailPress: () => void;
  onDeletePress: () => void;
}

export type ModalKey = 'form' | 'email' | 'delete';

// ASVS V2.2.1: Límites máximos estrictos para evitar abusos de payload
const coroSchema = z.object({ 
  nombre: z.string().min(4, 'Mínimo 4 caracteres').max(50, 'Máximo 50 caracteres'), 
  direccion: z.string().max(150, 'Máximo 150 caracteres').optional() 
});

export type CoroFormData = z.infer<typeof coroSchema>;

const UI_CONFIG = {
  LOADER_DELAY_MS: 500,
  ACTIVE_OPACITY: 0.7,
  FAB_OPACITY: 0.9,
} as const;

const COLORS = {
  PRIMARY: '#2563eb', PRIMARY_LIGHT: '#eff6ff', PRIMARY_BORDER: '#bfdbfe',
  TEXT_MAIN: '#1e293b', TEXT_MUTED: '#94a3b8', TEXT_SECONDARY: '#64748b', TEXT_LIGHT: '#ffffff',
  BG_MAIN: '#f8fafc', BG_SURFACE: '#ffffff', BORDER_LIGHT: '#f1f5f9', BORDER_DARK: '#e2e8f0',
  ERROR_TEXT: '#ef4444', ICON_CORO: '#d946ef', BG_ICON_CORO: '#fdf4ff', OVERLAY: 'rgba(0,0,0,0.3)',
} as const;

const MESSAGES = {
  LOADING: 'Cargando tus coros...',
  DELETE_TITLE: 'Eliminar Coro',
  DELETE_PREFIX: '¿Seguro que deseas eliminar',
  DELETE_CONFIRM: 'Sí, eliminar',
  APP_NAME: 'CoroSync',
  SECTION_TITLE: 'Gestión de coros',
  EMPTY_COROS: 'No tienes coros registrados.',
  ERROR_TITLE: 'Error',
  ERROR_EMAILS: 'No se pudieron actualizar los correos del coro.',
  PH_NOMBRE: 'Ej. Coro San Pablo',
  PH_DIRECCION: 'Ej. Av. Principal 123',
  LBL_NOMBRE: 'NOMBRE DEL CORO',
  LBL_DIRECCION: 'DIRECCIÓN (OPCIONAL)',
  MODAL_EDIT: 'Editar Coro',
  MODAL_NEW: 'Nuevo Coro',
  MODAL_DETAILS: 'Detalles del Coro',
  BTN_CANCEL: 'Cancelar',
  BTN_SAVE: 'Guardar',
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

/** 
 * ASVS V1.3.3: Saneamiento de Entrada
 * Sanitiza texto abierto removiendo caracteres peligrosos para evitar inyecciones XSS.
 */
function sanitizeText(input?: string): string {
  if (!input) return '';
  return input.replace(/[<>]/g, '').trim(); 
}

/** Hook para manejar la carga inicial simulada. */
function useCorosLoader(reloadSession?: () => Promise<void>): boolean {
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      async function loadData() {
        setIsLoading(true);
        if (reloadSession) await reloadSession();
        setTimeout(() => {
          if (isActive) setIsLoading(false);
        }, UI_CONFIG.LOADER_DELAY_MS);
      }
      loadData();
      return () => { isActive = false; };
    }, [reloadSession])
  );

  return isLoading;
}

/** Hook Orquestador: Centraliza la lógica de modales, RHF y Firebase CRUD. */
function useCoroManager() {
  const { state, addCoro, updateCoro, deleteCoro } = useCoroContext();
  const allCoros = (state?.coros || []) as CoroWithEmails[];

  const [modals, setModals] = useState<Record<ModalKey, boolean>>({ form: false, email: false, delete: false });
  const [activeItems, setActiveItems] = useState({
    toEdit: null as Coro | null,
    toEmail: null as CoroWithEmails | null,
    toDelete: null as Coro | null,
  });

  const [isReadOnly, setIsReadOnly] = useState<boolean>(false);

  const form = useForm<CoroFormData>({
    resolver: zodResolver(coroSchema), 
    defaultValues: { nombre: '', direccion: '' }
  });

  function toggleModal(key: ModalKey, value: boolean) {
    setModals(prev => ({ ...prev, [key]: value }));
  }

  function handleOpenNew() {
    setActiveItems(prev => ({ ...prev, toEdit: null }));
    setIsReadOnly(false);
    form.reset({ nombre: '', direccion: '' });
    toggleModal('form', true);
  }

  function handleOpenDetails(coro: Coro) {
    setActiveItems(prev => ({ ...prev, toEdit: coro }));
    setIsReadOnly(true);
    form.reset({ nombre: coro.nombre, direccion: coro.direccion || '' });
    toggleModal('form', true);
  }

  async function onSubmitCoro(data: CoroFormData) {
    const payload: Omit<Coro, 'id'> = {
      nombre: sanitizeText(data.nombre),
      direccion: sanitizeText(data.direccion) || undefined
    };

    if (activeItems.toEdit) {
      await updateCoro(activeItems.toEdit.id, payload as Partial<Coro>);
    } else {
      await addCoro(payload);
    }
    toggleModal('form', false); 
    form.reset();
  }

  function executeDelete() {
    if (activeItems.toDelete) {
      deleteCoro(activeItems.toDelete.id);
      setActiveItems(prev => ({ ...prev, toDelete: null }));
    }
    toggleModal('delete', false);
  }

  async function handleSaveEmails(updatedEmails: string[]) {
    if (!activeItems.toEmail) return;
    try {
      const updatePayload: Partial<CoroWithEmails> = {
        ...activeItems.toEmail,
        correosNotificacion: updatedEmails,
      };
      
      await updateCoro(activeItems.toEmail.id, updatePayload);
      toggleModal('email', false);
      setActiveItems(prev => ({ ...prev, toEmail: null }));
    } catch (error) {
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_EMAILS);
    }
  }

  return {
    allCoros, form, modals, toggleModal, activeItems, setActiveItems,
    isReadOnly, setIsReadOnly, handleOpenNew, handleOpenDetails,
    onSubmitCoro, executeDelete, handleSaveEmails,
  };
}

/** Subcomponente Puro: Tarjeta individual de un coro. */
function CoroCard({ coro, onPress, onEmailPress, onDeletePress }: CoroCardProps): React.ReactElement {
  const emails = coro.correosNotificacion || [];
  const tieneCorreos = emails.length > 0;

  function handleEmailPress(e: any) {
    e.stopPropagation();
    onEmailPress();
  }

  function handleDeletePress(e: any) {
    e.stopPropagation();
    onDeletePress();
  }

  return (
    <TouchableOpacity style={styles.coroCard} activeOpacity={UI_CONFIG.ACTIVE_OPACITY} onPress={onPress}>
      <View style={styles.cardIconBox}>
        <Ionicons name="business-outline" size={24} color={COLORS.ICON_CORO} />
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{coro.nombre}</Text>
        {coro.direccion && (
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={12} color={COLORS.TEXT_SECONDARY} style={styles.addressIcon} />
            <Text style={styles.cardSubtitle}>{coro.direccion}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardActionsGroup}>
        <TouchableOpacity 
          style={[styles.mailBtn, tieneCorreos && styles.mailBtnActive]} 
          onPress={handleEmailPress}
        >
          <Ionicons name={tieneCorreos ? "mail" : "mail-outline"} size={18} color={tieneCorreos ? COLORS.PRIMARY : COLORS.TEXT_MUTED} />
          {tieneCorreos && (
            <View style={styles.mailBadge}>
              <Text style={styles.mailBadgeText}>{emails.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.dotsBtn} onPress={handleDeletePress}>
          <Ionicons name="ellipsis-vertical" size={20} color={COLORS.TEXT_MUTED} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function CoroView(): React.ReactElement {
  // A. Estado de Interfaz (Local)
  const navigation = useNavigation<NavigationProp<any>>();
  const insets = useSafeAreaInsets();
  
  // B. Orquestación / Hooks de Dominio
  const { reloadSession } = useCoroContext();
  const isLoading = useCorosLoader(reloadSession);

  const {
    allCoros, form: { control, handleSubmit, formState: { errors, isValid, isDirty } },
    modals, toggleModal, activeItems, setActiveItems,
    isReadOnly, setIsReadOnly, handleOpenNew, handleOpenDetails,
    onSubmitCoro, executeDelete, handleSaveEmails,
  } = useCoroManager();

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <LoadingModal visible={true} message={MESSAGES.LOADING} />
      </SafeAreaView>
    );
  }

  // E. Renderizado Principal (Happy Path)
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      
      <ConfirmModal 
        visible={modals.delete}
        title={MESSAGES.DELETE_TITLE}
        message={`${MESSAGES.DELETE_PREFIX} "${activeItems.toDelete?.nombre}"?`}
        confirmText={MESSAGES.DELETE_CONFIRM}
        onCancel={() => toggleModal('delete', false)}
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
      </View>

      <FlatList 
        data={allCoros} 
        keyExtractor={(item) => item.id} 
        renderItem={({ item }) => (
          <CoroCard 
            coro={item}
            onPress={() => handleOpenDetails(item)}
            onEmailPress={() => { setActiveItems(prev => ({ ...prev, toEmail: item })); toggleModal('email', true); }}
            onDeletePress={() => { setActiveItems(prev => ({ ...prev, toDelete: item })); toggleModal('delete', true); }}
          />
        )} 
        contentContainerStyle={styles.listContent} 
        showsVerticalScrollIndicator={false} 
        ListEmptyComponent={
          <View style={styles.emptyStateContainer}>
            <Ionicons name="business-outline" size={48} color={COLORS.BORDER_DARK} style={styles.emptyIcon} />
            <Text style={styles.emptyStateText}>{MESSAGES.EMPTY_COROS}</Text>
          </View>
        } 
      />
      
      <TouchableOpacity 
        style={[styles.fabContainer, { bottom: insets.bottom + 25 }]} 
        activeOpacity={UI_CONFIG.FAB_OPACITY} 
        onPress={handleOpenNew}
      >
        <View style={styles.fab}>
          <Feather name="plus" size={32} color={COLORS.TEXT_LIGHT} />
        </View>
      </TouchableOpacity>

      <Modal visible={modals.form} transparent={true} animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlayForm} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => toggleModal('form', false)}>
              <Ionicons name="close" size={20} color={COLORS.TEXT_SECONDARY} />
            </TouchableOpacity>
            
            <Text style={styles.modalTitle}>
              {activeItems.toEdit ? (isReadOnly ? MESSAGES.MODAL_DETAILS : MESSAGES.MODAL_EDIT) : MESSAGES.MODAL_NEW}
            </Text>

            <View pointerEvents={isReadOnly ? 'none' : 'auto'} style={{ opacity: isReadOnly ? 0.9 : 1 }}>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{MESSAGES.LBL_NOMBRE}</Text>
                <Controller 
                  control={control} 
                  name="nombre" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput 
                      style={[styles.input, errors.nombre && styles.inputError]} 
                      placeholder={MESSAGES.PH_NOMBRE} 
                      value={value} 
                      onChangeText={onChange} 
                      maxLength={50}
                    />
                  )}
                />
                {errors.nombre && <Text style={styles.errorText}>{errors.nombre.message}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{MESSAGES.LBL_DIRECCION}</Text>
                <Controller 
                  control={control} 
                  name="direccion" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput 
                      style={[styles.input, errors.direccion && styles.inputError]} 
                      placeholder={MESSAGES.PH_DIRECCION} 
                      value={value} 
                      onChangeText={onChange} 
                      maxLength={150} 
                    />
                  )}
                />
                {errors.direccion && <Text style={styles.errorText}>{errors.direccion.message}</Text>}
              </View>

            </View>

            <View style={styles.modalActions}>
              {isReadOnly ? (
                <CustomButton title={MESSAGES.MODAL_EDIT} variant="primary" onPress={() => setIsReadOnly(false)} style={styles.flexOne} />
              ) : (
                <>
                  <CustomButton title={MESSAGES.BTN_CANCEL} variant="secondary" onPress={() => toggleModal('form', false)} style={styles.flexOne} />
                  <CustomButton title={MESSAGES.BTN_SAVE} variant="primary" onPress={handleSubmit(onSubmitCoro)} disabled={!isValid || !isDirty} style={styles.flexOne} />
                </>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {activeItems.toEmail && (
        <EmailManagerModal
          visible={modals.email}
          onClose={() => { toggleModal('email', false); setActiveItems(prev => ({ ...prev, toEmail: null })); }}
          onSave={handleSaveEmails}
          coroNombre={activeItems.toEmail.nombre}
          initialEmails={activeItems.toEmail.correosNotificacion || []}
        />
      )}
    </SafeAreaView>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  header: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, zIndex: 10, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_LIGHT },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'column' },
  logoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logoIconBg: { backgroundColor: COLORS.PRIMARY, padding: 6, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  appTitle: { fontSize: 18, fontWeight: '900', color: COLORS.TEXT_MAIN, letterSpacing: -0.5 },
  sectionTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.TEXT_MAIN },
  hamburgerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.BG_SURFACE, borderWidth: 1, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginTop: 4 },
  
  listContent: { padding: 24, paddingBottom: 120 },
  coroCard: { backgroundColor: COLORS.BG_SURFACE, borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.BORDER_LIGHT, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cardIconBox: { width: 50, height: 50, borderRadius: 12, backgroundColor: COLORS.BG_ICON_CORO, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.TEXT_MAIN, marginBottom: 4 },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  addressIcon: { marginRight: 4 },
  cardSubtitle: { fontSize: 13, color: COLORS.TEXT_SECONDARY },
  
  cardActionsGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mailBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  mailBtnActive: { backgroundColor: COLORS.PRIMARY_LIGHT, borderColor: COLORS.PRIMARY_BORDER },
  mailBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: COLORS.PRIMARY, borderRadius: 9, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
  mailBadgeText: { color: COLORS.TEXT_LIGHT, fontSize: 10, fontWeight: '900' },
  dotsBtn: { padding: 8 },
  
  fabContainer: { position: 'absolute', bottom: 24, right: 24, zIndex: 999, elevation: 999 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.PRIMARY, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.PRIMARY, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, borderWidth: 2, borderColor: COLORS.TEXT_LIGHT },
  
  modalOverlayForm: { flex: 1, backgroundColor: COLORS.OVERLAY, justifyContent: 'flex-end', flexDirection: 'column' },
  modalContent: { width: '100%', backgroundColor: COLORS.BG_SURFACE, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%', shadowColor: '#000', shadowOffset: {width: 0, height: -10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  closeModalBtn: { position: 'absolute', top: 20, right: 20, width: 32, height: 32, backgroundColor: COLORS.BORDER_LIGHT, borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 24, paddingRight: 30 },
  
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_SECONDARY, textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: COLORS.TEXT_MAIN, fontWeight: '600' },
  inputError: { borderColor: COLORS.ERROR_TEXT },
  errorText: { color: COLORS.ERROR_TEXT, fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 12 },

  emptyStateContainer: { alignItems: 'center', marginTop: 40 },
  emptyIcon: { marginBottom: 12 },
  emptyStateText: { textAlign: 'center', color: COLORS.TEXT_MUTED },
});