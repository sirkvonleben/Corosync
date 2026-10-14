/**
 * @file CoroContext.tsx
 * @description Proveedor de contexto global y motor de estado de la aplicación.
 * Orquesta la sincronización en tiempo real On-Demand con Firebase Firestore.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { createContext, useReducer, useContext, ReactNode, useEffect, useState, useCallback, useRef } from 'react';

// [B] Librerías de terceros (Vendor)
import * as SecureStore from 'expo-secure-store';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc, query, where, limit, orderBy, Unsubscribe } from 'firebase/firestore';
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
  
  subscribeToEvents: (limitCount?: number) => () => void;
  subscribeToSongs: (limitCount?: number) => () => void;
  subscribeToUsers: () => () => void;
  subscribeToCoros: () => () => void;
  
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

export interface CoroProviderProps {
  children: ReactNode;
}

const STORAGE_KEYS = {
  INTEGRANTE_SESSION: 'integrante_session',
} as const;

const ERROR_MESSAGES = {
  OUTSIDE_PROVIDER: 'useCoroContext debe ser utilizado dentro de un <CoroProvider>.',
  UNAUTHORIZED: 'Acceso denegado: Operación requiere privilegios de director.',
  GENERIC_FAIL: 'Ocurrió un error interno al procesar la solicitud. Intente nuevamente.'
} as const;

const DB_COLLECTIONS = {
  EVENTS: 'events',
  USERS: 'users',
  COROS: 'coros',
  SONGS: 'songs',
} as const;

const ACTION_TYPES = {
  LOAD: 'LOAD_STATE',
  EVENTS: 'SET_EVENTS',
  USERS: 'SET_USERS',
  COROS: 'SET_COROS',
  SONGS: 'SET_SONGS',
} as const;

const INITIAL_STATE: CoroState = { users: [], events: [], songs: [], coros: [] };

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================

export const CoroContext = createContext<CoroContextType | undefined>(undefined);

export function useCoroContext(): CoroContextType {
  const context = useContext(CoroContext);
  if (!context) {
    throw new Error(ERROR_MESSAGES.OUTSIDE_PROVIDER);
  }
  return context;
}

function coroReducer(state: CoroState, action: CoroAction): CoroState {
  switch (action.type) {
    case ACTION_TYPES.LOAD: return action.payload;
    case ACTION_TYPES.EVENTS: return { ...state, events: action.payload };
    case ACTION_TYPES.USERS: return { ...state, users: action.payload };
    case ACTION_TYPES.COROS: return { ...state, coros: action.payload };
    case ACTION_TYPES.SONGS: return { ...state, songs: action.payload };
    default: return state;
  }
}

/** 
 * Maneja la identificación y el rol del usuario conectado.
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
      const intStr = await SecureStore.getItemAsync(STORAGE_KEYS.INTEGRANTE_SESSION);
      if (intStr) {
        const integrante = JSON.parse(intStr) as User & { directorId: string };
        setRole('integrante');
        setCurrentUid(integrante.directorId);
        setLoggedUserData(integrante);
      } else {
        setRole(null);
        setCurrentUid(null);
        setLoggedUserData(null);
        dispatch({ type: ACTION_TYPES.LOAD, payload: INITIAL_STATE });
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

/** 
 * Factoría que genera funciones de suscripción a Firestore On-Demand.
 * Solo se invocarán cuando una vista (ej. RepertoryView) las necesite.
 */
