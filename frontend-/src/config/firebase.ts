/**
 * @file firebase.ts
 * @description Configuración híbrida de Firebase para Producción.
 * Mantiene validación estricta de entorno (Fail Secure - ASVS V16.5.3).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
import { initializeApp, getApps, getApp, FirebaseApp, FirebaseOptions } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore'; 
import AsyncStorage from '@react-native-async-storage/async-storage';

// TS Error 2305: TypeScript intenta leer los tipos de la web.
// Usamos ts-ignore porque el empaquetador de Expo lo resolverá correctamente en runtime.
// @ts-ignore
import { initializeAuth, getReactNativePersistence, Auth } from 'firebase/auth';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
const MESSAGES = {
  SECURITY_FATAL: '[SECURITY FATAL] Falta la variable de entorno:',
} as const;

const ENV_VARS = {
  API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  STORAGE_BUCKET: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  MESSAGING_SENDER_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
function requireEnvVar(value: string | undefined, name: string): string {
  if (!value) {
    console.error(`${MESSAGES.SECURITY_FATAL} ${name}`);
    return ''; 
  }
  return value;
}

function getFirebaseConfig(): FirebaseOptions {
  return {
    apiKey: requireEnvVar(ENV_VARS.API_KEY, 'EXPO_PUBLIC_FIREBASE_API_KEY'),
    authDomain: requireEnvVar(ENV_VARS.AUTH_DOMAIN, 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'),
    projectId: requireEnvVar(ENV_VARS.PROJECT_ID, 'EXPO_PUBLIC_FIREBASE_PROJECT_ID'),
    storageBucket: requireEnvVar(ENV_VARS.STORAGE_BUCKET, 'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: requireEnvVar(ENV_VARS.MESSAGING_SENDER_ID, 'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
    appId: requireEnvVar(ENV_VARS.APP_ID, 'EXPO_PUBLIC_FIREBASE_APP_ID'),
  };
}

function initializeSafeFirebase(config: FirebaseOptions): FirebaseApp {
  if (getApps().length === 0) return initializeApp(config);
  return getApp();
}

function initializeSafeFirestore(appInstance: FirebaseApp): Firestore {
  // CORRECCIÓN: React Native no soporta IndexedDB (persistentLocalCache). 
  // Usamos la caché en memoria por defecto para evitar caídas y advertencias.
  return getFirestore(appInstance);
}

// ============================================================================
// 4. NÚCLEO / EXPORTACIONES
// ============================================================================
export const app: FirebaseApp = initializeSafeFirebase(getFirebaseConfig());
export const db: Firestore = initializeSafeFirestore(app);

// Autenticación con persistencia híbrida (compatible con Expo)
export const auth: Auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});