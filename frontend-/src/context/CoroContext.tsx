// frontend-snc/src/context/CoroContext.tsx

import React, { createContext, useReducer, useContext, ReactNode } from 'react';
import { User, CoroEvent, Song, EstadoAsistencia } from '../models/types';

// 1. Definimos la estructura del Estado
interface CoroState {
  users: User[];
  events: CoroEvent[];
  songs: Song[];
}

// 2. Definimos todas las Acciones Posibles (incluyendo las de eliminar para la rúbrica)
type CoroAction =
  | { type: 'ADD_USER'; payload: Omit<User, 'id'> }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'ADD_EVENT'; payload: Omit<CoroEvent, 'id'> }
  | { type: 'DELETE_EVENT'; payload: string }
  | { type: 'UPDATE_EVENT_MEMBERS'; payload: { eventId: string; convocados: string[] } }
  | { type: 'UPDATE_EVENT_ATTENDANCE'; payload: { eventId: string; userId: string; estado: EstadoAsistencia } }
  | { type: 'ADD_SONG'; payload: Omit<Song, 'id'> }
  | { type: 'DELETE_SONG'; payload: string };

// 3. Mocks (Estado Inicial)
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
    },
    {
      id: 'evt-2', titulo: 'Práctica de Voces', tipo: 'Ensayo', fecha: '2026-08-02', hora: '19:30', lugar: 'Salón Parroquial',
      notas_descripcion: 'Solo asistencia de Sopranos y Tenores.', convocados: ['usr-1'], setlist: [], asistencia: {}
    }
  ],
  songs: [
    { id: 'sng-1', titulo: 'Pescador de Hombres', autor: 'Cesáreo Gabaráin', tono: 'C', bpm: '80', letra: 'Tú has [C]venido a la o[G]rilla...' }
  ]
};

// 4. Construimos el Reducer (Lógica pura de transformación de estado)
const coroReducer = (state: CoroState, action: CoroAction): CoroState => {
  switch (action.type) {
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

  return (
    <CoroContext.Provider value={{ state, dispatch }}>
      {children}
    </CoroContext.Provider>
  );
};

// 7. Custom Hook para consumir el contexto fácilmente
export const useCoroContext = () => {
  const context = useContext(CoroContext);
  if (!context) {
    throw new Error('useCoroContext debe ser usado dentro de un CoroProvider');
  }
  return context;
};