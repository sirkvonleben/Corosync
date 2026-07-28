// frontend-snc/src/context/CoroContext.tsx

import React, { createContext, useReducer, useContext, ReactNode, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage'; // <-- NUEVO: Importamos la librería
import { User, CoroEvent, Song, EstadoAsistencia } from '../models/types';

// 1. Definimos la estructura del Estado
interface CoroState {
  users: User[];
  events: CoroEvent[];
  songs: Song[];
}

// 2. Definimos todas las Acciones Posibles
type CoroAction =
  | { type: 'LOAD_STATE'; payload: CoroState } // <-- NUEVO: Acción para cargar datos del disco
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

// 3. Mocks (Estado Inicial por defecto si la app es nueva)
const initialState: CoroState = {
  users: [
    { id: 'usr-1', nombre: 'Valeria', apellido: 'Gómez', fecha_nacimiento: '1995-08-03', es_cantante: true, es_musico: false, rol_calculado: 'Cantante' },
    { id: 'usr-2', nombre: 'Miguel', apellido: 'Arce', fecha_nacimiento: '1992-05-14', es_cantante: true, es_musico: true, rol_calculado: 'Polivalente', instrumento: 'Guitarra Acústica' }
  ],
  events: [
    {
      id: 'evt-1', titulo: 'Canto en Tiempo Ordinario', tipo: 'Misa', fecha: '2026-07-28', hora: '08:00', lugar: 'Parroquia Principal',
      tiempo_liturgico: 'ordinario', partes_misa: ['Entrada', 'Piedad', 'Aleluya', 'Comunión', 'Salida'], notas_descripcion: 'Llegar 30 mins antes.',
      convocados: ['usr-1', 'usr-2'], setlist: [], asistencia: { 'usr-1': 'presente', 'usr-2': 'ausente' }
    }
  ],
  songs: [
    { id: 'sng-1', titulo: 'Pescador de Hombres', autor: 'Cesáreo Gabaráin', tono: 'C', bpm: '80', letra: 'Tú has [C]venido a la o[G]rilla...' }
  ]
};

// 4. Construimos el Reducer
const coroReducer = (state: CoroState, action: CoroAction): CoroState => {
  switch (action.type) {
    case 'LOAD_STATE': // <-- NUEVO: Reemplaza todo el estado con lo que viene del disco
      return action.payload;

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
} | undefined>(undefined);

// 6. Creamos el Provider para envolver la app
export const CoroProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(coroReducer, initialState);
  const [isReady, setIsReady] = useState(false); // Para evitar parpadeos visuales mientras carga

  // <-- NUEVO: EFECTO 1 - LECTURA (Cargar datos al iniciar la app) -->
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedData = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedData) {
          // Si hay datos en el teléfono, los cargamos al estado
          dispatch({ type: 'LOAD_STATE', payload: JSON.parse(storedData) });
        }
      } catch (error) {
        console.error('Error cargando los datos locales:', error);
      } finally {
        setIsReady(true); // Ya terminamos de intentar leer
      }
    };
    
    loadData();
  }, []); // El arreglo vacío indica que esto SOLO se ejecuta 1 vez al abrir la app

  // <-- NUEVO: EFECTO 2 - ESCRITURA (Guardar datos cuando el estado cambie) -->
  useEffect(() => {
    if (isReady) {
      const saveData = async () => {
        try {
          // Convertimos el estado actual a string y lo guardamos
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (error) {
          console.error('Error guardando los datos locales:', error);
        }
      };
      
      saveData();
    }
  }, [state, isReady]); // Se ejecuta cada vez que 'state' cambia

  // No renderizamos la app hasta que los datos locales se hayan recuperado
  if (!isReady) {
    return null; 
  }

  return (
    <CoroContext.Provider value={{ state, dispatch }}>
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