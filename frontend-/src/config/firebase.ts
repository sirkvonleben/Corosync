/**
 * @file firebase.ts
 * @description Configuración principal e inicialización de los servicios de Firebase (Singleton).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
// (No aplican utilidades de React en este archivo de configuración)

// [B] Librerías de terceros (Vendor)
import { 
  initializeApp, 
  getApps, 
  getApp, 
  FirebaseApp, 
  FirebaseOptions 
} from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';

// [C] Componentes, Hooks, Utils y Estilos internos
// (No requiere dependencias internas)

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
// Configuración inmutable. Se priorizan las variables de entorno para no exponer 
// credenciales en el repositorio. Los strings quemados quedan como fallback temporal.
const FIREBASE_CONFIG: FirebaseOptions = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyAENkw0Hp-qbhGlBfRPwNSEODZKXiLtmEU",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "corosyncb.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "corosyncb",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "corosyncb.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "52657957462",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:52657957462:web:33158dd2d3b6e39df369f7"
};

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Subrutina para inicializar Firebase de forma segura (Patrón Singleton).
 * Evita el error "Firebase App named '[DEFAULT]' already exists" durante el Hot Reloading.
 */
function initializeSafeFirebase(config: FirebaseOptions): FirebaseApp {
  if (getApps().length === 0) {
    return initializeApp(config);
  }
  return getApp();
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
// Instancia principal de la aplicación (Singleton)
export const app: FirebaseApp = initializeSafeFirebase(FIREBASE_CONFIG);

// Exportación tipada de los servicios consumidos por la aplicación
export const db: Firestore = getFirestore(app);
export const auth: Auth = getAuth(app);