function useSubscriptionFactory(currentUid: string | null, dispatch: React.Dispatch<CoroAction>) {
  
  // Utilizamos refs para evitar que se dupliquen suscripciones si el usuario
  // navega muy rápido entre pantallas.
  const activeSubs = useRef<Record<string, Unsubscribe | null>>({
    events: null,
    songs: null,
    users: null,
    coros: null
  });

  const createSubscription = useCallback((
    collectionName: string, 
    actionType: string, 
    limitCount?: number, 
    orderByField?: string
  ) => {
    return () => {
      if (!currentUid) return () => {};
      
      // Si ya hay una suscripción activa para esta colección, no hacemos otra
      if (activeSubs.current[collectionName]) return () => {};

      let q = query(collection(db, collectionName), where('directorId', '==', currentUid));
      
      // Optimizaciones de Firebase
      if (orderByField) q = query(q, orderBy(orderByField, 'desc'));
      if (limitCount) q = query(q, limit(limitCount));

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const payload = snapshot.docs.map(document => ({ id: document.id, ...document.data() }));
        dispatch({ type: actionType, payload } as unknown as CoroAction);
      });

      activeSubs.current[collectionName] = unsubscribe;

      // Función de cleanup (para que la vista la llame al desmontarse)
      return () => {
        if (activeSubs.current[collectionName]) {
          activeSubs.current[collectionName]!(); // Ejecutamos la desuscripción en Firestore
          activeSubs.current[collectionName] = null; // Liberamos la referencia local
          
          // Opcional: Podríamos purgar el estado local si quisieramos ahorrar RAM en el celular
          // dispatch({ type: actionType, payload: [] } as unknown as CoroAction);
        }
      };
    };
  }, [currentUid, dispatch]);

  return {
    subscribeToEvents: (limitCount: number = 50) => createSubscription(DB_COLLECTIONS.EVENTS, ACTION_TYPES.EVENTS, limitCount, 'fecha'),
    subscribeToSongs: (limitCount: number = 100) => createSubscription(DB_COLLECTIONS.SONGS, ACTION_TYPES.SONGS, limitCount),
    subscribeToUsers: () => createSubscription(DB_COLLECTIONS.USERS, ACTION_TYPES.USERS), // Los usuarios suelen ser pocos, sin límite.
    subscribeToCoros: () => createSubscription(DB_COLLECTIONS.COROS, ACTION_TYPES.COROS) // Los coros también.
  };
}

function useCrudFactory(role: Role, currentUid: string | null) {
  const createSecureRepository = useCallback((colName: string) => ({
    add: async (data: Record<string, unknown>) => { 
      if (role !== 'director') throw new Error(ERROR_MESSAGES.UNAUTHORIZED);
      try {
        if (currentUid) {
          await addDoc(collection(db, colName), { ...data, directorId: currentUid }); 
        }
      } catch (error) {
        console.error(`[SECURITY ERROR - ADD ${colName.toUpperCase()}]:`, error);
        throw new Error(ERROR_MESSAGES.GENERIC_FAIL);
      }
    },
    update: async (id: string, data: Record<string, unknown>) => { 
      try {
        await updateDoc(doc(db, colName, id), data); 
      } catch (error) {
        console.error(`[SECURITY ERROR - UPDATE ${colName.toUpperCase()}]:`, error);
        throw new Error(ERROR_MESSAGES.GENERIC_FAIL);
      }
    },
    remove: async (id: string) => { 
      if (role !== 'director') throw new Error(ERROR_MESSAGES.UNAUTHORIZED);
      try {
        await deleteDoc(doc(db, colName, id)); 
      } catch (error) {
        console.error(`[SECURITY ERROR - REMOVE ${colName.toUpperCase()}]:`, error);
        throw new Error(ERROR_MESSAGES.GENERIC_FAIL);
      }
    },
  }), [role, currentUid]);

  return { createSecureRepository };
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function CoroProvider({ children }: CoroProviderProps) {
  const [state, dispatch] = useReducer(coroReducer, INITIAL_STATE);

  const { isReady, currentUid, role, loggedUserData, reloadSession } = useSessionManager(dispatch);
  const { createSecureRepository } = useCrudFactory(role, currentUid);
  
  // Extraemos las nuevas funciones de suscripción
  const { subscribeToEvents, subscribeToSongs, subscribeToUsers, subscribeToCoros } = useSubscriptionFactory(currentUid, dispatch);

  const eventsDb = createSecureRepository(DB_COLLECTIONS.EVENTS);
  const usersDb = createSecureRepository(DB_COLLECTIONS.USERS);
  const corosDb = createSecureRepository(DB_COLLECTIONS.COROS);
  const songsDb = createSecureRepository(DB_COLLECTIONS.SONGS);

  if (!isReady) return null;

  const contextValue: CoroContextType = {
    state,
    dispatch,
    role,
    loggedUserData,
    reloadSession,
    
    subscribeToEvents,
    subscribeToSongs,
    subscribeToUsers,
    subscribeToCoros,
    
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