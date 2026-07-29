// frontend-snc/src/screens/Auth/views/LoginView.tsx

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  SafeAreaView, 
  KeyboardAvoidingView, 
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Alert,
  TouchableOpacity
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CustomButton } from '../../../components/CustomButton';

// 1. Esquema de Validación (Reglas del formulario)
const loginSchema = z.object({
  email: z.string().email('Ingresa un correo válido').min(1, 'El correo es obligatorio'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

type LoginFormData = z.infer<typeof loginSchema>;

// Recibiremos la función "onLoginSuccess" para avisarle al enrutador que ya puede entrar
interface LoginViewProps {
  onLoginSuccess: (userName: string) => void;
}

export const LoginView = ({ onLoginSuccess }: LoginViewProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const { 
    control, 
    handleSubmit, 
    formState: { errors, isValid } 
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
    defaultValues: { email: '', password: '' }
  });

  // Función simulada de inicio de sesión
  const onSubmit = (data: LoginFormData) => {
    setIsLoading(true);
    
    // Simulamos un tiempo de carga de red (1.5 segundos)
    setTimeout(() => {
      setIsLoading(false);
      // Para fines prácticos, si entra con cualquier correo le diremos que es "Gise" o extraemos el nombre
      const mockName = data.email.includes('miguel') ? 'Miguel' : 'Gise';
      onLoginSuccess(mockName);
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Esconde el teclado si el usuario toca fuera de los inputs */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={styles.container}
        >
          <View style={styles.content}>
            
            {/* Header del Login */}
            <View style={styles.headerContainer}>
              <View style={styles.logoPlaceholder}>
                <Text style={styles.logoText}>🎵</Text>
              </View>
              <Text style={styles.title}>CoroSync</Text>
              <Text style={styles.subtitle}>Inicia sesión para planificar tus eventos y repertorios.</Text>
            </View>

            {/* Formulario */}
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Correo Electrónico</Text>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      style={[styles.input, errors.email && styles.inputError]}
                      placeholder="ejemplo@correo.com"
                      placeholderTextColor="#94a3b8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={value}
                      onChangeText={onChange}
                    />
                  )}
                />
                {errors.email && <Text style={styles.errorText}>{errors.email.message}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Contraseña</Text>
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, value } }) => (
                    <TextInput
                      style={[styles.input, errors.password && styles.inputError]}
                      placeholder="••••••••"
                      placeholderTextColor="#94a3b8"
                      secureTextEntry
                      value={value}
                      onChangeText={onChange}
                    />
                  )}
                />
                {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}
              </View>

              <TouchableOpacity style={styles.forgotPassword}>
                <Text style={styles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
              </TouchableOpacity>
            </View>

            {/* Botón de Acción Reutilizable */}
            <View style={styles.buttonContainer}>
              <CustomButton 
                title={isLoading ? "Cargando..." : "Ingresar"} 
                variant="primary" 
                onPress={handleSubmit(onSubmit)} 
                disabled={!isValid || isLoading} 
              />
            </View>

          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  content: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  headerContainer: { alignItems: 'center', marginBottom: 40 },
  logoPlaceholder: { width: 64, height: 64, backgroundColor: '#eff6ff', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  logoText: { fontSize: 32 },
  title: { fontSize: 28, fontWeight: '900', color: '#1e293b', marginBottom: 8, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', paddingHorizontal: 20 },
  formContainer: { marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  input: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: '#1e293b', fontWeight: '500' },
  inputError: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  errorText: { color: '#ef4444', fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },
  forgotPassword: { alignSelf: 'flex-end', marginTop: 4 },
  forgotPasswordText: { fontSize: 13, fontWeight: '600', color: '#2563eb' },
  buttonContainer: { marginTop: 10 }
});