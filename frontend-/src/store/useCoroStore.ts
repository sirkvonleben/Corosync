// frontend-snc/src/store/useCoroStore.ts

import { create } from 'zustand';
import { User, CoroEvent, Song } from '../models/types';

interface CoroState {
  // Estado de Usuarios
  users: User[];
  addUser: (user: Omit<User, 'id'>) => void;
  
  // Estado de Eventos
  events: CoroEvent[];
  addEvent: (event: Omit<CoroEvent, 'id'>) => void;

// NUEVO: Estado de Repertorio Musical
  songs: Song[];
  addSong: (song: Omit<Song, 'id'>) => void;


}

// Mocks de Usuarios (El que ya teníamos)
const mockUsers: User[] = [
  {
    id: 'usr-1',
    nombre_completo: 'Valeria Gómez',
    fecha_nacimiento: '1995-08-03',
    es_cantante: true,
    es_musico: false,
    rol_calculado: 'Cantante',
  },
  {
    id: 'usr-2',
    nombre_completo: 'Miguel Arce',
    fecha_nacimiento: '1992-05-14',
    es_cantante: true,
    es_musico: true,
    rol_calculado: 'Polivalente',
    instrumento: 'Guitarra Acústica',
  }
];

// Mocks de Eventos (Nuevos datos para el Dashboard)
const mockEvents: CoroEvent[] = [
  {
    id: 'evt-1',
    titulo: 'Canto en Tiempo Ordinario',
    tipo: 'Misa',
    fecha: '2026-07-28',
    hora: '08:00',
    lugar: 'Parroquia Principal',
    tiempo_liturgico: 'ordinario',
    partes_misa: ['Entrada', 'Piedad', 'Aleluya', 'Comunión', 'Salida'],
    notas_descripcion: 'Revisar partitura del Aleluya. Llegar 30 mins antes para afinar guitarras.',
    convocados: ['usr-1', 'usr-2'], // ID de Valeria y Miguel
    setlist: [], 
  },
  {
    id: 'evt-2',
    titulo: 'Práctica de Voces',
    tipo: 'Ensayo',
    fecha: '2026-08-02',
    hora: '19:30',
    lugar: 'Salón Parroquial',
    notas_descripcion: 'Solo asistencia de Sopranos y Tenores. Traer letras impresas.',
    convocados: ['usr-1'], // ID de Valeria
    setlist: [],
  }
];
const mockSongs: Song[] = [
  {
    id: 'sng-1',
    titulo: 'Pescador de Hombres',
    autor: 'Cesáreo Gabaráin',
    tono: 'C',
    bpm: '80',
    enlace: 'https://youtube.com/watch?v=ejemplo',
    letra: 'Tú has [C]venido a la o[G]rilla,\nno has bus[Am]cado ni a sabios ni a [Em]ricos,\ntan [F]sólo quieres que [C]yo te si[G]ga.\n\nSe[C]ñor, me has mi[G]rado a los o[Am]jos,\nsonri[F]endo has [C]dicho mi nom[G]bre.',
  }
];

export const useCoroStore = create<CoroState>((set) => ({
  // --- Módulo Usuarios ---
  users: mockUsers,
  addUser: (userData) => {
    set((state) => ({
      users: [...state.users, { ...userData, id: `usr-${Date.now()}` }],
    }));
  },

  // --- Módulo Eventos ---
  events: mockEvents,
  addEvent: (eventData) => {
    set((state) => ({
      events: [...state.events, { ...eventData, id: `evt-${Date.now()}` }],
    }));
  },

  // --- NUEVO: Módulo Repertorio ---
  songs: mockSongs,
  addSong: (songData) => {
    set((state) => ({
      songs: [...state.songs, { ...songData, id: `sng-${Date.now()}` }],
    }));
  },
}));