/**
 * @file useCoroStore.ts
 * @description Gestor de estado global (Zustand) conectado en tiempo real a Firebase Firestore.
 * Prioriza la lectura desde caché local y aplica filtros de seguridad ASVS.
 */

import { create } from 'zustand';
// Importaciones de Firebase
import { collection, query, where, getDocs, addDoc, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../config/firebase'; 
import { User, CoroEvent, Song, EstadoAsistencia } from '../models/types';

export interface CoroState {
  users: User[];
  events: CoroEvent[];
  songs: Song[];
  coros: any[]; // Agregamos el estado para los coros
  
  // Eventos
  fetchEvents: () => Promise<void>;
  addEvent: (event: Omit<CoroEvent, 'id'>) => Promise<void>;
  updateEventMembers: (eventId: string, convocados: string[]) => Promise<void>;
  updateEventAttendance: (eventId: string, userId: string, estado: EstadoAsistencia) => Promise<void>;
  
  // Repertorio
  fetchSongs: () => Promise<void>;
  addSong: (song: Omit<Song, 'id'>) => Promise<void>;

  // Usuarios (Integrantes)
  fetchUsers: () => Promise<void>;
  
  // Coros
  fetchCoros: () => Promise<void>;
}

export const useCoroStore = create<CoroState>((set, get) => ({
  users: [],
  events: [],
  songs: [],
  coros: [], // Inicializamos el arreglo vacío

  // ======================================================================
  // MÓDULO COROS
  // ======================================================================
  fetchCoros: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const q = query(collection(db, 'coros'), where('directorId', '==', uid));
      const snapshot = await getDocs(q);
      const fetchedCoros = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      set({ coros: fetchedCoros });
    } catch (error) {
      console.error("Error al obtener coros de la nube:", error);
    }
  },

  // ======================================================================
  // MÓDULO INTEGRANTES (USERS)
  // ======================================================================
  fetchUsers: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const q = query(collection(db, 'users'), where('directorId', '==', uid));
      const snapshot = await getDocs(q);
      const fetchedUsers: User[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as User[];

      set({ users: fetchedUsers });
    } catch (error) {
      console.error("Error al obtener integrantes de la nube:", error);
    }
  },

  // ======================================================================
  // MÓDULO EVENTOS (Conectado a la Nube con Filtros Multi-tenant)
  // ======================================================================
  fetchEvents: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const q = query(collection(db, 'events'), where('directorId', '==', uid));
      const snapshot = await getDocs(q);
      const fetchedEvents: CoroEvent[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CoroEvent[];

      set({ events: fetchedEvents });
    } catch (error) {
      console.error("Error al obtener eventos de la nube:", error);
    }
  },

  addEvent: async (eventData) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const payload = { ...eventData, directorId: uid };
      const docRef = await addDoc(collection(db, 'events'), payload);
      
      set((state) => ({
        events: [...state.events, { ...payload, id: docRef.id } as CoroEvent],
      }));
    } catch (error) {
      console.error("Error al crear evento:", error);
    }
  },

  updateEventMembers: async (eventId, convocados) => {
    try {
      const eventRef = doc(db, 'events', eventId);
      await updateDoc(eventRef, { convocados });
      
      set((state) => ({
        events: state.events.map((evento) => 
          evento.id === eventId ? { ...evento, convocados } : evento 
        ),
      }));
    } catch (error) {
      console.error("Error al actualizar miembros:", error);
    }
  },

  updateEventAttendance: async (eventId, userId, estado) => {
    try {
      const eventRef = doc(db, 'events', eventId);
      await updateDoc(eventRef, {
        [`asistencia.${userId}`]: estado
      });

      set((state) => ({
        events: state.events.map((evento) => {
          if (evento.id === eventId) {
            return {
              ...evento,
              asistencia: { ...evento.asistencia, [userId]: estado },
            };
          }
          return evento;
        }),
      }));
    } catch (error) {
      console.error("Error al actualizar asistencia:", error);
    }
  },

  // ======================================================================
  // MÓDULO REPERTORIO
  // ======================================================================
  fetchSongs: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const q = query(collection(db, 'songs'), where('directorId', '==', uid));
      const snapshot = await getDocs(q);
      const fetchedSongs: Song[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Song[];

      set({ songs: fetchedSongs });
    } catch (error) {
      console.error("Error al obtener canciones:", error);
    }
  },

  addSong: async (songData) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const payload = { ...songData, directorId: uid };
      const docRef = await addDoc(collection(db, 'songs'), payload);
      set((state) => ({
        songs: [...state.songs, { ...payload, id: docRef.id } as Song],
      }));
    } catch (error) {
      console.error("Error al añadir canción:", error);
    }
  },
}));