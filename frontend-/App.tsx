// frontend-snc/App.tsx

import React from 'react';
import { CoroProvider } from './src/context/CoroContext';
import { AppRouter } from './src/navigation/AppRouter';

export default function App() {
  return (
    <CoroProvider>
      <AppRouter />
    </CoroProvider>
  );
}