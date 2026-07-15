import { create } from 'zustand';
import { User } from '../models/types';

// Definimos la estructura de nuestro Store
interface CoroState {
  users: User[];
  // Acciones
  addUser: (user: Omit<User, 'id'>) => void;
}

// Datos mockeados para poder trabajar la UI sin depender del backend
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

// Creación del store
export const useCoroStore = create<CoroState>((set) => ({
  users: mockUsers,
  
  // Función para agregar un nuevo integrante
  addUser: (userData) => {
    set((state) => ({
      // Generamos un ID simple para el mock y agregamos al arreglo
      users: [...state.users, { ...userData, id: `usr-${Date.now()}` }],
    }));
  },
}));