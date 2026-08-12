// frontend-snc/src/context/CoroContext.tsx

import React, { createContext, useReducer, useContext, ReactNode, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth'; 
import { auth, db } from '../config/firebase'; 
import { User, CoroEvent, Song, Coro } from '../models/types';

interface CoroState { users: User[]; events: CoroEvent[]; songs: Song[]; coros: Coro[]; }

type CoroAction =
  | { type: 'LOAD_STATE'; payload: CoroState }
  | { type: 'SET_EVENTS'; payload: CoroEvent[] } 
  | { type: 'SET_USERS'; payload: User[] }
  | { type: 'SET_COROS'; payload: Coro[] }
  | { type: 'SET_SONGS'; payload: Song[] }; // <-- NUEVO

const initialState: CoroState = { users: [], events: [], songs: [], coros: [] };

const coroReducer = (state: CoroState, action: CoroAction): CoroState => {
  switch (action.type) {
    case 'LOAD_STATE': return action.payload;
    case 'SET_EVENTS': return { ...state, events: action.payload };
    case 'SET_USERS': return { ...state, users: action.payload };
    case 'SET_COROS': return { ...state, coros: action.payload };
    case 'SET_SONGS': return { ...state, songs: action.payload }; // <-- NUEVO
    default: return state;
  }
};

export const CoroContext = createContext<{
  state: CoroState; dispatch: React.Dispatch<CoroAction>;
  role: 'director' | 'integrante' | null;
  loggedUserData: User | null;
  reloadSession: () => Promise<void>;
  addEvent: (evento: Omit<CoroEvent, 'id'>) => Promise<void>; deleteEvent: (id: string) => Promise<void>; updateEvent: (id: string, data: any) => Promise<void>;
  addUser: (user: Omit<User, 'id'>) => Promise<void>; updateUser: (id: string, data: any) => Promise<void>; deleteUser: (id: string) => Promise<void>;
  addCoro: (coro: Omit<Coro, 'id'>) => Promise<void>; updateCoro: (id: string, data: any) => Promise<void>; deleteCoro: (id: string) => Promise<void>;
  addSong: (song: Omit<Song, 'id'>) => Promise<void>; updateSong: (id: string, data: any) => Promise<void>; deleteSong: (id: string) => Promise<void>; // <-- NUEVO
} | undefined>(undefined);

export const CoroProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(coroReducer, initialState);
  const [isReady, setIsReady] = useState(false);
  const [currentUid, setCurrentUid] = useState<string | null>(null);
  
  const [role, setRole] = useState<'director' | 'integrante' | null>(null);
  const [loggedUserData, setLoggedUserData] = useState<User | null>(null);

  const reloadSession = async () => {
    const user = auth.currentUser;
    if (user) {
      setRole('director'); setCurrentUid(user.uid); setLoggedUserData(null);
    } else {
      const intStr = await AsyncStorage.getItem('@integrante_session');
      if (intStr) {
        const integrante = JSON.parse(intStr);
        setRole('integrante'); setCurrentUid(integrante.directorId); setLoggedUserData(integrante);
      } else {
        setRole(null); setCurrentUid(null); setLoggedUserData(null);
        dispatch({ type: 'SET_EVENTS', payload: [] }); dispatch({ type: 'SET_USERS', payload: [] }); dispatch({ type: 'SET_COROS', payload: [] }); dispatch({ type: 'SET_SONGS', payload: [] });
      }
    }
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, () => {
      reloadSession().then(() => setIsReady(true));
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!currentUid) return;
    const unsubEvents = onSnapshot(query(collection(db, 'events'), where('directorId', '==', currentUid)), (snapshot) => dispatch({ type: 'SET_EVENTS', payload: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CoroEvent[] }));
    const unsubUsers = onSnapshot(query(collection(db, 'users'), where('directorId', '==', currentUid)), (snapshot) => dispatch({ type: 'SET_USERS', payload: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as User[] }));
    const unsubCoros = onSnapshot(query(collection(db, 'coros'), where('directorId', '==', currentUid)), (snapshot) => dispatch({ type: 'SET_COROS', payload: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Coro[] }));
    // 👇 NUEVO: DESCARGAR CANCIONES 👇
    const unsubSongs = onSnapshot(query(collection(db, 'songs'), where('directorId', '==', currentUid)), (snapshot) => dispatch({ type: 'SET_SONGS', payload: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Song[] }));
    
    return () => { unsubEvents(); unsubUsers(); unsubCoros(); unsubSongs(); };
  }, [currentUid]);

  const addEvent = async (e: Omit<CoroEvent, 'id'>) => { if(currentUid) await addDoc(collection(db, 'events'), { ...e, directorId: currentUid }); };
  const deleteEvent = async (id: string) => { await deleteDoc(doc(db, 'events', id)); };
  const updateEvent = async (id: string, d: any) => { await updateDoc(doc(db, 'events', id), d); };

  const addUser = async (u: Omit<User, 'id'>) => { if(currentUid) await addDoc(collection(db, 'users'), { ...u, directorId: currentUid }); };
  const updateUser = async (id: string, d: any) => { await updateDoc(doc(db, 'users', id), d); };
  const deleteUser = async (id: string) => { await deleteDoc(doc(db, 'users', id)); };

  const addCoro = async (i: Omit<Coro, 'id'>) => { if(currentUid) await addDoc(collection(db, 'coros'), { ...i, directorId: currentUid }); };
  const updateCoro = async (id: string, d: any) => { await updateDoc(doc(db, 'coros', id), d); };
  const deleteCoro = async (id: string) => { await deleteDoc(doc(db, 'coros', id)); };

  // 👇 NUEVO: FUNCIONES DE CANCIONES 👇
  const addSong = async (s: Omit<Song, 'id'>) => { if(currentUid) await addDoc(collection(db, 'songs'), { ...s, directorId: currentUid }); };
  const updateSong = async (id: string, d: any) => { await updateDoc(doc(db, 'songs', id), d); };
  const deleteSong = async (id: string) => { await deleteDoc(doc(db, 'songs', id)); };

  if (!isReady) return null; 
  return <CoroContext.Provider value={{ state, dispatch, role, loggedUserData, reloadSession, addEvent, deleteEvent, updateEvent, addUser, updateUser, deleteUser, addCoro, updateCoro, deleteCoro, addSong, updateSong, deleteSong }}>{children}</CoroContext.Provider>;
};

export const useCoroContext = () => {
  const context = useContext(CoroContext);
  if (!context) throw new Error('Error de contexto');
  return context;
};