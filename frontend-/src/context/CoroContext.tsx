/**
 * @file CoroContext.tsx
 * @description Contexto global de la aplicación para gestionar la sesión, usuarios, eventos, coros y canciones.
 * Se apoya en Firebase Firestore para tiempo real y en AsyncStorage para persistencia local de integrantes.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { createContext, useReducer, useContext, ReactNode, useEffect, useState, useCallback } from 'react';

// [B] Librerías de terceros (Vendor)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc, query, where, Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth'; 

// [C] Componentes, Hooks, Utils y Estilos internos
import { auth, db } from '../config/firebase'; 
import { User, CoroEvent, Song, Coro } from '../models/types';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface CoroState {
  users: User[];
  events: CoroEvent[];
  songs: Song[];
  coros: Coro[];
}

// Reemplazo del "any" usando Discriminated Unions para el payload
export type CoroAction = 
  | { type: 'LOAD_STATE'; payload: CoroState }
  | { type: 'SET_EVENTS'; payload: CoroEvent[] }
  | { type: 'SET_USERS'; payload: User[] }
  | { type: 'SET_COROS'; payload: Coro[] }
  | { type: 'SET_SONGS'; payload: Song[] };

export type Role = 'director' | 'integrante' | null;

export interface CoroContextType {
  state: CoroState;
  dispatch: React.Dispatch<CoroAction>;
  role: Role;
  loggedUserData: User | null;
  reloadSession: () => Promise<void>;
  
  addEvent: (evento: Omit<CoroEvent, 'id'>) => Promise<void>;
  updateEvent: (id: string, data: Partial<CoroEvent>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  
  addUser: (user: Omit<User, 'id'>) => Promise<void>;
  updateUser: (id: string, data: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  
  addCoro: (coro: Omit<Coro, 'id'>) => Promise<void>;
  updateCoro: (id: string, data: Partial<Coro>) => Promise<void>;
  deleteCoro: (id: string) => Promise<void>;
  
  addSong: (song: Omit<Song, 'id'>) => Promise<void>;
  updateSong: (id: string, data: Partial<Song>) => Promise<void>;
  deleteSong: (id: string) => Promise<void>;
}

const STORAGE_KEYS = {
  INTEGRANTE_SESSION: '@integrante_session',
} as const;

const ERROR_MESSAGES = {
  OUTSIDE_PROVIDER: 'useCoroContext debe ser utilizado dentro de un <CoroProvider>.',
} as const;

const INITIAL_STATE: CoroState = { users: [], events: [], songs: [], coros: [] };

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
export const CoroContext = createContext<CoroContextType | undefined>(undefined);

/**
 * Reducer puro para mutar el estado global de forma predecible
 */
function coroReducer(state: CoroState, action: CoroAction): CoroState {
  switch (action.type) {
    case 'LOAD_STATE': return action.payload;
    case 'SET_EVENTS': return { ...state, events: action.payload };
    case 'SET_USERS': return { ...state, users: action.payload };
    case 'SET_COROS': return { ...state, coros: action.payload };
    case 'SET_SONGS': return { ...state, songs: action.payload };
    default: return state;
  }
}

/**
 * Hook orquestador para consumir el contexto de forma segura.
 */
export function useCoroContext(): CoroContextType {
  const context = useContext(CoroContext);
  if (!context) {
    throw new Error(ERROR_MESSAGES.OUTSIDE_PROVIDER);
  }
  return context;
}

/**
 * Aísla la lógica de suscripciones en tiempo real a Firebase
 */
