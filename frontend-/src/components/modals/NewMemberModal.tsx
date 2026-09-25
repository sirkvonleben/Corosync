// frontend-snc/src/components/modals/NewMemberModal.tsx

import React from 'react';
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
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// Íconos Vectoriales de Expo
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useCoroStore } from '../../store/useCoroStore';
import { RolCalculado } from '../../models/types';

// 1. Esquema de Validación con Zod
const memberSchema = z.object({
  nombre_completo: z.string().min(3, 'El nombre debe tener al menos 3 letras'),
  fecha_nacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato YYYY-MM-DD'),
  es_cantante: z.boolean(),
  es_musico: z.boolean(),
  instrumento: z.string().optional(),
}).refine((data) => {
  // Validación de negocio: Si es músico, el instrumento es obligatorio
  if (data.es_musico && (!data.instrumento || data.instrumento.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: 'Debe especificar el instrumento',
  path: ['instrumento'],
}).refine((data) => {
  // Validación de negocio: Al menos un rol debe estar seleccionado
  if (!data.es_cantante && !data.es_musico) {
    return false;
  }
  return true;
}, {
  message: 'Debe seleccionar al menos un rol',
  path: ['es_cantante'],
});

type MemberFormData = z.infer<typeof memberSchema>;

interface NewMemberModalProps {
  visible: boolean;
  onClose: () => void;
}

export const NewMemberModal = ({ visible, onClose }: NewMemberModalProps) => {
  // 2. Conexión con el estado global (Zustand)
  const addUser = useCoroStore((state) => state.addUser);

  // 3. Configuración de React Hook Form
  const { 
    control, 
    handleSubmit, 
    watch, 
    reset, 
    formState: { errors } 
  } = useForm<MemberFormData>({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      nombre_completo: '',
      fecha_nacimiento: '',
      es_cantante: false,
      es_musico: false,
      instrumento: '',
    },
  });

  // Observamos los toggles para la renderización condicional (UI)
  const isCantante = watch('es_cantante');
  const isMusico = watch('es_musico');

  // 4. Lógica de envío y cálculo de rol
  const onSubmit = (data: MemberFormData) => {
    let rol_calculado: RolCalculado = 'Cantante';
    
    if (data.es_cantante && data.es_musico) {
      rol_calculado = 'Polivalente';
    } else if (data.es_musico) {
      rol_calculado = 'Músico';
    }

    // Despachamos al store
    addUser({
      nombre_completo: data.nombre_completo,
      fecha_nacimiento: data.fecha_nacimiento,
      es_cantante: data.es_cantante,
      es_musico: data.es_musico,
      rol_calculado,
      instrumento: data.es_musico ? data.instrumento : undefined,
    } as unknown as Parameters<typeof addUser>[0]);

    // Limpiamos y cerramos
    reset();
    onClose();
  };

  const handleCancel = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleCancel}
    >
      <BlurView intensity={20} tint="dark" style={styles.overlay}>
        <View style={styles.modalPanel}>
          
          <View style={styles.header}>
            <Text style={styles.title}>Nuevo Integrante</Text>
            <TouchableOpacity onPress={handleCancel} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            
            <View style={styles.photoUploadContainer}>
              <TouchableOpacity style={styles.photoUploadCircle}>
                <Ionicons name="camera-outline" size={26} color="#60a5fa" style={{ marginBottom: 4 }} />
                <Text style={styles.photoUploadText}>SUBIR</Text>
              </TouchableOpacity>
            </View>

            {/* Input Nombre controlado */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nombre y Apellido</Text>
              <Controller
                control={control}
                name="nombre_completo"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[styles.input, errors.nombre_completo && styles.inputError]}
                    placeholder="Ej. Juan Pérez"
                    placeholderTextColor="#94a3b8"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.nombre_completo && <Text style={styles.errorText}>{errors.nombre_completo.message}</Text>}
            </View>

            {/* Input Fecha de Nacimiento controlado */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Fecha de Nacimiento</Text>
              <Controller
                control={control}
                name="fecha_nacimiento"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[styles.input, errors.fecha_nacimiento && styles.inputError]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#94a3b8"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.fecha_nacimiento && <Text style={styles.errorText}>{errors.fecha_nacimiento.message}</Text>}
            </View>

            <View style={styles.togglesContainer}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleLabelGroup}>
                  <View style={[styles.iconBox, { backgroundColor: '#f3e8ff' }]}>
                    <Ionicons name="mic" size={14} color="#9333ea" />
                  </View>
                  <Text style={styles.toggleLabel}>¿Es Cantante?</Text>
                </View>
                <Controller
                  control={control}
                  name="es_cantante"
                  render={({ field: { onChange, value } }) => (
                    <Switch
                      value={value}
                      onValueChange={onChange}
                      trackColor={{ false: '#cbd5e1', true: '#3b82f6' }}
                      thumbColor="#ffffff"
                    />
                  )}
                />
              </View>
              {errors.es_cantante && <Text style={styles.errorText}>{errors.es_cantante.message}</Text>}
              
              <View style={styles.toggleRow}>
                <View style={styles.toggleLabelGroup}>
                  <View style={[styles.iconBox, { backgroundColor: '#d1fae5' }]}>
                    <MaterialCommunityIcons name="guitar-acoustic" size={16} color="#10b981" />
                  </View>
                  <Text style={styles.toggleLabel}>¿Es Músico?</Text>
                </View>
                <Controller
                  control={control}
                  name="es_musico"
                  render={({ field: { onChange, value } }) => (
                    <Switch
                      value={value}
                      onValueChange={onChange}
                      trackColor={{ false: '#cbd5e1', true: '#3b82f6' }}
                      thumbColor="#ffffff"
                    />
                  )}
                />
              </View>

              {/* Lógica Condicional */}
              {(isCantante && isMusico) && (
                <View style={styles.badgePolivalente}>
                  <Ionicons name="star" size={12} color="#b45309" style={{ marginRight: 6 }} />
                  <Text style={styles.badgeText}>Rol asignado: Polivalente</Text>
                </View>
              )}

              {isMusico && (
                <View style={styles.instrumentContainer}>
                  <Text style={styles.label}>¿Qué instrumento toca?</Text>
                  <Controller
                    control={control}
                    name="instrumento"
                    render={({ field: { onChange, value } }) => (
                      <TextInput
                        style={[styles.inputInstrument, errors.instrumento && styles.inputError]}
                        placeholder="Ej. Guitarra, Piano, Cajón..."
                        placeholderTextColor="#94a3b8"
                        value={value}
                        onChangeText={onChange}
                      />
                    )}
                  />
                  {errors.instrumento && <Text style={styles.errorText}>{errors.instrumento.message}</Text>}
                </View>
              )}

            </View>

          </View>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.btnCancel} onPress={handleCancel}>
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>
            {/* El evento handleSubmit envuelve nuestra función onSubmit */}
            <TouchableOpacity style={styles.btnSave} onPress={handleSubmit(onSubmit)}>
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
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
    marginLeft: 4,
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
  badgePolivalente: {
    flexDirection: 'row',
    backgroundColor: '#fef3c7', 
    borderColor: '#fde68a', 
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
  },
  badgeText: {
    color: '#b45309', 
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