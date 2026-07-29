import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

// Importamos el Provider que acabamos de crear
import { CoroProvider } from './src/context/CoroContext';
import { MyScheduleView } from './src/screens/Eventos/views/MyScheduleView';

export default function App() {
  return (
    // 1. Envolvemos todo con nuestro CoroProvider
    <CoroProvider>
      {/* 2. Luego va el contenido de navegación */}
      <NavigationContainer>
        
        {/* 3. Tu contenido principal o Stacks irán aquí */}
<MyScheduleView />
      </NavigationContainer>
    </CoroProvider>
  );
}

// Los estilos se mantienen limpios y cerrados correctamente
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  }
});