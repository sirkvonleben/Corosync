/**
 * @file useCoroStore.ts
 * @description Gestor de estado global (Zustand) para la aplicación.
 * Maneja operaciones en memoria para Usuarios, Eventos (y su asistencia) y Canciones.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
// (No aplica para archivos de estado)

// [B] Librerías de terceros (Vendor)
import { create } from 'zustand';

// [C] Componentes, Hooks, Utils y Estilos internos
import { User, CoroEvent, Song, EstadoAsistencia, EVENT_TYPES, LITURGICAL_SEASONS, CALCULATED_ROLES, ATTENDANCE_STATUS } from '../models/types'; 

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export interface CoroState {
  users: User[];
  addUser: (user: Omit<User, 'id'>) => void;
  
  events: CoroEvent[];
  addEvent: (event: Omit<CoroEvent, 'id'>) => void;
  updateEventMembers: (eventId: string, convocados: string[]) => void;
  updateEventAttendance: (eventId: string, userId: string, estado: EstadoAsistencia) => void;
  
  songs: Song[];
  addSong: (song: Omit<Song, 'id'>) => void;
}

// Generadores de IDs tipados
const ID_PREFIXES = {
  USER: 'usr-',
  EVENT: 'evt-',
  SONG: 'sng-',
} as const;

// ----------------------------------------------------------------------------
// Semillas Iniciales (Mocks) alineadas estrictamente al modelo types.ts
// ----------------------------------------------------------------------------
const MOCK_USERS: User[] = [
  {
    id: 'usr-1',
    nombre: 'Valeria',
    apellido: 'Gómez',
    fecha_nacimiento: '1995-08-03',
    es_cantante: true,
    es_musico: false,
    rol_calculado: CALCULATED_ROLES.CANTANTE,
    rol: 'Integrante',
  },
  {
    id: 'usr-2',
    nombre: 'Miguel',
    apellido: 'Arce',
    fecha_nacimiento: '1992-05-14',
    es_cantante: true,
    es_musico: true,
    rol_calculado: CALCULATED_ROLES.POLIVALENTE,
    rol: 'Integrante',
    instrumento: 'Guitarra Acústica',
  }
];

const MOCK_EVENTS: CoroEvent[] = [
  {
    id: 'evt-1',
    titulo: 'Canto en Tiempo Ordinario',
    tipo: EVENT_TYPES.MISA,
    fecha: '2026-07-28',
    hora: '08:00',
    tiempo_liturgico: LITURGICAL_SEASONS.ORDINARIO,
    notas_descripcion: 'Revisar partitura del Aleluya. Llegar 30 mins antes para afinar guitarras.',
    convocados: ['usr-1', 'usr-2'], 
    setlist: [], 
    asistencia: {
      'usr-1': ATTENDANCE_STATUS.PRESENTE,
      'usr-2': ATTENDANCE_STATUS.AUSENTE
    }
  },
  {
    id: 'evt-2',
    titulo: 'Práctica de Voces',
    tipo: EVENT_TYPES.ENSAYO,
    fecha: '2026-08-02',
    hora: '19:30',
    notas_descripcion: 'Solo asistencia de Sopranos y Tenores. Traer letras impresas.',
    convocados: ['usr-1'], 
    setlist: [],
    asistencia: {} 
  }
];

const MOCK_SONGS: Song[] = [
  {
    id: 'sng-1',
    titulo: 'Pescador de Hombres',
    artista: 'Cesáreo Gabaráin',
    tonoBase: 'C',
    bpm: '80',
    letra: 'Tú has [C]venido a la o[G]rilla,\nno has bus[Am]cado ni a sabios ni a [Em]ricos,\ntan [F]sólo quieres que [C]yo te si[G]ga.\n\nSe[C]ñor, me has mi[G]rado a los o[Am]jos,\nsonri[F]endo has [C]dicho mi nom[G]bre.',
  }
];

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/** Genera un ID único para los nuevos registros en el estado local */
function generateId(prefix: string): string {
  return `${prefix}${Date.now()}`;
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL (ZUSTAND STORE)
// ============================================================================
export const useCoroStore = create<CoroState>((set) => ({
  // --- Módulo Usuarios ---
  users: MOCK_USERS,
  addUser: (userData) => {
    set((state) => ({
      users: [...state.users, { ...userData, id: generateId(ID_PREFIXES.USER) }],
    }));
  },

  // --- Módulo Eventos ---
  events: MOCK_EVENTS,
  addEvent: (eventData) => {
    set((state) => ({
      events: [...state.events, { ...eventData, id: generateId(ID_PREFIXES.EVENT) }],
    }));
  },

  updateEventMembers: (eventId, convocados) => {
    set((state) => ({
      events: state.events.map((evento) => 
        evento.id === eventId 
          ? { ...evento, convocados } 
          : evento 
      ),
    }));
  },

  updateEventAttendance: (eventId, userId, estado) => {
    set((state) => ({
      events: state.events.map((evento) => {
        if (evento.id === eventId) {
          return {
            ...evento,
            asistencia: {
              ...evento.asistencia, 
              [userId]: estado,    
            },
          };
        }
        return evento;
      }),
    }));
  },

  // --- Módulo Repertorio ---
  songs: MOCK_SONGS,
  addSong: (songData) => {
    set((state) => ({
      songs: [...state.songs, { ...songData, id: generateId(ID_PREFIXES.SONG) }],
    }));
  },
}));