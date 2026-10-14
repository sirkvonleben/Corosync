import React, { useState } from 'react';
import { 
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, 
  Platform, TouchableWithoutFeedback, Keyboard, Alert, TouchableOpacity 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { 
  getAuth, multiFactor, PhoneAuthProvider, PhoneMultiFactorGenerator 
} from '@react-native-firebase/auth';

import { CustomButton } from '../../../components/CustomButton';

const COLORS = {
  PRIMARY: '#2563eb', PRIMARY_LIGHT: '#eff6ff', PRIMARY_BORDER: '#bfdbfe',
  TEXT_MAIN: '#1e293b', TEXT_SECONDARY: '#475569', TEXT_MUTED: '#94a3b8',
  BG_MAIN: '#f8fafc', BG_SURFACE: '#ffffff', BORDER_DARK: '#e2e8f0',
  SECURITY_ICON: '#8b5cf6', SECURITY_BG: '#f3e8ff',
};

export function MfaEnrollmentView() {
  const navigation = useNavigation();
  const [step, setStep] = useState<1 | 2>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('+51'); 
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationId, setVerificationId] = useState('');

  const handleSendSMS = async () => {
    if (phoneNumber.length < 9) {
      Alert.alert('Atención', 'Ingresa un número de teléfono válido.');
      return;
    }
    
    setIsLoading(true);
    try {
      const authInstance = getAuth();
      const user = authInstance.currentUser;
      if (!user) throw new Error('No hay sesión activa');
      
      const session = await multiFactor(user).getSession();
      const provider = new PhoneAuthProvider(authInstance);
      const verificationId = await provider.verifyPhoneNumber({
        phoneNumber,
        session
      });
      
      setVerificationId(verificationId);
      setStep(2);
      
    } catch (error: any) {
      Alert.alert('Error de Envío', error.message || 'No se pudo enviar el SMS al dispositivo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (verificationCode.length < 6) {
      Alert.alert('Atención', 'El código debe tener al menos 6 dígitos.');
      return;
    }

    setIsLoading(true);
    try {
      const user = getAuth().currentUser;
      if (!user) throw new Error('No hay sesión activa');

      const phoneCredential = PhoneAuthProvider.credential(verificationId, verificationCode);
      const multiFactorAssertion = PhoneMultiFactorGenerator.assertion(phoneCredential);
      
      await multiFactor(user).enroll(multiFactorAssertion, 'Mi Teléfono Principal');
      
      Alert.alert('¡MFA Activado!', 'Tu cuenta ahora está protegida.', [
        { text: 'Entendido', onPress: () => navigation.goBack() }
      ]);
    } catch (error: any) {
      Alert.alert('Código Inválido', 'El código es incorrecto o ha expirado.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.TEXT_MAIN} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Seguridad MFA</Text>
        <View style={{ width: 40 }} />
      </View>

      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          
          <View style={styles.iconContainer}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark" size={48} color={COLORS.SECURITY_ICON} />
            </View>
            <Text style={styles.title}>
              {step === 1 ? 'Vincular Teléfono' : 'Verificar Código'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 1 
                ? 'Ingresa tu número para recibir el código de verificación por SMS.' 
                : `Ingresa el código de 6 dígitos que enviamos al ${phoneNumber}`}
            </Text>
          </View>

          <View style={styles.card}>
            {step === 1 ? (
              <>
                <Text style={styles.label}>NÚMERO DE TELÉFONO</Text>
                <TextInput style={styles.input} keyboardType="phone-pad" value={phoneNumber} onChangeText={setPhoneNumber} placeholder="+51 999 999 999" placeholderTextColor={COLORS.TEXT_MUTED} />
                <CustomButton title={isLoading ? 'Enviando...' : 'Enviar SMS'} variant="primary" onPress={handleSendSMS} disabled={isLoading} />
              </>
            ) : (
              <>
                <Text style={styles.label}>CÓDIGO DE VERIFICACIÓN</Text>
                <TextInput style={styles.inputCode} keyboardType="number-pad" value={verificationCode} onChangeText={setVerificationCode} placeholder="0 0 0 0 0 0" maxLength={6} placeholderTextColor={COLORS.TEXT_MUTED} />
                <CustomButton title={isLoading ? 'Verificando...' : 'Confirmar Código'} variant="primary" onPress={handleVerifyCode} disabled={isLoading} />
                <TouchableOpacity onPress={() => setStep(1)} style={styles.editBtn}>
                  <Text style={styles.editText}>Editar número de teléfono</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.BG_MAIN },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, backgroundColor: COLORS.BG_SURFACE, borderBottomWidth: 1, borderBottomColor: COLORS.BORDER_DARK },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.BG_MAIN, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.TEXT_MAIN },
  container: { flex: 1, paddingHorizontal: 24, justifyContent: 'center', paddingBottom: 40 },
  iconContainer: { alignItems: 'center', marginBottom: 32 },
  iconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.SECURITY_BG, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '900', color: COLORS.TEXT_MAIN, marginBottom: 8 },
  subtitle: { fontSize: 14, color: COLORS.TEXT_SECONDARY, textAlign: 'center', paddingHorizontal: 20, lineHeight: 20 },
  card: { backgroundColor: COLORS.BG_SURFACE, padding: 24, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: COLORS.BORDER_DARK },
  label: { fontSize: 11, fontWeight: '800', color: COLORS.TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  input: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.BORDER_DARK, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: COLORS.TEXT_MAIN, fontWeight: '600', marginBottom: 20 },
  inputCode: { backgroundColor: COLORS.BG_MAIN, borderWidth: 1, borderColor: COLORS.PRIMARY_BORDER, borderRadius: 12, paddingVertical: 16, fontSize: 24, color: COLORS.PRIMARY, fontWeight: '900', textAlign: 'center', letterSpacing: 10, marginBottom: 20 },
  editBtn: { marginTop: 16, alignItems: 'center' },
  editText: { color: COLORS.TEXT_SECONDARY, fontSize: 14, fontWeight: '600' }
});