function useFirestoreSubscriptions(currentUid: string | null, dispatch: React.Dispatch<CoroAction>) {
  useEffect(() => {
    if (!currentUid) return;

    const collections = [
      { name: 'events', actionType: 'SET_EVENTS' },
      { name: 'users', actionType: 'SET_USERS' },
      { name: 'coros', actionType: 'SET_COROS' },
      { name: 'songs', actionType: 'SET_SONGS' }
    ] as const;

    const unsubscribes: Unsubscribe[] = collections.map(({ name, actionType }) => {
      const q = query(collection(db, name), where('directorId', '==', currentUid));
      return onSnapshot(q, (snapshot) => {
        const payload = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        dispatch({ type: actionType, payload } as CoroAction);
      });
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [currentUid, dispatch]);
}

/**
 * Aísla la lógica compleja de evaluación de sesión
 */
function useSessionManager(dispatch: React.Dispatch<CoroAction>) {
  const [isReady, setIsReady] = useState(false);
  const [currentUid, setCurrentUid] = useState<string | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [loggedUserData, setLoggedUserData] = useState<User | null>(null);

  const reloadSession = useCallback(async () => {
    const user = auth.currentUser;
    if (user) {
      setRole('director');
      setCurrentUid(user.uid);
      setLoggedUserData(null);
    } else {
      const intStr = await AsyncStorage.getItem(STORAGE_KEYS.INTEGRANTE_SESSION);
      if (intStr) {
        const integrante = JSON.parse(intStr) as User & { directorId: string };
        setRole('integrante');
        setCurrentUid(integrante.directorId);
        setLoggedUserData(integrante);
      } else {
        setRole(null);
        setCurrentUid(null);
        setLoggedUserData(null);
        dispatch({ type: 'LOAD_STATE', payload: INITIAL_STATE });
      }
    }
  }, [dispatch]);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, () => {
      reloadSession().then(() => setIsReady(true));
    });
    return () => unsubscribeAuth();
  }, [reloadSession]);

  return { isReady, currentUid, role, loggedUserData, reloadSession };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function CoroProvider({ children }: { children: ReactNode }) {
  // A. Estado de Interfaz (Local)
  const [state, dispatch] = useReducer(coroReducer, INITIAL_STATE);

  // B. Orquestación / Hooks de Dominio
  const { isReady, currentUid, role, loggedUserData, reloadSession } = useSessionManager(dispatch);
  useFirestoreSubscriptions(currentUid, dispatch);

  // C. Orquestación de Eventos (Handlers - Operaciones CRUD Tipadas)
  const crudFactory = (colName: string) => ({
    add: async (data: any) => { if (currentUid) await addDoc(collection(db, colName), { ...data, directorId: currentUid }); },
    update: async (id: string, data: any) => { await updateDoc(doc(db, colName, id), data); },
    remove: async (id: string) => { await deleteDoc(doc(db, colName, id)); },
  });

  const eventsDb = crudFactory('events');
  const usersDb = crudFactory('users');
  const corosDb = crudFactory('coros');
  const songsDb = crudFactory('songs');

  // D. Cláusulas de Guarda (Early Returns para Error/Loading)
  // Impedimos renderizar la app hasta que Firebase Auth resuelva la sesión inicial
  if (!isReady) return null;

  // E. Renderizado Principal (Happy Path)
  const contextValue: CoroContextType = {
    state,
    dispatch,
    role,
    loggedUserData,
    reloadSession,
    
    addEvent: (e) => eventsDb.add(e),
    updateEvent: (id, d) => eventsDb.update(id, d),
    deleteEvent: (id) => eventsDb.remove(id),
    
    addUser: (u) => usersDb.add(u),
    updateUser: (id, d) => usersDb.update(id, d),
    deleteUser: (id) => usersDb.remove(id),
    
    addCoro: (c) => corosDb.add(c),
    updateCoro: (id, d) => corosDb.update(id, d),
    deleteCoro: (id) => corosDb.remove(id),
    
    addSong: (s) => songsDb.add(s),
    updateSong: (id, d) => songsDb.update(id, d),
    deleteSong: (id) => songsDb.remove(id),
  };

  return (
    <CoroContext.Provider value={contextValue}>
      {children}
    </CoroContext.Provider>
  );
}