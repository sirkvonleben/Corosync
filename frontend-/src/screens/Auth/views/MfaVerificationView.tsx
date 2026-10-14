import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, 
  Platform, TouchableWithoutFeedback, Keyboard, TouchableOpacity, Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp, NavigationProp } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ionicons } from '@expo/vector-icons';

import { 
  getAuth, PhoneAuthProvider, PhoneMultiFactorGenerator, getMultiFactorResolver
} from '@react-native-firebase/auth';

import { CustomButton } from '../../../components/CustomButton';

export interface MfaRouteParams {
  verificationId?: string; 
  emailDestino?: string;
  errorPayload?: string; // <-- Actualizado
}

const UI_CONFIG = { RESEND_COOLDOWN_SECONDS: 30, CODE_LENGTH: 6 } as const;
const APP_ROUTES = { HOME_DRAWER: 'DrawerNavigator' } as const;

const MESSAGES = {
  TITLE: 'Verificación en 2 pasos',
  SUBTITLE: 'Hemos enviado un código de 6 dígitos a tu dispositivo para confirmar tu identidad.',
  SUCCESS_TITLE: 'Identidad Verificada',
  ERROR_TITLE: 'Código Inválido',
  ERROR_BODY: 'El código ingresado es incorrecto o ha expirado. Inténtalo de nuevo.',
  VALIDATION_LENGTH: 'El código debe tener exactamente 6 dígitos',
  VALIDATION_NUMBERS: 'Solo se permiten números',
  BTN_LOADING: 'Verificando...',
  BTN_SUBMIT: 'Verificar Identidad',
  LBL_CODE: 'CÓDIGO DE VERIFICACIÓN',
  PH_CODE: '• • • • • •',
} as const;

const COLORS = {
  PRIMARY: '#2563eb', BG_MAIN: '#f8fafc', BG_SURFACE: '#ffffff',
  TEXT_MAIN: '#1e293b', TEXT_MUTED: '#94a3b8', TEXT_SECONDARY: '#64748b',
  BORDER: '#e2e8f0', ERROR_TEXT: '#ef4444', ERROR_BG: '#fef2f2', ICON_BG: '#eff6ff',
} as const;

const mfaSchema = z.object({
  codigo: z.string().length(UI_CONFIG.CODE_LENGTH, MESSAGES.VALIDATION_LENGTH).regex(/^\d+$/, MESSAGES.VALIDATION_NUMBERS)
});

export type MfaFormData = z.infer<typeof mfaSchema>;

