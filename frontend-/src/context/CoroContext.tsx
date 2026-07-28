// frontend-snc/src/context/CoroContext.tsx

import React, { createContext, useReducer, useContext, ReactNode, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, onSnapshot, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase'; 
import { User, CoroEvent, Song, EstadoAsistencia } from '../models/types';

// 1. Definimos la estructura del Estado
interface CoroState {
  users: User[];
  events: CoroEvent[];
  songs: Song[];
}

// 2. Definimos todas las Acciones Posibles
type CoroAction =
  | { type: 'LOAD_STATE'; payload: CoroState }
  | { type: 'SET_EVENTS'; payload: CoroEvent[] } // <-- NUEVO: Acción para cargar datos de la nube
  | { type: 'ADD_USER'; payload: Omit<User, 'id'> }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'ADD_EVENT'; payload: Omit<CoroEvent, 'id'> }
  | { type: 'DELETE_EVENT'; payload: string }
  | { type: 'UPDATE_EVENT_MEMBERS'; payload: { eventId: string; convocados: string[] } }
  | { type: 'UPDATE_EVENT_ATTENDANCE'; payload: { eventId: string; userId: string; estado: EstadoAsistencia } }
  | { type: 'ADD_SONG'; payload: Omit<Song, 'id'> }
  | { type: 'DELETE_SONG'; payload: string };

// Llave única para guardar en el disco duro del teléfono
const STORAGE_KEY = '@corosync_state';

// 3. Estado Inicial
const initialState: CoroState = {
  users: [
    { id: 'usr-1', nombre: 'Valeria', apellido: 'Gómez', fecha_nacimiento: '1995-08-03', es_cantante: true, es_musico: false, rol_calculado: 'Cantante' },
    { id: 'usr-2', nombre: 'Miguel', apellido: 'Arce', fecha_nacimiento: '1992-05-14', es_cantante: true, es_musico: true, rol_calculado: 'Polivalente', instrumento: 'Guitarra Acústica' }
  ],
  events: [], // <-- Inicializamos vacío porque Firestore lo llenará en tiempo real
  songs: [
    { id: 'sng-1', titulo: 'Pescador de Hombres', autor: 'Cesáreo Gabaráin', tono: 'C', bpm: '80', letra: 'Tú has [C]venido a la o[G]rilla...' }
  ]
};

// 4. Construimos el Reducer
const coroReducer = (state: CoroState, action: CoroAction): CoroState => {
  switch (action.type) {
    case 'LOAD_STATE':
      return action.payload;

    case 'SET_EVENTS': // <-- NUEVO: Reemplaza los eventos con los que llegan de Firebase
      return { ...state, events: action.payload };

    case 'ADD_USER':
      return { ...state, users: [...state.users, { ...action.payload, id: `usr-${Date.now()}` }] };
    case 'DELETE_USER':
      return { ...state, users: state.users.filter(u => u.id !== action.payload) };
      
    case 'ADD_EVENT':
      return { ...state, events: [...state.events, { ...action.payload, id: `evt-${Date.now()}` }] };
    case 'DELETE_EVENT':
      return { ...state, events: state.events.filter(e => e.id !== action.payload) };
    case 'UPDATE_EVENT_MEMBERS':
      return {
        ...state,
        events: state.events.map(e => e.id === action.payload.eventId ? { ...e, convocados: action.payload.convocados } : e)
      };
    case 'UPDATE_EVENT_ATTENDANCE':
      return {
        ...state,
        events: state.events.map(e => {
          if (e.id === action.payload.eventId) {
            return { ...e, asistencia: { ...e.asistencia, [action.payload.userId]: action.payload.estado } };
          }
          return e;
        })
      };

    case 'ADD_SONG':
      return { ...state, songs: [...state.songs, { ...action.payload, id: `sng-${Date.now()}` }] };
    case 'DELETE_SONG':
      return { ...state, songs: state.songs.filter(s => s.id !== action.payload) };

    default:
      return state;
  }
};

// 5. Creamos el Contexto
export const CoroContext = createContext<{
  state: CoroState;
  dispatch: React.Dispatch<CoroAction>;
  addEvent: (evento: Omit<CoroEvent, 'id'>) => Promise<void>; // <-- Exponemos la función de guardado Firebase
  deleteEvent: (id: string) => Promise<void>;                 // <-- Exponemos la función de borrado Firebase
} | undefined>(undefined);

// 6. Creamos el Provider para envolver la app
export const CoroProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(coroReducer, initialState);
  const [isReady, setIsReady] = useState(false);

  // EFECTO 1: Persistencia Local (AsyncStorage)
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedData = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedData) {
          dispatch({ type: 'LOAD_STATE', payload: JSON.parse(storedData) });
        }
      } catch (error) {
        console.error('Error cargando los datos locales:', error);
      } finally {
        setIsReady(true);
      }
    };
    
    loadData();
  }, []);

  // EFECTO 2: Sincronización Real-Time con Firebase (NUEVO)
  useEffect(() => {
    // onSnapshot crea una conexión constante con la colección 'events'
    const unsubscribe = onSnapshot(collection(db, 'events'), (snapshot) => {
      const eventosNube = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CoroEvent[];
      
      // Actualizamos la app instantáneamente con lo que hay en la nube
      dispatch({ type: 'SET_EVENTS', payload: eventosNube });
    }, (error) => {
      console.error("Error leyendo de Firebase:", error);
    });

    // Limpieza de seguridad al desmontar la app
    return () => unsubscribe();
  }, []);

  // EFECTO 3: Guardar copia de seguridad local tras cada cambio
  useEffect(() => {
    if (isReady) {
      const saveData = async () => {
        try {
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (error) {
          console.error('Error guardando los datos locales:', error);
        }
      };
      
      saveData();
    }
  }, [state, isReady]);

  // <-- FUNCIONES DE MUTACIÓN HACIA FIREBASE -->
  const addEvent = async (evento: Omit<CoroEvent, 'id'>) => {
    try {
      await addDoc(collection(db, 'events'), evento);
    } catch (error) {
      console.error('Error creando evento en Firebase:', error);
    }
  };

  const deleteEvent = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'events', id));
    } catch (error) {
      console.error('Error borrando evento en Firebase:', error);
    }
  };

  if (!isReady) {
    return null; 
  }

  return (
    <CoroContext.Provider value={{ state, dispatch, addEvent, deleteEvent }}>
      {children}
    </CoroContext.Provider>
  );
};

// 7. Custom Hook
export const useCoroContext = () => {
  const context = useContext(CoroContext);
  if (!context) {
    throw new Error('useCoroContext debe ser usado dentro de un CoroProvider');
  }
  return context;
};