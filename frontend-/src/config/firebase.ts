// frontend-snc/src/config/firebase.ts

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Las credenciales exactas de tu proyecto CoroSync
const firebaseConfig = {
  apiKey: "AIzaSyAEnkwBHp-qbhGLBfRPwN5EODZkXilTmEU",
  authDomain: "corosyncb.firebaseapp.com",
  projectId: "corosyncb",
  storageBucket: "corosyncb.firebasestorage.app",
  messagingSenderId: "52657957462",
  appId: "1:52657957462:web:33158dd2d3b6e39df369f7"
};

// Inicializamos la conexión con Firebase
const app = initializeApp(firebaseConfig);

// Exportamos los servicios que usaremos en la app
export const db = getFirestore(app);
export const auth = getAuth(app);