function useMfaManager(verificationId?: string, errorPayload?: string) {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(UI_CONFIG.RESEND_COOLDOWN_SECONDS);
  const [canResend, setCanResend] = useState<boolean>(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0 && !canResend) {
      timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [countdown, canResend]);

  async function handleResendCode() {
    setCanResend(false);
    setCountdown(UI_CONFIG.RESEND_COOLDOWN_SECONDS);
    Alert.alert('Aviso', 'El reenvío se debe hacer volviendo a ingresar al Login.');
  }

  async function verifyCode(data: MfaFormData): Promise<boolean> {
    setIsLoading(true);
    try {
      if(!verificationId) throw new Error("ID de verificación faltante");
      if(!errorPayload) throw new Error("Datos de sesión faltantes");
      
      const authInstance = getAuth();
      const originalError = JSON.parse(errorPayload);
      const resolver = getMultiFactorResolver(authInstance, originalError);
      
      const credential = PhoneAuthProvider.credential(verificationId, data.codigo);
      const assertion = PhoneMultiFactorGenerator.assertion(credential);
      await resolver.resolveSignIn(assertion);

      return true;
    } catch (error) {
      console.error("Fallo al resolver MFA:", error);
      Alert.alert(MESSAGES.ERROR_TITLE, MESSAGES.ERROR_BODY);
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  return { isLoading, countdown, canResend, handleResendCode, verifyCode };
}

function useMfaFormManager(verificationId?: string, errorPayload?: string) {
  const navigation = useNavigation<NavigationProp<any>>();
  const { isLoading, countdown, canResend, handleResendCode, verifyCode } = useMfaManager(verificationId, errorPayload); 

  const form = useForm<MfaFormData>({ resolver: zodResolver(mfaSchema), mode: 'onChange', defaultValues: { codigo: '' } });

  function handleGoBack() { navigation.goBack(); }

  async function onSubmit(data: MfaFormData) {
    const isSuccess = await verifyCode(data);
    if (isSuccess) {
      navigation.reset({ index: 0, routes: [{ name: APP_ROUTES.HOME_DRAWER }] });
    }
  }

  return { form, isLoading, countdown, canResend, handleResendCode, onSubmit, handleGoBack };
}

export function MfaVerificationView() {
  const route = useRoute<RouteProp<Record<string, MfaRouteParams>, string>>();
const { verificationId, emailDestino, errorPayload } = route.params || {}; 
  const { form, isLoading, countdown, canResend, handleResendCode, onSubmit, handleGoBack } = useMfaFormManager(verificationId, errorPayload);

  const { control, handleSubmit, formState: { errors, isValid } } = form;

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          <View style={styles.content}>
            
            <TouchableOpacity style={styles.backBtn} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={24} color={COLORS.TEXT_MAIN} />
            </TouchableOpacity>

            <View style={styles.headerContainer}>
              <View style={styles.logoPlaceholder}>
                <Ionicons name="shield-checkmark" size={32} color={COLORS.PRIMARY} />
              </View>
              <Text style={styles.title}>{MESSAGES.TITLE}</Text>
              <Text style={styles.subtitle}>
                {MESSAGES.SUBTITLE} {emailDestino ? `\n(${emailDestino})` : ''}
              </Text>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{MESSAGES.LBL_CODE}</Text>
                <Controller 
                  control={control} name="codigo" 
                  render={({ field: { onChange, value } }) => (
                    <TextInput style={[styles.inputCenter, errors.codigo && styles.inputError]} placeholder={MESSAGES.PH_CODE} placeholderTextColor={COLORS.TEXT_MUTED} keyboardType="number-pad" maxLength={UI_CONFIG.CODE_LENGTH} autoComplete="one-time-code" textContentType="oneTimeCode" value={value} onChangeText={onChange} />
                  )}
                />
                {errors.codigo && <Text style={styles.errorTextCenter}>{errors.codigo.message}</Text>}
              </View>

              <View style={styles.buttonContainer}>
                <CustomButton title={isLoading ? MESSAGES.BTN_LOADING : MESSAGES.BTN_SUBMIT} variant="primary" onPress={handleSubmit(onSubmit)} disabled={!isValid || isLoading} />
              </View>

              <View style={styles.resendContainer}>
                <Text style={styles.resendText}>¿No recibiste el código? </Text>
                <TouchableOpacity onPress={handleResendCode} disabled={!canResend}>
                  <Text style={[styles.resendAction, !canResend && styles.resendActionDisabled]}>
                    {canResend ? 'Reenviar ahora' : `Reenviar en ${countdown}s`}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  content: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  backBtn: { position: 'absolute', top: 0, left: 0, zIndex: 10, width: 44, height: 44, justifyContent: 'center' },
  headerContainer: { alignItems: 'center', marginBottom: 40, marginTop: 40 },
  logoPlaceholder: { width: 64, height: 64, backgroundColor: COLORS.ICON_BG, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 8, letterSpacing: -0.5, textAlign: 'center' },
  subtitle: { fontSize: 14, color: COLORS.TEXT_SECONDARY, textAlign: 'center', paddingHorizontal: 10, lineHeight: 20 },
  formContainer: { marginBottom: 24 },
  inputGroup: { marginBottom: 24 },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_SECONDARY, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12, textAlign: 'center' },
  inputCenter: { backgroundColor: COLORS.BG_SURFACE, borderWidth: 2, borderColor: COLORS.BORDER, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 18, fontSize: 28, color: COLORS.TEXT_MAIN, fontWeight: '800', textAlign: 'center', letterSpacing: 8 },
  inputError: { borderColor: COLORS.ERROR_TEXT, backgroundColor: COLORS.ERROR_BG, color: COLORS.ERROR_TEXT },
  errorTextCenter: { color: COLORS.ERROR_TEXT, fontSize: 12, fontWeight: '600', marginTop: 8, textAlign: 'center' },
  buttonContainer: { marginTop: 10 },
  resendContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  resendText: { fontSize: 14, color: COLORS.TEXT_SECONDARY },
  resendAction: { fontSize: 14, fontWeight: 'bold', color: COLORS.PRIMARY },
  resendActionDisabled: { color: COLORS.TEXT_MUTED },
});